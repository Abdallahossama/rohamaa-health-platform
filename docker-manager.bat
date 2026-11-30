@echo off
echo =============================================
echo Rohamaa Docker Management
echo =============================================

:menu
echo.
echo Please select an option:
echo 1. Start Local Development Environment
echo 2. Restart Services
echo 3. Build for Production
echo 4. Clean Up Docker Files
echo 5. Exit
echo.
set /p CHOICE=Enter your choice (1-5): 

if "%CHOICE%"=="1" goto start_dev
if "%CHOICE%"=="2" goto restart_services
if "%CHOICE%"=="3" goto build_production
if "%CHOICE%"=="4" goto cleanup
if "%CHOICE%"=="5" goto end
goto menu

:start_dev
echo.
echo Starting local development environment...
echo.
docker-compose -f docker-compose.local.yml up --build -d
echo.
echo Waiting for services to start...
timeout /t 10 > nul
echo.
echo Creating admin user...
docker-compose -f docker-compose.local.yml exec backend npm run seed:admin
echo.
echo Development environment started!
echo - Frontend: http://localhost:3000
echo - Backend: http://localhost:3001/api
goto menu

:restart_services
echo.
echo Which service do you want to restart?
echo 1. Backend
echo 2. Frontend
echo 3. Both
echo.
set /p SERVICE_CHOICE=Enter your choice (1-3): 

if "%SERVICE_CHOICE%"=="1" (
    echo Restarting backend...
    docker-compose -f docker-compose.local.yml restart backend
    echo Backend restarted!
) else if "%SERVICE_CHOICE%"=="2" (
    echo Restarting frontend...
    docker-compose -f docker-compose.local.yml restart frontend
    echo Frontend restarted!
) else if "%SERVICE_CHOICE%"=="3" (
    echo Restarting all services...
    docker-compose -f docker-compose.local.yml restart
    echo All services restarted!
)
goto menu

:build_production
echo.
echo Please enter your Docker Hub username:
set /p DOCKER_USERNAME=

echo.
echo Building production images...
echo.

echo Building backend image...
docker build -t %DOCKER_USERNAME%/rohamaa-backend:latest -f backend/Dockerfile.production backend --build-arg ENCRYPTION_KEY=YWFhYmJiY2NjZGRkZWVlZmZmMDAwMDEyMzQ1Njc4OTA= --build-arg HMAC_KEY=KpT3UClAS3gLXytqSb2ittjPhiAXeC6hb2hb3Nvr8rw=

echo.
echo Building frontend image...
docker build -t %DOCKER_USERNAME%/rohamaa-frontend:latest -f frontend/Dockerfile.production frontend --build-arg NEXT_PUBLIC_BACKEND_API=https://example.com/api --build-arg NEXT_PUBLIC_FRONTEND_URL=https://example.com --build-arg NEXT_PUBLIC_BACKEND=https://example.com
echo.
echo Do you want to push these images to Docker Hub? (y/n)
set /p PUSH_CHOICE=

if /i "%PUSH_CHOICE%"=="y" (
    echo Logging in to Docker Hub...
    docker login
    
    echo.
    echo Pushing images to Docker Hub...
    docker push %DOCKER_USERNAME%/rohamaa-backend:latest
    docker push %DOCKER_USERNAME%/rohamaa-frontend:latest
    
    echo.
    echo Images pushed successfully!
)

echo.
echo Production deployment preparation complete!
goto menu

:cleanup
echo.
echo Removing unnecessary Docker files...
echo.
call cleanup-docker-files.bat
goto menu

:end
echo.
echo Thank you for using Rohamaa Docker Management!
echo =============================================
exit /b