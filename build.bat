@echo off
echo ==============================================
echo   AstraChat.exe builder (train + package)
echo ==============================================
echo.

where py >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Install it from https://www.python.org/downloads/
    echo Be sure to check "Add Python to PATH" during install!
    pause
    exit /b 1
)

echo [1/4] Installing numpy...
py -3 -m pip install --quiet numpy
if %errorlevel% neq 0 (
    echo [ERROR] Could not install numpy. Check your internet connection.
    pause
    exit /b 1
)

echo [2/4] Installing PyTorch (CPU version, ~200 MB, may take a while)...
py -3 -m pip install --quiet torch --index-url https://download.pytorch.org/whl/cpu
if %errorlevel% neq 0 (
    echo [ERROR] Could not install PyTorch. Check your internet connection.
    pause
    exit /b 1
)

echo [3/4] Training the Astra model (~5-10 minutes, do not close this window)...
py -3 astra.py
if %errorlevel% neq 0 (
    echo [ERROR] Training failed.
    pause
    exit /b 1
)

echo [4/4] Building AstraChat.exe...
py -3 -m pip install --quiet pyinstaller
py -3 -m PyInstaller --onefile --name AstraChat --noconfirm ^
    --add-data "astra_weights.npz;." ^
    --add-data "vocab.txt;." ^
    --add-data "corpus.txt;." ^
    astra_app.py
if %errorlevel% neq 0 (
    echo [ERROR] Build failed.
    pause
    exit /b 1
)

echo.
echo ==============================================
echo   DONE! Your file: dist\AstraChat.exe
echo   It is standalone - you can move it anywhere.
echo ==============================================
pause
