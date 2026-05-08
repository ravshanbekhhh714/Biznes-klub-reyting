// ============================================
// User Panel — Joriy Dars, Reyting, Jadval
// ============================================

async function initUser() {
  const user = getCurrentUser();
  if (user) {
    document.getElementById('user-name-display').textContent = user.ism;
    document.getElementById('user-avatar').textContent = user.ism.charAt(0).toUpperCase();
  }
  await Promise.all([loadJoriyDars(), loadUserReyting(), loadUserJadval()]);
}

function switchUserTab(tabId) {
  document.querySelectorAll('#user-view .tab-content').forEach(t => t.style.display = 'none');
  document.querySelectorAll('#user-view .tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).style.display = 'block';
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
}

// ---- JORIY DARS ----
async function loadJoriyDars() {
  const container = document.getElementById('joriy-dars-card');
  try {
    const data = await api('/jadval/joriy');
    if (!data.joriy) {
      container.innerHTML = `
        <div class="joriy-card-empty">
          <svg width="64" height="64" viewBox="0 0 20 20" fill="none"><rect x="3" y="4" width="14" height="13" rx="2" stroke="#c6c5d0" stroke-width="1.5"/><path d="M3 8h14M7 4v3m6-3v3" stroke="#c6c5d0" stroke-width="1.5" stroke-linecap="round"/></svg>
          <p>Hozircha dars rejalashtirilmagan</p>
        </div>`;
      return;
    }

    const j = data.joriy;
    const currentUser = getCurrentUser();
    const voted = localStorage.getItem(`voted_${currentUser.uid}_${j.id}`);
    const dateObj = new Date(j.sana + 'T00:00:00');
    const months = ['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];

    container.innerHTML = `
      <div class="joriy-card-content">
        <div class="joriy-card-top">
          <div>
            <div class="joriy-speaker">${j.speaker_ism}</div>
            <div class="joriy-mavzu">${j.mavzu}</div>
          </div>
          <div class="joriy-date-badge">
            <div style="font-size:1.5rem;line-height:1;">${dateObj.getDate()}</div>
            <div style="font-size:0.7rem;">${months[dateObj.getMonth()]}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:20px;">
          <span class="pill ${j.holat === 'tugallangan' ? 'pill-done' : 'pill-plan'}">${j.holat}</span>
        </div>
        ${currentUser.uid === j.speaker_uid
          ? '<div class="joriy-voted" style="background:var(--surface);color:var(--outline);border:1px solid var(--outline-variant);">⛔ Siz o\'z darsingizni baholay olmaysiz</div>'
          : voted 
            ? '<div class="joriy-voted">✅ Siz bu darsni baholadingiz</div>' 
            : `<button class="btn btn-accent btn-full" onclick="showBaholashModal('${j.id}')">
                ⭐ Baholash
              </button>`
        }
      </div>`;
  } catch (err) {
    container.innerHTML = `<div class="joriy-card-empty"><p>Xatolik: ${err.message}</p></div>`;
  }
}

function showBaholashModal(jadvalId) {
  const modal = document.getElementById('global-modal');
  const criteria = [
    { key: 'content', label: 'Kontent sifati', desc: 'Mavzuning foydali va boy bo\'lishi' },
    { key: 'delivery', label: 'Taqdimot uslubi', desc: 'Nutq va prezentatsiya sifati' },
    { key: 'vaqt', label: 'Vaqtni boshqarish', desc: 'Vaqtni to\'g\'ri taqsimlash' },
    { key: 'yangilik', label: 'Yangilik darajasi', desc: 'Yangi bilim va g\'oyalar' },
    { key: 'umumiy', label: 'Umumiy taassurot', desc: 'Darsdan umumiy qoniqish' },
  ];

  document.getElementById('modal-body').innerHTML = `
    <div class="modal-header">
      <h3>⭐ Anonim Baholash</h3>
      <button class="modal-close" onclick="hideModal()">&times;</button>
    </div>
    <p style="color:var(--on-surface-light);font-size:0.85rem;margin-bottom:20px;">
      Bahongiz to'liq anonim — kim baholaganini hech kim ko'rmaydi.
    </p>
    <form onsubmit="submitBaho(event, '${jadvalId}')">
      ${criteria.map(c => `
        <div class="star-group" style="margin-bottom:16px;">
          <label>${c.label}</label>
          <p style="font-size:0.75rem;color:var(--outline);margin-bottom:6px;">${c.desc}</p>
          <div class="star-input" id="stars-${c.key}">
            ${[1,2,3,4,5].map(n => `
              <button type="button" class="star-btn" data-key="${c.key}" data-value="${n}" onclick="setRating('${c.key}',${n})">★</button>
            `).join('')}
          </div>
          <input type="hidden" id="rating-${c.key}" value="0">
        </div>
      `).join('')}
      <div id="baho-submit-error" class="error-message" style="display:none;"></div>
      <button type="submit" class="btn btn-accent btn-full" id="baho-submit-btn">Baho Yuborish</button>
    </form>
  `;
  modal.style.display = 'flex';
}

function setRating(key, value) {
  document.getElementById(`rating-${key}`).value = value;
  const stars = document.querySelectorAll(`#stars-${key} .star-btn`);
  stars.forEach(s => {
    s.classList.toggle('active', parseInt(s.dataset.value) <= value);
  });
}

async function submitBaho(e, jadvalId) {
  e.preventDefault();
  const errorEl = document.getElementById('baho-submit-error');
  errorEl.style.display = 'none';

  const content = parseInt(document.getElementById('rating-content').value);
  const delivery = parseInt(document.getElementById('rating-delivery').value);
  const vaqt = parseInt(document.getElementById('rating-vaqt').value);
  const yangilik = parseInt(document.getElementById('rating-yangilik').value);
  const umumiy = parseInt(document.getElementById('rating-umumiy').value);

  if (!content || !delivery || !vaqt || !yangilik || !umumiy) {
    errorEl.textContent = 'Barcha mezonlarni baholang!';
    errorEl.style.display = 'block';
    return;
  }

  const btn = document.getElementById('baho-submit-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';

    try {
    await api('/baho', {
      method: 'POST',
      body: JSON.stringify({ jadval_id: jadvalId, content, delivery, vaqt, yangilik, umumiy }),
    });
    const user = getCurrentUser();
    localStorage.setItem(`voted_${user.uid}_${jadvalId}`, 'true');
    hideModal();
    showToast('Baho muvaffaqiyatli qabul qilindi! 🎉', 'success');
    await loadJoriyDars();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
    btn.disabled = false;
    btn.innerHTML = 'Baho Yuborish';
  }
}

// ---- REYTING ----
async function loadUserReyting() {
  try {
    const data = await api('/reyting');
    renderReytingCards(data.reyting || [], 'reyting-cards-user');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---- JADVAL ----
async function loadUserJadval() {
  try {
    const data = await api('/jadval');
    const jadval = data.jadval || [];
    const container = document.getElementById('user-jadval-list');
    const months = ['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];

    if (jadval.length === 0) {
      container.innerHTML = '<div style="text-align:center;padding:48px;color:var(--outline)">Jadval topilmadi</div>';
      return;
    }

    container.innerHTML = jadval.map(j => {
      const d = new Date(j.sana + 'T00:00:00');
      return `
        <div class="jadval-item">
          <div class="jadval-date">
            <div class="jadval-date-day">${d.getDate()}</div>
            <div class="jadval-date-month">${months[d.getMonth()]}</div>
          </div>
          <div class="jadval-info">
            <div class="jadval-speaker-name">${j.speaker_ism}</div>
            <div class="jadval-mavzu-text">${j.mavzu}</div>
          </div>
          <span class="pill ${j.holat === 'tugallangan' ? 'pill-done' : 'pill-plan'}">${j.holat}</span>
        </div>`;
    }).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
