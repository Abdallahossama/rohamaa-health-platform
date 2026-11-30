# Rohamaa Build & Deployment Guide

This guide provides clear instructions for building and deploying your Rohamaa application both locally and in production.

## Local Development Build

### 1. Prepare Environment

Make sure your environment files are configured for local development:

**Backend (.env):**

```
BACKEND_URL=http://localhost:3001/api
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
# ...other configuration values
```

**Frontend (.env):**

```
NEXT_PUBLIC_BACKEND_API=http://localhost:3001/api
NODE_ENV=development
```

### 2. Run Local Docker Environment

#### On Windows:

```bash
# Run the batch script
.\run-local-docker.bat
```

#### On Linux/Mac:

```bash
# Make script executable
chmod +x run-local-docker.sh

# Run the script
./run-local-docker.sh
```

### 3. What This Does

- Builds Docker images for frontend and backend
- Starts containers in development mode with hot reloading
- Mounts your code as volumes for live changes
- Creates an admin user
- Exposes:
  - Frontend: http://localhost:3000
  - Backend API: http://localhost:3001/api

### 4. Viewing Logs & Managing Containers

```bash
# View logs
docker-compose -f docker-compose.local.yml logs -f

# Stop containers
docker-compose -f docker-compose.local.yml down

# Restart specific service
docker-compose -f docker-compose.local.yml restart backend
```

## Production Deployment

### 1. Prepare Environment Files

Create production environment files (never commit these to Git):

**Production Backend (.env)**

```
BACKEND_URL=https://example.com/api
FRONTEND_URL=https://example.com
NODE_ENV=production
# ...other configuration values
```

**Production Frontend (.env)**

```
NEXT_PUBLIC_BACKEND_API=https://example.com/api
NODE_ENV=production
```

### 2. Build and Push Images (Option 1: Local Build & Push)

```bash
# Login to Docker registry (if using Docker Hub, GitHub, etc.)
docker login

# Build frontend image
docker build -t yourusername/rohamaa-frontend:latest ./frontend

# Build backend image
docker build -t yourusername/rohamaa-backend:latest ./backend

# Push images to registry
docker push yourusername/rohamaa-frontend:latest
docker push yourusername/rohamaa-backend:latest
```

### 3. Deploy to Production (VPS)

#### 3.1 First-time Setup on VPS

```bash
# SSH into your VPS
ssh root@your-server-ip

# Install Docker & Docker Compose if needed
apt-get update
apt-get install -y docker.io docker-compose

# Create project directory
mkdir -p /var/www/rohamaa
cd /var/www/rohamaa

# Copy docker-compose.yml and nginx config files to VPS
# (You can use SCP or create them directly on the server)
```

#### 3.2 Create Environment Files on VPS

```bash
# Create .env file with production values
nano /var/www/rohamaa/.env
```

#### 3.3 Pull and Run Images

```bash
# Pull latest images
docker-compose pull

# Start containers
docker-compose up -d

# Create admin user
docker-compose exec backend npm run seed:admin

# Check logs
docker-compose logs -f
```

### 4. Option 2: Direct Deployment on VPS

If you prefer to build directly on the VPS:

```bash
# SSH into your VPS
ssh root@your-server-ip

# Clone repository (if using Git)
git clone https://your-repository-url.git /var/www/rohamaa
cd /var/www/rohamaa

# Create production env files
# (Create .env files with production values)

# Build and start containers
docker-compose build
docker-compose up -d

# Create admin user
docker-compose exec backend npm run seed:admin
```

### 5. SSL Certificate Setup

```bash
# On your VPS
cd /var/www/rohamaa

# Run SSL setup script
./setup-ssl.sh

# Follow prompts to enter your email
```

### 6. Verification Steps

1. Check that all containers are running:

   ```bash
   docker-compose ps
   ```

2. Verify Nginx is properly routing traffic:

   ```bash
   curl -I https://example.com
   curl -I https://example.com/api/health
   ```

3. Check for any errors in logs:
   ```bash
   docker-compose logs -f
   ```

### 7. Production Updates

When you need to update your production deployment:

```bash
# Pull latest code changes (if using Git)
cd /var/www/rohamaa
git pull

# Rebuild and restart containers
docker-compose build
docker-compose up -d

# Or if using registry:
docker-compose pull
docker-compose up -d
```

## Troubleshooting

### Common Local Development Issues

1. **MongoDB Connection Error**

   - Ensure MongoDB Atlas IP whitelist includes your IP address
   - Check connection string in .env file

2. **Port Already in Use**
   - Check if another process is using ports 3000 or 3001
   - Stop other Docker containers that might be using these ports

### Common Production Issues

1. **SSL Certificate Problems**

   - Verify domain DNS is pointing to your VPS IP
   - Check Nginx configuration and certificate paths
   - Run: `docker-compose logs certbot`

2. **Backend Can't Connect to MongoDB**

   - Ensure VPS IP is whitelisted in MongoDB Atlas
   - Check if MongoDB credentials are correct

3. **Frontend Can't Connect to Backend**
   - Verify NEXT_PUBLIC_BACKEND_API is correctly set
   - Check Nginx logs for routing issues
