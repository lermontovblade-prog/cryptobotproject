@echo off
chcp 65001 >nul
echo.
echo Запускаю ботов для демки...
echo Они создадут тестовый аукцион и начнут торговаться между собой.
echo.
echo Смотри на http://localhost:3000
echo.

cd load-test
call npm install >nul 2>&1
npm run bots

pause
