@echo off
cd /d "%~dp0"
echo Stoppe DB, Backend und Frontend...
docker-compose down
echo Gestoppt.
timeout /t 3 >nul
