@echo off
chcp 65001 >nul
python -X utf8 -B "%~dp0play_local.py"
if errorlevel 1 pause
