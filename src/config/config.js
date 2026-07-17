const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoose: {
    url: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecom_auth_db',
    options: {
      // Modern mongoose connection options
      // Note: useNewUrlParser and useUnifiedTopology are enabled by default in Mongoose 6+ 
      // but we configure connection pooling explicitly for scalability.
      maxPoolSize: 100, // Important for scaling under heavy traffic: allows up to 100 concurrent DB sockets
      minPoolSize: 10,  // Keep at least 10 connections active to prevent connection establishment latency
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      serverSelectionTimeoutMS: 5000, // Timeout database connection attempt after 5 seconds
    },
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  security: {
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000, // 15 mins
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    loginRateLimitMaxRequests: parseInt(process.env.LOGIN_RATE_LIMIT_MAX_REQUESTS, 10) || 5,
  }
};

// Fail fast validation
if (!config.jwt.secret) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in the environment variables.');
  process.exit(1);
}

module.exports = config;
