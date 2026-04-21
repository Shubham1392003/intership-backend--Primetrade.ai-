const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:  { type: string, example: John Doe }
 *               email: { type: string, format: email, example: john@example.com }
 *               password: { type: string, example: "Secret@123" }
 *     responses:
 *       201: { description: User registered successfully }
 *       409: { description: Email already in use }
 *       422: { description: Validation error }
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check duplicate email
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      return ApiResponse.conflict(res, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email, passwordHash]
    );

    const user = result.rows[0];
    const { accessToken, refreshToken } = generateTokenPair(user);

    // Store refresh token hash
    const rtHash = await bcrypt.hash(refreshToken, 10);
    await query('UPDATE users SET refresh_token = $1 WHERE id = $2', [rtHash, user.id]);

    logger.info(`New user registered: ${email}`);

    return ApiResponse.created(res, 'Registration successful', {
      user,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login and obtain JWT tokens
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login successful }
 *       401: { description: Invalid credentials }
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await query(
      'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = $1',
      [email]
    );

    if (!result.rows.length) {
      return ApiResponse.unauthorized(res, 'Invalid email or password');
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return ApiResponse.unauthorized(res, 'Your account has been deactivated');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return ApiResponse.unauthorized(res, 'Invalid email or password');
    }

    const { accessToken, refreshToken } = generateTokenPair(user);

    const rtHash = await bcrypt.hash(refreshToken, 10);
    await query('UPDATE users SET refresh_token = $1 WHERE id = $2', [rtHash, user.id]);

    const { password_hash, refresh_token, ...safeUser } = user;

    logger.info(`User logged in: ${email}`);

    return ApiResponse.ok(res, 'Login successful', {
      user: safeUser,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200: { description: New access token }
 *       401: { description: Invalid or expired refresh token }
 */
const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return ApiResponse.unauthorized(res, 'Invalid or expired refresh token');
    }

    const result = await query(
      'SELECT id, name, email, role, is_active, refresh_token FROM users WHERE id = $1',
      [decoded.id]
    );

    if (!result.rows.length) {
      return ApiResponse.unauthorized(res, 'User not found');
    }

    const user = result.rows[0];
    if (!user.refresh_token) {
      return ApiResponse.unauthorized(res, 'No refresh token on file — please login again');
    }

    const isValid = await bcrypt.compare(refreshToken, user.refresh_token);
    if (!isValid) {
      return ApiResponse.unauthorized(res, 'Refresh token mismatch — please login again');
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(user);
    const rtHash = await bcrypt.hash(newRefreshToken, 10);
    await query('UPDATE users SET refresh_token = $1 WHERE id = $2', [rtHash, user.id]);

    return ApiResponse.ok(res, 'Token refreshed', { accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout the current user
 *     responses:
 *       200: { description: Logged out successfully }
 */
const logout = async (req, res, next) => {
  try {
    await query('UPDATE users SET refresh_token = NULL WHERE id = $1', [req.user.id]);
    logger.info(`User logged out: ${req.user.email}`);
    return ApiResponse.ok(res, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current authenticated user profile
 *     responses:
 *       200: { description: User profile }
 *       401: { description: Not authenticated }
 */
const getMe = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    return ApiResponse.ok(res, 'Profile fetched', result.rows[0]);
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, logout, getMe };
