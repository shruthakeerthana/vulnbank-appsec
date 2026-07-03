const UserModel = require('../models/userModel');

/**
 * GET /dashboard
 * Renders the protected dashboard view with live user details.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.showDashboard = (req, res) => {
  const userId = req.session.userId;

  // Retrieve fresh user details (including balance) from the database using a parameterized query
  UserModel.findById(userId, (dbErr, user) => {
    if (dbErr) {
      console.error('Database retrieval error on dashboard fetch:', dbErr.message);
      return res.status(500).send('Internal Server Error. Unable to retrieve account details.');
    }

    if (!user) {
      console.error(`Dashboard access attempt for non-existent user ID: ${userId}`);
      // Invalidate the session since the user database record is missing
      return req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/login');
      });
    }

    // Read and clear flash success message from session
    const successMessage = req.session.successMessage;
    delete req.session.successMessage;

    // Render the dashboard with data stored in session + live balance from database
    res.render('dashboard', {
      title: 'Dashboard | VulnBank',
      description: 'Access your account balance, history and transfer settings.',
      username: req.session.username,
      role: req.session.role,
      balance: user.balance,
      successMessage: successMessage || null
    });
  });
};
