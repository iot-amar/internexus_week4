const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const path = require('path');
const config = require('./config/config');
const authRoutes = require('./routes/authRoutes');
const { globalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust Proxy - MUST be enabled when operating behind reverse proxies (Nginx, ALB, Cloudflare)
// to ensure express-rate-limit correctly captures the client's actual IP address rather than the proxy's IP.
app.set('trust proxy', 1);

// --- 1. Security Middlewares ---
// Secure HTTP headers to protect against XSS, clickjacking, etc.
app.use(helmet({
  contentSecurityPolicy: false, // Disabled to allow client-side scripts and external fonts/styles in local demo
}));

// Enable Cross-Origin Resource Sharing (CORS) with standard parameters
app.use(cors({
  origin: '*', // Customize this to specific domains in production
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// --- 2. Body Parsers with Size Limits (Prevents Body Parser DoS Attacks) ---
app.use(express.json({ limit: '10kb' })); // Max payload size 10kb
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// --- 3. Request Logging ---
if (config.env !== 'production') {
  app.use(morgan('dev'));
}

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, '../public')));

// --- 4. Rate Limiting ---
// Apply global rate limiting to all requests to protect resource consumption
app.use('/api', globalLimiter);

// --- 5. Liveness/Health Check Endpoint ---
// Critical for orchestration tools (Kubernetes, AWS ECS) and load balancer target health checks.
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date(),
    uptime: process.uptime(),
  });
});

// --- 6. API Routes ---
app.use('/api/auth', authRoutes);

// --- 7. 404 Handler ---
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
});

// --- 8. Centralized Error Handler ---
app.use(errorHandler);

module.exports = app;
