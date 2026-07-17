const express = require('express');
const router = express.Router();

const { register, login, getProfile, getUserCount } = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validationMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { protect } = require('../middleware/authMiddleware');

// Public route: Register with input validation and rate limiting
router.post('/register', authLimiter, validateRegister, register);

// Public route: Login with input validation and rate limiting (brute-force protection)
router.post('/login', authLimiter, validateLogin, login);

// Private route: Get profile, protected by JWT verification
router.get('/profile', protect, getProfile);

// Public route: Get count of all registered users (for demo/health stats)
router.get('/count', getUserCount);

module.exports = router;
