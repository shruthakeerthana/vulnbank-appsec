/**
 * VulnBank - Client side JavaScript
 * Entry point for client-side interactions and visual effects.
 */

document.addEventListener('DOMContentLoaded', () => {
  console.log('🛡️ VulnBank AppSec platform initialized.');

  // Example: Add basic interactive logger to simulate user navigation event
  const ctaButtons = document.querySelectorAll('.btn');
  ctaButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Since banking logic isn't implemented, prevent default and log
      if (btn.getAttribute('href') === '#' || !btn.getAttribute('href')) {
        e.preventDefault();
        alert('This simulated endpoint is part of a future lab. For now, only the landing page is accessible!');
      }
    });
  });
});
