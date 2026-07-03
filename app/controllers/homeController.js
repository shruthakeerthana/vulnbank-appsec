/**
 * Home Controller
 * Handles request mapping for the root/marketing pages of VulnBank.
 */

/**
 * GET /
 * Renders the primary landing page (homepage) of VulnBank.
 * 
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 */
exports.index = (req, res) => {
  res.render('index', {
    title: 'VulnBank - Secure Online Banking Portal',
    description: 'Experience premium-tier banking simulator for application security research.'
  });
};
