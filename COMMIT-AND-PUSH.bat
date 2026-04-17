@echo off
title Vigoto — Commit and Push
color 0A
cd /d "%~dp0"

echo.
echo  =============================================
echo   Vigoto Fashion — Commit and Push to GitHub
echo  =============================================
echo.

git --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [ERROR] Git is not installed.
  pause & exit /b
)

git config user.name  "Sivaonwork"
git config user.email "siva1012.muthu@gmail.com"

git remote set-url origin https://github.com/Sivaonwork/vigoto-fashion.git 2>nul || git remote add origin https://github.com/Sivaonwork/vigoto-fashion.git

git add .
echo.
echo  Changed files:
git status --short
echo.

git commit -m "Add remote DB support, LAUNCH.vbs, and local run scripts"

echo.
echo  Pushing to GitHub...
git push -u origin main

echo.
if %ERRORLEVEL% equ 0 (
  echo  ============================================
  echo   SUCCESS! Pushed to GitHub.
  echo   https://github.com/Sivaonwork/vigoto-fashion
  echo  ============================================
) else (
  echo  [ERROR] Push failed. You may need to log in.
  echo  Run: git push -u origin main
)

echo.
pause
