@echo off
chcp 65001 >nul
echo.
echo привет, сейчас установлю все зависимости, подожди минутку...
echo.

echo ставлю пакеты для бэкенда...
cd backend
call npm install
if errorlevel 1 (
    echo что-то пошло не так с бэкендом :(
    pause
    exit /b 1
)
cd ..

echo.
echo теперь фронтенд...
cd frontend
call npm install
if errorlevel 1 (
    echo фронтенд не установился :(
    pause
    exit /b 1
)
cd ..

echo.
echo готово! теперь можешь запускать start.bat
echo.
pause
