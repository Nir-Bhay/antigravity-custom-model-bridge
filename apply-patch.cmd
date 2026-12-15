@echo off
REM Double-click to close Antigravity, apply the pending addon build, and reopen it.
cd /d "%~dp0"
echo Closing Antigravity...
taskkill /F /IM Antigravity.exe /T >nul 2>&1
taskkill /F /IM language_server.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul
node scripts\deploy-when-closed.mjs --timeout 2
if %ERRORLEVEL% EQU 0 (
  echo.
  echo Reopening Antigravity...
  start "" "%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe"
)
echo.
pause
