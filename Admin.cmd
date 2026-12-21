@echo off
cd /d "%~dp0"
if exist ".runtime\node.exe" (
  ".runtime\node.exe" admin-key.cjs
) else (
  node admin-key.cjs
)
pause
