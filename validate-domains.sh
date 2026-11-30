#!/bin/bash

# ANSI color codes for better readability
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Domain Configuration Validator ===${NC}"
echo -e "${YELLOW}This script will check if your domain configuration is correct${NC}"

# Check if domains resolve to the server IP
SERVER_IP=$(curl -s ifconfig.me)
echo -e "${BLUE}Your server IP is: ${SERVER_IP}${NC}"

# Function to check if a domain resolves to the server IP
check_domain() {
  local domain=$1
  echo -e "${YELLOW}Checking ${domain}...${NC}"
  
  # Get the IP address that the domain resolves to
  local domain_ip=$(dig +short ${domain} | tail -n1)
  
  if [ -z "$domain_ip" ]; then
    echo -e "${RED}❌ ${domain} does not resolve to any IP address${NC}"
    echo -e "${YELLOW}  Please check your DNS configuration and make sure an A record exists for ${domain}${NC}"
    return 1
  fi
  
  if [ "$domain_ip" == "$SERVER_IP" ]; then
    echo -e "${GREEN}✓ ${domain} correctly resolves to your server IP${NC}"
    return 0
  else
    echo -e "${RED}❌ ${domain} resolves to ${domain_ip}, but your server IP is ${SERVER_IP}${NC}"
    echo -e "${YELLOW}  Please update your DNS configuration to point ${domain} to ${SERVER_IP}${NC}"
    return 1
  fi
}

# Check main domain
check_domain "example.com"
MAIN_DOMAIN_OK=$?

# Check www domain
check_domain "www.example.com"
WWW_DOMAIN_OK=$?

# Check Nginx configuration
echo -e "\n${BLUE}Checking Nginx configuration...${NC}"
if [ -f "./nginx/conf/app.conf" ]; then
  echo -e "${GREEN}✓ Nginx configuration file found${NC}"
  
  # Check if domains are correctly configured in Nginx
  grep -q "server_name example.com" ./nginx/conf/app.conf
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Main domain is correctly configured in Nginx${NC}"
  else
    echo -e "${RED}❌ Main domain is not correctly configured in Nginx${NC}"
    echo -e "${YELLOW}  Please check nginx/conf/app.conf and ensure 'server_name example.com' is set${NC}"
  fi
  
  grep -q "location /api/" ./nginx/conf/app.conf
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ API path is correctly configured in Nginx${NC}"
  else
    echo -e "${RED}❌ API path is not correctly configured in Nginx${NC}"
    echo -e "${YELLOW}  Please check nginx/conf/app.conf and ensure 'location /api/' is set${NC}"
  fi
else
  echo -e "${RED}❌ Nginx configuration file not found${NC}"
  echo -e "${YELLOW}  Please make sure nginx/conf/app.conf exists${NC}"
fi

# Check Docker Compose configuration
echo -e "\n${BLUE}Checking Docker Compose configuration...${NC}"
if [ -f "./docker-compose.yml" ]; then
  echo -e "${GREEN}✓ Docker Compose file found${NC}"
  
  # Check if domains are correctly configured in Docker Compose
  grep -q "NEXT_PUBLIC_BACKENDURL=https://example.com/api" ./docker-compose.yml
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Frontend is correctly configured to use the API path${NC}"
  else
    echo -e "${RED}❌ Frontend is not correctly configured to use the API path${NC}"
    echo -e "${YELLOW}  Please check docker-compose.yml and ensure NEXT_PUBLIC_BACKENDURL is set to https://example.com/api${NC}"
  fi
  
  grep -q "FRONTEND_URL=https://example.com" ./docker-compose.yml
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backend is correctly configured to use the main domain${NC}"
  else
    echo -e "${RED}❌ Backend is not correctly configured to use the main domain${NC}"
    echo -e "${YELLOW}  Please check docker-compose.yml and ensure FRONTEND_URL is set to https://example.com${NC}"
  fi
  
  grep -q "BACKEND_URL=https://example.com/api" ./docker-compose.yml
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backend URL is correctly configured${NC}"
  else
    echo -e "${RED}❌ Backend URL is not correctly configured${NC}"
    echo -e "${YELLOW}  Please check docker-compose.yml and ensure BACKEND_URL is set to https://example.com/api${NC}"
  fi
else
  echo -e "${RED}❌ Docker Compose file not found${NC}"
  echo -e "${YELLOW}  Please make sure docker-compose.yml exists${NC}"
fi

# Summary
echo -e "\n${BLUE}=== Configuration Summary ===${NC}"
if [ $MAIN_DOMAIN_OK -eq 0 ] && [ $WWW_DOMAIN_OK -eq 0 ]; then
  echo -e "${GREEN}✓ Domain configuration looks good${NC}"
  echo -e "${YELLOW}You can proceed with the deployment${NC}"
else
  echo -e "${RED}❌ There are issues with your domain configuration${NC}"
  echo -e "${YELLOW}Please fix the issues above before proceeding with the deployment${NC}"
fi