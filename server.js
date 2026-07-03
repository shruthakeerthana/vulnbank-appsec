/**
 * VulnBank - Entry Point
 * Main server configuration file that bootstraps the Express.js application,
 * loads environment variables, configures EJS and static assets, and mounts routes.
 */

const express = require('express');
const path = require('path');
const session = require('express-session');
const morgan = require('morgan');
require('dotenv').config();

// Establish SQLite database connection at boot time
const db = require('./app/database/db');

const app = express();

// Configuration Setup
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'vulnbank_default_session_secret_key_change_me';

// Setup View Engine (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'app', 'views'));

// Global Middlewares
app.use(morgan('dev')); // Dev logger (prints incoming HTTP request stats in console)
app.use(express.json()); // Parses application/json body content
app.use(express.urlencoded({ extended: true })); // Parses application/x-www-form-urlencoded inputs

// Serve Static Assets from app/public
app.use(express.static(path.join(__dirname, 'app', 'public')));

// Configure express-session for tracking user states
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    httpOnly: true,
    secure: false, // Set to true if deploying in production over HTTPS
    sameSite: 'lax', // Mitigates CSRF risks
    maxAge: 24 * 60 * 60 * 1000 // Session valid for 24 hours
  }
}));

// Make session variables available globally in all EJS views
app.use((req, res, next) => {
  res.locals.session = req.session;
  next();
});

// Route Middlewares
const routes = require('./app/routes');
const registerRoutes = require('./app/routes/register');
const loginRoutes = require('./app/routes/login');
const loginController = require('./app/controllers/loginController');
const dashboardController = require('./app/controllers/dashboardController');
const transferRoutes = require('./app/routes/transfer');
const transferController = require('./app/controllers/transferController');

// Authentication middleware to check session status
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
}

app.use('/', routes);
app.use('/register', registerRoutes);
app.use('/login', loginRoutes);
app.use('/transfer', isAuthenticated, transferRoutes);

// GET /logout - Secure logout endpoint
app.get('/logout', loginController.logout);

// GET /dashboard - Protected account dashboard
app.get('/dashboard', isAuthenticated, dashboardController.showDashboard);

// GET /transactions - Protected transaction logs
app.get('/transactions', isAuthenticated, transferController.getTransactions);

// Fallback error handler for page routes not matched (404 Page Not Found)
app.use((req, res, next) => {
  res.status(404).render('index', {
    title: '404 - Not Found | VulnBank',
    description: 'The requested resource was not found.'
  });
});

// Launch Web Server Listener
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`🛡️  VulnBank Server running at http://localhost:${PORT}`);
  console.log(`🛡️  Database: app/database/vulnbank.db`);
  console.log(`==================================================`);
});
