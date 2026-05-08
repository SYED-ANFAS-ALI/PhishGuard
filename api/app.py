"""
app.py — Flask REST API for Phishing Detection
Endpoints:
  POST /predict   { "url": "..." }  → { "is_phishing": bool, "confidence": float, ... }
  GET  /health    → { "status": "ok", "model_loaded": bool }
  GET  /features  → { "feature_names": [...] }
"""

import os
import sys
import json
import time
import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
ML_DIR    = os.path.join(BASE_DIR, "..", "ml")
MODEL_PATH = os.path.join(ML_DIR, "model", "phishing_model.pkl")
META_PATH  = os.path.join(ML_DIR, "model", "model_meta.json")

sys.path.insert(0, ML_DIR)
from feature_extractor import extract_features, features_to_list, FEATURE_NAMES

# ─── Flask app ────────────────────────────────────────────────────────────────
app = Flask(__name__)

# Allow requests from the Chrome extension (chrome-extension://) and localhost
CORS(app, resources={r"/*": {"origins": "*"}})

# ─── Load model at startup ────────────────────────────────────────────────────
model      = None
model_meta = {}

def load_model():
    global model, model_meta
    if not os.path.exists(MODEL_PATH):
        print(f"[!] Model not found at: {MODEL_PATH}")
        print("    Run  python ml/train_model.py  first.")
        return False
    try:
        model = joblib.load(MODEL_PATH)
        if os.path.exists(META_PATH):
            with open(META_PATH) as f:
                model_meta = json.load(f)
        print(f"[+] Model loaded. Accuracy: {model_meta.get('accuracy', 'N/A')}")
        return True
    except Exception as e:
        print(f"[!] Failed to load model: {e}")
        return False


model_loaded = load_model()


# ─── Risk level helper ────────────────────────────────────────────────────────
def get_risk_level(confidence: float, is_phishing: bool) -> str:
    if not is_phishing:
        return "SAFE"
    if confidence >= 0.85:
        return "HIGH"
    if confidence >= 0.60:
        return "MEDIUM"
    return "LOW"


# ─── Routes ───────────────────────────────────────────────────────────────────
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status":       "ok",
        "model_loaded": model_loaded,
        "model_accuracy": model_meta.get("accuracy"),
        "n_features":   len(FEATURE_NAMES),
    })


@app.route("/features", methods=["GET"])
def features_list():
    return jsonify({"feature_names": FEATURE_NAMES})


@app.route("/predict", methods=["POST"])
def predict():
    t_start = time.perf_counter()

    # ── Input validation ──────────────────────────────────────────────────────
    if not request.is_json:
        return jsonify({"error": "Request must be JSON"}), 400

    data = request.get_json()
    url  = data.get("url", "").strip()

    if not url:
        return jsonify({"error": "Missing 'url' field"}), 400

    if not model_loaded or model is None:
        return jsonify({
            "error": "Model not loaded. Run python ml/train_model.py first.",
            "url":   url,
        }), 503

    # ── Feature extraction ────────────────────────────────────────────────────
    try:
        feature_dict = extract_features(url)
        feature_list = list(feature_dict.values())
    except Exception as e:
        return jsonify({"error": f"Feature extraction failed: {str(e)}", "url": url}), 422

    # ── Prediction ────────────────────────────────────────────────────────────
    try:
        import numpy as np
        X = np.array([feature_list])
        prediction  = int(model.predict(X)[0])
        proba       = model.predict_proba(X)[0]
        confidence  = float(proba[prediction])
        phishing_prob = float(proba[1])
    except Exception as e:
        return jsonify({"error": f"Prediction failed: {str(e)}", "url": url}), 500

    is_phishing = bool(prediction == 1)
    risk_level  = get_risk_level(phishing_prob, is_phishing)
    elapsed_ms  = round((time.perf_counter() - t_start) * 1000, 2)

    # ── Flagged features (top suspicious ones) ────────────────────────────────
    flagged = []
    if feature_dict.get("has_ip_address"):
        flagged.append("Uses IP address instead of domain name")
    if feature_dict.get("has_at_in_url"):
        flagged.append("Contains '@' in URL (credential injection trick)")
    if not feature_dict.get("uses_https"):
        flagged.append("Not using HTTPS (insecure connection)")
    if feature_dict.get("has_suspicious_tld"):
        flagged.append("Uses a suspicious/free top-level domain")
    if feature_dict.get("has_phishing_keyword"):
        flagged.append(f"Contains {feature_dict['phishing_keyword_count']} phishing keyword(s)")
    if feature_dict.get("num_subdomains", 0) >= 3:
        flagged.append(f"Excessive subdomains ({feature_dict['num_subdomains']})")
    if feature_dict.get("url_length", 0) > 75:
        flagged.append(f"Unusually long URL ({feature_dict['url_length']} chars)")
    if feature_dict.get("is_shortened_url"):
        flagged.append("URL appears to be a shortened link")
    if feature_dict.get("has_double_slash_redirect"):
        flagged.append("Redirect found in URL path (//)")
    if feature_dict.get("domain_entropy", 0) > 3.8:
        flagged.append("High domain entropy (random-looking domain)")

    return jsonify({
        "url":             url,
        "is_phishing":     is_phishing,
        "phishing_prob":   round(phishing_prob, 4),
        "confidence":      round(confidence, 4),
        "risk_level":      risk_level,
        "flagged_reasons": flagged,
        "features":        feature_dict,
        "elapsed_ms":      elapsed_ms,
    })


# ─── Entry point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 55)
    print("  PhishGuard API — Starting Server")
    print("=" * 55)
    print(f"  Listening on: http://localhost:5000")
    print(f"  Model loaded: {model_loaded}")
    print("  Press CTRL+C to stop\n")
    app.run(host="0.0.0.0", port=5000, debug=False)
