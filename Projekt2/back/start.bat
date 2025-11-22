@echo off
cd /d "%~dp0"
echo ========================================
echo   Uruchamianie TODO API Backend
echo ========================================
echo.

REM Sprawdzenie czy node_modules istnieje
if not exist "node_modules\" (
    echo Instalowanie zaleznosci...
    call npm install
    echo.
)

echo Uruchamianie serwera API na http://localhost:3000
echo Nacisnij Ctrl+C aby zatrzymac serwer
echo.
node server.js

