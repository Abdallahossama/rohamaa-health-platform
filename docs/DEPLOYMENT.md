# Rohamaa Deployment Guide

This guide explains how to deploy the Rohamaa application on a Hostinger VPS using Docker.

## Prerequisites

- A Hostinger VPS with SSH access
- A domain name pointing to your VPS
- MongoDB Atlas account with a cluster set up

## Deployment Steps

### 1. Initial Server Setup

Connect to your Hostinger VPS via SSH:

```bash
ssh root@your-server-ip
```

Upload the `server-setup.sh` script to your server and run it:

```bash
chmod +x server-setup.sh
./server-setup.sh
```

This will:

- Update your system
- Install Docker and Docker Compose
- Set up a basic firewall
- Create the necessary directory structure

### 2. Upload Project Files

From your local machine, upload your project files to the VPS:

```bash
# Create archives of your code
tar -czvf frontend.tar.gz ./frontend
tar -czvf backend.tar.gz ./backend

# Upload files to VPS
scp docker-compose.yml frontend.tar.gz backend.tar.gz nginx/conf/app.conf .env.docker root@your-server-ip:/var/www/rohamaa/

# On the VPS, extract the archives
cd /var/www/rohamaa
tar -xzvf frontend.tar.gz
tar -xzvf backend.tar.gz
cp .env.docker .env
```

### 3. Configure Domain Names and Environment Variables

1. Edit the Nginx configuration:

```bash
nano /var/www/rohamaa/nginx/conf/app.conf
```

Replace all instances of `yourdomain.com` with `example.com` and `api.yourdomain.com` with `api.example.com`.

2. Edit the environment variables:

```bash
nano /var/www/rohamaa/.env
```

Update with your actual values for MongoDB connection, JWT secrets, etc.

### 4. Obtain SSL Certificates

Use Let's Encrypt to obtain SSL certificates:

```bash
# Create temporary config
cp nginx/conf/app.conf.template nginx/conf/app.conf

# Start Nginx
docker-compose up -d nginx

# Get certificates
docker-compose run --rm certbot certonly --webroot -w /var/www/certbot \
  --email your-email@example.com \
  -d example.com -d www.example.com \
  --agree-tos --force-renewal

# Restore original config
cp nginx/conf/app.conf.bak nginx/conf/app.conf
docker-compose restart nginx
```

### 5. Start the Application

```bash
docker-compose up -d
```

### 6. Initialize Admin User

Run the admin seeder to create your first admin user:

```bash
docker-compose exec backend npm run seed:admin
```

## Maintenance

### Viewing Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Updating the Application

When you have new code to deploy:

```bash
# Pull new code changes (if using git)
git pull

# Or upload new files manually
# ...

# Rebuild and restart containers
docker-compose down
docker-compose build
docker-compose up -d
```

### Database Backups

The included backup script automatically backs up your MongoDB database:

```bash
chmod +x backup.sh
./backup.sh
```

To set up daily automated backups, add a cron job:

```bash
crontab -e
```

Add:

```
0 2 * * * /var/www/rohamaa/backup.sh > /var/log/mongodb-backup.log 2>&1
```

## Troubleshooting

### SSL Certificate Issues

If SSL certificates don't work:

```bash
# Check certificate status
docker-compose exec certbot certbot certificates

# Force renewal
docker-compose exec certbot certbot renew --force-renewal
```

### Connection Issues

If the frontend can't connect to the backend:

1. Check that the `NEXT_PUBLIC_BACKENDURL` is correctly set in the frontend
2. Verify CORS settings in the backend
3. Check Nginx logs: `docker-compose logs nginx`

### MongoDB Connection Issues

If the backend can't connect to MongoDB Atlas:

1. Verify the MongoDB URI in `.env`
2. Check that your server's IP is whitelisted in MongoDB Atlas
3. Check backend logs: `docker-compose logs backend`
