const express = require('express');
const router = express.Router();
const registerController = require('../controllers/registerController');

/**
 * Registration Routes
 * 
 * Mounted at "/register" context within server.js
 */

// GET /register - Renders registration form page
router.get('/', registerController.showRegister);

// POST /register - Processes validation, password hashing, and user creation
router.post('/', registerController.handleRegister);

module.exports = router;
