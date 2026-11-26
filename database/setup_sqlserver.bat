@echo off
setlocal
title MUCARDI Viet Nam - Khoi tao SQL Server MucardiDB

set "DB_DIR=%~dp0"
set "SQL_SERVER=localhost"

echo ============================================================
echo   MUCARDI VIET NAM - KHOI TAO CSDL SQL SERVER (MucardiDB)
echo ============================================================
echo.

where sqlcmd >nul 2>nul
if errorlevel 1 goto :no_sqlcmd

echo [1/2] Dang chay 01_schema.sql tren %SQL_SERVER% (Windows Auth)...
sqlcmd -S %SQL_SERVER% -E -i "%DB_DIR%01_schema.sql"
if errorlevel 1 goto :sql_failed

echo [2/2] Dang nap du lieu mau 02_seed_data.sql...
sqlcmd -S %SQL_SERVER% -E -i "%DB_DIR%02_seed_data.sql"
if errorlevel 1 goto :sql_failed

echo.
echo [OK] Da khoi tao thanh cong 18 bang va du lieu mau cho MucardiDB!
echo Tiep theo: Cap nhat DB_PASSWORD trong backend\.env va chay:
echo   cd d:\banxe\backend ^&^& npm run seed:passwords
pause
exit /b 0

:no_sqlcmd
echo [LOI] Khong tim thay sqlcmd. Hay chay 2 file .sql truc tiep trong SSMS.
pause
exit /b 1

:sql_failed
echo.
echo [LOI] Khong ket noi duoc SQL Server voi Windows Auth.
echo Neu ban dung SQL Auth (sa), hay chay:
echo   sqlcmd -S localhost -U sa -P YOUR_PASSWORD -i "%DB_DIR%01_schema.sql"
echo   sqlcmd -S localhost -U sa -P YOUR_PASSWORD -i "%DB_DIR%02_seed_data.sql"
pause
exit /b 1
