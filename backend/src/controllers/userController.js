const { query } = require('../config/database');
const ApiResponse = require('../utils/ApiResponse');
const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');

/**
 * @swagger
 * /api/v1/users:
 *   get:
 *     tags: [Users (Admin)]
 *     summary: List all users — Admin only
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [user, admin] }
 *     responses:
 *       200: { description: Paginated user list }
 *       403: { description: Admin only }
 */
const getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { role } = req.query;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (role) {
      conditions.push(`role = $${idx++}`);
      values.push(role);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await query(`SELECT COUNT(*) FROM users ${where}`, values);
    const dataRes = await query(
      `SELECT id, name, email, role, is_active, created_at FROM users
       ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    );

    const total = parseInt(countRes.rows[0].count);
    return ApiResponse.ok(res, 'Users fetched', dataRes.rows, {
      total, page, limit, totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/users/{id}:
 *   get:
 *     tags: [Users (Admin)]
 *     summary: Get a user by ID — Admin only
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: User object }
 *       404: { description: User not found }
 */
const getUserById = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (!result.rows.length) return ApiResponse.notFound(res, 'User not found');
    return ApiResponse.ok(res, 'User fetched', result.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/users/{id}:
 *   patch:
 *     tags: [Users (Admin)]
 *     summary: Update a user's role or active status — Admin only
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role:      { type: string, enum: [user, admin] }
 *               is_active: { type: boolean }
 *     responses:
 *       200: { description: User updated }
 */
const updateUser = async (req, res, next) => {
  try {
    const { role, is_active } = req.body;

    const existing = await query('SELECT id FROM users WHERE id = $1', [req.params.id]);
    if (!existing.rows.length) return ApiResponse.notFound(res, 'User not found');

    // Prevent self-demotion
    if (req.params.id === req.user.id && role && role !== 'admin') {
      return ApiResponse.badRequest(res, 'You cannot change your own role');
    }

    const result = await query(
      `UPDATE users
       SET role = COALESCE($1, role), is_active = COALESCE($2, is_active)
       WHERE id = $3
       RETURNING id, name, email, role, is_active, created_at`,
      [role || null, is_active !== undefined ? is_active : null, req.params.id]
    );

    logger.info(`Admin ${req.user.email} updated user ${req.params.id}`);
    return ApiResponse.ok(res, 'User updated', result.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/users/{id}:
 *   delete:
 *     tags: [Users (Admin)]
 *     summary: Delete a user — Admin only
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: User deleted }
 */
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return ApiResponse.badRequest(res, 'You cannot delete your own account');
    }
    const result = await query('DELETE FROM users WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return ApiResponse.notFound(res, 'User not found');
    logger.info(`Admin ${req.user.email} deleted user ${req.params.id}`);
    return ApiResponse.ok(res, 'User deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
