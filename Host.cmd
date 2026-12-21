@echo off
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node server.cjs
) else if exist ".runtime\node.exe" (
  ".runtime\node.exe" server.cjs
) else (
  echo Install Node.js from nodejs.org and try again.
)
pause

