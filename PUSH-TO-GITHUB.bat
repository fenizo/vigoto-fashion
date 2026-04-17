@echo off
setlocal enabledelayedexpansion
title Vigoto — Push to GitHub
color 0A

echo.
echo  ==============================================
echo   Vigoto Fashion — GitHub Setup
echo  ==============================================
echo.

:: ── Check git ──────────────────────────────────────────────────────────────
git --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [ERROR] Git is not installed.
  echo  Download from: https://git-scm.com/download/win
  pause & exit /b
)

:: ── Check gh CLI ────────────────────────────────────────────────────────────
gh --version >nul 2>&1
set HAS_GH=%ERRORLEVEL%

:: ── Go to project folder ────────────────────────────────────────────────────
cd /d "%~dp0"
echo  Working in: %CD%
echo.

:: ── Init git ────────────────────────────────────────────────────────────────
if exist ".git" (
  echo  [OK] Git already initialised.
) else (
  git init -b main
  echo  [OK] Git initialised.
)

:: ── Config (edit these if needed) ───────────────────────────────────────────
git config user.name  "Sivaonwork"
git config user.email "siva1012.muthu@gmail.com"

:: ── Stage & commit ──────────────────────────────────────────────────────────
git add .
git status --short
echo.
git commit -m "Initial commit: Vigoto Fashion full-stack e-commerce app"
echo.
echo  [OK] Initial commit created.
echo.

:: ── Create repo on GitHub ────────────────────────────────────────────────────
if %HAS_GH% equ 0 (
  echo  Creating GitHub repo using gh CLI...
  echo.

  :: Check if logged in
  gh auth status >nul 2>&1
  if %ERRORLEVEL% neq 0 (
    echo  Logging into GitHub...
    gh auth login
  )

  :: Create repo
  gh repo create vigoto-fashion --public --description "Vigoto Fashion — Full-stack e-commerce: React + TypeScript + Node.js + SQLite" --source=. --remote=origin --push

  if %ERRORLEVEL% equ 0 (
    echo.
    echo  ============================================
    echo   SUCCESS! Repo pushed to GitHub.
    echo   https://github.com/Sivaonwork/vigoto-fashion
    echo  ============================================
  ) else (
    echo  [ERROR] gh repo create failed. Try the manual steps below.
    goto MANUAL
  )
) else (
  echo  gh CLI not found. Follow manual steps:
  goto MANUAL
)

goto END

:MANUAL
echo.
echo  ── MANUAL STEPS ──────────────────────────────────────────────────
echo.
echo  1. Go to: https://github.com/new
echo  2. Repository name:  vigoto-fashion
echo  3. Set to Public, DO NOT add README/gitignore (we have our own)
echo  4. Click "Create repository"
echo  5. Run these commands in this folder:
echo.
echo     git remote add origin https://github.com/Sivaonwork/vigoto-fashion.git
echo     git push -u origin main
echo.
echo  ─────────────────────────────────────────────────────────────────
echo.

:END
echo.
pause
