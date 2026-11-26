@echo off
setlocal
title AutoLux Viet Nam - Khoi dong he thong

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"
set "NPM_CACHE=D:\DevCache\npm"

echo ============================================================
echo   AUTOLUX VIET NAM - KHOI DONG HE THONG
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :no_node

if not exist "%BACKEND_DIR%\package.json" goto :no_backend

if not exist "%BACKEND_DIR%\.env" if exist "%BACKEND_DIR%\.env.example" (
    echo [1/3] Tao file backend\.env tu .env.example...
    copy /Y "%BACKEND_DIR%\.env.example" "%BACKEND_DIR%\.env" >nul
)

if exist "%BACKEND_DIR%\node_modules" goto :start_backend
echo [1/3] Dang cai dat thu vien Backend...
pushd "%BACKEND_DIR%"
call npm install --cache "%NPM_CACHE%"
popd

:start_backend
echo [2/3] Dang khoi dong Backend API - http://localhost:4000 ...
start "AutoLux Backend API" /D "%BACKEND_DIR%" cmd /k npm run dev

if not exist "%FRONTEND_DIR%\package.json" goto :backend_only

if exist "%FRONTEND_DIR%\node_modules" goto :start_frontend
echo [3/3] Dang cai dat thu vien Frontend...
pushd "%FRONTEND_DIR%"
call npm install --cache "%NPM_CACHE%"
popd

:start_frontend
echo [3/3] Dang khoi dong Frontend React - http://localhost:5173 ...
start "AutoLux Frontend React" /D "%FRONTEND_DIR%" cmd /k npm run dev
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"
echo.
echo [OK] He thong AutoLux da khoi dong day du:
echo      - Website Frontend : http://localhost:5173
echo      - Backend API      : http://localhost:4000/api/health
echo      - Cong Quan tri    : http://localhost:5173/admin
goto :done

:backend_only
timeout /t 3 /nobreak >nul
start "" "http://localhost:4000/api/health"
echo.
echo [OK] Backend API dang chay tai: http://localhost:4000/api/health
goto :done

:no_node
echo [LOI] Khong tim thay Node.js. Vui long cai dat Node.js v18+ truoc.
pause
exit /b 1

:no_backend
echo [LOI] Khong tim thay thu muc backend tai: %BACKEND_DIR%
pause
exit /b 1

:done
echo.
echo Luu y: Dong cua so nay khong tat server. De tat, dong 2 cua so Backend va Frontend.
pause
