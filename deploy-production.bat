@echo off
echo =============================================
echo Rohamaa Production Deployment
echo =============================================

echo.
echo Please enter your Docker Hub username:
set /p DOCKER_USERNAME=

echo.
echo Building production images...
echo.

echo Building backend image...
docker build -t %DOCKER_USERNAME%/rohamaa-backend:latest -f backend/Dockerfile.production backend

echo.
echo Building frontend image...
docker build -t %DOCKER_USERNAME%/rohamaa-frontend:latest -f frontend/Dockerfile.production frontend --build-arg NEXT_PUBLIC_BACKEND_API=https://your-domain.com/api

echo.
echo Do you want to push these images to Docker Hub? (y/n)
set /p PUSH_CHOICE=

if /i "%PUSH_CHOICE%"=="y" (
    echo.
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
echo.
echo Next steps:
echo 1. Copy docker-compose.production.yml to your server
echo 2. Copy your environment variables to your server
echo 3. On the server, run: docker-compose -f docker-compose.production.yml up -d
echo =============================================