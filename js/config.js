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
    // Optional backend / shipping API base URL (e.g., Shadowfax / logistics proxy)
    apiBaseUrl: existing.apiBaseUrl || "",
    routes: {
      home: "/index.html",
      admin: "/admin.html",
      track: "/track.html",
      contact: "/contact.html",
      ...existing.routes,
    },
  };
})();