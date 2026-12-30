@echo off
title ClinicaVende - Robo WhatsApp (Porta 4546)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado. Instale em https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Instalando dependencias pela primeira vez...
  call npm install
)
echo Iniciando servidor local em http://localhost:4546 ...
echo Mantenha esta janela aberta e nao suspenda o computador.
start "" http://localhost:4546
node server.js
pause
