const User = require('../models/User');
const jwt = require('jsonwebtoken');
const config = require('../config/config');

// Helper to sign JWTs
const signToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
exports.register = async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email is already registered',
      });
    }

    // Create and save new user (pre-save hook hashes password)
    const user = await User.create({
      name,
      email,
      password,
    });

    // Generate token
    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & get token (Login)
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Find user and explicitly select password and locking fields
    const user = await User.findOne({ email }).select('+password loginAttempts lockUntil');

    // Generic error response to prevent user enumeration
    const invalidCredentialsResponse = () => {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    };

    if (!user) {
      return invalidCredentialsResponse();
    }

    // Check if the account is currently locked
    if (user.isLocked()) {
      const remainingMs = user.lockUntil - Date.now();
      const remainingMinutes = Math.ceil(remainingMs / 60000);
      
      return res.status(423).json({
        success: false,
        error: `Account is temporarily locked due to 5 failed login attempts. Please try again in ${remainingMinutes} minutes.`,
      });
    }

    // Compare input password with database hash
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      // Increment login attempts count
      user.loginAttempts += 1;

      // Lock account if attempts reach the threshold of 5
      if (user.loginAttempts >= 5) {
        user.lockUntil = Date.now() + 30 * 60 * 1000; // 30 minutes lock window
        console.warn(`Account locked: ${email} for 30 minutes due to 5 failed login attempts.`);
      }

      await user.save();
      return invalidCredentialsResponse();
    }

    // Reset login attempts on successful login
    if (user.loginAttempts > 0 || user.lockUntil) {
      user.loginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();
    }

    // Generate session JWT
    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
exports.getProfile = async (req, res, next) => {
  try {
    // Find the user by ID from the decoded JWT payload
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get total count of registered users
 * @route   GET /api/auth/count
 * @access  Public (for demo purposes)
 */
exports.getUserCount = async (req, res, next) => {
  try {
    const count = await User.countDocuments();
    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    next(error);
  }
};
