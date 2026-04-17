@echo off
echo Starting Vigoto API Server...
cd /d "%~dp0server"
npm run dev
pause
