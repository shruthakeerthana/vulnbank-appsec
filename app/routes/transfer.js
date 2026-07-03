const express = require('express');
const router = express.Router();
const transferController = require('../controllers/transferController');

/**
 * Transfer Routes
 * 
 * Mounted at "/transfer" context within server.js
 */

// GET /transfer - Displays the money transfer panel
router.get('/', transferController.showTransfer);

// POST /transfer - Validates inputs and executes atomic database updates
router.post('/', transferController.handleTransfer);

module.exports = router;
