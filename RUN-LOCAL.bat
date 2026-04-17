@echo off
title Vigoto Fashion - Local Setup
color 0A

echo ============================================================
echo   VIGOTO FASHION - Build and Run
echo ============================================================
echo.

:: Add common Node.js paths to PATH
set "PATH=%PATH%;C:\Program Files\nodejs;C:\Program Files (x86)\nodejs;%APPDATA%\npm;%LOCALAPPDATA%\Programs\nodejs"

:: Try to find node
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    :: Try known install locations directly
    if exist "C:\Program Files\nodejs\node.exe" (
        set "PATH=%PATH%;C:\Program Files\nodejs"
    ) else if exist "C:\Program Files (x86)\nodejs\node.exe" (
        set "PATH=%PATH%;C:\Program Files (x86)\nodejs"
    ) else (
        color 0C
        echo ERROR: Node.js not found. Please install from https://nodejs.org
        pause
        exit /b 1
    )
)

echo Node.js version:
node --version
echo NPM version:
npm --version
echo.

set "ROOT=%~dp0"

echo [1/2] Building server (TypeScript)...
cd /d "%ROOT%server"
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Server build failed.
    pause
    exit /b 1
)
echo Server built OK.
echo.

echo [2/2] Building frontend...
cd /d "%ROOT%client"
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Client build failed.
    pause
    exit /b 1
)
echo Frontend built OK.
echo.

echo ============================================================
echo   Starting Vigoto server...
echo ============================================================
echo.

cd /d "%ROOT%server"
start "Vigoto Server" cmd /k "node dist/index.js"

timeout /t 3 /nobreak >nul
start "" "http://localhost:4000"

echo.
echo Vigoto is running at http://localhost:4000
echo.
echo Login credentials:
echo   Admin:  admin@vigoto.com  /  Admin@123
echo   User:   user@test.com     /  Test@123
echo.
echo Press any key to close this window (server keeps running).
pause >nul
