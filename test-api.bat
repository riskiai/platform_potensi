@echo off
title POTENSI API Smoke Test
cd /d "%~dp0potensi_backend"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$login = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/login' -Method Post -ContentType 'application/json' -Body '{\"email\":\"owner@potensi.test\",\"password\":\"password\"}'; " ^
  "Write-Host 'Login Owner Berhasil:' $login.data.user.name -ForegroundColor Green; " ^
  "$tenants = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/tenants' -Headers @{ Authorization = ('Bearer ' + $login.data.token); Accept = 'application/json' }; " ^
  "Write-Host 'Jumlah Tenant Terdaftar:' $tenants.data.tenants.Count -ForegroundColor Cyan"

pause