@echo off
setlocal
cd /d "%~dp0"
echo Applying ColeInvoice Print Studio and Photoshoot source update...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0APPLY_PRINT_PHOTOSHOOT_FIX.ps1"
if errorlevel 1 (
  echo.
  echo The patch could not be applied. Your original files were backed up if patching started.
  pause
  exit /b 1
)
echo.
echo Source update complete. You can now review and push the changed files with GitHub Desktop.
pause
