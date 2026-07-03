const express = require('express');
const router = express.Router();
const loginController = require('../controllers/loginController');

/**
 * Login Routes
 * 
 * Mounted at "/login" context within server.js
 */

// GET /login - Displays the secure sign-in panel
router.get('/', loginController.showLogin);

// POST /login - Processes credential validation, authentication and session binding
router.post('/', loginController.handleLogin);

module.exports = router;
