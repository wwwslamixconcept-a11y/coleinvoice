@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0APPLY_FIX.ps1"
if errorlevel 1 (
  echo.
  echo The automatic source update could not be completed. Your original files were left unchanged.
) else (
  echo.
  echo Done. Review the changed files in GitHub Desktop.
)
pause
