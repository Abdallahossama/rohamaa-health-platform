#!/bin/bash

# Script to set up SSL certificates for Rohamaa production deployment

echo "====================================================="
echo "Rohamaa SSL Setup Script"
echo "====================================================="

# Create directories for certbot
mkdir -p ./nginx/certbot/conf
mkdir -p ./nginx/certbot/www

# Ask for email
echo
echo "Please enter an email address for SSL certificate notifications:"
read EMAIL_ADDRESS

# Ask for domain
echo
echo "Using domain: example.com"
DOMAIN="example.com"

# Create a temporary Nginx configuration for initial certificate request
cat > ./nginx/conf/app.conf << EOL
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} www.${DOMAIN};
    server_tokens off;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}
EOL

echo
echo "Starting Nginx container for certificate request..."
docker-compose -f docker-compose.production.yml up -d nginx

# Request the certificate
echo
echo "Requesting SSL certificate for ${DOMAIN}..."
docker-compose -f docker-compose.production.yml run --rm certbot certonly --webroot -w /var/www/certbot -d ${DOMAIN} -d www.${DOMAIN} --email ${EMAIL_ADDRESS} --agree-tos --no-eff-email --force-renewal

# Update Nginx configuration with SSL settings
cat > ./nginx/conf/app.conf << EOL
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} www.${DOMAIN};
    server_tokens off;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name ${DOMAIN} www.${DOMAIN};
    server_tokens off;

    ssl_certificate /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # API routes - match /api path and forward to backend
    location /api/ {
        # Proxy requests to the backend container running on port 3001
        proxy_pass http://backend:3001;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        
        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # Socket.io endpoint
    location /socket.io/ {
        proxy_pass http://backend:3001/socket.io/;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        
        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # Frontend routes - everything else goes to frontend
    location / {
        # Proxy requests to the frontend container running on port 3000
        proxy_pass http://frontend:3000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOL

# Reload Nginx
echo
echo "Reloading Nginx configuration..."
docker-compose -f docker-compose.production.yml exec nginx nginx -s reload

echo
echo "SSL setup complete! Your domain is now secured with HTTPS."
echo "====================================================="