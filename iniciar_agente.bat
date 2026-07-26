@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta disponible.
  pause
  exit /b 1
)
node.exe src\index.js
echo.
echo El agente se detuvo.
pause
