const { query } = require('../config/database');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');

/**
 * @swagger
 * /api/v1/tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: Get paginated list of tasks (own tasks for users, all for admins)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, in_progress, completed, cancelled] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [low, medium, high] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of tasks with pagination metadata }
 */
const getTasks = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const { status, priority, search } = req.query;
    const isAdmin = req.user.role === 'admin';

    const conditions = [];
    const values = [];
    let paramIdx = 1;

    if (!isAdmin) {
      conditions.push(`t.user_id = $${paramIdx++}`);
      values.push(req.user.id);
    }
    if (status) {
      conditions.push(`t.status = $${paramIdx++}`);
      values.push(status);
    }
    if (priority) {
      conditions.push(`t.priority = $${paramIdx++}`);
      values.push(priority);
    }
    if (search) {
      conditions.push(`(t.title ILIKE $${paramIdx} OR t.description ILIKE $${paramIdx})`);
      values.push(`%${search}%`);
      paramIdx++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) FROM tasks t ${whereClause}
    `;
    const dataQuery = `
      SELECT t.*, u.name AS user_name, u.email AS user_email
      FROM tasks t
      LEFT JOIN users u ON t.user_id = u.id
      ${whereClause}
      ORDER BY t.created_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;

    const [countResult, dataResult] = await Promise.all([
      query(countQuery, values),
      query(dataQuery, [...values, limit, offset]),
    ]);

    const total = parseInt(countResult.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit);

    return ApiResponse.ok(res, 'Tasks fetched successfully', dataResult.rows, {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get a single task by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Task object }
 *       403: { description: Access denied }
 *       404: { description: Task not found }
 */
const getTaskById = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT t.*, u.name AS user_name FROM tasks t
       LEFT JOIN users u ON t.user_id = u.id
       WHERE t.id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return ApiResponse.notFound(res, 'Task not found');
    }

    const task = result.rows[0];

    // Non-admins can only see their own tasks
    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return ApiResponse.forbidden(res, 'You do not have permission to view this task');
    }

    return ApiResponse.ok(res, 'Task fetched successfully', task);
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/tasks:
 *   post:
 *     tags: [Tasks]
 *     summary: Create a new task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title:       { type: string }
 *               description: { type: string }
 *               status:      { type: string, enum: [pending, in_progress, completed, cancelled] }
 *               priority:    { type: string, enum: [low, medium, high] }
 *               due_date:    { type: string, format: date }
 *     responses:
 *       201: { description: Task created }
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, status = 'pending', priority = 'medium', due_date } = req.body;

    const result = await query(
      `INSERT INTO tasks (title, description, status, priority, due_date, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [title, description || null, status, priority, due_date || null, req.user.id]
    );

    logger.info(`Task created by ${req.user.email}: "${title}"`);
    return ApiResponse.created(res, 'Task created successfully', result.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/tasks/{id}:
 *   put:
 *     tags: [Tasks]
 *     summary: Update a task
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
 *               title:       { type: string }
 *               description: { type: string }
 *               status:      { type: string }
 *               priority:    { type: string }
 *               due_date:    { type: string, format: date }
 *     responses:
 *       200: { description: Task updated }
 *       403: { description: Access denied }
 *       404: { description: Task not found }
 */
const updateTask = async (req, res, next) => {
  try {
    const existing = await query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    if (!existing.rows.length) {
      return ApiResponse.notFound(res, 'Task not found');
    }

    const task = existing.rows[0];
    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return ApiResponse.forbidden(res, 'You cannot modify this task');
    }

    const { title, description, status, priority, due_date } = req.body;

    const updated = await query(
      `UPDATE tasks
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           status = COALESCE($3, status),
           priority = COALESCE($4, priority),
           due_date = COALESCE($5, due_date)
       WHERE id = $6
       RETURNING *`,
      [title, description, status, priority, due_date, req.params.id]
    );

    return ApiResponse.ok(res, 'Task updated successfully', updated.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /api/v1/tasks/{id}:
 *   delete:
 *     tags: [Tasks]
 *     summary: Delete a task
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Task deleted }
 *       403: { description: Access denied }
 *       404: { description: Task not found }
 */
const deleteTask = async (req, res, next) => {
  try {
    const existing = await query('SELECT user_id FROM tasks WHERE id = $1', [req.params.id]);
    if (!existing.rows.length) {
      return ApiResponse.notFound(res, 'Task not found');
    }

    if (req.user.role !== 'admin' && existing.rows[0].user_id !== req.user.id) {
      return ApiResponse.forbidden(res, 'You cannot delete this task');
    }

    await query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    return ApiResponse.ok(res, 'Task deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTaskById, createTask, updateTask, deleteTask };
