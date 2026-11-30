#!/bin/bash

echo "============================================="
echo "Rohamaa Production Build and Push"
echo "============================================="

echo
echo "Please enter your Docker registry username:"
read DOCKER_USERNAME

echo
echo "Building production images..."

echo
echo "Building frontend image..."
docker build -t $DOCKER_USERNAME/rohamaa-frontend:latest -f frontend/Dockerfile.production frontend --build-arg NEXT_PUBLIC_BACKEND_API=https://example.com/api

echo
echo "Building backend image..."
docker build -t $DOCKER_USERNAME/rohamaa-backend:latest -f backend/Dockerfile.production backend

echo
echo "Do you want to push these images to Docker Hub? (y/n)"
read PUSH_IMAGES

if [ "$PUSH_IMAGES" = "y" ] || [ "$PUSH_IMAGES" = "Y" ]; then
    echo
    echo "Logging in to Docker Hub..."
    docker login
    
    echo
    echo "Pushing frontend image..."
    docker push $DOCKER_USERNAME/rohamaa-frontend:latest
    
    echo
    echo "Pushing backend image..."
    docker push $DOCKER_USERNAME/rohamaa-backend:latest
    
    echo
    echo "Images pushed successfully!"
else
    echo
    echo "Images built but not pushed."
fi

echo
echo "Build process complete!"
echo "============================================="
echo
echo "Next steps:"
echo "1. Update docker-compose.yml on your VPS to use these images:"
echo "   image: $DOCKER_USERNAME/rohamaa-frontend:latest"
echo "   image: $DOCKER_USERNAME/rohamaa-backend:latest"
echo
echo "2. On your VPS, run: docker-compose pull"
echo "3. Then run: docker-compose up -d"
echo "============================================="