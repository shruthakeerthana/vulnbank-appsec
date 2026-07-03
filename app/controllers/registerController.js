const bcrypt = require('bcrypt');
const UserModel = require('../models/userModel');

// Regular expression to allow only alphanumeric characters and underscores in usernames
const USERNAME_REGEX = /^[A-Za-z0-9_]+$/;
const BCRYPT_SALT_ROUNDS = 12;

/**
 * GET /register
 * Displays the registration form screen.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.showRegister = (req, res) => {
  res.render('register', {
    title: 'Create Account | VulnBank',
    description: 'Register a secure demo account for VulnBank.',
    error: null,
    username: ''
  });
};

/**
 * POST /register
 * Processes user registration forms.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.handleRegister = (req, res) => {
  let { username, password } = req.body;

  // 1. Validate username and password are provided
  if (!username || !password) {
    return res.status(400).render('register', {
      title: 'Create Account | VulnBank',
      description: 'Register a secure demo account for VulnBank.',
      error: 'Both username and password inputs are required.',
      username: username || ''
    });
  }

  // 2. Trim whitespace from username
  username = username.trim();

  // 3. Reject usernames shorter than 3 characters
  if (username.length < 3) {
    return res.status(400).render('register', {
      title: 'Create Account | VulnBank',
      description: 'Register a secure demo account for VulnBank.',
      error: 'Username must be at least 3 characters long.',
      username
    });
  }

  // 4. Validate username matches alphanumeric and underscore format regex
  if (!USERNAME_REGEX.test(username)) {
    return res.status(400).render('register', {
      title: 'Create Account | VulnBank',
      description: 'Register a secure demo account for VulnBank.',
      error: 'Username can only contain letters, numbers, and underscores.',
      username
    });
  }

  // 5. Reject passwords shorter than 8 characters or longer than 128 characters
  if (password.length < 8) {
    return res.status(400).render('register', {
      title: 'Create Account | VulnBank',
      description: 'Register a secure demo account for VulnBank.',
      error: 'Password must be at least 8 characters long.',
      username
    });
  }
  
  if (password.length > 128) {
    return res.status(400).render('register', {
      title: 'Create Account | VulnBank',
      description: 'Register a secure demo account for VulnBank.',
      error: 'Password must not exceed 128 characters.',
      username
    });
  }

  // 6. Check database to reject duplicate usernames
  UserModel.findByUsername(username, (dbErr, existingUser) => {
    if (dbErr) {
      console.error('Database retrieval error during registration:', dbErr.message);
      return res.status(500).render('register', {
        title: 'Create Account | VulnBank',
        description: 'Register a secure demo account for VulnBank.',
        error: 'An internal database error occurred. Please try again.',
        username
      });
    }

    if (existingUser) {
      return res.status(400).render('register', {
        title: 'Create Account | VulnBank',
        description: 'Register a secure demo account for VulnBank.',
        error: 'This username is already taken. Please choose another.',
        username
      });
    }

    // 7. Store passwords securely using bcrypt with 12 salt rounds
    bcrypt.hash(password, BCRYPT_SALT_ROUNDS, (hashErr, hashedPassword) => {
      if (hashErr) {
        console.error('Password hashing failed:', hashErr.message);
        return res.status(500).render('register', {
          title: 'Create Account | VulnBank',
          description: 'Register a secure demo account for VulnBank.',
          error: 'An internal error occurred while securing your password.',
          username
        });
      }

      // 8. Insert new user with default balance (1000) and role ("user")
      UserModel.createUser(username, hashedPassword, (insertErr, userId) => {
        if (insertErr) {
          console.error('Database write error during user insertion:', insertErr.message);
          return res.status(500).render('register', {
            title: 'Create Account | VulnBank',
            description: 'Register a secure demo account for VulnBank.',
            error: 'Failed to complete registration inside the database.',
            username
          });
        }

        // 9. Audit log only the successful registration details (username and timestamp)
        // DO NOT log password strings or password hashes!
        console.log(`[SUCCESS_REGISTRATION] Username: "${username}" successfully registered at ${new Date().toISOString()}`);

        // 10. Redirect successful registrations to /login
        res.redirect('/login');
      });
    });
  });
};
