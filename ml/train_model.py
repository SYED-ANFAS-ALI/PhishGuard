"""
train_model.py
Trains a Random Forest classifier on the phishing URL dataset.
Saves the trained model + feature names to ml/model/.
"""

import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

# ─── Paths ───────────────────────────────────────────────────────────────────
BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "dataset", "phishing_data.csv")
MODEL_DIR   = os.path.join(BASE_DIR, "model")
MODEL_PATH  = os.path.join(MODEL_DIR, "phishing_model.pkl")
META_PATH   = os.path.join(MODEL_DIR, "model_meta.json")

sys.path.insert(0, BASE_DIR)
from feature_extractor import extract_features, FEATURE_NAMES


# ─── Configuration ────────────────────────────────────────────────────────────
N_ESTIMATORS  = 200
RANDOM_STATE  = 42
TEST_SIZE     = 0.20
MAX_ROWS      = 50_000   # cap to avoid RAM issues with huge datasets


def load_dataset(path: str) -> pd.DataFrame:
    print(f"[*] Loading dataset: {path}")
    df = pd.read_csv(path)

    # Normalize columns
    df.columns = [c.strip().lower() for c in df.columns]

    # Handle various column naming conventions
    url_col   = next((c for c in df.columns if "url" in c), None)
    label_col = next((c for c in df.columns if c in ("label", "class", "target", "phishing", "result")), None)

    if url_col is None or label_col is None:
        raise ValueError(
            f"Could not identify URL/label columns. Found: {list(df.columns)}"
        )

    df = df[[url_col, label_col]].rename(columns={url_col: "url", label_col: "label"})
    df = df.dropna(subset=["url", "label"])

    # Ensure label is integer (1 = phishing, 0 = legitimate)
    if df["label"].dtype == object:
        df["label"] = df["label"].apply(
            lambda x: 1 if str(x).strip().lower() in ("phishing", "bad", "1", "-1") else 0
        )
    df["label"] = df["label"].astype(int)

    # Cap rows for performance
    if len(df) > MAX_ROWS:
        df = df.sample(n=MAX_ROWS, random_state=RANDOM_STATE)
        print(f"    [!] Dataset capped to {MAX_ROWS:,} rows for performance.")

    phishing_count = df["label"].sum()
    legit_count    = len(df) - phishing_count
    print(f"    Total:     {len(df):,}")
    print(f"    Phishing:  {phishing_count:,} ({phishing_count/len(df)*100:.1f}%)")
    print(f"    Legit:     {legit_count:,} ({legit_count/len(df)*100:.1f}%)")
    return df


def extract_all_features(df: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    """Extract features for every URL in the dataframe."""
    print(f"[*] Extracting features for {len(df):,} URLs...")
    X_rows = []
    y_rows = []
    skipped = 0

    for idx, row in df.iterrows():
        try:
            feats = extract_features(str(row["url"]))
            X_rows.append(list(feats.values()))
            y_rows.append(int(row["label"]))
        except Exception:
            skipped += 1

    print(f"    Extracted: {len(X_rows):,} | Skipped: {skipped}")
    return np.array(X_rows, dtype=np.float64), np.array(y_rows, dtype=int)


def train(X: np.ndarray, y: np.ndarray):
    """Train and evaluate a Random Forest classifier."""

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )

    print(f"\n[*] Training set: {len(X_train):,} | Test set: {len(X_test):,}")

    # ── Model pipeline ────────────────────────────────────────────────────────
    model = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", RandomForestClassifier(
            n_estimators=N_ESTIMATORS,
            max_depth=None,
            min_samples_split=5,
            min_samples_leaf=2,
            class_weight="balanced",
            random_state=RANDOM_STATE,
            n_jobs=-1,
        )),
    ])

    print("[*] Fitting model...")
    model.fit(X_train, y_train)

    # ── Evaluation ────────────────────────────────────────────────────────────
    y_pred  = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    acc   = accuracy_score(y_test, y_pred)
    auc   = roc_auc_score(y_test, y_proba)

    print("\n" + "=" * 55)
    print("  MODEL EVALUATION RESULTS")
    print("=" * 55)
    print(f"  Accuracy  : {acc * 100:.2f}%")
    print(f"  ROC-AUC   : {auc:.4f}")
    print("\n" + classification_report(y_test, y_pred, target_names=["Legitimate", "Phishing"]))
    print("Confusion Matrix:")
    cm = confusion_matrix(y_test, y_pred)
    print(f"  TN={cm[0,0]}  FP={cm[0,1]}")
    print(f"  FN={cm[1,0]}  TP={cm[1,1]}")
    print("=" * 55)

    # ── Cross-validation ──────────────────────────────────────────────────────
    print("\n[*] Running 5-fold cross-validation...")
    cv_scores = cross_val_score(model, X, y, cv=5, scoring="accuracy", n_jobs=-1)
    print(f"    CV Accuracy: {cv_scores.mean()*100:.2f}% ± {cv_scores.std()*100:.2f}%")

    # ── Feature importance ────────────────────────────────────────────────────
    clf = model.named_steps["clf"]
    importances = clf.feature_importances_
    fi = sorted(zip(FEATURE_NAMES, importances), key=lambda x: x[1], reverse=True)
    print("\n[*] Top 10 most important features:")
    for name, imp in fi[:10]:
        bar = "=" * int(imp * 100)
        print(f"    {name:<30} {imp:.4f}  {bar}")

    return model, {
        "accuracy":     round(float(acc), 4),
        "roc_auc":      round(float(auc), 4),
        "cv_mean":      round(float(cv_scores.mean()), 4),
        "cv_std":       round(float(cv_scores.std()), 4),
        "feature_names": FEATURE_NAMES,
        "n_features":   len(FEATURE_NAMES),
        "n_train":      int(len(X_train)),
        "n_test":       int(len(X_test)),
    }


def main():
    os.makedirs(MODEL_DIR, exist_ok=True)

    # Download dataset if missing
    if not os.path.exists(DATASET_PATH):
        print("[!] Dataset not found. Running download_dataset.py...")
        import download_dataset
        download_dataset.main()

    df = load_dataset(DATASET_PATH)
    X, y = extract_all_features(df)

    model, meta = train(X, y)

    # ── Save ──────────────────────────────────────────────────────────────────
    joblib.dump(model, MODEL_PATH)
    with open(META_PATH, "w") as f:
        json.dump(meta, f, indent=2)

    print(f"\n[+] Model saved  : {MODEL_PATH}")
    print(f"[+] Metadata saved: {META_PATH}")
    print("\n[+] Training complete!")


if __name__ == "__main__":
    main()
