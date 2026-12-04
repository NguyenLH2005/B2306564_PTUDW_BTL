@echo off
title Khoi dong He thong Quan ly Muon Sach
echo Dang khoi dong Backend, Frontend User va Frontend Manage...

start "Backend API (Port 3000)" cmd /k "cd /d %~dp0backend && npm run dev"
start "Frontend User (Port 3001)" cmd /k "cd /d %~dp0frontend_user && npm run dev"
start "Frontend Manage (Port 3002)" cmd /k "cd /d %~dp0frontend_manage && npm run dev"

timeout /t 4 /nobreak >nul
start http://localhost:3001
start http://localhost:3002