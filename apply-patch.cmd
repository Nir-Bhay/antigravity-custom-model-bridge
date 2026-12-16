@echo off
setlocal
cd /d "%~dp0"
echo.
echo [1/4] Closing Antigravity and language_server...
taskkill /F /IM Antigravity.exe /T >nul 2>&1
taskkill /F /IM language_server.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul
echo [2/4] Checking Node.js...
where node >nul 2>&1
if errorlevel 1 goto :nonode
echo [3/4] Installing patch into app.asar...
node scripts\deploy-when-closed.mjs --timeout 2
if errorlevel 1 goto :failed
echo [4/4] Reopening Antigravity...
start "" "%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe"
echo Done! You can close this window.
pause
exit /b 0
:nonode
echo ERROR: node.exe not found on PATH.
pause
exit /b 1
:failed
echo ERROR: Patch failed. Read the message above.
pause
exit /b 1
