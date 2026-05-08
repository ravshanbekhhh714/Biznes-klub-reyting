// ============================================
// Admin Panel — A'zolar, Jadval, Baholar, Reyting
// ============================================

let allMembers = [];
let allJadval = [];

async function initAdmin() {
  const user = getCurrentUser();
  if (user) {
    document.getElementById('admin-name').textContent = user.ism;
    document.getElementById('admin-avatar').textContent = user.ism.charAt(0).toUpperCase();
  }
  await Promise.all([loadMembers(), loadAdminJadval(), loadAdminReyting()]);
  populateBahoDarsSelect();
}

function switchAdminTab(tabId) {
  document.querySelectorAll('#admin-view .tab-content').forEach(t => t.style.display = 'none');
  document.querySelectorAll('#admin-view .nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(tabId).style.display = 'block';
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
}

// ---- A'ZOLAR ----
async function loadMembers() {
  try {
    const data = await api('/users');
    allMembers = data.users || [];
    renderMembers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderMembers() {
  const tbody = document.getElementById('members-table-body');
  const admins = allMembers.filter(m => m.role === 'admin');
  const users = allMembers.filter(m => m.role === 'user');

  document.getElementById('total-members').textContent = allMembers.length;
  document.getElementById('total-speakers').textContent = users.length;
  document.getElementById('total-admins').textContent = admins.length;

  if (allMembers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">A\'zolar topilmadi</td></tr>';
    return;
  }

  tbody.innerHTML = allMembers.map((m, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${m.ism}</strong></td>
      <td>${m.email}</td>
      <td><span class="pill ${m.role === 'admin' ? 'pill-admin' : 'pill-user'}">${m.role}</span></td>
      <td>${m.createdAt ? new Date(m.createdAt).toLocaleDateString('uz') : '-'}</td>
      <td>
        ${m.role !== 'admin' ? `<button class="btn btn-danger btn-sm" onclick="deleteMember('${m.uid}')">O'chirish</button>` : '<span style="color:var(--outline)">—</span>'}
      </td>
    </tr>
  `).join('');
}

function showAddMember() {
  const modal = document.getElementById('global-modal');
  document.getElementById('modal-body').innerHTML = `
    <div class="modal-header">
      <h3>Yangi A'zo Qo'shish</h3>
      <button class="modal-close" onclick="hideModal()">&times;</button>
    </div>
    <form id="add-member-form" onsubmit="addMember(event)">
      <div class="form-group">
        <label>To'liq ism</label>
        <input type="text" id="new-member-ism" placeholder="Alisher Karimov" required>
      </div>
      <div class="form-group">
        <label>Email</label>
        <input type="email" id="new-member-email" placeholder="alisher@email.com" required>
      </div>
      <div class="form-group">
        <label>Rol</label>
        <select id="new-member-role" class="select-input" required>
          <option value="user">Oddiy A'zo (Speaker/Baho beruvchi)</option>
          <option value="admin">Administrator</option>
        </select>
      </div>
      <div class="form-group">
        <label>Parol</label>
        <input type="password" id="new-member-password" placeholder="Kamida 6 belgi" required minlength="6">
      </div>
      <div id="add-member-error" class="error-message" style="display:none;"></div>
      <button type="submit" class="btn btn-primary btn-full">Qo'shish</button>
    </form>
  `;
  modal.style.display = 'flex';
}

async function addMember(e) {
  e.preventDefault();
  const errorEl = document.getElementById('add-member-error');
  errorEl.style.display = 'none';

  try {
    await api('/users', {
      method: 'POST',
      body: JSON.stringify({
        ism: document.getElementById('new-member-ism').value.trim(),
        email: document.getElementById('new-member-email').value.trim(),
        role: document.getElementById('new-member-role').value,
        password: document.getElementById('new-member-password').value,
      }),
    });
    hideModal();
    showToast("A'zo muvaffaqiyatli qo'shildi! ✅", 'success');
    await loadMembers();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}

async function deleteMember(uid) {
  if (!confirm("Bu a'zoni o'chirishni xohlaysizmi?")) return;
  try {
    await api(`/users/${uid}`, { method: 'DELETE' });
    showToast("A'zo o'chirildi", 'success');
    await loadMembers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---- JADVAL ----
async function loadAdminJadval() {
  try {
    const data = await api('/jadval');
    allJadval = data.jadval || [];
    renderAdminJadval();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderAdminJadval() {
  const tbody = document.getElementById('jadval-table-body');
  if (allJadval.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Darslar topilmadi</td></tr>';
    return;
  }

  tbody.innerHTML = allJadval.map((j, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${j.sana}</td>
      <td><strong>${j.speaker_ism}</strong></td>
      <td>${j.mavzu}</td>
      <td><span class="pill ${j.holat === 'tugallangan' ? 'pill-done' : 'pill-plan'}">${j.holat}</span></td>
      <td>
        <div style="display:flex;gap:6px;">
          ${j.holat !== 'tugallangan' ? `<button class="btn btn-accent btn-sm" onclick="completeLesson('${j.id}')">✓</button>` : ''}
          <button class="btn btn-danger btn-sm" onclick="deleteLesson('${j.id}')">✕</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function showAddLesson() {
  const speakers = allMembers.filter(m => m.role === 'user');
  const modal = document.getElementById('global-modal');
  document.getElementById('modal-body').innerHTML = `
    <div class="modal-header">
      <h3>Yangi Dars Qo'shish</h3>
      <button class="modal-close" onclick="hideModal()">&times;</button>
    </div>
    <form id="add-lesson-form" onsubmit="addLesson(event)">
      <div class="form-group">
        <label>Sana</label>
        <input type="date" id="new-lesson-sana" required>
      </div>
      <div class="form-group">
        <label>Speaker</label>
        <select id="new-lesson-speaker" class="select-input" required>
          <option value="">-- Tanlang --</option>
          ${speakers.map(s => `<option value="${s.uid}" data-ism="${s.ism}">${s.ism}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Mavzu</label>
        <input type="text" id="new-lesson-mavzu" placeholder="Marketing asoslari" required>
      </div>
      <div id="add-lesson-error" class="error-message" style="display:none;"></div>
      <button type="submit" class="btn btn-primary btn-full">Qo'shish</button>
    </form>
  `;
  modal.style.display = 'flex';
}

async function addLesson(e) {
  e.preventDefault();
  const errorEl = document.getElementById('add-lesson-error');
  errorEl.style.display = 'none';

  const speakerSelect = document.getElementById('new-lesson-speaker');
  const selectedOption = speakerSelect.options[speakerSelect.selectedIndex];

  try {
    await api('/jadval', {
      method: 'POST',
      body: JSON.stringify({
        sana: document.getElementById('new-lesson-sana').value,
        speaker_uid: speakerSelect.value,
        speaker_ism: selectedOption.dataset.ism,
        mavzu: document.getElementById('new-lesson-mavzu').value.trim(),
      }),
    });
    hideModal();
    showToast("Dars muvaffaqiyatli qo'shildi! 📅", 'success');
    await loadAdminJadval();
    populateBahoDarsSelect();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}

async function completeLesson(id) {
  try {
    await api(`/jadval/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ holat: 'tugallangan' }),
    });
    showToast("Dars tugallandi ✅", 'success');
    await loadAdminJadval();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteLesson(id) {
  if (!confirm("Bu darsni o'chirishni xohlaysizmi?")) return;
  try {
    await api(`/jadval/${id}`, { method: 'DELETE' });
    showToast("Dars o'chirildi", 'success');
    await loadAdminJadval();
    populateBahoDarsSelect();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---- BAHOLAR ----
function populateBahoDarsSelect() {
  const select = document.getElementById('baho-dars-select');
  select.innerHTML = '<option value="">-- Darsni tanlang --</option>' +
    allJadval.map(j => `<option value="${j.id}">${j.sana} — ${j.speaker_ism}: ${j.mavzu}</option>`).join('');
}

async function loadBahoStats() {
  const jadvalId = document.getElementById('baho-dars-select').value;
  const container = document.getElementById('baho-stats-container');
  if (!jadvalId) { container.style.display = 'none'; return; }

  try {
    const data = await api(`/baho/${jadvalId}`);
    container.style.display = 'block';

    if (!data.stats) {
      container.innerHTML = '<div class="card"><div style="padding:48px;text-align:center;color:var(--outline)">Bu darsga hali baho berilmagan</div></div>';
      return;
    }

    const s = data.stats;
    document.getElementById('stat-content').textContent = s.content_avg;
    document.getElementById('stat-delivery').textContent = s.delivery_avg;
    document.getElementById('stat-vaqt').textContent = s.vaqt_avg;
    document.getElementById('stat-yangilik').textContent = s.yangilik_avg;
    document.getElementById('stat-umumiy').textContent = s.umumiy_avg;
    document.getElementById('baho-count').textContent = `${s.jami} ta baho`;

    const bars = [
      { label: 'Kontent', value: s.content_avg },
      { label: 'Taqdimot', value: s.delivery_avg },
      { label: 'Vaqt', value: s.vaqt_avg },
      { label: 'Yangilik', value: s.yangilik_avg },
      { label: 'Umumiy', value: s.umumiy_avg },
    ];

    document.getElementById('baho-bars-container').innerHTML = bars.map(b => `
      <div class="baho-bar-row">
        <span class="baho-bar-label">${b.label}</span>
        <div class="baho-bar-track"><div class="baho-bar-fill" style="width:${(b.value / 5) * 100}%"></div></div>
        <span class="baho-bar-value">${b.value}</span>
      </div>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---- REYTING ----
async function loadAdminReyting() {
  try {
    const data = await api('/reyting');
    renderReytingCards(data.reyting || [], 'reyting-cards-admin');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderReytingCards(reyting, containerId) {
  const el = document.getElementById(containerId);
  if (reyting.length === 0) {
    el.innerHTML = '<div style="text-align:center;padding:48px;color:var(--outline)">Reyting ma\'lumotlari topilmadi</div>';
    return;
  }

  el.innerHTML = reyting.map((r, i) => {
    const rank = i + 1;
    const rankClass = rank <= 3 ? `top-${rank}` : '';
    const rankBadge = rank <= 3 ? `rank-${rank}` : 'rank-default';
    const pct = ((r.ortacha_ball / 5) * 100).toFixed(0);

    return `
      <div class="reyting-card ${rankClass}">
        <div class="reyting-rank ${rankBadge}">${rank}</div>
        <div class="reyting-info">
          <div class="reyting-name">${r.ism}</div>
          <div class="reyting-meta">${r.jami_darslar} dars · ${r.jami_baholar} baho</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="reyting-score">
          <div class="reyting-score-value" style="color:${rank === 1 ? 'var(--accent)' : 'var(--on-surface)'}">${r.ortacha_ball}</div>
          <div class="reyting-score-label">${pct}%</div>
        </div>
      </div>
    `;
  }).join('');
}

function exportCSV() {
  const rows = [['#', 'Ism', 'O\'rtacha Ball', 'Darslar', 'Baholar', 'Eng Yuqori']];
  const cards = document.querySelectorAll('#reyting-cards-admin .reyting-card');

  cards.forEach((card, i) => {
    const name = card.querySelector('.reyting-name')?.textContent || '';
    const score = card.querySelector('.reyting-score-value')?.textContent || '';
    const meta = card.querySelector('.reyting-meta')?.textContent || '';
    rows.push([i + 1, name, score, meta, '', '']);
  });

  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `biznesklub_reyting_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV yuklab olindi 📥', 'success');
}
