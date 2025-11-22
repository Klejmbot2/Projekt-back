@echo off
cd /d "%~dp0"
echo ========================================
echo   Uruchamianie TODO API Backend (Python)
echo ========================================
echo.

REM Sprawdzenie czy Python jest zainstalowany
python --version >nul 2>&1
if errorlevel 1 (
    echo BLAD: Python nie jest zainstalowany!
    echo.
    echo Zainstaluj Python z: https://www.python.org/downloads/
    echo Lub zainstaluj Node.js i uzyj: start.bat
    pause
    exit /b 1
)

echo Sprawdzanie zaleznosci Python...
pip show flask >nul 2>&1
if errorlevel 1 (
    echo Instalowanie zaleznosci...
    pip install -r requirements.txt
    echo.
)

echo Uruchamianie serwera API na http://localhost:3000
echo Nacisnij Ctrl+C aby zatrzymac serwer
echo.
python server.py

