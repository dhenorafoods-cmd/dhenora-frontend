function renderShipping() {
  document.getElementById('sfApiKey').value = integrations.sfApiKey || '';
  document.getElementById('sfEnv').value = integrations.sfEnv || 'staging';
  document.getElementById('sfBrandId').value = integrations.sfBrandId || '';
  document.getElementById('sfPickupLat').value = integrations.sfPickupLat || '12.8171';
  document.getElementById('sfPickupLng').value = integrations.sfPickupLng || '74.8606';
  document.getElementById('sfRadius').value = integrations.sfRadius || '15';
  const status = integrations.sfApiKey ? 'Active' : 'Not Configured';
  const el = document.getElementById('sfStatus');
  if (el) {
    el.textContent = status;
    el.className = 'int-status' + (status === 'Active' ? '' : ' inactive');
  }
}

async function saveShippingSettings() {
  integrations.sfApiKey = document.getElementById('sfApiKey').value.trim();
  integrations.sfEnv = document.getElementById('sfEnv').value;
  integrations.sfBrandId = document.getElementById('sfBrandId').value.trim();
  integrations.sfPickupLat = document.getElementById('sfPickupLat').value.trim();
  integrations.sfPickupLng = document.getElementById('sfPickupLng').value.trim();
  integrations.sfRadius = document.getElementById('sfRadius').value.trim();
  saveIntegrations();
  try {
    await apiFetch('/admin/settings/shipping', { method: 'PUT', body: JSON.stringify(integrations) });
  } catch {}
  renderShipping();
  showToast('Shadowfax settings saved');
}

async function checkShadowfaxServiceability() {
  const pin = document.getElementById('sfCheckPin').value.trim();
  if (!/^\d{6}$/.test(pin)) return showToast('Enter a valid 6-digit pincode', 'error');
  try {
    const res = await apiFetch(`/admin/shipping/serviceability?pincode=${pin}`);
    showToast(res.serviceable ? `Pincode ${pin} is serviceable via Shadowfax` : `Pincode ${pin} is not serviceable`, res.serviceable ? '' : 'warn');
  } catch (err) {
    showToast(err.message || 'Serviceability check failed', 'error');
  }
}

async function bookShadowfaxOrder(orderId) {
  const order = (store.orders || []).find((o) => o.id === orderId);
  if (!order) return;
  try {
    const res = await apiFetch(`/admin/orders/${encodeURIComponent(orderId)}/book-shipping`, {
      method: 'POST',
      body: JSON.stringify({ order })
    });
    const awb = res.awb_number || (res.data && res.data.awb_number) || res.trackingId;
    if (!awb) throw new Error('Shadowfax did not return an AWB number');

    order.tracking = {
      courier: 'Shadowfax',
      trackingId: awb,
      sortCode: (res.data && res.data.sort_code) || '',
      dispatchedAt: new Date().toISOString()
    };
    if (order.status === 'Confirmed' || order.status === 'Packed') {
      order.status = 'Dispatched';
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({ status: 'Dispatched', date: new Date().toISOString() });
    }
    saveStore();
    showToast('Shadowfax AWB assigned: ' + awb);
    renderOrders();
    openOrderModal(orderId);
  } catch (err) {
    showToast(err.message || 'Failed to book Shadowfax shipment', 'error');
  }
}

async function generateShippingLabel(orderId) {
  const order = (store.orders || []).find((o) => o.id === orderId);
  if (!order) return;
  const awb = order.tracking && order.tracking.trackingId;
  if (!awb) return showToast('Book shipment or assign AWB first', 'warn');

  try {
    const res = await apiFetch(`/admin/orders/${encodeURIComponent(orderId)}/label`, {
      method: 'POST',
      body: JSON.stringify({ awb_number: awb, file_type: 'pdf' })
    });
    const labelUrl = res.label_url || (res.data && res.data.label_url);
    if (!labelUrl) throw new Error('Label URL missing from Shadowfax response');
    order.tracking.labelUrl = labelUrl;
    saveStore();
    window.open(labelUrl, '_blank', 'noopener,noreferrer');
    showToast('Shipping label PDF generated');
  } catch (err) {
    showToast(err.message || 'Failed to generate label', 'error');
  }
}