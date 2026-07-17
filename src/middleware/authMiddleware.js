const jwt = require('jsonwebtoken');
const config = require('../config/config');

/**
 * Protect middleware to authenticate requests using JWT
 */
const protect = async (req, res, next) => {
  let token;

  // Check for token in the Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extract the token (Bearer <token>)
      token = req.headers.authorization.split(' ')[1];

      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Not authorized, token format is invalid',
        });
      }

      // Verify token signature and expiration
      const decoded = jwt.verify(token, config.jwt.secret);

      // Stateless payload attachment.
      // High-volume optimization: We attach the decoded payload (id, email, role)
      // to the request object directly. This allows subsequent middlewares and controllers
      // to access the user identity without making a database query.
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
      };

      next();
    } catch (error) {
      // Forward JWT errors (JsonWebTokenError, TokenExpiredError) to centralized error handler
      res.status(401);
      next(error);
    }
  } else {
    return res.status(401).json({
      success: false,
      error: 'Not authorized, no token provided',
    });
  }
};

/**
 * Authorize middleware to restrict routes based on user roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `User role '${req.user ? req.user.role : 'guest'}' is not authorized to access this resource`,
      });
    }
    next();
  };
};

module.exports = {
  protect,
  authorize,
};
