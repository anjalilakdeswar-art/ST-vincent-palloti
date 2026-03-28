@echo off
echo =========================================
echo  Starting YojnaAI Application
echo =========================================
echo.
echo [1/2] Starting Backend Server (port 3001)...
start "YojnaAI Backend" cmd /k "cd /d "d:\ST vincent palloti\YojnaAI\server" && set PATH=C:\Program Files\nodejs;%PATH% && node index.js"

timeout /t 3 /nobreak > nul

echo [2/2] Starting Frontend Dev Server (port 3000)...
start "YojnaAI Frontend" cmd /k "cd /d "d:\ST vincent palloti\YojnaAI\client" && set PATH=C:\Program Files\nodejs;%PATH% && node_modules\.bin\vite --port 3000"

echo.
echo =========================================
echo  YojnaAI is starting up!
echo  Backend:  http://localhost:3001
echo  Frontend: http://localhost:3000
echo =========================================
echo.
echo IMPORTANT: Add your OpenAI API key to:
echo   d:\ST vincent palloti\YojnaAI\.env
echo.
pause
