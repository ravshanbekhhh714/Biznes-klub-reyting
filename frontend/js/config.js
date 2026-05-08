// API konfiguratsiyasi
const isProduction = !window.location.hostname.includes('localhost');
const CONFIG = {
  API_URL: isProduction ? 'https://biznes-klub-reyting-production.up.railway.app/api' : 'http://localhost:5005/api',
  TOKEN_KEY: 'biznes_klub_token',
  USER_KEY: 'biznes_klub_user',
};

// API helper
async function api(endpoint, options = {}) {
  const token = localStorage.getItem(CONFIG.TOKEN_KEY);
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${CONFIG.API_URL}${endpoint}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi');
  return data;
}
