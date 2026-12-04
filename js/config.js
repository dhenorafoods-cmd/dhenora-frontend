// js/config.js
(() => {
  const existing = window.DHENORA_CONFIG || {};

  window.DHENORA_CONFIG = {
    appName: existing.appName || "Dhenora",
    currency: existing.currency || "INR",
    locale: existing.locale || "en-IN",
    // Replace with your real Supabase project URL and anon key (or inject via build/env)
    supabaseUrl: existing.supabaseUrl || "",
    supabaseAnonKey: existing.supabaseAnonKey || "",
    // Backend / Render proxy base URL
    apiBaseUrl: existing.apiBaseUrl || "/api",
    API_BASE: existing.API_BASE || existing.apiBaseUrl || "/api",
    // Google OAuth Web Client ID for Sign In With Google
    GOOGLE_CLIENT_ID: existing.GOOGLE_CLIENT_ID || "",
    CASHFREE_MODE: existing.CASHFREE_MODE || "sandbox",
    STORE_LOCATION: existing.STORE_LOCATION || { lat: 12.8171, lng: 74.8606 },
    DELIVERY_RADIUS_KM: existing.DELIVERY_RADIUS_KM || 15,
    SUPPORT_WA: existing.SUPPORT_WA || "https://wa.me/message/2B2AH7JDPJPPF1",
    SUPPORT_PHONE: existing.SUPPORT_PHONE || "+917676744265",
    SUPPORT_EMAIL: existing.SUPPORT_EMAIL || "dhenorafoods@gmail.com",
    routes: {
      home: "/index.html",
      admin: "/admin.html",
      track: "/track.html",
      contact: "/contact.html",
      ...existing.routes,
    },
  };

  if (
    window.supabase &&
    typeof window.supabase.createClient === "function" &&
    window.DHENORA_CONFIG.supabaseUrl &&
    window.DHENORA_CONFIG.supabaseAnonKey &&
    !window.sb
  ) {
    window.sb = window.supabase.createClient(
      window.DHENORA_CONFIG.supabaseUrl,
      window.DHENORA_CONFIG.supabaseAnonKey
    );
  }
})();