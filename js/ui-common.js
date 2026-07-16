// ═══ TOAST ═══════════════════════════════════════════════════════════════════

function toast(msg, type = 'success') {
  const tc = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;

  const icons = {
    success: 'check-circle',
    error:   'x-circle',
    warning: 'alert-triangle',
    info:    'info',
  };
  el.innerHTML = `<i data-lucide="${icons[type] || 'info'}" class="icon"></i>${msg}`;

  tc.appendChild(el);
  refreshIcons();
  setTimeout(() => {
    el.style.animation = 'fadeIn 0.2s ease reverse';
    setTimeout(() => el.remove(), 200);
  }, 3500);
}

// ═══ CONFIRM ═════════════════════════════════════════════════════════════════

function confirm(title, msg, cb) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-msg').textContent = msg;
  document.getElementById('confirmOverlay').classList.add('open');
  document.getElementById('confirm-ok').onclick = () => {
    closeConfirm();
    cb();
  };
}

function closeConfirm() {
  document.getElementById('confirmOverlay').classList.remove('open');
}

// ═══ NAVIGATION ══════════════════════════════════════════════════════════════

const PAGE_TITLES = {
  dashboard:   { title: 'PET Saude Digital', sub: '' },
  classes:     { title: 'Turmas',            sub: '' },
  classDetail: { title: '',                  sub: '' },
  users:       { title: 'Participantes',     sub: '' },
  reports:     { title: 'Relatorios',        sub: '' },
};

// ═══ ICONES (Lucide) ════════════════════════════════════════════════════════

let _iconsRefreshTimer = null;
function refreshIcons() {
  clearTimeout(_iconsRefreshTimer);
  _iconsRefreshTimer = setTimeout(() => {
    if (window.lucide) lucide.createIcons();
  }, 30);
}

if (typeof MutationObserver !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) lucide.createIcons();
    const observer = new MutationObserver(refreshIcons);
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

function navigate(page, extra) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.mnav-item').forEach(n => n.classList.remove('active'));

  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');

  const navMap = { dashboard: 'dashboard', classes: 'classes', classDetail: 'classes', users: 'users', reports: 'reports' };
  const navTarget = navMap[page] || page;
  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.getAttribute('onclick')?.includes(`'${navTarget}'`)) n.classList.add('active');
  });
  const mnavEl = document.getElementById('mnav-' + navTarget);
  if (mnavEl) mnavEl.classList.add('active');

  document.getElementById('mainScroll').scrollTo(0, 0);

  if      (page === 'dashboard')   renderDashboard();
  else if (page === 'classes')     renderClasses();
  else if (page === 'classDetail') { detailClassId = extra; renderClassDetail(); }
  else if (page === 'users')       renderUsers();
  else if (page === 'reports')     renderReports();

  updateMobileHeader(page);
}

function updateMobileHeader(page) {
  const titleMap = {
    dashboard:   'PET Saude Digital',
    classes:     'Turmas',
    classDetail: document.getElementById('detail-title')?.textContent || 'Turma',
    users:       'Participantes',
    reports:     'Relatorios',
  };
  document.getElementById('mobileTitle').textContent = titleMap[page] || '';

  const actionsEl = document.getElementById('mobileHeaderActions');
  actionsEl.innerHTML = '';

  if (page === 'classes') {
    actionsEl.innerHTML = `<button class="btn btn-primary btn-sm" onclick="openClassForm()">
      <i data-lucide="plus" class="icon" style="width:14px;height:14px"></i>Nova
    </button>`;
  } else if (page === 'users') {
    actionsEl.innerHTML = `<button class="btn btn-primary btn-sm" onclick="openUserForm()">
      <i data-lucide="user-plus" class="icon" style="width:14px;height:14px"></i>Novo
    </button>`;
  } else if (page === 'classDetail') {
    actionsEl.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="navigate('classes')" style="margin-right:6px">
        <i data-lucide="chevron-left" class="icon" style="width:13px;height:13px"></i>
      </button>
      <button class="btn btn-success btn-sm" onclick="exportClassPDF()">PDF</button>`;
  } else if (page === 'dashboard') {
    actionsEl.innerHTML = `<button class="icon-btn" onclick="openSettings()">
      <i data-lucide="settings" class="icon" style="width:16px;height:16px"></i>
    </button>`;
  }
  refreshIcons();
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// ═══ SETTINGS ════════════════════════════════════════════════════════════════

function openSettings() {
  document.getElementById('cfg-apiKey').value = settings.apiKey || '';
  document.getElementById('cfg-projectId').value = settings.projectId || '';
  document.getElementById('cfg-appId').value = settings.appId || '';
  document.getElementById('cfg-googleClientId').value = settings.googleClientId || '';
  document.getElementById('cfg-driveFolderName').value = settings.driveFolderName || 'PET Saude Digital - Materiais';
  updateSyncStatus();
  renderSettingsWorkshops();
  renderLiteracyEditor();
  openModal('settingsModal');
}

function renderLiteracyEditor() {
  const container = document.getElementById('cfg-literacy-list');
  if (!container) return;
  container.innerHTML = LITERACY.map((l, i) => `
    <div style="border:1.5px solid ${LITERACY_BORDER[i]};border-radius:var(--radius-lg);padding:14px;margin-bottom:10px;background:${LITERACY_BG[i]};">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        <div style="width:10px;height:10px;border-radius:50%;background:${LITERACY_COLORS[i]};flex-shrink:0"></div>
        <input id="lit-name-${i}" value="${l}" style="border:1px solid ${LITERACY_BORDER[i]};border-radius:var(--radius-sm);padding:6px 12px;font-size:13px;font-weight:700;color:${LITERACY_COLORS[i]};background:white;flex:1;outline:none;font-family:inherit" />
      </div>
      <textarea id="lit-desc-${i}" rows="2" style="width:100%;border:1px solid ${LITERACY_BORDER[i]};border-radius:var(--radius-sm);padding:8px 12px;font-size:12px;color:var(--text-secondary);background:white;resize:vertical;outline:none;font-family:inherit;line-height:1.5;box-sizing:border-box">${LITERACY_DESC[i] || ''}</textarea>
    </div>
  `).join('');
}

function saveLiteracyLevels() {
  for (let i = 0; i < LITERACY.length; i++) {
    const nameEl = document.getElementById('lit-name-' + i);
    const descEl = document.getElementById('lit-desc-' + i);
    if (nameEl) LITERACY[i] = nameEl.value.trim() || LITERACY[i];
    if (descEl) LITERACY_DESC[i] = descEl.value.trim();
  }
  toast('Niveis de letramento atualizados!', 'success');
}

function updateSyncStatus() {
  const dot = document.getElementById('syncDot');
  const txt = document.getElementById('syncText');
  if (settings.apiKey && settings.projectId) {
    dot.className = 'sync-dot ok';
    txt.textContent = 'Firebase';
  } else {
    dot.className = 'sync-dot';
    txt.textContent = 'Local';
  }
}
