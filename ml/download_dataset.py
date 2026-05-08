"""
download_dataset.py
Downloads the phishing URL dataset and saves it as CSV.
Source: UCI ML Repository — Phishing Websites Dataset (binary labels)
Alternative: PhishTank + Alexa Majestic (combined)
"""

import os
import requests
import pandas as pd

DATASET_DIR = os.path.join(os.path.dirname(__file__), "dataset")
OUTPUT_PATH = os.path.join(DATASET_DIR, "phishing_data.csv")

# ─── Dataset sources ──────────────────────────────────────────────────────────
# We use a pre-processed CSV from a public GitHub mirror of the UCI dataset.
# Label: 1 = phishing, 0 = legitimate
DATASET_URL = (
    "https://raw.githubusercontent.com/datasets/phishing-urls/master/data/phishing_site_urls.csv"
)

# Fallback: use a smaller curated dataset if the main one is unavailable
FALLBACK_URLS = {
    "phishing": [
        "http://paypal-secure-login.tk/webscr?cmd=_login-submit",
        "http://192.168.1.1/login/verify?user=admin&pass=1234",
        "http://amazon-account-update.ml/signin/verify/password/submit",
        "http://apple-id-verify.cf/account/signin?redirect=true",
        "http://secure-banking-login.xyz/auth/password?session=abc123",
        "http://microsoft-support-alert.top/warning/virus/remove",
        "http://ebay-seller-confirm.gq/eBayISAPI.dll?SignIn",
        "http://google-prize-winner.click/collect/reward?id=99",
        "http://facebook-login-secure.pw/login?next=inbox",
        "http://netflix-billing-update.loan/account/update/payment",
        "http://bit.ly/verify-account-now",
        "http://tinyurl.com/secure-bank-login",
        "http://78.132.45.21/phishing/login.php",
        "http://accounts-paypal.com-secure.ml/login",
        "http://wellsfargo-online-banking.xyz/signin?token=xyz",
    ],
    "legitimate": [
        "https://www.google.com/search?q=python+tutorial",
        "https://www.amazon.com/dp/B08N5WRWNW",
        "https://www.github.com/scikit-learn/scikit-learn",
        "https://stackoverflow.com/questions/tagged/python",
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://en.wikipedia.org/wiki/Phishing",
        "https://www.microsoft.com/en-us/windows",
        "https://developer.chrome.com/docs/extensions/mv3/",
        "https://flask.palletsprojects.com/en/3.0.x/",
        "https://scikit-learn.org/stable/modules/ensemble.html",
        "https://www.reddit.com/r/Python/",
        "https://www.nytimes.com/section/technology",
        "https://www.linkedin.com/in/example-profile",
        "https://www.apple.com/iphone-15/",
        "https://www.bbc.com/news/technology",
    ],
}


def download_main_dataset() -> pd.DataFrame | None:
    """Try to download the main phishing dataset CSV."""
    print(f"[*] Downloading dataset from:\n    {DATASET_URL}")
    try:
        resp = requests.get(DATASET_URL, timeout=30)
        resp.raise_for_status()
        # The CSV has columns: URL, Label
        from io import StringIO
        df = pd.read_csv(StringIO(resp.text))
        # Normalize column names
        df.columns = [c.strip().lower() for c in df.columns]
        if "url" in df.columns and "label" in df.columns:
            df = df.rename(columns={"url": "url", "label": "label"})
            # Map string labels to int if needed
            if df["label"].dtype == object:
                df["label"] = df["label"].map(
                    lambda x: 1 if str(x).strip().lower() in ("phishing", "bad", "1") else 0
                )
            print(f"[+] Downloaded {len(df):,} records.")
            return df[["url", "label"]]
    except Exception as e:
        print(f"[!] Download failed: {e}")
    return None


def build_fallback_dataset() -> pd.DataFrame:
    """Build a small in-memory dataset for demonstration."""
    print("[*] Building fallback demonstration dataset...")
    rows = (
        [{"url": u, "label": 1} for u in FALLBACK_URLS["phishing"]]
        + [{"url": u, "label": 0} for u in FALLBACK_URLS["legitimate"]]
    )
    df = pd.DataFrame(rows)
    print(f"[+] Fallback dataset: {len(df)} records ({df['label'].sum()} phishing).")
    return df


def main():
    os.makedirs(DATASET_DIR, exist_ok=True)

    if os.path.exists(OUTPUT_PATH):
        print(f"[+] Dataset already exists at: {OUTPUT_PATH}")
        df = pd.read_csv(OUTPUT_PATH)
        print(f"    Rows: {len(df):,} | Phishing: {df['label'].sum():,}")
        return

    df = download_main_dataset()
    if df is None or len(df) < 50:
        df = build_fallback_dataset()

    df.to_csv(OUTPUT_PATH, index=False)
    print(f"[+] Dataset saved to: {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
