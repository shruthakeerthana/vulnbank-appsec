const db = require('../database/db');

/**
 * Generates a unique transaction reference in the format TXN-YYYYMMDD-RANDOMHEX.
 * E.g., TXN-20260703-4F8A2D
 * 
 * @returns {string} The unique transaction reference
 */
function generateTxnReference() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const randomHex = Math.random().toString(16).substring(2, 8).toUpperCase();
  return `TXN-${yyyy}${mm}${dd}-${randomHex}`;
}

const TransactionModel = {
  /**
   * Executes a money transfer between two users inside a secure, atomic SQLite transaction.
   * Resolves concurrency race conditions by performing balance checks at the database update layer.
   * 
   * @param {number} senderId - ID of the user sending money
   * @param {string} recipientUsername - Username of the receiving user
   * @param {number} amount - Amount to transfer (validated decimal)
   * @param {string|null} note - Optional transaction note (max 200 chars, trimmed, or null)
   * @param {function(Error|string|null, string|null): void} callback - Callback function (errorMsg, txnReference)
   */
  transferFunds(senderId, recipientUsername, amount, note, callback) {
    const txnRef = generateTxnReference();

    // Use db.serialize() to guarantee sequential query execution on the shared SQLite connection
    db.serialize(() => {
      
      // Rollback helper to dry out code and safely abort transaction on failures
      const rollback = (errorMessage) => {
        // Step 8: Rollback transaction on failure
        db.run('ROLLBACK;', () => {
          console.error(`[TRANSFER_FAILED] Ref: ${txnRef}. Error: "${errorMessage}". Rolled back.`);
          callback(errorMessage, null);
        });
      };

      // Step 1: Validate sender exists and fetch balance (Pre-transaction safety check)
      db.get('SELECT username, balance FROM users WHERE id = ?', [senderId], (senderErr, sender) => {
        if (senderErr) {
          return callback('Internal database error during sender verification.', null);
        }
        if (!sender) {
          return callback('Sender profile does not exist.', null);
        }

        // Step 2: Validate recipient exists and is not the sender
        db.get('SELECT id, username FROM users WHERE username = ?', [recipientUsername], (recipientErr, recipient) => {
          if (recipientErr) {
            return callback('Internal database error during recipient verification.', null);
          }
          if (!recipient) {
            return callback('Recipient username does not exist.', null);
          }
          if (recipient.id === senderId) {
            return callback('Cannot transfer funds to your own account.', null);
          }

          // Step 3: Begin SQLite Transaction
          // Transactions are required to maintain database integrity (Atomicity & Consistency).
          // If the process dies midway, we cannot have the sender debited without crediting the recipient.
          db.run('BEGIN TRANSACTION;', (beginErr) => {
            if (beginErr) {
              return callback('Could not initiate database transaction.', null);
            }

            // Step 4: Debit Sender
            // Concurrency Control: We perform the balance check AT the update step ('balance >= ?').
            // This prevents race conditions where double-spends occur if two transfers run concurrently.
            db.run(
              'UPDATE users SET balance = balance - ? WHERE id = ? AND balance >= ?',
              [amount, senderId, amount],
              function(debitErr) {
                if (debitErr) {
                  return rollback('Failed to debit sender account.');
                }
                
                // If no rows were affected (changes === 0), it means the balance was less than the amount
                if (this.changes === 0) {
                  return rollback('Insufficient balance to complete transfer.');
                }

                // Step 5: Credit Recipient
                db.run(
                  'UPDATE users SET balance = balance + ? WHERE id = ?',
                  [amount, recipient.id],
                  (creditErr) => {
                    if (creditErr) {
                      return rollback('Failed to credit recipient account.');
                    }

                    // Step 6: Insert History record
                    db.run(
                      'INSERT INTO transactions (transaction_reference, from_user, to_user, amount, note) VALUES (?, ?, ?, ?, ?)',
                      [txnRef, senderId, recipient.id, amount, note],
                      (insertErr) => {
                        if (insertErr) {
                          return rollback('Failed to create transaction history record.');
                        }

                        // Step 7: Commit Transaction
                        // If everything succeeded, finalize changes to disk
                        db.run('COMMIT;', (commitErr) => {
                          if (commitErr) {
                            return rollback('Failed to commit transaction changes.');
                          }

                          console.log(`[SUCCESS_TRANSFER] Ref: ${txnRef} | ${sender.username} -> ${recipient.username} | Amount: $${amount}`);
                          callback(null, txnRef);
                        });
                      }
                    );
                  }
                );
              }
            );
          });
        });
      });
    });
  },

  /**
   * Retrieves full transaction logs for a user, ordered by newest first.
   * Resolves IDs to usernames using JOINs.
   * 
   * @param {number} userId - ID of the logged-in user
   * @param {function(Error|null, Array|null): void} callback - Callback function (error, transactionRecords)
   */
  getTransactionsForUser(userId, callback) {
    const query = `
      SELECT 
        t.transaction_reference,
        t.amount,
        t.note,
        t.created_at,
        u_from.username AS sender,
        u_to.username AS recipient
      FROM transactions t
      JOIN users u_from ON t.from_user = u_from.id
      JOIN users u_to ON t.to_user = u_to.id
      WHERE t.from_user = ? OR t.to_user = ?
      ORDER BY t.created_at DESC
    `;
    
    db.all(query, [userId, userId], (err, rows) => {
      if (err) {
        return callback(err, null);
      }
      callback(null, rows || []);
    });
  }
};

module.exports = TransactionModel;
