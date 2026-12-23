@echo off
rem Double-click to see the site on this computer. Close this window to stop.
cd /d "%~dp0"
title Portfolio preview - close this window to stop
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start "" http://localhost:8080/"
python tools\preview.py 8080 || npx --yes serve -l 8080
