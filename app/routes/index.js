const express = require('express');
const router = express.Router();
const homeController = require('../controllers/homeController');

/**
 * Root Route
 * Maps GET / to the homepage controller index method.
 */
router.get('/', homeController.index);

module.exports = router;
