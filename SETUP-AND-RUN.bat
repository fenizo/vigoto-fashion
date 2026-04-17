@echo off
title Vigoto Fashion - Setup
color 0A

echo ============================================================
echo   VIGOTO FASHION - First-Time Setup
echo ============================================================
echo.

:: Add common Node.js install paths to PATH
set "PATH=%PATH%;C:\Program Files\nodejs;C:\Program Files (x86)\nodejs;%APPDATA%\npm;%LOCALAPPDATA%\Programs\nodejs"

:: Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    color 0C
    echo ERROR: Node.js is not installed!
    echo.
    echo Please download and install Node.js from:
    echo   https://nodejs.org  (choose LTS version)
    echo.
    echo After installing Node.js, run this file again.
    echo.
    pause
    exit /b 1
)

echo Node.js found:
node --version
echo.

echo [1/2] Installing server packages...
cd /d "%~dp0server"
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install server packages.
    pause
    exit /b 1
)

echo.
echo [2/2] Installing client packages...
cd /d "%~dp0client"
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install client packages.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   Setup complete! Now building the app...
echo ============================================================
echo.

:: Build server
echo Building server...
cd /d "%~dp0server"
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Server build failed.
    pause
    exit /b 1
)

:: Build client
echo Building frontend...
cd /d "%~dp0client"
set VITE_API_URL=
call npx vite build --outDir dist
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Client build failed.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   All done! Now starting Vigoto...
echo ============================================================
echo.

:: Start the server
cd /d "%~dp0server"
start "Vigoto Server" cmd /k "node dist/index.js"

:: Wait a moment then open browser
timeout /t 3 /nobreak >nul
start "" "http://localhost:4000"

echo Vigoto is running at: http://localhost:4000
echo.
echo Login with:
echo   Admin:  admin@vigoto.com / Admin@123
echo   User:   user@test.com   / Test@123
echo.
echo Close the "Vigoto Server" window to stop.
pause
