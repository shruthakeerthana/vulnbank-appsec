const TransactionModel = require('../models/transactionModel');

// Regular expression to check if the amount has at most 2 decimal places and contains only numbers/optional decimal dot
const AMOUNT_DECIMAL_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * GET /transfer
 * Renders the money transfer form.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.showTransfer = (req, res) => {
  res.render('transfer', {
    title: 'Transfer Funds | VulnBank',
    description: 'Send money securely to another VulnBank account holder.',
    error: null,
    recipientUsername: '',
    amount: '',
    note: ''
  });
};

/**
 * POST /transfer
 * Handles fund validation and executes the transfer transaction.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.handleTransfer = (req, res) => {
  let { recipientUsername, amount, note } = req.body;

  // Set default view values in case of validation re-renders
  const viewOptions = {
    title: 'Transfer Funds | VulnBank',
    description: 'Send money securely to another VulnBank account holder.',
    recipientUsername: recipientUsername || '',
    amount: amount || '',
    note: note || ''
  };

  // 1. Validation: Ensure required fields are present
  if (!recipientUsername || !amount) {
    return res.status(400).render('transfer', {
      ...viewOptions,
      error: 'Recipient username and transfer amount are required.'
    });
  }

  // Trim inputs
  recipientUsername = recipientUsername.trim();
  amount = amount.trim();
  note = note ? note.trim() : '';

  // 2. Validation: Amount decimal formatting checks (max 2 decimal places)
  if (!AMOUNT_DECIMAL_REGEX.test(amount)) {
    return res.status(400).render('transfer', {
      ...viewOptions,
      error: 'Amount must be a valid number with at most 2 decimal places (e.g. 10.50).'
    });
  }

  const parsedAmount = parseFloat(amount);

  // 3. Validation: Amount ranges (min $1.00, max $100,000.00)
  if (isNaN(parsedAmount) || parsedAmount < 1.00) {
    return res.status(400).render('transfer', {
      ...viewOptions,
      error: 'Minimum transfer amount is $1.00.'
    });
  }

  if (parsedAmount > 100000.00) {
    return res.status(400).render('transfer', {
      ...viewOptions,
      error: 'Maximum transfer amount is $100,000.00.'
    });
  }

  // 4. Validation: Note length limit (max 200 characters)
  if (note.length > 200) {
    return res.status(400).render('transfer', {
      ...viewOptions,
      error: 'Transaction note must not exceed 200 characters.'
    });
  }

  // Store NULL in the database if the note is empty
  const finalNote = note.length === 0 ? null : note;

  // 5. Execution: Call the model to run the transaction atomically in SQLite
  TransactionModel.transferFunds(
    req.session.userId,
    recipientUsername,
    parsedAmount,
    finalNote,
    (errMessage, txnRef) => {
      if (errMessage) {
        // Render form with specific business logic error returned from the model (e.g. insufficient funds, invalid recipient)
        return res.status(400).render('transfer', {
          ...viewOptions,
          error: errMessage
        });
      }

      // Success: store success message in session (flash style) and redirect to dashboard
      req.session.successMessage = `Successfully transferred $${parsedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} to ${recipientUsername}. Ref: ${txnRef}`;
      res.redirect('/dashboard');
    }
  );
};

/**
 * GET /transactions
 * Retrieves and displays transaction history for the authenticated user.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
exports.getTransactions = (req, res) => {
  const userId = req.session.userId;

  TransactionModel.getTransactionsForUser(userId, (dbErr, transactions) => {
    if (dbErr) {
      console.error('Database error fetching transaction log:', dbErr.message);
      return res.status(500).send('Internal Server Error. Unable to retrieve transaction history.');
    }

    res.render('transactions', {
      title: 'Transaction History | VulnBank',
      description: 'Your complete list of transfer records.',
      transactions,
      currentUsername: req.session.username
    });
  });
};
