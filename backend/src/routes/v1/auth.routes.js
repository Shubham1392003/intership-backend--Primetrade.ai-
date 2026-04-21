const express = require('express');
const router = express.Router();
const { register, login, refresh, logout, getMe } = require('../../controllers/authController');
const { registerValidator, loginValidator, refreshValidator } = require('../../validators/authValidator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User authentication endpoints
 */

// Public routes
router.post('/register', registerValidator, validate, register);
router.post('/login',    loginValidator,    validate, login);
router.post('/refresh',  refreshValidator,  validate, refresh);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/me',      authenticate, getMe);

module.exports = router;
