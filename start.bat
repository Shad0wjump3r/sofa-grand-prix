@echo off
cd /d "%~dp0"
if exist "dist\Sofa Grand Prix-win32-x64\Sofa Grand Prix.exe" (
  start "" "dist\Sofa Grand Prix-win32-x64\Sofa Grand Prix.exe"
  exit /b
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install it from https://nodejs.org and start this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Setting up for the first start...
  call npm install
)
call npm start
