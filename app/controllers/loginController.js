const bcrypt = require('bcrypt');
const UserModel = require('../models/userModel');

/**
 * GET /login
 * Renders the secure sign-in page.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.showLogin = (req, res) => {
  res.render('login', {
    title: 'Sign In | VulnBank',
    description: 'Sign in to access your secure VulnBank simulated account.',
    error: null,
    username: ''
  });
};

/**
 * POST /login
 * Processes secure login authentication.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.handleLogin = (req, res) => {
  let { username, password } = req.body;

  // 1. Validation: Ensure both username and password fields are filled
  if (!username || !password) {
    return res.status(400).render('login', {
      title: 'Sign In | VulnBank',
      description: 'Sign in to access your secure VulnBank simulated account.',
      error: 'Both username and password inputs are required.',
      username: username || ''
    });
  }

  // 2. Trim username before lookup to match registration processing patterns
  username = username.trim();

  // 3. Retrieve user record from the SQLite database using a parameterized query
  UserModel.findByUsername(username, (dbErr, user) => {
    // Keep error messages generic to avoid revealing user existence (no username enumeration)
    const genericAuthError = 'Invalid username or password.';

    if (dbErr) {
      console.error('Database retrieval error during authentication:', dbErr.message);
      return res.status(500).render('login', {
        title: 'Sign In | VulnBank',
        description: 'Sign in to access your secure VulnBank simulated account.',
        error: 'An internal error occurred. Please try again.',
        username
      });
    }

    // 4. If user not found, reject login with timing-neutral/generic error
    if (!user) {
      return res.status(401).render('login', {
        title: 'Sign In | VulnBank',
        description: 'Sign in to access your secure VulnBank simulated account.',
        error: genericAuthError,
        username
      });
    }

    // 5. Compare the supplied plaintext password with the stored bcrypt hash
    bcrypt.compare(password, user.password, (compareErr, isMatch) => {
      if (compareErr) {
        console.error('Bcrypt comparison failed:', compareErr.message);
        return res.status(500).render('login', {
          title: 'Sign In | VulnBank',
          description: 'Sign in to access your secure VulnBank simulated account.',
          error: 'An internal error occurred. Please try again.',
          username
        });
      }

      // If comparison fails, reject with generic message
      if (!isMatch) {
        return res.status(401).render('login', {
          title: 'Sign In | VulnBank',
          description: 'Sign in to access your secure VulnBank simulated account.',
          error: genericAuthError,
          username
        });
      }

      // 6. Security: Regenerate the session upon successful login to prevent Session Fixation attacks.
      req.session.regenerate((regenErr) => {
        if (regenErr) {
          console.error('Session regeneration error:', regenErr.message);
          return res.status(500).render('login', {
            title: 'Sign In | VulnBank',
            description: 'Sign in to access your secure VulnBank simulated account.',
            error: 'An internal session error occurred.',
            username
          });
        }

        // 7. Store identity attributes to session. Do NOT store balance or sensitive data.
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;

        console.log(`[SUCCESS_LOGIN] User "${username}" (ID: ${user.id}) logged in successfully.`);

        // 8. Redirect authenticated user to the protected dashboard
        res.redirect('/dashboard');
      });
    });
  });
};

/**
 * GET /logout
 * Securely terminates the session, clears the cookies, and redirects to login.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.logout = (req, res) => {
  const username = req.session ? req.session.username : 'Unknown';

  if (req.session) {
    // Destroy the session state on the server
    req.session.destroy((destroyErr) => {
      if (destroyErr) {
        console.error('Session destruction failure on logout:', destroyErr.message);
      }
      
      // Clear the session cookie from the client browser
      res.clearCookie('connect.sid');
      
      console.log(`[SUCCESS_LOGOUT] User "${username}" logged out successfully.`);
      res.redirect('/login');
    });
  } else {
    res.redirect('/login');
  }
};
