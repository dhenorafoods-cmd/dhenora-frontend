async function doLogin() {
  const emailEl = document.getElementById('adminEmail');
  const secretEl = document.getElementById('adminSecret');
  const errEl = document.getElementById('gateErr');
  const btn = document.getElementById('adminLoginBtn');

  const email = (emailEl ? emailEl.value : '').trim();
  const password = (secretEl ? secretEl.value : '').trim();
  if (!password) {
    errEl.textContent = 'Enter your admin password or PIN.';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Signing in…';
  errEl.textContent = '';

  try {
    const res = await apiFetch('/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ email: email || 'admin@dhenora.in', password, pin: password })
    });
    if (!res.token) throw new Error('Invalid server response: missing session token');
    sessionStorage.setItem('dhenora_admin_token', res.token);
    sessionStorage.setItem('dhenora_admin_email', (res.admin && res.admin.email) || email || 'Administrator');
    document.getElementById('loginGate').style.display = 'none';
    document.getElementById('app').style.display = 'grid';
    const nameEl = document.getElementById('sbAdminName');
    if (nameEl) nameEl.textContent = sessionStorage.getItem('dhenora_admin_email');
    await initApp();
  } catch (err) {
    errEl.textContent = err.message || 'Authentication failed. Check credentials.';
    if (secretEl) secretEl.value = '';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Unlock Dashboard';
  }
}

function doLogout() {
  sessionStorage.removeItem('dhenora_admin_token');
  sessionStorage.removeItem('dhenora_admin_email');
  location.reload();
}