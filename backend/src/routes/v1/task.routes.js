const express = require('express');
const router = express.Router();
const { getTasks, getTaskById, createTask, updateTask, deleteTask } = require('../../controllers/taskController');
const { createTaskValidator, updateTaskValidator, listTasksValidator } = require('../../validators/taskValidator');
const { param } = require('express-validator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Tasks
 *   description: Task management — CRUD with RBAC
 */

router.use(authenticate); // All task routes require auth

router.get(
  '/',
  listTasksValidator,
  validate,
  getTasks
);

router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid task ID')],
  validate,
  getTaskById
);

router.post('/', createTaskValidator, validate, createTask);

router.put('/:id', updateTaskValidator, validate, updateTask);

router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid task ID')],
  validate,
  deleteTask
);

module.exports = router;
