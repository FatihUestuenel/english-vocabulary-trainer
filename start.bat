@echo off
setlocal
cd /d "%~dp0"
title OKR App starten

echo [1/3] Pruefe Docker...
docker info >nul 2>&1
if errorlevel 1 (
    echo Docker laeuft nicht, starte Docker Desktop...
    if exist "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe" (
        start "" "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
    ) else (
        start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    )
    :waitdocker
    timeout /t 5 /nobreak >nul
    docker info >nul 2>&1
    if errorlevel 1 goto waitdocker
)

echo [2/3] Starte DB, Backend und Frontend (Docker)...
docker-compose up -d --build
if errorlevel 1 (
    echo Start fehlgeschlagen.
    pause
    exit /b 1
)

echo [3/3] Warte auf http://localhost:4200 ...
powershell -NoProfile -Command "while(-not (Test-NetConnection localhost -Port 4200 -InformationLevel Quiet)){Start-Sleep 2}"
start "" http://localhost:4200
echo Fertig. Zum Beenden stop.bat doppelklicken.
timeout /t 5 >nul
