@echo off
title Vigoto Fashion
color 0A

echo ============================================================
echo   VIGOTO FASHION - Starting...
echo ============================================================
echo.

:: Check if the build exists
if not exist "%~dp0server\dist\index.js" (
    echo First-time setup needed! Run SETUP-AND-RUN.bat first.
    echo.
    pause
    exit /b 1
)

:: Start the server
cd /d "%~dp0server"
echo Starting server on http://localhost:4000 ...
echo.
start "Vigoto Server" cmd /k "node dist/index.js"

timeout /t 3 /nobreak >nul
start "" "http://localhost:4000"

echo Vigoto is running!
echo Open: http://localhost:4000
echo.
echo Login credentials:
echo   Admin panel: admin@vigoto.com  /  Admin@123
echo   Test user:   user@test.com     /  Test@123
echo.
echo Press any key to exit this window (server keeps running).
pause >nul
