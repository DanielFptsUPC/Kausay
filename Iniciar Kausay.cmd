@echo off
cd /d "%~dp0"
if not exist "frontend\node_modules" (
  echo Instalando la pagina. Solo la primera vez, puede tardar unos minutos.
  call npm run setup
)
echo Backend: http://127.0.0.1:4321  Pagina: http://localhost:4200
start "Kausay backend" cmd /k "cd /d %~dp0backend && node server.mjs --db"
call npm run dev
pause
