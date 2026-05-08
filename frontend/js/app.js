// ============================================
// App — Initialization, Toast, Modal, Utilities
// ============================================

// ---- Toast ----
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: '✅',
    error: '❌',
    info: 'ℹ️',
  };

  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = '0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ---- Modal ----
function hideModal() {
  document.getElementById('global-modal').style.display = 'none';
}

// Close modal on backdrop click
document.getElementById('global-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'global-modal') hideModal();
});

// ---- App Init ----
document.addEventListener('DOMContentLoaded', () => {
  // Login form
  document.getElementById('login-form')?.addEventListener('submit', handleLogin);

  // Auto-login check
  if (isLoggedIn()) {
    const user = getCurrentUser();
    if (user) {
      navigateByRole(user.role);
      return;
    }
  }

  // Show login
  showView('login-view');
  document.body.className = 'login-page';
});
