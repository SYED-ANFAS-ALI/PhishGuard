@echo off
echo ============================================
echo  PhishGuard ML - Setup and Training
echo ============================================
echo.
cd /d "%~dp0"

echo [1/3] Installing Python dependencies...
pip install -r requirements.txt

echo.
echo [2/3] Downloading dataset...
python download_dataset.py

echo.
echo [3/3] Training model...
python train_model.py

echo.
echo Done! Model saved to ml/model/phishing_model.pkl
pause
