# Domain Configuration Guide for Rohamaa

## How the Domain Routing Works

In our Docker setup, we use Nginx as a reverse proxy to route traffic based on URL paths:

1. **Main website** (`https://example.com/`):

   - Handled by Nginx, which proxies requests to the frontend container
   - The frontend is not directly exposed to the internet

2. **API endpoint** (`https://example.com/api/`):

   - Handled by Nginx, which proxies requests to the backend container
   - Requests with path beginning with `/api/` are sent to the backend
   - The backend is not directly exposed to the internet

3. **WebSocket endpoint** (`https://example.com/socket.io/`):
   - Handled by Nginx, which proxies WebSocket connections to the backend container
   - Used for real-time communication

## DNS Configuration Required

For this setup to work, you need to configure DNS settings at your domain registrar or DNS provider:

1. Create an A record for `example.com` pointing to your VPS IP address
2. Create an A record for `www.example.com` pointing to the same VPS IP address

Example:

```
example.com.     A     YOUR_VPS_IP_ADDRESS
www.example.com.  A     YOUR_VPS_IP_ADDRESS
```

## Nginx Configuration

The Nginx configuration in `nginx/conf/app.conf` handles the routing based on the URL path:

- When a request comes to `https://example.com/api/...`, Nginx forwards it to `backend:3001`
- When a request comes to `https://example.com/socket.io/...`, Nginx forwards it to `backend:3001` with WebSocket support
- All other requests to `https://example.com/...` are forwarded to `frontend:3000`

## Testing the Setup

After deployment, you can test if the routing is working correctly:

```bash
# Test the frontend
curl -I https://example.com

# Test the backend API
curl -I https://example.com/api/health
```

If everything is set up correctly, both should return a 200 OK response.
