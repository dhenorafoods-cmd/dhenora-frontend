let authMode = 'login';
let otpResendTimer = null;

function generateReferralCode(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  const surname = parts.length > 1 ? parts[parts.length - 1] : (parts[0] || 'DHEN');
  const first4 = surname.substring(0, 4).toUpperCase().padEnd(4, 'X');
  const random = Math.floor(100 + Math.random() * 900);
  return first4 + random;
}

function openAuth(mode) {
  authMode = mode || 'login';
  updateAuthModeUI();
  openModal('auth-modal');
}

function toggleAuthMode() {
  authMode = authMode === 'login' ? 'signup' : 'login';
  updateAuthModeUI();
}

function updateAuthModeUI() {
  const isSignup = authMode === 'signup';
  document.querySelectorAll('.auth-signup-only').forEach((el) => {
    el.style.display = isSignup ? '' : 'none';
  });
  document.getElementById('auth-title').textContent = isSignup ? 'Create Account' : 'Welcome Back';
  document.getElementById('auth-sub').textContent = isSignup
    ? 'Sign up with your WhatsApp number — we will send a 6-digit code.'
    : 'Sign in with your WhatsApp number.';
  document.getElementById('auth-submit-btn').textContent = isSignup ? 'Create Account' : 'Sign In';
  document.getElementById('auth-switch-text').textContent = isSignup ? 'Already have an account?' : 'New here?';
  document.getElementById('auth-switch-link').textContent = isSignup ? 'Sign in' : 'Create account';
  document.getElementById('auth-step-form').style.display = '';
  document.getElementById('auth-step-otp').style.display = 'none';
}

function togglePw(id, btn) {
  const el = document.getElementById(id);
  if (!el) return;
  const show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  btn.innerHTML = `<i class="fas fa-eye${show ? '-slash' : ''}"></i>`;
}

function pwChecks(p) {
  return {
    len: p.length >= 8,
    upper: /[A-Z]/.test(p),
    lower: /[a-z]/.test(p),
    num: /\d/.test(p),
    sym: /[^A-Za-z0-9]/.test(p)
  };
}

function updatePwUI() {
  const pw = document.getElementById('auth-password').value;
  const pw2 = document.getElementById('auth-password2').value;
  const c = pwChecks(pw);
  const score = Object.values(c).filter(Boolean).length;
  const bar = document.getElementById('pw-meter-bar');
  const label = document.getElementById('pw-meter-label');
  if (bar) {
    bar.style.width = ((score / 5) * 100) + '%';
    bar.style.background = score <= 2 ? '#c0392b' : score === 3 ? '#e67e22' : score === 4 ? '#f1c40f' : '#2e7d32';
  }
  if (label) label.textContent = ['', 'Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'][score];
  document.querySelectorAll('#pw-rules li').forEach((li) => {
    li.classList.toggle('ok', Boolean(c[li.dataset.rule]));
  });
  const m = document.getElementById('pw-match-msg');
  if (m) {
    if (!pw2) { m.textContent = ''; m.className = 'pw-match'; }
    else if (pw === pw2) { m.textContent = '✓ Passwords match'; m.className = 'pw-match ok'; }
    else { m.textContent = '✗ Passwords do not match'; m.className = 'pw-match bad'; }
  }
}

function suggestPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  let pw = '';
  for (let i = 0; i < 14; i++) pw += chars[Math.floor(Math.random() * chars.length)];
  document.getElementById('auth-password').value = pw;
  document.getElementById('auth-password2').value = pw;
  updatePwUI();
  showToast('Strong password generated');
}

function doAuth() {
  const phone = document.getElementById('auth-phone').value.trim();
  if (!/^\d{10}$/.test(phone)) return showToast('Enter a valid 10-digit number', true);
  const pw = document.getElementById('auth-password').value;
  if (authMode === 'signup') {
    const name = document.getElementById('auth-name').value.trim();
    if (name.length < 2) return showToast('Enter your full name', true);
    const c = pwChecks(pw);
    if (!c.len || !c.upper || !c.lower || !c.num || !c.sym) return showToast('Password is too weak', true);
    if (pw !== document.getElementById('auth-password2').value) return showToast('Passwords do not match', true);
    state.otpSignup = {
      name,
      password: pw,
      ref: document.getElementById('auth-ref').value.trim().toUpperCase()
    };
  } else {
    if (pw.length < 6) return showToast('Enter your password', true);
    state.otpSignup = { password: pw };
  }
  state.otpPhone = phone;
  sendOtp();
}

function startOtpResendTimer() {
  const btn = document.getElementById('otp-resend-btn');
  if (!btn) return;
  let sec = 30;
  btn.disabled = true;
  btn.textContent = `Resend in ${sec}s`;
  clearInterval(otpResendTimer);
  otpResendTimer = setInterval(() => {
    sec--;
    if (sec <= 0) {
      clearInterval(otpResendTimer);
      btn.disabled = false;
      btn.textContent = 'Resend code';
    } else {
      btn.textContent = `Resend in ${sec}s`;
    }
  }, 1000);
}

async function sendOtp() {
  const phone = state.otpPhone;
  if (!phone) return showToast('Enter your number first', true);
  document.getElementById('auth-step-form').style.display = 'none';
  document.getElementById('auth-step-otp').style.display = '';
  const demoHint = document.getElementById('otp-demo-hint');
  demoHint.style.display = 'none';

  try {
    await apiFetch('/otp/send', {
      method: 'POST',
      body: JSON.stringify({ phone: '91' + phone, mode: authMode })
    });
    showToast('OTP sent on WhatsApp');
  } catch (err) {
    showToast(err.message || 'Could not send OTP right now', true);
  }
  saveState();
  startOtpResendTimer();
  initOtpInputs();
}

function initOtpInputs() {
  const inputs = document.querySelectorAll('#otp-boxes input');
  inputs.forEach((inp, i) => {
    inp.value = '';
    inp.oninput = () => {
      inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
      if (inp.value && inputs[i + 1]) inputs[i + 1].focus();
    };
    inp.onkeydown = (e) => {
      if (e.key === 'Backspace' && !inp.value && inputs[i - 1]) {
        inputs[i - 1].focus();
        inputs[i - 1].value = '';
      }
    };
    inp.onpaste = (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text');
      const digits = text.replace(/\D/g, '').slice(0, 6).split('');
      digits.forEach((d, j) => { if (inputs[j]) inputs[j].value = d; });
      const next = Math.min(digits.length, inputs.length - 1);
      if (inputs[next]) inputs[next].focus();
    };
  });
  if (inputs[0]) inputs[0].focus();
}

async function pasteOtpFromClipboard(autofill) {
  try {
    const text = await navigator.clipboard.readText();
    const digits = text.replace(/\D/g, '').slice(0, 6).split('');
    const inputs = document.querySelectorAll('#otp-boxes input');
    digits.forEach((d, i) => { if (inputs[i]) inputs[i].value = d; });
    if (autofill && digits.length === 6) verifyOtp();
  } catch {
    showToast('Could not read clipboard', true);
  }
}

function otpChangeNumber() {
  document.getElementById('auth-step-form').style.display = '';
  document.getElementById('auth-step-otp').style.display = 'none';
  document.getElementById('otp-demo-hint').style.display = 'none';
  state.otpDemoCode = null;
}

async function verifyOtp() {
  const inputs = document.querySelectorAll('#otp-boxes input');
  const code = Array.from(inputs).map((i) => i.value).join('');
  if (code.length !== 6) return showToast('Enter the 6-digit code', true);

  const btn = document.getElementById('otp-verify-btn');
  btn.disabled = true;
  const orig = btn.textContent;
  btn.textContent = 'Verifying…';

  try {
    const res = await apiFetch('/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        phone: '91' + state.otpPhone,
        code,
        mode: authMode,
        name: state.otpSignup && state.otpSignup.name,
        password: state.otpSignup && state.otpSignup.password,
        referredBy: (state.otpSignup && state.otpSignup.ref) || state.referredBy || null
      })
    });

    if (res.token) localStorage.setItem('dhenora_auth_token', res.token);
    const serverUser = res.user || {};
    const name = serverUser.name || (state.otpSignup && state.otpSignup.name) || 'Dhenora Customer';
    const referralCode = serverUser.referralCode || generateReferralCode(name);
    const referredBy = serverUser.referredBy || (state.otpSignup && state.otpSignup.ref) || state.referredBy || null;

    state.user = {
      id: serverUser.id || null,
      name,
      phone: state.otpPhone,
      email: serverUser.email || (state.otpPhone + '@dhenora.in'),
      referralCode,
      referredBy
    };
    if (typeof serverUser.wallet === 'number') state.wallet = serverUser.wallet;
    if (typeof serverUser.isPlus === 'boolean') state.isPlus = serverUser.isPlus;

    if (state.otpSignup && state.otpSignup.ref) {
      state.referredBy = state.otpSignup.ref;
      showToast('Referral linked — your referrer earns 5% on every order');
    }
    state.otpSignup = null;
    state.otpDemoCode = null;
    saveState();
    closeModal('auth-modal');
    showToast('Welcome to Dhenora, ' + name.split(' ')[0] + '!');
    updateSubBanner();
    renderAccount();
    renderRefer();
    updateHeaderBadges();
  } catch (err) {
    showToast(err.message || 'Invalid or expired OTP', true);
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
}

function signOut() {
  state.user = null;
  localStorage.removeItem('dhenora_auth_token');
  saveState();
  showToast('Signed out');
  renderAccount();
  renderRefer();
}

function renderAccount() {
  const el = document.getElementById('account-content');
  if (!el) return;
  if (!state.user) {
    el.innerHTML = `<div class="empty-state">
      <i class="far fa-user"></i>
      <h3>Welcome to Dhenora</h3>
      <p>Sign in with your WhatsApp number to sync your wallet, orders and saved addresses.</p>
      <button class="btn-primary" style="max-width:280px;margin:0 auto;" onclick="openAuth('login')">
        <i class="fas fa-sign-in-alt"></i> Sign In / Create Account
      </button>
    </div>`;
    return;
  }

  const initials = (state.user.name || 'D').trim().charAt(0).toUpperCase();
  const savedHtml = state.savedAddress ? `
    <div class="saved-addr-card">
      <div class="sac-head">
        <span class="sac-title"><i class="fas fa-location-dot"></i> Saved Address</span>
        <button class="sa-edit" onclick="openAddressModal()">Edit</button>
      </div>
      <div class="sac-body">
        <b>${esc(state.savedAddress.name)}</b><br>
        ${esc(state.savedAddress.address)}, ${esc(state.savedAddress.city)} — ${esc(state.savedAddress.pincode)}
        <div class="sac-phone">+91 ${esc(state.savedAddress.phone)}</div>
      </div>
    </div>` : `<button class="btn-outline" style="width:100%;margin-top:14px;" onclick="openAddressModal()">Add Delivery Address</button>`;

  const wEarned = state.walletEarned || 0;
  const wUsed = state.walletUsed || 0;
  const wWithdrawn = state.walletWithdrawn || 0;
  const wBalance = state.wallet || 0;
  const canWithdraw = wBalance >= 200;

  el.innerHTML = `<div class="account-grid">
    <div class="profile-card">
      <div class="profile-avatar">${esc(initials)}</div>
      <h3>${esc(state.user.name || 'Dhenora Customer')}</h3>
      <div class="pc-email">+91 ${esc(state.user.phone || '')}</div>
      <button class="btn-outline" style="width:100%;" onclick="signOut()"><i class="fas fa-sign-out-alt"></i> Sign Out</button>
      <div class="wallet-card">
        <div class="wc-label">Wallet Balance</div>
        <div class="wc-amt">${fmtINR(wBalance)}</div>
        <div class="wc-breakdown">
          <div><span>Earned</span><b>${fmtINR(wEarned)}</b></div>
          <div><span>Used</span><b>${fmtINR(wUsed)}</b></div>
          <div><span>Withdrawn</span><b>${fmtINR(wWithdrawn)}</b></div>
        </div>
        ${canWithdraw
          ? `<button class="wc-withdraw" onclick="openWithdrawModal()"><i class="fas fa-arrow-up-from-bracket"></i> Withdraw</button>`
          : `<div class="wc-hint">Withdrawal available at ₹200+</div>`}
      </div>
      ${savedHtml}
    </div>
    <div>
      <h3 class="section-title" style="text-align:left;margin-bottom:16px;">Recent Orders</h3>
      ${state.orders.length ? state.orders.slice(0, 5).map((o) => `
        <div class="order-card">
          <div class="order-head">
            <div class="oh-id">#${esc(o.id)}</div>
            <div class="order-status ${o.status === 'Delivered' ? 'delivered' : ''}">${esc(o.status)}</div>
          </div>
          <div class="order-items">${o.items.map((i) => `${esc(i.name)} ${esc(i.size)} × ${i.qty}`).join('<br>')}</div>
          <div class="order-foot">
            <span style="color:var(--muted);">${new Date(o.date).toLocaleDateString('en-IN')}</span>
            <b>${fmtINR(o.total)}</b>
          </div>
        </div>`).join('') : `<div class="empty-state"><i class="fas fa-box-open"></i><h3>No orders yet</h3><button class="btn-outline" onclick="showPage('shop')">Shop Now</button></div>`}
    </div>
  </div>`;
}

function openAddressModal() {
  const s = state.savedAddress || {};
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('ad-name', s.name || (state.user && state.user.name) || '');
  setVal('ad-phone', s.phone || (state.user && state.user.phone) || '');
  setVal('ad-address', s.address);
  setVal('ad-city', s.city);
  setVal('ad-pincode', s.pincode);
  openModal('address-modal');
}

function saveAddressFromModal() {
  const name = document.getElementById('ad-name').value.trim();
  const phone = document.getElementById('ad-phone').value.trim();
  const address = document.getElementById('ad-address').value.trim();
  const city = document.getElementById('ad-city').value.trim();
  const pincode = document.getElementById('ad-pincode').value.trim();
  if (!name || !/^\d{10}$/.test(phone) || !address || !city || !/^\d{6}$/.test(pincode)) {
    return showToast('Please complete all fields correctly', true);
  }
  state.savedAddress = { ...(state.savedAddress || {}), name, phone, address, city, pincode };
  saveState();
  closeModal('address-modal');
  showToast('Address saved');
  renderAccount();
}

function openSubModal() {
  openModal('sub-modal');
}

function updateSubBanner() {
  const banner = document.getElementById('sub-banner');
  const badge = document.getElementById('sub-badge');
  const title = document.getElementById('sub-title');
  const desc = document.getElementById('sub-desc');
  const btn = document.getElementById('sub-btn');
  if (!banner) return;
  if (state.isPlus) {
    banner.classList.add('sub-banner-active');
    if (badge) badge.textContent = 'Plus Active';
    if (title) title.innerHTML = 'You save 5% <em>on every order</em>';
    if (desc) desc.textContent = 'Your Dhenora Plus membership is active. Enjoy free shipping and priority support.';
    if (btn) { btn.textContent = 'Active'; btn.disabled = true; }
  } else {
    banner.classList.remove('sub-banner-active');
    if (badge) badge.textContent = 'Dhenora Plus';
    if (title) title.innerHTML = 'Save 5% On <em>Every Order</em>';
    if (desc) desc.textContent = 'Join Dhenora Plus for ₹499/year — extra 5% off, free shipping & priority support.';
    if (btn) { btn.textContent = 'Join Plus'; btn.disabled = false; }
  }
}

async function joinPlus() {
  if (!state.user) {
    closeModal('sub-modal');
    showToast('Please sign in first to join Dhenora Plus', true);
    return openAuth('login');
  }
  const btn = document.getElementById('sub-join-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Activating...'; }
  try {
    await apiFetch('/subscriptions/plus', {
      method: 'POST',
      body: JSON.stringify({ phone: state.user.phone, amount: 499 })
    });
    state.isPlus = true;
    saveState();
    closeModal('sub-modal');
    showToast('Welcome to Dhenora Plus! 5% off every order.');
    updateSubBanner();
  } catch (err) {
    showToast(err.message || 'Subscription activation failed', true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Join Dhenora Plus'; }
  }
}