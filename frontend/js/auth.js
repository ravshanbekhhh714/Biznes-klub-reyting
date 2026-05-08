// ============================================
// Auth moduli — Login, Logout, Session
// ============================================

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  const errorEl = document.getElementById('login-error');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';
  errorEl.style.display = 'none';

  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    localStorage.setItem(CONFIG.TOKEN_KEY, data.token);
    localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(data.user));
    showToast('Muvaffaqiyatli kirdingiz!', 'success');
    navigateByRole(data.user.role);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Kirish</span><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 10h12m-4-4l4 4-4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
}


function logout() {
  localStorage.removeItem(CONFIG.TOKEN_KEY);
  localStorage.removeItem(CONFIG.USER_KEY);
  showView('login-view');
  document.body.className = 'login-page';
  showToast('Tizimdan chiqdingiz', 'info');
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.USER_KEY));
  } catch { return null; }
}

function isLoggedIn() {
  return !!localStorage.getItem(CONFIG.TOKEN_KEY);
}

function navigateByRole(role) {
  if (role === 'admin') {
    showView('admin-view');
    document.body.className = '';
    initAdmin();
  } else {
    showView('user-view');
    document.body.className = '';
    initUser();
  }
}

function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => {
    v.style.display = 'none';
    v.classList.remove('active');
  });
  const el = document.getElementById(viewId);
  el.style.display = 'flex';
  el.classList.add('active');
}

function togglePassword() {
  const inp = document.getElementById('login-password');
  inp.type = inp.type === 'password' ? 'text' : 'password';
}
