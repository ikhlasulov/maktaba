@echo off

setlocal
cd /d "%~dp0"

set "PORT=8765"
if not "%~1"=="" set "PORT=%~1"

if not exist "maktaba.db" (
    echo [ERROR] maktaba.db was not found:
    echo         %~dp0maktaba.db
    echo Run build_db.py first to create the database.
    pause
    exit /b 1
)

set "PY="
python -c "import sys; sys.exit(0 if sys.version_info[0] == 3 else 1)" >nul 2>nul
if not errorlevel 1 set "PY=python"
if not defined PY (
    py -3 -c "import sys" >nul 2>nul
    if not errorlevel 1 set "PY=py -3"
)
if not defined PY (
    echo [ERROR] Python 3 was not found in PATH.
    echo Enable "Add Python to PATH" during installation.
    pause
    exit /b 1
)

echo.
echo   Maktaba - local Islamic library
echo   Server:   http://127.0.0.1:%PORT%/
echo   Database: %~dp0maktaba.db
echo.
echo   The server runs in a separate minimized window.
echo   Close that window or press Ctrl+C there to stop.
echo.

start "Maktaba server" /min cmd /k %PY% app.py --db "maktaba.db" --port %PORT%
timeout /t 3 /nobreak >nul

start "" iexplore.exe "http://127.0.0.1:%PORT%/"
if errorlevel 1 start "" "http://127.0.0.1:%PORT%/"

exit /b 0
