const rateLimit = require('express-rate-limit');
const config = require('../config/config');

/**
 * Global Rate Limiter
 * Applied globally to all routes to prevent DDoS and API scraping.
 */
const globalLimiter = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // default 15 minutes
  max: config.security.rateLimitMaxRequests, // default 100 requests per IP per window
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again after 15 minutes.',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Note: For scaled production deployments behind a reverse proxy (like Nginx, Cloudflare, AWS ALB),
  // you MUST trust the proxy in your Express app settings (`app.set('trust proxy', 1)`) 
  // otherwise all rate limits will target the load balancer's IP address.
});

/**
 * Strict Rate Limiter for Authentication (Login / Register)
 * Specifically targeting brute-force password guessing and registration spam.
 */
const authLimiter = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // default 15 minutes
  max: config.security.loginRateLimitMaxRequests, // default 5 attempts per IP per window
  message: {
    success: false,
    error: 'Too many login or registration attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Scaling strategy note:
  // In a clustered environment (e.g., PM2, Kubernetes, AWS ECS) with multiple instances,
  // the default MemoryStore will not sync across instances. To make this production-ready,
  // we recommend using the RedisStore wrapper:
  //
  // const RedisStore = require('rate-limit-redis');
  // const { createClient } = require('redis');
  // ...
  // store: new RedisStore({
  //   sendCommand: (...args) => redisClient.send_command(...args),
  // }),
});

module.exports = {
  globalLimiter,
  authLimiter,
};
