const { body, query, param } = require('express-validator');

const VALID_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 3, max: 255 }).withMessage('Title must be 3–255 characters')
    .escape(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description max 2000 characters')
    .escape(),

  body('status')
    .optional()
    .isIn(VALID_STATUSES).withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),

  body('priority')
    .optional()
    .isIn(VALID_PRIORITIES).withMessage(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}`),

  body('due_date')
    .optional()
    .isISO8601().withMessage('Due date must be a valid ISO 8601 date (YYYY-MM-DD)')
    .toDate(),
];

const updateTaskValidator = [
  param('id').isUUID().withMessage('Task ID must be a valid UUID'),

  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 }).withMessage('Title must be 3–255 characters')
    .escape(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description max 2000 characters')
    .escape(),

  body('status')
    .optional()
    .isIn(VALID_STATUSES).withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),

  body('priority')
    .optional()
    .isIn(VALID_PRIORITIES).withMessage(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}`),

  body('due_date')
    .optional({ nullable: true })
    .isISO8601().withMessage('Due date must be a valid ISO 8601 date')
    .toDate(),
];

const listTasksValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1–100').toInt(),
  query('status').optional().isIn(VALID_STATUSES).withMessage('Invalid status filter'),
  query('priority').optional().isIn(VALID_PRIORITIES).withMessage('Invalid priority filter'),
  query('search').optional().trim().isLength({ max: 100 }).withMessage('Search max 100 chars'),
];

module.exports = { createTaskValidator, updateTaskValidator, listTasksValidator };
