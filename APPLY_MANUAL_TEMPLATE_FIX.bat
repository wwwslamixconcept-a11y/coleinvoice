@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0APPLY_MANUAL_TEMPLATE_FIX.ps1"
if errorlevel 1 (
  echo.
  echo FIX NOT APPLIED. Read the error above.
  pause
  exit /b 1
)
echo.
pause
