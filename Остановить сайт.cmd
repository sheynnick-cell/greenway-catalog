@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop-site.ps1"
timeout /t 2 >nul
