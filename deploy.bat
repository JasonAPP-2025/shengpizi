@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
echo [1/2] Run unit tests...
node test\filter.test.mjs
if errorlevel 1 (
  echo Tests failed.
  if not defined DEPLOY_NO_PAUSE pause
  exit /b 1
)
echo [2/2] Deploy shengpizi PWA to GitHub Pages...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\IPad主屏幕应用-方程求解\doc\deploy-github-pages.ps1" -ProjectDir "%~dp0." -RepoName "shengpizi" -SkipTests
if errorlevel 1 (
  echo Deploy failed.
  if not defined DEPLOY_NO_PAUSE pause
  exit /b 1
)
echo Done: https://jasonapp-2025.github.io/shengpizi/
if not defined DEPLOY_NO_PAUSE pause
exit /b 0
