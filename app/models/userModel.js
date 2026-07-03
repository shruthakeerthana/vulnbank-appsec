const db = require('../database/db');

/**
 * User Data Model
 * Handles database operations on the "users" table.
 * 
 * IMPORTANT: All SQL statements here utilize parameterized parameters (via ? placeholders)
 * to ensure we prevent SQL Injection vulnerabilities.
 */
const UserModel = {
  /**
   * Find a user by their username.
   * 
   * @param {string} username - The username to search for.
   * @param {function(Error, Object|null): void} callback - Callback function (error, userRecord)
   */
  findByUsername(username, callback) {
    const query = 'SELECT * FROM users WHERE username = ?';
    
    db.get(query, [username], (err, row) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, row || null);
    });
  },

  /**
   * Find a user by their database ID.
   * 
   * @param {number} id - The user ID to search for.
   * @param {function(Error, Object|null): void} callback - Callback function (error, userRecord)
   */
  findById(id, callback) {
    const query = 'SELECT * FROM users WHERE id = ?';
    
    db.get(query, [id], (err, row) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, row || null);
    });
  },

  /**
   * Create a new user in the database.
   * Default values: role = 'user', balance = 1000.00
   * 
   * @param {string} username - The registered username.
   * @param {string} hashedPassword - Hashed password string.
   * @param {function(Error, number|null): void} callback - Callback function (error, lastInsertedId)
   */
  createUser(username, hashedPassword, callback) {
    const query = `
      INSERT INTO users (username, password, role, balance)
      VALUES (?, ?, 'user', 1000.00)
    `;
    
    db.run(query, [username, hashedPassword], function(err) {
      if (err) {
        return callback(err, null);
      }
      // Return the newly created user's database ID
      callback(null, this.lastID);
    });
  },

  /**
   * Adjusts a user's balance.
   * 
   * @param {number} id - User ID
   * @param {number} amount - Amount to add (positive) or deduct (negative)
   * @param {function(Error): void} callback - Callback function
   */
  updateBalance(id, amount, callback) {
    const query = 'UPDATE users SET balance = balance + ? WHERE id = ?';
    db.run(query, [amount, id], callback);
  }
};

module.exports = UserModel;
