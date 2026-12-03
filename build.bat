@echo off
chcp 65001 >nul
echo ============================================
echo   Сборка AstraChat.exe (обучение + сборка)
echo ============================================
echo.

where py >nul 2>nul
if %errorlevel% neq 0 (
    echo [ОШИБКА] Python не найден. Установите его с https://www.python.org/downloads/
    echo При установке обязательно отметьте галочку "Add Python to PATH"!
    pause
    exit /b 1
)

echo [1/4] Установка numpy...
py -3 -m pip install --quiet numpy
if %errorlevel% neq 0 (
    echo [ОШИБКА] Не удалось установить numpy. Проверьте интернет.
    pause
    exit /b 1
)

echo [2/4] Установка PyTorch (CPU-версия, ~200 МБ, скачивается один раз)...
py -3 -m pip install --quiet torch --index-url https://download.pytorch.org/whl/cpu
if %errorlevel% neq 0 (
    echo [ОШИБКА] Не удалось установить PyTorch. Проверьте интернет.
    pause
    exit /b 1
)

echo [3/4] Обучение модели Астра (~5-10 минут, набор уроков выводится ниже)...
py -3 astra.py
if %errorlevel% neq 0 (
    echo [ОШИБКА] Обучение не удалось.
    pause
    exit /b 1
)

echo [4/4] Сборка единого exe-файла...
py -3 -m pip install --quiet pyinstaller
py -3 -m PyInstaller --onefile --name AstraChat --noconfirm ^
    --add-data "astra_weights.npz;." ^
    --add-data "vocab.txt;." ^
    --add-data "corpus.txt;." ^
    astra_app.py
if %errorlevel% neq 0 (
    echo [ОШИБКА] Сборка не удалась.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   ГОТОВО! Файл: dist\AstraChat.exe
echo   Он полностью автономный - можно передавать кому угодно.
echo ============================================
pause
