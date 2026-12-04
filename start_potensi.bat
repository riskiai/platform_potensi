@echo off
title Platform POTENSI - Dev Server Launcher
color 0A

set "PATH=C:\PHP\8.5;C:\Program Files\nodejs;%APPDATA%\npm;%PATH%"

echo [1/2] Menjalankan Backend Laravel (http://127.0.0.1:8000)...
start "POTENSI Backend (Laravel)" cmd /k "cd /d "%~dp0potensi_backend" && php artisan serve --host=127.0.0.1 --port=8000"

timeout /t 2 /nobreak >nul

echo [2/2] Menjalankan Frontend React (http://localhost:5173)...
start "POTENSI Frontend (Vite)" cmd /k "cd /d "%~dp0potensi_frontend" && npm run dev"

echo.
echo Selesai. Jangan tutup dua jendela server yang terbuka.
pause