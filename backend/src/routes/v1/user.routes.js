const express = require('express');
const router = express.Router();
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../../controllers/userController');
const { authenticate, authorize } = require('../../middleware/auth');
const { param, body } = require('express-validator');
const validate = require('../../middleware/validate');

/**
 * @swagger
 * tags:
 *   name: Users (Admin)
 *   description: Admin-only user management
 */

// All routes require auth + admin role
router.use(authenticate, authorize('admin'));

router.get('/', getAllUsers);

router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  getUserById
);

router.patch(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin'),
    body('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
  ],
  validate,
  updateUser
);

router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  deleteUser
);

module.exports = router;
