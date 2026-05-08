# PhishGuard — AI Browser Extension for Phishing Detection

## Project Structure

```
d:\AI PROJ\
├── ml\
│   ├── dataset\                   ← Auto-downloaded phishing dataset (CSV)
│   ├── model\                     ← Trained model output
│   │   ├── phishing_model.pkl     ← Serialised Random Forest pipeline
│   │   └── model_meta.json        ← Accuracy, AUC, feature names
│   ├── feature_extractor.py       ← 30 URL-based numeric features
│   ├── train_model.py             ← Training + evaluation pipeline
│   ├── download_dataset.py        ← Auto-downloads UCI phishing dataset
│   ├── setup_and_train.bat        ← One-click setup (Windows)
│   └── requirements.txt
├── api\
│   ├── app.py                     ← Flask REST API  POST /predict
│   └── run.bat                    ← One-click start (Windows)
├── extension\                     ← React + Vite + TypeScript extension
│   ├── public\
│   │   ├── manifest.json          ← Manifest V3
│   │   └── icons\                 ← 16 / 48 / 128 px shield icons
│   ├── src\
│   │   ├── popup\
│   │   │   ├── main.tsx
│   │   │   ├── App.tsx            ← Wires storage, tabs API, health check
│   │   │   └── components\
│   │   │       ├── Header.tsx         ← Shield logo + status pill
│   │   │       ├── StatusCard.tsx     ← SAFE / DANGER / SCANNING card
│   │   │       ├── ConfidenceBar.tsx  ← Animated 0-100% bar
│   │   │       ├── UrlDisplay.tsx     ← Current URL + HTTPS lock
│   │   │       ├── FlaggedReasons.tsx ← Indicator list
│   │   │       └── ReportButton.tsx   ← Animated submit button
│   │   ├── background\
│   │   │   └── service-worker.ts  ← Scans every tab, updates badge
│   │   ├── content\
│   │   │   └── content.ts         ← Injects red warning banner
│   │   ├── types\index.ts         ← Shared TypeScript types
│   │   └── lib\utils.ts
│   ├── dist\                      ← Built extension (load this into Chrome)
│   ├── popup.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
├── generate_icons.py              ← Re-generates PNG icons with Pillow
└── README.md
```

---

## Quick Start (3 Steps)

### Step 1 — Train the ML Model

Open a terminal in `d:\AI PROJ\ml\` and run:

```bat
setup_and_train.bat
```

This will:
1. `pip install -r requirements.txt`
2. Download the phishing URL dataset (UCI / fallback)
3. Train a **Random Forest** classifier (~90%+ accuracy)
4. Save `ml/model/phishing_model.pkl`

Expected output:
```
Accuracy  : 94.21%
ROC-AUC   : 0.9784
CV Accuracy: 93.87% ± 0.41%
[+] Model saved: ml/model/phishing_model.pkl
```

---

### Step 2 — Start the Flask API

Open a **new** terminal in `d:\AI PROJ\api\` and run:

```bat
run.bat
```

API is now live at **http://localhost:5000**

#### Test the API (PowerShell):
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/predict" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"url":"http://paypal-secure.tk/login/verify"}'
```

Example response:
```json
{
  "url": "http://paypal-secure.tk/login/verify",
  "is_phishing": true,
  "phishing_prob": 0.93,
  "risk_level": "HIGH",
  "flagged_reasons": [
    "Uses a suspicious/free top-level domain",
    "Contains 2 phishing keyword(s)",
    "Not using HTTPS (insecure connection)"
  ],
  "elapsed_ms": 11.4
}
```

---

### Step 3 — Load the Chrome Extension

The extension is **pre-built** in `extension/dist/`.

1. Open Chrome → go to `chrome://extensions`
2. Toggle **Developer Mode** ON (top-right)
3. Click **Load unpacked**
4. Select the folder: `d:\AI PROJ\extension\dist`
5. Pin **PhishGuard** to your Chrome toolbar

---

## Test Sites

| URL | Expected Result |
|-----|----------------|
| `https://google.com` | 🟢 SAFE |
| `https://github.com` | 🟢 SAFE |
| `http://paypal-secure.tk/login` | 🔴 HIGH RISK |
| `http://192.168.1.1/verify?user=admin` | 🔴 HIGH RISK |
| `http://amazon-account-update.ml/signin` | 🔴 HIGH RISK |
| `http://bit.ly/some-link` | 🟡 MEDIUM |

---

## API Reference

### `POST /predict`
```
Body:    { "url": "https://example.com" }
Returns: PredictionResult JSON
```

| Field | Type | Description |
|-------|------|-------------|
| `is_phishing` | bool | True if classified as phishing |
| `phishing_prob` | float | Probability 0.0–1.0 |
| `risk_level` | string | `SAFE` / `MEDIUM` / `HIGH` |
| `flagged_reasons` | string[] | Human-readable red flags |
| `elapsed_ms` | float | Inference time in ms |

### `GET /health`
```json
{ "status": "ok", "model_loaded": true, "model_accuracy": 0.9421 }
```

### `GET /features`
```json
{ "feature_names": ["url_length", "num_dots", "uses_https", ...] }
```

---

## Features Extracted (30 total)

| Category | Features |
|----------|----------|
| **Length** | url_length, hostname_length, path_length, query_length |
| **Characters** | num_dots, hyphens, slashes, @, ?, =, %, #, digits |
| **Structure** | uses_https, has_ip_address, has_at_in_url, double_slash_redirect, prefix_suffix |
| **Domain** | num_subdomains, domain_length, domain_entropy, suspicious_tld |
| **Keywords** | has_phishing_keyword, phishing_keyword_count |
| **Misc** | url_entropy, has_port, is_shortened_url |

---

## Rebuild Extension After Code Changes

```powershell
cd "d:\AI PROJ\extension"
npm run build
```

Then in Chrome: `chrome://extensions` → click the **refresh** button on PhishGuard.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| ML Model | Python 3, Scikit-learn (Random Forest), Pandas, NumPy |
| API Server | Flask 3, Flask-CORS, joblib |
| Extension UI | React 18, TypeScript, Vite 8 |
| Styling | Tailwind CSS v3, Framer Motion |
| Icons | Lucide React |
| Browser API | Chrome Manifest V3 |
