@echo off
echo ===================================================
echo   YojnaAI - First Time Setup Script
echo ===================================================

echo.
echo [1/3] Installing Server Dependencies...
cd server
call npm install
cd ..

echo.
echo [2/3] Installing Client Dependencies...
cd client
call npm install
cd ..

echo.
echo [3/3] Database Configuration Check
set ENV_FILE=server\.env
findstr "postgresql://user:password@localhost:5432/yojnaai" "%ENV_FILE%" >nul
if %errorlevel% equ 0 (
    echo.
    echo WARNING: You are using the dummy DATABASE_URL in server/.env!
    echo Please open server/.env and replace:
    echo DATABASE_URL=postgresql://user:password@localhost:5432/yojnaai
    echo With your actual PostgreSQL connection string (ex: Supabase, Neon, Render).
    echo.
    pause
    exit /b
)

echo.
echo All dependencies installed properly! 
echo You can now click start.bat to run YojnaAI.
pause
