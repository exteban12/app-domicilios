@echo off
cd /d "%~dp0"
echo Liberando puerto 3100 (si esta en uso)...
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort 3100 -State Listen -ErrorAction SilentlyContinue; if ($c) { $c.OwningProcess | Sort-Object -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } ; Write-Host 'Puerto 3100 liberado.' } else { Write-Host 'Puerto 3100 libre.' }"
echo Construyendo e iniciando en modo produccion (http://localhost:3100)...
call npm run build
if errorlevel 1 exit /b %errorlevel%
npm run start