const logger = require('../utils/logger');
const ApiResponse = require('../utils/ApiResponse');

/**
 * Global error-handling middleware
 * Must be the last middleware registered in app.js
 */
const errorHandler = (err, req, res, next) => {
  logger.error(`[${req.method}] ${req.path} — ${err.message}`, {
    stack: err.stack,
    body: req.body,
  });

  // Postgres duplicate key
  if (err.code === '23505') {
    const field = err.detail?.match(/\(([^)]+)\)/)?.[1] || 'field';
    return ApiResponse.conflict(res, `A record with this ${field} already exists`);
  }

  // Postgres foreign-key violation
  if (err.code === '23503') {
    return ApiResponse.badRequest(res, 'Referenced resource not found');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return ApiResponse.unauthorized(res, 'Invalid token');
  }
  if (err.name === 'TokenExpiredError') {
    return ApiResponse.unauthorized(res, 'Token expired');
  }

  // Operational / known errors
  if (err.isOperational) {
    return ApiResponse.error(res, err.statusCode || 400, err.message);
  }

  // Unhandled / programming errors — don't leak internals
  return ApiResponse.error(res, 500, 'An unexpected error occurred');
};

/**
 * 404 handler — attach after all routes
 */
const notFoundHandler = (req, res) => {
  return ApiResponse.notFound(res, `Route ${req.method} ${req.originalUrl} not found`);
};

module.exports = { errorHandler, notFoundHandler };
