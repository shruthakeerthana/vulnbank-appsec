const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Resolve the path to the database file
const dbPath = path.resolve(__dirname, 'vulnbank.db');

// Ensure database directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

/**
 * Initialize and open connection to the SQLite database.
 */
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to the SQLite database:', err.message);
  } else {
    console.log('Connected to the SQLite database at:', dbPath);
    
    // Enable SQLite foreign key constraint enforcement
    db.run('PRAGMA foreign_keys = ON;', (pragmaErr) => {
      if (pragmaErr) {
        console.error('Failed to enable foreign key support:', pragmaErr.message);
      } else {
        console.log('Foreign key constraints enabled.');
      }
    });

    // Initialize required database tables
    initializeDatabase();
  }
});

/**
 * Creates the core application tables and indexes if they do not already exist.
 */
function initializeDatabase() {
  db.serialize(() => {
    // 1. Create users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        balance REAL NOT NULL DEFAULT 1000,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('Error creating users table:', err.message);
      } else {
        console.log('Users table verified/created.');
      }
    });

    // 2. Create transactions table with foreign key constraints
    db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_reference TEXT UNIQUE,
        from_user INTEGER NOT NULL,
        to_user INTEGER NOT NULL,
        amount REAL NOT NULL,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(from_user) REFERENCES users(id),
        FOREIGN KEY(to_user) REFERENCES users(id)
      )
    `, (err) => {
      if (err) {
        console.error('Error creating transactions table:', err.message);
      } else {
        console.log('Transactions table verified/created.');
        
        // Database migration: Add transaction_reference column to transactions table if it doesn't exist
        db.run('ALTER TABLE transactions ADD COLUMN transaction_reference TEXT UNIQUE;', (alterErr) => {
          if (alterErr) {
            // Silently suppress the error because it means the column already exists
            console.log('Migration check: transaction_reference column verified (already exists).');
          } else {
            console.log('Migration check: Added transaction_reference column successfully.');
          }
        });
      }
    });

    // 3. Create login_attempts table
    db.run(`
      CREATE TABLE IF NOT EXISTS login_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        ip_address TEXT,
        success INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('Error creating login_attempts table:', err.message);
      } else {
        console.log('Login attempts table verified/created.');
      }
    });

    // 4. Create indexes for performance optimization on transactions searches
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_transactions_from
      ON transactions(from_user)
    `, (err) => {
      if (err) {
        console.error('Error creating idx_transactions_from index:', err.message);
      } else {
        console.log('Index idx_transactions_from verified/created.');
      }
    });

    db.run(`
      CREATE INDEX IF NOT EXISTS idx_transactions_to
      ON transactions(to_user)
    `, (err) => {
      if (err) {
        console.error('Error creating idx_transactions_to index:', err.message);
      } else {
        console.log('Index idx_transactions_to verified/created.');
      }
    });
  });
}

module.exports = db;
