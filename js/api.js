// ==========================================
// DHENORA API WRAPPER
// ==========================================

// 🚨 ACTION REQUIRED: Replace this with your actual Render URL once deployed!
// Format: 'https://your-backend-name.onrender.com'
const PRODUCTION_API_URL = 'https://dhenora-api.onrender.com'; 

// Auto-detect environment (Localhost vs Vercel)
// If you are testing on your computer, it hits localhost:3000. 
// If you are live, it hits your Render URL.
const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

// Set the base URL globally so other scripts can use it if needed
window.__API_BASE__ = isLocalhost ? 'http://localhost:3000' : PRODUCTION_API_URL;

console.log(`📡 API Base URL set to: ${window.__API_BASE__}`);

// The main fetch wrapper
window.api = async function api(path, opts = {}) {
  const base = window.__API_BASE__;
  
  // Get the current Supabase session token
  const { data: { session } } = await window.__supabase.auth.getSession();

  try {
    const res = await fetch(base + path, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        // Automatically attach the token if the user is logged in
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        ...(opts.headers || {}),
      },
    });

    // Read the response as text first to prevent crash on empty bodies (like 204 No Content)
    const text = await res.text();
    let body;
    
    try { 
      body = text ? JSON.parse(text) : null; 
    } catch (parseError) { 
      throw new Error(`Server returned bad JSON (${res.status}): ${text.slice(0, 100)}`); 
    }

    // If the server returns a 4xx or 5xx error, throw it so the UI can catch it
    if (!res.ok) {
      const errorMessage = body?.error || body?.message || `HTTP Error ${res.status}`;
      throw new Error(errorMessage);
    }

    return body;
    
  } catch (error) {
    // Check if the server is completely offline (Render free tier sleep)
    if (error.message.includes('Failed to fetch')) {
      console.error("🔴 Network Error: Is your Render backend running? It might be asleep.");
      throw new Error("Cannot connect to the server. Please try again in a moment.");
    }
    
    // Log and re-throw for the UI to handle
    console.error(`API Error [${opts.method || 'GET'} ${path}]:`, error.message);
    throw error;
  }
};