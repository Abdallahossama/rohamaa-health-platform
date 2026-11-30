# Rohamaa Development Guide

This guide provides instructions for setting up and working with the Rohamaa application in both local development and production environments.

## Local Development with Docker

### Prerequisites

- Docker Desktop installed
- Git (to clone the repository)
- Code editor (VS Code recommended)

### Quick Start

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd Rohamaa-main
   ```

2. Start the Docker containers:

   ```bash
   .\run-local-docker.bat
   ```

3. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/api
   - Admin login (created automatically):
     - Email: admin@rohamaa.com (or as configured in .env)
     - Password: StrongSecurePassword123! (or as configured in .env)

### Docker Container Structure

The application consists of two main Docker containers:

1. **Frontend Container (Next.js)**

   - Runs on port 3000
   - Hot reloading enabled for development

2. **Backend Container (Express/Node.js)**
   - Runs on port 3001
   - Connected to MongoDB Atlas
   - Hot reloading with Nodemon

### Development Workflow

1. **Making Frontend Changes**

   - Edit files in the `frontend` directory
   - Changes are automatically reflected thanks to volume mounting and hot reloading

2. **Making Backend Changes**

   - Edit files in the `backend` directory
   - Changes are automatically reflected thanks to Nodemon

3. **Viewing Logs**

   ```bash
   # View all logs
   docker-compose -f docker-compose.local.yml logs -f

   # View just frontend logs
   docker-compose -f docker-compose.local.yml logs -f frontend

   # View just backend logs
   docker-compose -f docker-compose.local.yml logs -f backend
   ```

4. **Running Commands in Containers**

   ```bash
   # Run a command in the frontend container
   docker-compose -f docker-compose.local.yml exec frontend npm run <command>

   # Run a command in the backend container
   docker-compose -f docker-compose.local.yml exec backend npm run <command>

   # Get a shell in a container
   docker-compose -f docker-compose.local.yml exec backend sh
   ```

5. **Restarting Containers**

   ```bash
   # Restart frontend
   docker-compose -f docker-compose.local.yml restart frontend

   # Restart backend
   docker-compose -f docker-compose.local.yml restart backend
   ```

6. **Stopping the Environment**
   ```bash
   docker-compose -f docker-compose.local.yml down
   ```

### Troubleshooting Common Issues

1. **Backend Can't Connect to MongoDB**

   - Check if your IP is whitelisted in MongoDB Atlas
   - Verify the connection string in `.env` file

2. **bcrypt Module Issues**

   - If you encounter bcrypt errors, run: `.\rebuild-backend.bat`

3. **Port Conflicts**

   - If ports 3000 or 3001 are in use, modify the port mappings in `docker-compose.local.yml`

4. **Hot Reload Not Working**
   - Check if volumes are properly mounted in `docker-compose.local.yml`
   - Ensure file changes are saved properly

## Production Deployment

For production deployment, follow these steps:

1. **Build Production Images**

   ```bash
   .\build-production.bat
   ```

2. **Deploy to VPS**

   ```bash
   .\deploy-production.sh <server-ip> <docker-username>
   ```

3. On your VPS, complete the setup:
   ```bash
   cd /var/www/rohamaa
   ./deploy.sh
   ./setup-ssl.sh
   ```

## Project Structure

```
Rohamaa/
├── frontend/              # Next.js frontend application
│   ├── public/            # Static assets
│   ├── src/               # Source code
│   │   ├── app/           # Next.js app directory
│   │   ├── components/    # React components
│   │   └── ...
│   ├── package.json       # Frontend dependencies
│   └── Dockerfile         # Frontend Docker configuration
│
├── backend/               # Express.js backend API
│   ├── src/               # Source code
│   │   ├── controllers/   # API controllers
│   │   ├── models/        # MongoDB models
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   └── index.ts       # Entry point
│   ├── package.json       # Backend dependencies
│   └── Dockerfile         # Backend Docker configuration
│
├── nginx/                 # Nginx configuration for production
├── docker-compose.yml     # Production Docker Compose
├── docker-compose.local.yml # Local development Docker Compose
└── various scripts        # Helper scripts for development and deployment
```

## Environment Variables

### Frontend Environment Variables

Located in `frontend/.env`:

```
NEXT_PUBLIC_BACKEND_API=http://localhost:3001/api
```

### Backend Environment Variables

Located in `backend/.env`:

```
MONGO_URI=mongodb+srv://...
JWT_SECRET=...
REFRESH_TOKEN_SECRET=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

## Additional Resources

- **Docker Documentation**: [https://docs.docker.com/](https://docs.docker.com/)
- **Next.js Documentation**: [https://nextjs.org/docs](https://nextjs.org/docs)
- **Express.js Documentation**: [https://expressjs.com/](https://expressjs.com/)
- **MongoDB Atlas Documentation**: [https://docs.atlas.mongodb.com/](https://docs.atlas.mongodb.com/)
