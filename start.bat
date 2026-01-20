@echo off
chcp 65001 >nul
echo.
echo запускаю аукцион...
echo.

echo поднимаю бэкенд (при первом запуске скачается MongoDB, это пару минут)
start "Backend - localhost:4000" cmd /k "cd backend && npm run standalone"

echo жду пока бэкенд стартанет...
timeout /t 10 /nobreak >nul

echo запускаю фронтенд...
start "Frontend - localhost:3000" cmd /k "cd frontend && npm run dev"

echo.
echo все работает, открываю браузер...
echo.
echo   Сайт:    http://localhost:3000
echo   API:     http://localhost:4000
echo.

timeout /t 3 /nobreak >nul
start http://localhost:3000

echo нажми любую клавишу чтобы остановить все
pause >nul

taskkill /FI "WINDOWTITLE eq Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Frontend*" /F >nul 2>&1
