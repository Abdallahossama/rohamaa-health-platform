const dotenv = require("dotenv");
dotenv.config(); // Load environment variables first

const express = require("express");
const mongoose = require("mongoose");
import router from "./routes/router";
// Validate required environment variables at startup. Importing this module
// throws (fails fast) if a required secret such as JWT_SECRET / REFRESH_TOKEN_SECRET
// — or MONGO_URI in production — is missing, instead of silently running insecure.
import { MONGO_URI } from "./config/env";
const cors = require("cors");
const { createServer } = require("node:http");
const { Server } = require("socket.io");

// Security imports
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const xss = require("xss-clean");
const mongoSanitize = require("express-mongo-sanitize");
const hpp = require("hpp");
const morgan = require("morgan");

// Add cookie-parser import
const cookieParser = require("cookie-parser");

const app = express();
const port = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === "production";
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: isProduction
      ? (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || "")
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean)
      : "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  },
});

// Set timezone
process.env.TZ = "UTC";

// Trust first proxy if behind a proxy ( Nginx)
app.set("trust proxy", 1);

// 1. Set security HTTP headers
app.use(helmet());

// 2. Rate limiting - Limit requests from same IP
// In development we disable this to avoid blocking local testing
if (isProduction) {
  const limiter = rateLimit({
    max: 100, // 100 requests per window
    windowMs: 15 * 60 * 1000, // 15 minute window
    message:
      "Too many requests from this IP, please try again after 15 minutes",
    standardHeaders: true, // Return rate limit info in RateLimit-* headers
    legacyHeaders: false, // Disable X-RateLimit-* headers
  });
  app.use("/api", limiter); // Apply to all API routes in production only
}

// 3. Configure CORS more securely
const allowedOrigins = isProduction
  ? [process.env.FRONTEND_URL]
  : ["http://localhost:3000", "http://localhost:3001"];

app.use(
  cors({
    origin: function (origin: any, callback: any) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-API-Key"],
    credentials: true,
    maxAge: 86400, // Cache preflight requests for 24 hours
  })
);

// 4. Data sanitization against NoSQL query injection
// This removes any keys that start with '$' or contain '.'
app.use(mongoSanitize({
  replaceWith: '_', // Replace prohibited characters with underscore
}));

// 5. Data sanitization against XSS
app.use(xss());

// 6. Prevent parameter pollution
app.use(hpp());

// Body parsers - after security middleware but before routes
app.use(express.json({ 
  limit: "30mb",
  // Strict JSON parsing - reject invalid JSON
  strict: true,
}));
app.use(express.urlencoded({ extended: true, limit: "30mb" }));

// Add cookie-parser middleware after security middleware
app.use(cookieParser());

// 7. Request logging with Morgan
if (isProduction) {
  // Use more compact logging in production
  app.use(morgan("combined"));
} else {
  // Use more verbose logging in development
  app.use(morgan("dev"));
}

// 8. Add security headers
app.use((req: any, res: any, next: any) => {
  // Force HTTPS in production
  if (isProduction && !req.secure) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }

  // Set other security headers
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "same-origin");

  next();
});

// Add routes
app.use("/api", router);

// Add error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
  console.error("Error:", err);

  // Don't expose detailed errors in production
  const message = isProduction
    ? "Internal server error"
    : err.message || "Internal server error";

  res.status(err.statusCode || 500).json({
    success: false,
    message,
    stack: isProduction ? undefined : err.stack,
  });
});

// 11. Improve MongoDB connection security
const mongoOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  autoIndex: false, // Don't build indexes in production
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};

import { checkForAdminUsers } from "./utils/adminCheck";
import CleanupService from "./services/CleanupService";

mongoose
  .connect(MONGO_URI, mongoOptions)
  .then(() => {
    console.log("Connected to MongoDB");
    // Check for admin users after successful database connection
    return checkForAdminUsers();
  })
  .then(() => {
    // Start the cleanup job for soft-deleted campaigns
    CleanupService.startCleanupJob();
    // Continue with server startup regardless of admin check result
  })
  .catch((error: any) => {
    console.error("Error connecting to MongoDB:", error);
  });

server.listen(port, () => {
  console.log("===============================");
  console.log(
    `🚀 Server running in ${isProduction ? "PRODUCTION" : "DEVELOPMENT"} mode`
  );
  console.log(`🔐 Security measures enabled`);
  if (isProduction) {
    console.log(`📡 API available at ${process.env.BACKEND_URL}`);
  } else {
    console.log(
      `📡 API available at http${
        isProduction ? "s" : ""
      }://localhost:${port}/api`
    );
  }
  console.log("===============================");
});

// Add socket connection handling
io.on("connection", (socket: any) => {
  // Handle joining campaign rooms
  socket.on("join-campaign", (campaignId: string) => {
    socket.join(campaignId.toString());
  });

  // Handle leaving campaign rooms
  socket.on("leave-campaign", (campaignId: string) => {
    socket.leave(campaignId.toString());
  });
});

export default app;
export { io };
