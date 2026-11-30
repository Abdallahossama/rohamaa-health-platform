# Rohamaa Deployment Checklist

## Pre-Deployment

- [ ] Review code and commit all changes
- [ ] Test application locally
- [ ] Update version numbers if applicable
- [ ] Make sure MongoDB Atlas cluster is ready
- [ ] Add VPS IP to MongoDB Atlas IP whitelist
- [ ] Have domain names ready and DNS configured

## Server Setup

- [ ] Connect to VPS via SSH
- [ ] Run `server-setup.sh` script
- [ ] Create project directory structure
- [ ] Upload project files
- [ ] Configure environment variables in `.env`
- [ ] Configure domain names in Nginx config

## SSL Setup

- [ ] Run `setup-ssl.sh` script
- [ ] Verify certificates were obtained successfully
- [ ] Check Nginx is serving over HTTPS

## Application Deployment

- [ ] Run `setup-frontend-env.sh` script
- [ ] Start application with `docker-compose up -d`
- [ ] Check all containers are running with `docker-compose ps`
- [ ] Create admin user with `docker-compose exec backend npm run seed:admin`

## Post-Deployment Verification

- [ ] Verify frontend is accessible at `https://yourdomain.com`
- [ ] Verify backend is accessible at `https://api.yourdomain.com`
- [ ] Test login with admin credentials
- [ ] Test all main application features
- [ ] Set up automated backups
- [ ] Configure monitoring (optional)

## Security Checks

- [ ] Confirm firewall is enabled
- [ ] Ensure all passwords are strong
- [ ] Check there are no unnecessary open ports
- [ ] Remove any temporary files or credentials

## Maintenance Plan

- [ ] Document deployment procedure
- [ ] Create backup strategy
- [ ] Plan for future updates
- [ ] Set up monitoring alerts (optional)
