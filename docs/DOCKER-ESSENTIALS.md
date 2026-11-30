# Essential Docker Files for Rohamaa Project

This document explains the essential Docker files needed for the Rohamaa project. All other Docker-related files can be safely removed.

## Essential Files

### For Local Development

1. **docker-compose.local.yml**

   - Contains the configuration for your local development environment
   - Defines services for frontend and backend
   - Mounts volumes for hot reloading

2. **run-local-docker.bat**

   - Script to start your local development environment
   - Builds and starts containers
   - Creates admin user

3. **restart-service.bat**
   - Utility to restart services during development

### For Production

1. **docker-compose.production.yml**

   - Production configuration with Nginx and SSL
   - Optimized for deployment

2. **deploy-production.bat**
   - Script to build production images
   - Handles pushing to Docker Hub
   - Prepares for deployment

### Essential Dockerfiles

1. **backend/Dockerfile**

   - Development Dockerfile for the backend

2. **frontend/Dockerfile**

   - Development Dockerfile for the frontend

3. **backend/Dockerfile.production**

   - Production Dockerfile for the backend

4. **frontend/Dockerfile.production**
   - Production Dockerfile for the frontend

## Files That Can Be Removed

All other Docker-related files can be safely removed, including:

- Debug and test scripts
- Fix scripts
- Rebuild scripts
- Docker troubleshooting guides
- Test and validation scripts
- Upload fix scripts
- Debug logs

## How to Clean Up

Run the `cleanup-docker-files.bat` script to remove unnecessary files.
