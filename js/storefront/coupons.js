const COUPONS_KEY = 'dhenora_coupons';
const DEFAULT_COUPONS = {
  WELCOME50: { type: 'flat', value: 50, min: 0, label: 'Flat ₹50 off' },
  DHENORA100: { type: 'flat', value: 100, min: 999, label: '₹100 off on ₹999+' },
  SAVE10: { type: 'pct', value: 10, min: 0, label: '10% off' },
  PLUS5: { type: 'pct', value: 5, min: 0, label: 'Plus member 5% off' }
};

let COUPONS = loadCouponsCatalog();

function loadCouponsCatalog() {
  try {
    const r = localStorage.getItem(COUPONS_KEY);
    if (r) return JSON.parse(r);
  } catch {}
  return { ...DEFAULT_COUPONS };
}

async function applyCouponCode(code) {
  code = (code || '').trim().toUpperCase();
  const msg = document.getElementById('coupon-msg');
  if (!code) {
    if (msg) { msg.textContent = 'Enter a code'; msg.className = 'coupon-msg err'; }
    return;
  }

  const subtotal = computeSubtotalOnly();
  try {
    const res = await apiFetch('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({
        code,
        subtotal,
        isPlus: Boolean(state.isPlus),
        phone: state.user ? state.user.phone : null
      })
    });
    if (!res.valid) {
      if (msg) { msg.textContent = res.message || 'Invalid coupon code'; msg.className = 'coupon-msg err'; }
      return;
    }
    COUPONS[code] = res.coupon;
    state.coupon = code;
    saveState();
    showToast('Coupon applied');
    renderCart();
  } catch (err) {
    if (err.status && err.status >= 400 && err.status < 500) {
      if (msg) { msg.textContent = err.message || 'Invalid coupon'; msg.className = 'coupon-msg err'; }
      return;
    }
    const cp = COUPONS[code];
    if (!cp) {
      if (msg) { msg.textContent = 'Invalid code'; msg.className = 'coupon-msg err'; }
      return;
    }
    if (subtotal < (cp.min || 0)) {
      if (msg) { msg.textContent = `Minimum order ${fmtINR(cp.min)} required`; msg.className = 'coupon-msg err'; }
      return;
    }
    state.coupon = code;
    saveState();
    showToast('Coupon applied');
    renderCart();
  }
}

function removeCoupon() {
  state.coupon = null;
  saveState();
  renderCart();
}