@echo off
rem Double-click to run your card on this computer.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install it from https://nodejs.org then open this file again.
  pause
  exit /b 1
)
node scripts\start.mjs
pause
