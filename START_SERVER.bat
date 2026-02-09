@echo off
echo ================================
echo WoW AH Tracker Server
echo ================================
echo.
echo Starting server at http://localhost:8126
echo Press Ctrl+C to stop the server
echo.
echo Opening browser in 3 seconds...
echo.
timeout /t 3 /nobreak >nul
start http://localhost:8126
python -m http.server 8126
pause
