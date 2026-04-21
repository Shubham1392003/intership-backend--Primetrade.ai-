const ApiResponse = require('../utils/ApiResponse');
const { verifyAccessToken } = require('../utils/jwt');
const { query } = require('../config/database');
const logger = require('../utils/logger');

/**
 * authenticate — Verify JWT and attach user to req.user
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.unauthorized(res, 'No authentication token provided');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // Confirm user still exists and is active
    const result = await query(
      'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
      [decoded.id]
    );

    if (!result.rows.length) {
      return ApiResponse.unauthorized(res, 'User no longer exists');
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return ApiResponse.unauthorized(res, 'Account has been deactivated');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return ApiResponse.unauthorized(res, 'Token has expired — please log in again');
    }
    if (err.name === 'JsonWebTokenError') {
      return ApiResponse.unauthorized(res, 'Invalid token');
    }
    logger.error('Auth middleware error:', err);
    return ApiResponse.error(res, 500, 'Authentication error');
  }
};

/**
 * authorize — Role-based access control factory
 * Usage: authorize('admin') or authorize('admin', 'user')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res, 'Not authenticated');
    }
    if (!roles.includes(req.user.role)) {
      return ApiResponse.forbidden(
        res,
        `Role '${req.user.role}' is not permitted to access this resource`
      );
    }
    next();
  };
};

/**
 * optionalAuth — Attach user if token present, but don't block if not
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyAccessToken(token);
      const result = await query(
        'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
        [decoded.id]
      );
      if (result.rows.length && result.rows[0].is_active) {
        req.user = result.rows[0];
      }
    }
  } catch (_) {
    // silently ignore token errors for optional auth
  }
  next();
};

module.exports = { authenticate, authorize, optionalAuth };
