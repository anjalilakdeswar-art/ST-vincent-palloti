@echo off
echo ===================================================
echo   YojnaAI - Application Start
echo ===================================================
echo.

:: Automatically run embeddings if they haven't been run yet
echo Checking vector embeddings...
cd server
call npm run embed
cd ..

echo.
echo Starting Backend Server on port 3001...
start cmd /k "cd server && npm run dev"

echo Starting Frontend Server...
start cmd /k "cd client && npm run dev"

echo.
echo ===================================================
echo   YojnaAI is now booting up!
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:3001/api/health
echo ===================================================
pause
