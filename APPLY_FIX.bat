@echo off
setlocal
cd /d "%~dp0"

echo ColeInvoice manual-template naming fix
echo.
if not exist "src\components\InvoicePreviewBase.tsx" (
  echo ERROR: Run this from the ColeInvoice project root, or move this ZIP's files into the project root.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0APPLY_FIX.ps1"
if errorlevel 1 (
  echo.
  echo Fix was not applied. Read the error above.
  pause
  exit /b 1
)
echo.
echo Fix applied. Now run: npm run build
pause
