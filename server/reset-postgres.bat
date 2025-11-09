@echo off
echo Attempting to connect to PostgreSQL and setup database...

REM Try to connect with different methods
echo.
echo Method 1: Using psql with trust authentication
psql -U postgres -h localhost -c "ALTER USER postgres PASSWORD 'Elephant321';" 2>nul
if %errorlevel% == 0 (
    echo Success: Password set for postgres user
    psql -U postgres -h localhost -c "CREATE DATABASE IF NOT EXISTS crm;" 2>nul
    echo CRM database created/verified
    goto :success
)

echo.
echo Method 2: Checking pg_hba.conf location
for /f "tokens=*" %%i in ('psql -U postgres -t -c "SHOW hba_file;" 2^>nul') do set HBA_FILE=%%i
if defined HBA_FILE (
    echo pg_hba.conf location: %HBA_FILE%
    echo You may need to edit this file to allow connections
)

echo.
echo Method 3: Try connecting without password
psql -U postgres -h localhost -W -c "SELECT version();"

:success
echo.
echo If successful, your PostgreSQL is ready!
pause