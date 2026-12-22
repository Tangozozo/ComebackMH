@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js 20+ est requis pour lancer ComebackMH.
  echo Telechargez-le sur : https://nodejs.org/
  pause
  exit /b 1
)

if not exist "site\index.html" (
  echo [INFO] Dossier site/ incomplet ou absent. Consultez README.md pour la reconstruction locale.
  pause
  exit /b 1
)

echo Demarrage de ComebackMH sur http://localhost:2013/home ...
start "" "http://localhost:2013/home"
node server.mjs
pause
