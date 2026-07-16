// ═══ MATERIAIS / GOOGLE DRIVE ════════════════════════════════════════════════

let currentMatKey = null;
let selectedFile = null;
let driveAccessToken = null;
let driveUserName = null;
let driveFolderId = null;
let editingWsSessions = [];

// ═══ FILE TYPE ICONS ═════════════════════════════════════════════════════════

function matIcon(filename, color) {
  const ext = (filename || '').split('.').pop().toLowerCase();
  const c = color || 'var(--text-tertiary)';
  if (['ppt','pptx'].includes(ext))
    return `<i data-lucide="presentation" class="icon" style="color:${c}"></i>`;
  if (['pdf'].includes(ext))
    return `<i data-lucide="file-text" class="icon" style="color:${c}"></i>`;
  if (['doc','docx'].includes(ext))
    return `<i data-lucide="file-type" class="icon" style="color:${c}"></i>`;
  if (['mp4','mov','avi','mkv','webm'].includes(ext))
    return `<i data-lucide="video" class="icon" style="color:${c}"></i>`;
  if (['png','jpg','jpeg','gif','webp','svg'].includes(ext))
    return `<i data-lucide="image" class="icon" style="color:${c}"></i>`;
  return `<i data-lucide="file" class="icon" style="color:${c}"></i>`;
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ═══ OAUTH2 ══════════════════════════════════════════════════════════════════

function driveSignIn() {
  const clientId = settings.googleClientId;
  if (!clientId) { toast('Configure o Client ID do Google em Configuracoes.', 'error'); return; }
  const scope = 'https://www.googleapis.com/auth/drive.file';
  const redirectUri = window.location.origin + window.location.pathname;
  const state = 'mat_oauth_' + Date.now();
  sessionStorage.setItem('mat_oauth_state', state);
  sessionStorage.setItem('mat_oauth_return', window.location.href);
  const params = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: 'token', scope, state, prompt: 'select_account consent', include_granted_scopes: 'true' });

  const popup = window.open('https://accounts.google.com/logout', '_blank', 'width=1,height=1,left=-1000,top=-1000');
  setTimeout(() => {
    try { if (popup && !popup.closed) popup.close(); } catch (e) {}
    window.location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + params;
  }, 1500);
}

function driveSignOut() {
  driveAccessToken = null;
  driveUserName = null;
  driveFolderId = null;
  updateMatAuthUI();
  const popup = window.open('https://accounts.google.com/logout', '_blank', 'width=1,height=1,left=-1000,top=-1000');
  setTimeout(() => { try { if (popup && !popup.closed) popup.close(); } catch (e) {} }, 2000);
  toast('Desconectado. Clique em Conectar para escolher outra conta.', 'info');
}

function driveHandleRedirect() {
  const hash = window.location.hash;
  if (!hash || !hash.includes('access_token')) return;
  const params = new URLSearchParams(hash.slice(1));
  const token = params.get('access_token');
  const state = params.get('state');
  const savedState = sessionStorage.getItem('mat_oauth_state');
  if (!token || state !== savedState) return;
  history.replaceState(null, '', window.location.pathname + window.location.search);
  driveAccessToken = token;
  sessionStorage.removeItem('mat_oauth_state');
  fetch('https://www.googleapis.com/oauth2/v1/userinfo?alt=json', { headers: { Authorization: 'Bearer ' + token } })
    .then(r => r.json())
    .then(info => {
      driveUserName = info.name || info.email || 'Google';
      const matKey = sessionStorage.getItem('mat_pending_key');
      if (matKey) { sessionStorage.removeItem('mat_pending_key'); openMaterialsModal(matKey); }
    })
    .catch(() => {});
}

// ═══ UI STATE ════════════════════════════════════════════════════════════════

function updateMatAuthUI() {
  const hasClientId = !!settings.googleClientId;
  const isSignedIn = !!driveAccessToken;
  document.getElementById('mat-auth-notice').style.display = hasClientId ? 'none' : 'block';
  document.getElementById('mat-auth-btn-wrap').style.display = hasClientId && !isSignedIn ? 'block' : 'none';
  document.getElementById('mat-user-row').style.display = isSignedIn ? 'flex' : 'none';
  document.getElementById('mat-upload-section').style.display = isSignedIn ? 'block' : 'none';
  if (isSignedIn && driveUserName) document.getElementById('mat-user-name').textContent = driveUserName;
}

// ═══ OPEN MODAL ══════════════════════════════════════════════════════════════

function openMaterialsModal(matKey) {
  currentMatKey = matKey;
  selectedFile = null;
  const parts = matKey.split('__');
  const wsId = parts[0];
  const sessionName = parts.slice(1).join('__');
  const ws = WORKSHOPS.find(w => w.id === wsId);
  document.getElementById('materialsModalTitle').textContent = 'Materiais - ' + (ws?.shortLabel || wsId);
  document.getElementById('materialsModalSub').textContent = sessionName;
  document.getElementById('mat-file-preview').style.display = 'none';
  document.getElementById('mat-upload-btn').style.display = 'none';
  document.getElementById('mat-progress-wrap').style.display = 'none';
  updateMatAuthUI();
  renderMaterialsList();
  openModal('materialsModal');
}

// ═══ FILE HANDLING ═══════════════════════════════════════════════════════════

function handleFileSelected(event) {
  const file = event.target.files[0];
  if (!file) return;
  setSelectedFile(file);
}

function handleFileDrop(event) {
  event.preventDefault();
  const file = event.dataTransfer.files[0];
  if (!file) return;
  setSelectedFile(file);
}

function setSelectedFile(file) {
  selectedFile = file;
  document.getElementById('mat-file-name').textContent = file.name;
  document.getElementById('mat-file-size').textContent = formatBytes(file.size);
  document.getElementById('mat-file-preview').style.display = 'block';
  document.getElementById('mat-upload-btn').style.display = '';
  document.getElementById('mat-progress-wrap').style.display = 'none';
}

function clearFileSelection() {
  selectedFile = null;
  document.getElementById('mat-file-preview').style.display = 'none';
  document.getElementById('mat-upload-btn').style.display = 'none';
  document.getElementById('mat-file-input').value = '';
}

// ═══ DRIVE UPLOAD ════════════════════════════════════════════════════════════

async function getOrCreateDriveFolder() {
  if (driveFolderId) return driveFolderId;
  const folderName = settings.driveFolderName || 'PET Saude Digital - Materiais';
  const token = driveAccessToken;

  const q = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${folderName}' and trashed=false`);
  const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, { headers: { Authorization: 'Bearer ' + token } });
  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) { driveFolderId = searchData.files[0].id; return driveFolderId; }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: folderName, mimeType: 'application/vnd.google-apps.folder' }),
  });
  const createData = await createRes.json();
  driveFolderId = createData.id;
  return driveFolderId;
}

async function uploadFileToDrive() {
  if (!selectedFile) { toast('Selecione um arquivo.', 'error'); return; }
  if (!driveAccessToken) { toast('Conecte o Google Drive primeiro.', 'error'); return; }

  const btn = document.getElementById('mat-upload-btn');
  btn.disabled = true;
  btn.innerHTML = `<i data-lucide="loader-2" class="icon" style="animation:spin 1s linear infinite"></i> Enviando...`;
  document.getElementById('mat-progress-wrap').style.display = 'block';
  setProgress(0);

  try {
    const folderId = await getOrCreateDriveFolder();
    const metadata = { name: selectedFile.name, parents: [folderId] };
    const boundary = 'pet_saude_' + Date.now();
    const delimiter = '\r\n--' + boundary + '\r\n';
    const closeDelimiter = '\r\n--' + boundary + '--';

    const metaPart = delimiter + 'Content-Type: application/json\r\n\r\n' + JSON.stringify(metadata);
    const fileBytes = await readFileAsArrayBuffer(selectedFile, pct => setProgress(Math.round(pct * 60)));
    const filePart = '\r\n--' + boundary + '\r\nContent-Type: ' + (selectedFile.type || 'application/octet-stream') + '\r\n\r\n';

    const encoder = new TextEncoder();
    const metaBytes = encoder.encode(metaPart);
    const filePartBytes = encoder.encode(filePart);
    const closeBytes = encoder.encode(closeDelimiter);

    const body = new Uint8Array(metaBytes.length + filePartBytes.length + fileBytes.byteLength + closeBytes.length);
    body.set(metaBytes, 0);
    body.set(filePartBytes, metaBytes.length);
    body.set(new Uint8Array(fileBytes), metaBytes.length + filePartBytes.length);
    body.set(closeBytes, metaBytes.length + filePartBytes.length + fileBytes.byteLength);

    setProgress(70);

    const uploadRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size,mimeType', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + driveAccessToken, 'Content-Type': 'multipart/related; boundary=' + boundary },
      body,
    });

    setProgress(90);

    if (!uploadRes.ok) { const err = await uploadRes.json(); throw new Error(err.error?.message || 'Falha no upload'); }

    const fileData = await uploadRes.json();
    await fetch(`https://www.googleapis.com/drive/v3/files/${fileData.id}/permissions`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + driveAccessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    });

    setProgress(100);
    if (!db.materials) db.materials = {};
    if (!db.materials[currentMatKey]) db.materials[currentMatKey] = [];
    db.materials[currentMatKey].push({
      id: uid(), title: selectedFile.name, url: fileData.webViewLink,
      driveId: fileData.id, mimeType: selectedFile.type || '',
      size: selectedFile.size, createdAt: new Date().toISOString(),
    });
    saveDb();
    toast('Arquivo enviado para o Drive!', 'success');
    clearFileSelection();
    renderMaterialsList();
  } catch (err) {
    toast('Erro ao enviar: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i data-lucide="upload" class="icon"></i> Enviar para o Drive`;
  }
}

function setProgress(pct) {
  document.getElementById('mat-progress-bar').style.width = pct + '%';
  document.getElementById('mat-progress-pct').textContent = pct + '%';
}

function readFileAsArrayBuffer(file, onProgress) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
    reader.onload = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// ═══ RENDER LIST ═════════════════════════════════════════════════════════════

function renderMaterialsList() {
  if (!db.materials) db.materials = {};
  const mats = db.materials[currentMatKey] || [];
  const el = document.getElementById('materials-list');
  if (mats.length === 0) {
    el.innerHTML = `<p style="color:var(--text-tertiary);font-size:13px;text-align:center;padding:16px 0;font-weight:500">Nenhum material enviado ainda.</p>`;
    return;
  }
  el.innerHTML = mats.map((m, i) => `
    <div class="material-item">
      <div class="material-icon-wrap">${matIcon(m.title)}</div>
      <div class="material-info">
        <div class="material-title">${m.title}</div>
        <div class="material-meta">${m.size ? formatBytes(m.size) + ' &middot; ' : ''}${dateFmt(m.createdAt)}</div>
      </div>
      <a href="${m.url}" target="_blank" rel="noopener" class="icon-btn primary" title="Abrir no Drive" style="flex-shrink:0">
        <i data-lucide="external-link" class="icon" style="width:14px;height:14px"></i>
      </a>
      <button class="icon-btn danger" onclick="deleteMaterial(${i})" title="Remover" style="flex-shrink:0">
        <i data-lucide="trash-2" class="icon" style="width:13px;height:13px"></i>
      </button>
    </div>
  `).join('');
  refreshIcons();
}

function deleteMaterial(idx) {
  confirm('Remover Material', 'Remover este arquivo da lista? O arquivo no Google Drive nao sera excluido.', () => {
    if (db.materials && db.materials[currentMatKey]) {
      db.materials[currentMatKey].splice(idx, 1);
      if (db.materials[currentMatKey].length === 0) delete db.materials[currentMatKey];
    }
    saveDb();
    toast('Material removido da lista.', 'info');
    renderMaterialsList();
  });
}

// ═══ WORKSHOPS ═══════════════════════════════════════════════════════════════

function renderSettingsWorkshops() {
  const activeWorkshops = (db.workshops || []).filter(w => !w.deletedAt);
  document.getElementById('cfg-workshops-list').innerHTML = activeWorkshops.map(w => `
    <div class="check-item" style="display:flex;justify-content:space-between;align-items:center">
      <div style="min-width:0">
        <div style="font-weight:700;color:${w.color};font-size:14px">${w.label}</div>
        <div style="font-size:11.5px;color:var(--text-tertiary);font-weight:500">${w.sessions.length} encontro(s) cadastrado(s)</div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
        <button class="icon-btn primary" onclick="openWorkshopForm('${w.id}')" title="Editar">
          <i data-lucide="pencil" class="icon" style="width:13px;height:13px"></i>
        </button>
        <button class="icon-btn danger" onclick="deleteWorkshop('${w.id}')" title="Remover">
          <i data-lucide="trash-2" class="icon" style="width:13px;height:13px"></i>
        </button>
      </div>
    </div>
  `).join('');
}

function openWorkshopForm(id) {
  const w = id ? db.workshops.find(x => x.id === id) : null;
  document.getElementById('wsModalTitle').textContent = id ? 'Editar Oficina' : 'Nova Oficina';
  document.getElementById('ws-id').value = id || '';
  document.getElementById('ws-label').value = w?.label || '';
  document.getElementById('ws-short').value = w?.shortLabel || '';
  document.getElementById('ws-color').value = w?.color || '#7C3AED';

  editingWsSessions = w
    ? w.sessions.map((s, i) => ({ name: s, topic: w.topics[i] || '' }))
    : [{ name: 'Encontro 1', topic: '' }];

  renderWsSessions();
  openModal('workshopModal');
}

function renderWsSessions() {
  document.getElementById('ws-sessions-container').innerHTML = editingWsSessions.map((s, i) => `
    <div style="display:flex;gap:8px;margin-bottom:8px;align-items:flex-start;background:var(--bg-elevated);padding:10px;border-radius:var(--radius-md);border:1px solid var(--border-light)">
      <div style="flex:1">
        <input class="form-input" placeholder="Nome (Ex: Encontro 1)" value="${s.name}" onchange="editingWsSessions[${i}].name=this.value" style="margin-bottom:8px;font-size:13px;padding:10px" />
        <input class="form-input" placeholder="Topico ou resumo do que sera ensinado" value="${s.topic}" onchange="editingWsSessions[${i}].topic=this.value" style="font-size:13px;padding:10px" />
      </div>
      <button class="icon-btn danger" onclick="removeSessionField(${i})" title="Remover encontro" style="flex-shrink:0">
        <i data-lucide="trash-2" class="icon" style="width:13px;height:13px"></i>
      </button>
    </div>
  `).join('');
  refreshIcons();
}

function addSessionField() {
  editingWsSessions.push({ name: `Encontro ${editingWsSessions.length + 1}`, topic: '' });
  renderWsSessions();
}

function removeSessionField(i) {
  editingWsSessions.splice(i, 1);
  renderWsSessions();
}

function saveWorkshop() {
  const id = document.getElementById('ws-id').value || 'ws_' + uid();
  const label = document.getElementById('ws-label').value.trim();
  const shortLabel = document.getElementById('ws-short').value.trim();
  const color = document.getElementById('ws-color').value;

  if (!label || !shortLabel) { toast('Preencha o nome completo e o nome curto.', 'error'); return; }
  if (editingWsSessions.length === 0) { toast('Adicione ao menos um encontro.', 'error'); return; }

  const sessions = editingWsSessions.map(s => s.name.trim()).filter(Boolean);
  const topics = editingWsSessions.map(s => s.topic.trim());

  const wsData = { id, label, shortLabel, color, light: color + '20', sessions, topics };

  if (document.getElementById('ws-id').value) {
    db.workshops = db.workshops.map(w => (w.id === id ? wsData : w));
  } else {
    db.workshops.push(wsData);
  }

  WORKSHOPS = (db.workshops || []).filter(w => !w.deletedAt);
  saveDb();
  toast('Oficina salva!', 'success');
  closeModal('workshopModal');
  renderSettingsWorkshops();
  if (currentPage === 'classDetail') renderClassDetail();
  if (currentPage === 'reports') renderReports();
}

function deleteWorkshop(id) {
  confirm('Remover Oficina', 'Atencao: Remover uma oficina tambem fara com que voce perca o acesso visual as avaliacoes que ja foram feitas nela. Deseja continuar?', () => {
    const now = new Date().toISOString();
    db.workshops = db.workshops.map(w => (w.id === id ? { ...w, deletedAt: now, updatedAt: now } : w));
    WORKSHOPS = db.workshops.filter(w => !w.deletedAt);
    saveDb();
    renderSettingsWorkshops();
    if (currentPage === 'classDetail') { detailWsIdx = 0; renderClassDetail(); }
  });
}
