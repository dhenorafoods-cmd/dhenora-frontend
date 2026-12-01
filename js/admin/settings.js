let editingHeroId = null;
let heroTempImage = '';

function safeHeroTitle(str) {
  return esc(str || 'No title')
    .replace(/&lt;em&gt;/g, '<em>')
    .replace(/&lt;\/em&gt;/g, '</em>');
}

function renderPayments() {
  document.getElementById('cfClientId').value = integrations.cfClientId || '';
  document.getElementById('cfSecret').value = integrations.cfSecret || '';
  document.getElementById('cfEnv').value = integrations.cfEnv || 'sandbox';
  const status = (integrations.cfClientId && integrations.cfSecret) ? 'Active' : 'Not Configured';
  const el = document.getElementById('cfStatus');
  if (el) {
    el.textContent = status;
    el.className = 'int-status' + (status === 'Active' ? '' : ' inactive');
  }
}

async function savePaymentSettings() {
  const id = document.getElementById('cfClientId').value.trim();
  const secret = document.getElementById('cfSecret').value.trim();
  const env = document.getElementById('cfEnv').value;
  if (!id || !secret) return showToast('Client ID and Secret are required', 'error');
  integrations.cfClientId = id;
  integrations.cfSecret = secret;
  integrations.cfEnv = env;
  saveIntegrations();
  try { await apiFetch('/admin/settings/payments', { method: 'PUT', body: JSON.stringify(integrations) }); } catch {}
  renderPayments();
  showToast('Cashfree settings saved!');
}

function exportEnvVars() {
  const env = `CASHFREE_CLIENT_ID=${integrations.cfClientId}\nCASHFREE_CLIENT_SECRET=${integrations.cfSecret}\nCASHFREE_ENV=${integrations.cfEnv}\nSHADOWFAX_API_KEY=${integrations.sfApiKey}\nSHADOWFAX_ENV=${integrations.sfEnv || 'staging'}\nSHADOWFAX_STORE_BRAND_ID=${integrations.sfBrandId}\nSTORE_LAT=${integrations.sfPickupLat}\nSTORE_LNG=${integrations.sfPickupLng}\nDELIVERY_RADIUS_KM=${integrations.sfRadius}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([env], { type: 'text/plain' }));
  a.download = '.env.example';
  a.click();
  showToast('Environment variables downloaded');
}

function renderPreferences() {
  document.getElementById('prefStoreName').value = preferences.storeName || 'Dhenora';
  document.getElementById('prefEmail').value = preferences.email || 'dhenorafoods@gmail.com';
  document.getElementById('prefPhone').value = preferences.phone || '+91 76767 44265';
  document.getElementById('prefMetaPixel').value = preferences.metaPixel || '';
  document.getElementById('prefGA4').value = preferences.ga4 || '';
}

async function savePreferences() {
  preferences = {
    storeName: document.getElementById('prefStoreName').value.trim() || 'Dhenora',
    email: document.getElementById('prefEmail').value.trim(),
    phone: document.getElementById('prefPhone').value.trim(),
    metaPixel: document.getElementById('prefMetaPixel').value.trim(),
    ga4: document.getElementById('prefGA4').value.trim()
  };
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  try { await apiFetch('/admin/settings/preferences', { method: 'PUT', body: JSON.stringify(preferences) }); } catch {}
  showToast('Preferences saved');
}

function renderSettings() {
  document.getElementById('systemInfo').innerHTML = `
    <div class="od-info-row"><span>Storage used</span><b>${(JSON.stringify(localStorage).length / 1024).toFixed(1)} KB</b></div>
    <div class="od-info-row"><span>Orders</span><b>${(store.orders || []).length}</b></div>
    <div class="od-info-row"><span>Products</span><b>${products.length}</b></div>
    <div class="od-info-row"><span>Supabase</span><b>${window.sb ? 'Connected' : 'Configure js/config.js'}</b></div>`;
}

async function changePin() {
  const cur = document.getElementById('pinCurrent').value.trim();
  const nw = document.getElementById('pinNew').value.trim();
  const cf = document.getElementById('pinConfirm').value.trim();
  if (!cur || !nw) return showToast('Fill all credential fields', 'error');
  if (nw.length < 4) return showToast('New credential must be at least 4 characters', 'error');
  if (nw !== cf) return showToast('New credentials do not match', 'error');

  try {
    await apiFetch('/admin/settings/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword: cur, newPassword: nw })
    });
    document.getElementById('pinCurrent').value = '';
    document.getElementById('pinNew').value = '';
    document.getElementById('pinConfirm').value = '';
    showToast('Admin credentials updated on server');
  } catch (err) {
    showToast(err.message || 'Could not update credentials', 'error');
  }
}

function exportAllData() {
  const payload = { exportedAt: new Date().toISOString(), store, products, content, coupons, collections, giftcards, preferences, integrations };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  a.download = 'dhenora-backup.json';
  a.click();
}

function importAllData(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!confirm('Overwrite current local data?')) return;
      if (data.store) { store = data.store; saveStore(); }
      if (data.products) { products = data.products; saveProducts(); }
      if (data.content) { content = data.content; saveContent(); }
      if (data.coupons) { coupons = data.coupons; saveCoupons(); }
      if (data.collections) { collections = data.collections; saveCollections(); }
      if (data.giftcards) { giftcards = data.giftcards; saveGiftCards(); }
      if (data.preferences) { preferences = data.preferences; localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences)); }
      if (data.integrations) { integrations = data.integrations; saveIntegrations(); }
      renderAll();
      showToast('Data imported');
    } catch {
      showToast('Import failed', 'error');
    }
    e.target.value = '';
  };
  reader.readAsText(f);
}

function clearOrders() {
  if (!confirm('Clear local cached orders? (Server database records remain intact.)')) return;
  store.orders = [];
  saveStore();
  renderAll();
  showToast('Local orders cache cleared', 'warn');
}

function resetProducts() {
  if (!confirm('Reset local catalog cache to default?')) return;
  localStorage.removeItem(PRODUCTS_KEY);
  refreshAll();
  showToast('Catalog reset', 'warn');
}

function renderContentHero() {
  const slides = content.heroSlides || [];
  const grid = document.getElementById('heroGrid');
  grid.innerHTML = slides.length
    ? slides.map((s, i) => `<div class="hero-card"><div class="hero-card-order">Slide ${i + 1}</div><div class="hero-card-img" style="background-image:url('${esc(s.bgImage)}');"></div><div class="hero-card-body"><div class="hero-card-tag">${esc(s.tag || 'No tag')}</div><div class="hero-card-title">${safeHeroTitle(s.title)}</div><div class="hero-card-sub">${esc(s.subtitle || 'No subtitle')}</div><div class="hero-card-actions"><button class="btn btn-sm btn-outline" onclick="editHeroSlide('${esc(s.id)}')"><i class="fas fa-edit"></i> Edit</button><button class="btn btn-sm btn-danger" onclick="deleteHeroSlide('${esc(s.id)}')"><i class="fas fa-trash"></i></button></div></div></div>`).join('')
    : '<div style="grid-column:1/-1;"><div class="empty-state"><i class="fas fa-image"></i><h3>No hero slides</h3></div></div>';
}

function addHeroSlide() {
  editingHeroId = null;
  heroTempImage = '';
  document.getElementById('heroSlideTitle').textContent = 'Add Hero Slide';
  document.getElementById('hsTag').value = '';
  document.getElementById('hsTitle').value = '';
  document.getElementById('hsSubtitle').value = '';
  renderHeroImageSlot();
  openModal('heroSlideModal');
}

function editHeroSlide(id) {
  const s = (content.heroSlides || []).find((x) => x.id === id);
  if (!s) return;
  editingHeroId = id;
  heroTempImage = s.bgImage || '';
  document.getElementById('heroSlideTitle').textContent = 'Edit Hero Slide';
  document.getElementById('hsTag').value = s.tag || '';
  document.getElementById('hsTitle').value = s.title || '';
  document.getElementById('hsSubtitle').value = s.subtitle || '';
  renderHeroImageSlot();
  openModal('heroSlideModal');
}

function renderHeroImageSlot() {
  const slot = document.getElementById('heroImageSlot');
  slot.innerHTML = heroTempImage
    ? `<div class="media-slot" style="aspect-ratio:16/9;"><img src="${esc(heroTempImage)}" alt=""><button class="media-remove" onclick="removeHeroImage()"><i class="fas fa-times"></i></button></div>`
    : '<div class="media-slot" style="aspect-ratio:16/9;" onclick="document.getElementById(\'heroImageFile\').click()"><div class="media-empty"><i class="fas fa-plus"></i><span>Upload Image</span></div></div>';
}

function removeHeroImage() { heroTempImage = ''; renderHeroImageSlot(); }

async function handleHeroImage(e) {
  const f = e.target.files?.[0];
  if (!f || !f.type.startsWith('image/')) return;
  try { heroTempImage = await compressImage(f, 1600, 0.75); renderHeroImageSlot(); } catch {}
  e.target.value = '';
}

function saveHeroSlide() {
  if (!heroTempImage) return showToast('Upload image', 'error');
  const tag = document.getElementById('hsTag').value.trim();
  const title = document.getElementById('hsTitle').value.trim();
  const subtitle = document.getElementById('hsSubtitle').value.trim();
  if (!title) return showToast('Title required', 'error');
  if (editingHeroId) {
    const idx = content.heroSlides.findIndex((s) => s.id === editingHeroId);
    if (idx >= 0) content.heroSlides[idx] = { ...content.heroSlides[idx], bgImage: heroTempImage, tag, title, subtitle };
  } else {
    content.heroSlides.push({ id: 'h' + Date.now(), bgImage: heroTempImage, tag, title, subtitle });
  }
  saveContent();
  closeModal('heroSlideModal');
  renderContentHero();
}

function deleteHeroSlide(id) {
  if (!confirm('Delete?')) return;
  content.heroSlides = content.heroSlides.filter((s) => s.id !== id);
  saveContent();
  renderContentHero();
}

function renderContentStory() {
  const story = content.story;
  const sections = story.sections.map((sec, i) => `<div class="content-item"><div class="content-item-head"><b>Section ${i + 1}</b><button class="btn btn-sm btn-danger" onclick="removeStorySection(${i})"><i class="fas fa-trash"></i></button></div><div class="form-group"><label>Heading</label><input value="${esc(sec.heading)}" onchange="updateStorySection(${i},'heading',this.value)"></div><div class="form-group"><label>Body</label><textarea rows="4" onchange="updateStorySection(${i},'body',this.value)">${esc(sec.body)}</textarea></div></div>`).join('');
  document.getElementById('storyEditor').innerHTML = `<div class="content-block"><h3>Page Hero</h3><div class="form-grid"><div class="form-group"><label>Hero Title</label><input value="${esc(story.heroTitle)}" onchange="updateStory('heroTitle',this.value)"></div><div class="form-group"><label>Hero Subtitle</label><input value="${esc(story.heroSub)}" onchange="updateStory('heroSub',this.value)"></div></div></div><div class="content-block"><h3>Story Sections <button class="btn btn-sm btn-outline" onclick="addStorySection()"><i class="fas fa-plus"></i> Add Section</button></h3>${sections}</div><div class="content-block"><h3>Campaign Box</h3><div class="form-grid"><div class="form-group full"><label>Title</label><input value="${esc(story.campaign.title)}" onchange="updateStoryCampaign('title',this.value)"></div><div class="form-group full"><label>Description</label><textarea rows="2" onchange="updateStoryCampaign('text',this.value)">${esc(story.campaign.text)}</textarea></div><div class="form-group"><label>Coupon Code</label><input value="${esc(story.campaign.code)}" onchange="updateStoryCampaign('code',this.value)"></div></div></div>`;
}

function updateStory(k, v) { content.story[k] = v; saveContent(); }
function updateStoryCampaign(k, v) { content.story.campaign[k] = v; saveContent(); }
function updateStorySection(i, k, v) { if (content.story.sections[i]) { content.story.sections[i][k] = v; saveContent(); } }
function addStorySection() { content.story.sections.push({ heading: 'New Section', body: 'Content here...' }); saveContent(); renderContentStory(); }
function removeStorySection(i) { content.story.sections.splice(i, 1); saveContent(); renderContentStory(); }

function renderContentTrust() {
  const trust = content.trust;
  const cards = trust.cards.map((c, i) => `<div class="content-item"><div class="content-item-head"><b>Card ${i + 1}</b><button class="btn btn-sm btn-danger" onclick="removeTrustCard(${i})"><i class="fas fa-trash"></i></button></div><div class="form-grid"><div class="form-group"><label>Icon class</label><input value="${esc(c.icon)}" onchange="updateTrustCard(${i},'icon',this.value)"></div><div class="form-group"><label>Title</label><input value="${esc(c.title)}" onchange="updateTrustCard(${i},'title',this.value)"></div><div class="form-group full"><label>Body</label><textarea rows="2" onchange="updateTrustCard(${i},'body',this.value)">${esc(c.body)}</textarea></div></div></div>`).join('');
  const badges = trust.certBadges.map((b, i) => `<div class="content-item" style="margin-bottom:8px;"><div style="display:grid;grid-template-columns:1fr 1fr 40px;gap:8px;align-items:center;"><input style="padding:8px 10px;background:var(--bg);border:1px solid var(--border-strong);border-radius:var(--r-sm);color:var(--text);" value="${esc(b.icon)}" onchange="updateCertBadge(${i},'icon',this.value)"><input style="padding:8px 10px;background:var(--bg);border:1px solid var(--border-strong);border-radius:var(--r-sm);color:var(--text);" value="${esc(b.label)}" onchange="updateCertBadge(${i},'label',this.value)"><button class="btn btn-sm btn-danger" onclick="removeCertBadge(${i})"><i class="fas fa-trash"></i></button></div></div>`).join('');
  document.getElementById('trustEditor').innerHTML = `<div class="content-block"><h3>Page Hero</h3><div class="form-grid"><div class="form-group"><label>Hero Title</label><input value="${esc(trust.heroTitle)}" onchange="updateTrust('heroTitle',this.value)"></div><div class="form-group"><label>Hero Subtitle</label><input value="${esc(trust.heroSub)}" onchange="updateTrust('heroSub',this.value)"></div></div></div><div class="content-block"><h3>Trust Cards <button class="btn btn-sm btn-outline" onclick="addTrustCard()"><i class="fas fa-plus"></i> Add Card</button></h3>${cards}</div><div class="content-block"><h3>Certification Badges <button class="btn btn-sm btn-outline" onclick="addCertBadge()"><i class="fas fa-plus"></i> Add Badge</button></h3>${badges}</div>`;
}

function updateTrust(k, v) { content.trust[k] = v; saveContent(); }
function updateTrustCard(i, k, v) { if (content.trust.cards[i]) { content.trust.cards[i][k] = v; saveContent(); } }
function addTrustCard() { content.trust.cards.push({ icon: 'fas fa-check', title: 'New Card', body: 'Description' }); saveContent(); renderContentTrust(); }
function removeTrustCard(i) { content.trust.cards.splice(i, 1); saveContent(); renderContentTrust(); }
function updateCertBadge(i, k, v) { if (content.trust.certBadges[i]) { content.trust.certBadges[i][k] = v; saveContent(); } }
function addCertBadge() { content.trust.certBadges.push({ icon: 'fas fa-certificate', label: 'New Badge' }); saveContent(); renderContentTrust(); }
function removeCertBadge(i) { content.trust.certBadges.splice(i, 1); saveContent(); renderContentTrust(); }