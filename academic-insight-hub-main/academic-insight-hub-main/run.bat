@echo off
echo Starting Academic Insight Hub...
echo.

echo Starting Backend Server...
start cmd /k "cd backend && ..\venv\Scripts\activate && python app.py"

timeout /t 3 /nobreak > nul

echo Starting Frontend Server...
start cmd /k "cd frontend && npm run dev"

echo.
echo Both servers are starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:8081 (or next available port)
echo.
echo Press any key to exit...
pause > nul