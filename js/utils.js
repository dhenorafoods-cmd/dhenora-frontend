// ==========================================
// DHENORA UTILITIES (Formatting & Security)
// ==========================================

/**
 * 1. Escape HTML to prevent XSS (Cross-Site Scripting) attacks.
 * Use this ANY time you inject user data (like names or addresses) into the DOM.
 * Example: innerHTML = `<h1>${window.esc(user.name)}</h1>`;
 */
window.esc = function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => (
    { 
      '&': '&amp;', 
      '<': '&lt;', 
      '>': '&gt;', 
      '"': '&quot;', 
      "'": '&#39;' 
    }[c]
  ));
};

/**
 * 2. Format Numbers as Indian Rupees (INR).
 * Example: window.inr(1500) -> "₹1,500.00"
 */
window.inr = function inr(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2,
  });
};

/**
 * 3. Format Dates nicely for the UI.
 * Converts a database timestamp into a readable string (e.g., "01/12/2026, 14:30:00")
 */
window.fmtDate = function fmtDate(d) {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  } catch (e) {
    return 'Invalid Date';
  }
};

/**
 * 4. Safely show errors to the user.
 * Instead of `alert()`, use this to show a red banner or toast (you will need to add the HTML/CSS for this).
 * For now, it logs to the console so it doesn't break your app.
 */
window.showError = function showError(message) {
  console.error("❌ Error:", message);
  // If you have a toast/notification system later, trigger it here.
  // Example: if (window.toast) window.toast.error(message);
};