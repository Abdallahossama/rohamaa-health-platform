FROM node:18-alpine

WORKDIR /app

# Install build dependencies for bcrypt
RUN apk add --no-cache make gcc g++ python3

# Copy package files first (for better caching)
COPY package*.json ./

# Install dependencies with legacy peer deps, but skip the postinstall script
RUN npm install --legacy-peer-deps --ignore-scripts

# Rebuild bcrypt specifically for this environment
RUN npm rebuild bcrypt --build-from-source

# Create uploads directory
RUN mkdir -p uploads && chmod 777 uploads

# Copy the rest of the code
COPY . .

# Expose the port
EXPOSE 3001

# Start the app in development mode
CMD ["npm", "run", "dev"]