/**
 * Utility class for standardized API responses
 */
class ApiResponse {
  /**
   * Send a success response
   * @param {object} res - Express response object
   * @param {number} statusCode - HTTP status code
   * @param {string} message - Success message
   * @param {any} data - Response data
   * @param {object} meta - Pagination / extra metadata
   */
  static success(res, statusCode = 200, message = 'Success', data = null, meta = null) {
    const response = { success: true, message };
    if (data !== null) response.data = data;
    if (meta !== null) response.meta = meta;
    return res.status(statusCode).json(response);
  }

  /**
   * Send an error response
   */
  static error(res, statusCode = 500, message = 'Internal Server Error', errors = null) {
    const response = { success: false, message };
    if (errors) response.errors = errors;
    return res.status(statusCode).json(response);
  }

  /** 200 OK */
  static ok(res, message, data, meta) {
    return ApiResponse.success(res, 200, message, data, meta);
  }

  /** 201 Created */
  static created(res, message, data) {
    return ApiResponse.success(res, 201, message, data);
  }

  /** 400 Bad Request */
  static badRequest(res, message = 'Bad Request', errors = null) {
    return ApiResponse.error(res, 400, message, errors);
  }

  /** 401 Unauthorized */
  static unauthorized(res, message = 'Unauthorized') {
    return ApiResponse.error(res, 401, message);
  }

  /** 403 Forbidden */
  static forbidden(res, message = 'Forbidden — insufficient permissions') {
    return ApiResponse.error(res, 403, message);
  }

  /** 404 Not Found */
  static notFound(res, message = 'Resource not found') {
    return ApiResponse.error(res, 404, message);
  }

  /** 409 Conflict */
  static conflict(res, message = 'Resource already exists') {
    return ApiResponse.error(res, 409, message);
  }

  /** 422 Validation Error */
  static validationError(res, errors) {
    return ApiResponse.error(res, 422, 'Validation failed', errors);
  }

  /** 429 Too Many Requests */
  static tooManyRequests(res, message = 'Too many requests, please try again later') {
    return ApiResponse.error(res, 429, message);
  }
}

module.exports = ApiResponse;
