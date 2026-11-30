#!/bin/bash

# Script for deploying Rohamaa to production
# Usage: ./deploy-production.sh <server-ip> <docker-username>

if [ $# -lt 2 ]; then
    echo "Usage: $0 <server-ip> <docker-username>"
    echo "Example: $0 123.456.789.012 myusername"
    exit 1
fi

SERVER_IP=$1
DOCKER_USERNAME=$2

echo "====================================================="
echo "Deploying Rohamaa to production server at $SERVER_IP"
echo "====================================================="

echo
echo "Creating deployment package..."

# Create a temporary directory for deployment files
mkdir -p ./deploy-temp
cp docker-compose.production.yml ./deploy-temp/docker-compose.yml
cp -r nginx ./deploy-temp/
cp setup-ssl.sh ./deploy-temp/
cp validate-domains.sh ./deploy-temp/
cp backup.sh ./deploy-temp/

# Create .env template for production
cat > ./deploy-temp/.env.template << EOL
# Production Environment Variables
BACKEND_URL=https://example.com/api
FRONTEND_URL=https://example.com
NODE_ENV=production

# MongoDB Connection String
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/rohamaa

# JWT Configuration
JWT_SECRET="your-secret-here"
REFRESH_TOKEN_SECRET="your-refresh-token-secret-here"

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Admin User Seeding Configuration
ADMIN_PERSON_ID=admin001
ADMIN_NAME=Production Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=SecureAdminPassword123!
EOL

# Create a deployment script
cat > ./deploy-temp/deploy.sh << EOL
#!/bin/bash

# Setup script for Rohamaa production server

echo "====================================================="
echo "Rohamaa Production Server Setup"
echo "====================================================="

# Create credentials directory
mkdir -p ./credentials

# Create .env file
if [ ! -f ./.env ]; then
    echo "Creating .env file from template..."
    cp .env.template .env
    echo "IMPORTANT: Edit .env file with your actual credentials!"
    echo "Run: nano .env"
fi

# Set DOCKER_USERNAME
export DOCKER_USERNAME=$DOCKER_USERNAME

# Pull Docker images
echo "Pulling Docker images..."
docker-compose pull

# Start containers
echo "Starting containers..."
docker-compose up -d

echo
echo "Deployment complete!"
echo "====================================================="
echo
echo "Next steps:"
echo "1. Edit .env file with your actual credentials: nano .env"
echo "2. Run SSL setup: ./setup-ssl.sh"
echo "3. Create admin user: docker-compose exec backend npm run seed:admin"
echo "====================================================="
EOL

# Make script executable
chmod +x ./deploy-temp/deploy.sh
chmod +x ./deploy-temp/setup-ssl.sh
chmod +x ./deploy-temp/validate-domains.sh
chmod +x ./deploy-temp/backup.sh

# Create archive
tar -czvf rohamaa-deploy.tar.gz -C ./deploy-temp .

echo
echo "Uploading deployment package to server..."
scp rohamaa-deploy.tar.gz root@$SERVER_IP:/var/www/

echo
echo "Setting up production server..."
ssh root@$SERVER_IP << EOF
    # Create directory structure
    mkdir -p /var/www/rohamaa
    
    # Extract deployment package
    tar -xzvf /var/www/rohamaa-deploy.tar.gz -C /var/www/rohamaa
    
    # Make scripts executable
    chmod +x /var/www/rohamaa/*.sh
    
    echo "Deployment files extracted to /var/www/rohamaa"
    echo "Connect to your server and complete the setup:"
    echo "cd /var/www/rohamaa"
    echo "./deploy.sh"
EOF

# Clean up
rm -rf ./deploy-temp
rm rohamaa-deploy.tar.gz

echo
echo "====================================================="
echo "Deployment package uploaded to server!"
echo
echo "To complete setup, SSH into your server and run:"
echo "cd /var/www/rohamaa"
echo "./deploy.sh"
echo "====================================================="