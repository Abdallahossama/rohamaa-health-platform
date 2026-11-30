FROM node:18-alpine

WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

# Install dependencies with legacy peer deps
RUN npm install --legacy-peer-deps

# Copy the rest of the code
COPY . .

# Expose the port
EXPOSE 3000

# Start the app in development mode
CMD ["npm", "run", "dev"]