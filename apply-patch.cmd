@echo off
REM Double-click after closing Antigravity to apply the pending addon build.
REM The installer refuses to run while the app holds app.asar open.
cd /d "%~dp0"
node scripts\deploy-when-closed.mjs --timeout 15
echo.
pause
