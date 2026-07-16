// ═══ USERS ═══════════════════════════════════════════════════════════════════

function renderUsers() {
  const q = (document.getElementById('userSearch')?.value || '').toLowerCase();
  const classes = (db.classes || []).filter(c => !c.deletedAt);
  const users   = (db.users   || []).filter(u => !u.deletedAt);

  document.getElementById('users-sub').textContent =
    `${users.length} participante${users.length !== 1 ? 's' : ''}`;

  document.getElementById('user-class-filters').innerHTML = [
    { id: '', name: 'Todas as turmas' },
    ...classes,
  ].map(c =>
    `<div class="pill${userClassFilter === c.id ? ' active-blue' : ''}" onclick="setUserClassFilter('${c.id}')">${c.name}</div>`
  ).join('');

  document.getElementById('user-lit-filters').innerHTML = [
    { v: '', l: 'Todos os niveis' },
    ...LITERACY.map(l => ({ v: l, l })),
  ].map(({ v, l }) =>
    `<div class="pill${userLitFilter === v ? ' active-purple' : ''}" onclick="setUserLitFilter('${v}')">${l}</div>`
  ).join('');

  const filt = users.filter(u =>
    (!q || u.name.toLowerCase().includes(q) || (u.cpf || '').includes(q)) &&
    (!userClassFilter || (u.classIds || []).includes(userClassFilter)) &&
    (!userLitFilter   || u.literacyLevel === userLitFilter)
  );

  if (filt.length === 0) {
    document.getElementById('users-list').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="user-x" class="icon"></i>
        </div>
        <div class="empty-state-title">${q || userClassFilter || userLitFilter ? 'Nenhum encontrado' : 'Nenhum participante'}</div>
        <div class="empty-state-desc">${q || userClassFilter || userLitFilter ? 'Tente ajustar os filtros.' : 'Cadastre participantes e vincule-os as turmas para iniciar o acompanhamento.'}</div>
        ${!q && !userClassFilter && !userLitFilter ? `<button class="btn btn-primary" onclick="openUserForm(null,'${detailClassId || ''}')">Novo Participante</button>` : ''}
      </div>`;
    refreshIcons();
    return;
  }

  document.getElementById('users-list').innerHTML = filt.map(u => {
    const uCls = classes.filter(c => (u.classIds || []).includes(c.id));
    const age = u.birthYear ? new Date().getFullYear() - Number(u.birthYear) : null;
    return `
      <div class="user-card" onclick="openUserDetail('${u.id}')">
        <div class="user-card-header">
          ${avatarHtml(u.name, 44)}
          <div class="user-info">
            <div class="user-name">${u.name}</div>
            <div class="user-meta">${u.cpf ? 'CPF ' + u.cpf + ' &middot; ' : ''}${age ? age + ' anos' : ''}</div>
          </div>
          ${litBadge(u.literacyLevel)}
        </div>
        ${uCls.length > 0 ? `<div class="label-row">${uCls.map(c => `<span class="badge badge-blue">${c.name}</span>`).join('')}</div>` : ''}
        <div class="user-card-footer">
          <div class="dot-row">
            ${[
              ['Cel', u.hasCellphone, 'var(--gov-blue)'],
              ['Gov', u.hasGovBr,     'var(--gov-green)'],
              ['SUS', u.hasSusDigital,'var(--gov-teal)'],
            ].map(([l, v, c]) =>
              `<div class="mini-dot" style="background:${v ? c : 'var(--border)'}" title="${l}: ${v ? 'Sim' : 'Nao'}"></div><span style="font-size:10px;color:var(--text-tertiary)">${l}</span>`
            ).join('')}
          </div>
          <div class="action-row" onclick="event.stopPropagation()">
            <button class="icon-btn primary" onclick="openUserForm('${u.id}')" title="Editar">
              <i data-lucide="pencil" class="icon" style="width:13px;height:13px"></i>
            </button>
            <button class="icon-btn danger" onclick="deleteUser('${u.id}')" title="Remover">
              <i data-lucide="trash-2" class="icon" style="width:13px;height:13px"></i>
            </button>
          </div>
        </div>
      </div>`;
  }).join('');

  refreshIcons();
}

function setUserClassFilter(id) {
  userClassFilter = id;
  renderUsers();
}
function setUserLitFilter(l) {
  userLitFilter = l;
  renderUsers();
}

// ═══ USER FORM ═══════════════════════════════════════════════════════════════

function openUserForm(id, autoClassId = null) {
  editingUserId = id || null;
  const u = id ? db.users.find(x => x.id === id) : null;
  document.getElementById('userModalTitle').textContent = id ? 'Editar Participante' : 'Novo Participante';
  document.getElementById('userSaveBtn').innerHTML = id
    ? '<i data-lucide="check" class="icon"></i> Salvar'
    : '<i data-lucide="check" class="icon"></i> Cadastrar';

  document.getElementById('usr-name').value = u?.name || '';
  document.getElementById('usr-cpf').value = u?.cpf || '';
  document.getElementById('usr-birthYear').value = u?.birthYear || '';
  document.getElementById('usr-phone').value = u?.phone || '';
  document.getElementById('usr-email').value = u?.email || '';
  document.getElementById('usr-notes').value = u?.notes || '';
  selectedLitLevel = u?.literacyLevel || LITERACY[0];

  selectedUserClassIds = [...(u?.classIds || [])];
  if (!id && autoClassId && !selectedUserClassIds.includes(autoClassId)) {
    selectedUserClassIds.push(autoClassId);
  }

  // Literacy pills
  document.getElementById('usr-lit-pills').innerHTML = LITERACY.map((l, i) => {
    const keys = ['gray','amber','blue','purple','green'];
    return `<div class="pill${selectedLitLevel === l ? ' active-' + keys[i] : ''}" onclick="selectUserLit('${l}',this)">${l}</div>`;
  }).join('');

  const initI = LITERACY.indexOf(selectedLitLevel);
  const initDesc = document.getElementById('usr-lit-desc');
  if (initDesc && initI >= 0) {
    initDesc.style.borderLeftColor = LITERACY_COLORS[initI];
    initDesc.style.background = LITERACY_BG[initI];
    initDesc.textContent = LITERACY_DESC[initI] || '';
  }

  // Toggles
  document.getElementById('usr-toggles').innerHTML = [
    ['hasCellphone', 'Possui celular',        'Smartphone ou celular com internet'],
    ['hasGovBr',     'Tem conta Gov.br',      'Cadastro criado ou existente'],
    ['usedGovBr',    'Ja utilizou Gov.br',    'Acessou ao menos um servico'],
    ['hasSusDigital','Usa Meu SUS Digital',   'App instalado e em uso'],
  ].map(([k, lbl, sub]) => `
    <div class="switch-row">
      <div class="switch-info">
        <div class="switch-label">${lbl}</div>
        <div class="switch-sub">${sub}</div>
      </div>
      <label class="toggle">
        <input type="checkbox" id="tog-${k}" ${u?.[k] ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    </div>`
  ).join('');

  // Classes
  const activeClasses = (db.classes || []).filter(c => !c.deletedAt);
  document.getElementById('usr-classes').innerHTML =
    activeClasses.length === 0
      ? `<p style="font-size:13px;color:var(--text-tertiary)">Nenhuma turma cadastrada.</p>`
      : activeClasses.map(c => `
          <div class="check-item${selectedUserClassIds.includes(c.id) ? ' checked' : ''}" onclick="toggleUserClass('${c.id}',this)">
            <i data-lucide="${selectedUserClassIds.includes(c.id) ? 'check-square' : 'square'}" class="check-icon"></i>
            <div>
              <div class="check-name">${c.name}</div>
              <div class="check-meta">${c.day}${c.schedule ? ' &middot; ' + c.schedule : ''}</div>
            </div>
          </div>
        `).join('');

  openModal('userModal');
  refreshIcons();
}

function selectUserLit(level, el) {
  selectedLitLevel = level;
  document.querySelectorAll('#usr-lit-pills .pill').forEach((p, i) => {
    const keys = ['gray','amber','blue','purple','green'];
    p.className = 'pill' + (LITERACY[i] === level ? ' active-' + keys[i] : '');
  });
  const i = LITERACY.indexOf(level);
  const desc = document.getElementById('usr-lit-desc');
  if (desc && i >= 0) {
    desc.style.borderLeftColor = LITERACY_COLORS[i];
    desc.style.background = LITERACY_BG[i];
    desc.textContent = LITERACY_DESC[i] || '';
  }
}

function toggleUserClass(id, el) {
  const icon = el.querySelector('.check-icon');
  if (selectedUserClassIds.includes(id)) {
    selectedUserClassIds = selectedUserClassIds.filter(x => x !== id);
    el.classList.remove('checked');
    if (icon) {
      icon.setAttribute('data-lucide', 'square');
      icon.style.color = 'var(--text-disabled)';
    }
  } else {
    selectedUserClassIds.push(id);
    el.classList.add('checked');
    if (icon) {
      icon.setAttribute('data-lucide', 'check-square');
      icon.style.color = 'var(--gov-blue)';
    }
  }
  refreshIcons();
}

function saveUser() {
  const name = document.getElementById('usr-name').value.trim();
  if (!name) { toast('Informe o nome do participante.', 'error'); return; }

  const hoje = new Date().toISOString().slice(0, 10);
  const usuarioAtual = editingUserId ? db.users.find(u => u.id === editingUserId) : null;
  const matriculasAnteriores = usuarioAtual?.matriculas || {};
  const matriculas = {};
  selectedUserClassIds.forEach(classId => {
    matriculas[classId] = matriculasAnteriores[classId] || { status: 'ativo', dataMatricula: hoje };
  });

  const form = {
    name,
    cpf: document.getElementById('usr-cpf').value.trim(),
    birthYear: document.getElementById('usr-birthYear').value.trim(),
    phone: document.getElementById('usr-phone').value.trim(),
    email: document.getElementById('usr-email').value.trim(),
    notes: document.getElementById('usr-notes').value.trim(),
    literacyLevel: selectedLitLevel,
    classIds: [...selectedUserClassIds],
    matriculas,
    hasCellphone: document.getElementById('tog-hasCellphone')?.checked || false,
    hasGovBr:     document.getElementById('tog-hasGovBr')?.checked     || false,
    usedGovBr:    document.getElementById('tog-usedGovBr')?.checked    || false,
    hasSusDigital:document.getElementById('tog-hasSusDigital')?.checked|| false,
  };

  if (editingUserId) {
    db.users = db.users.map(u =>
      u.id === editingUserId ? { ...u, ...form, updatedAt: new Date().toISOString() } : u
    );
    db.classes = db.classes.map(c => {
      let ids = (c.userIds || []).filter(i => i !== editingUserId);
      if (form.classIds.includes(c.id)) ids = [...ids, editingUserId];
      return { ...c, userIds: ids, updatedAt: new Date().toISOString() };
    });
    toast('Participante atualizado!');
  } else {
    const id = uid();
    db.users.push({ id, ...form, createdAt: new Date().toISOString() });
    db.classes = db.classes.map(c => ({
      ...c,
      userIds: form.classIds.includes(c.id) ? [...(c.userIds || []), id] : c.userIds || [],
      updatedAt: new Date().toISOString(),
    }));
    toast('Participante cadastrado!');
  }

  saveDb();
  closeModal('userModal');
  if (currentPage === 'classDetail') renderClassDetail();
  else renderUsers();
}

function deleteUser(id) {
  const u = db.users.find(x => x.id === id);
  confirm('Remover Participante', `Remover "${u?.name}"? Todas as avaliacoes serao perdidas.`, () => {
    const now = new Date().toISOString();
    db.users = db.users.map(x =>
      x.id === id ? { ...x, deletedAt: now, updatedAt: now } : x
    );
    db.classes = db.classes.map(c => ({
      ...c,
      userIds: (c.userIds || []).filter(i => i !== id),
      updatedAt: now,
    }));
    saveDb();
    toast('Participante removido.', 'info');
    if (currentPage === 'classDetail') renderClassDetail();
    else renderUsers();
  });
}

// ═══ USER DETAIL ═════════════════════════════════════════════════════════════

function openUserDetail(id) {
  viewingUserId = id;
  const u = db.users.find(x => x.id === id);
  if (!u) return;

  document.getElementById('ud-avatar').textContent = initials(u.name);
  document.getElementById('ud-avatar').style.background = avatarColor(u.name);
  document.getElementById('ud-name').textContent = u.name;
  document.getElementById('ud-pront').textContent = u.cpf ? 'CPF ' + u.cpf : '';

  const uCls = (db.classes || []).filter(c => !c.deletedAt && (u.classIds || []).includes(c.id));
  const age = u.birthYear ? new Date().getFullYear() - Number(u.birthYear) : null;

  const hist = [];
  Object.entries(db.comments).forEach(([sk, m]) =>
    (m[u.id] || []).filter(c => !c.deletedAt).forEach(c => hist.push({ ...c, sk }))
  );
  hist.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  document.getElementById('ud-body').innerHTML = `
    <div class="detail-panel">
      <div class="detail-section">Informacoes Pessoais</div>
      ${age ? `<div class="detail-row"><i data-lucide="calendar" class="icon"></i>${u.birthYear} &middot; ${age} anos</div>` : ''}
      ${u.phone ? `<div class="detail-row"><i data-lucide="phone" class="icon"></i>${u.phone}</div>` : ''}
      ${u.email ? `<div class="detail-row"><i data-lucide="mail" class="icon"></i>${u.email}</div>` : ''}
      ${!u.phone && !u.email && !age ? `<p style="font-size:13px;color:var(--text-tertiary)">Sem informacoes adicionais.</p>` : ''}
    </div>
    <div class="detail-panel">
      <div class="detail-section">Perfil Digital</div>
      ${litBadge(u.literacyLevel)}
      <div class="label-row" style="margin-top:10px">
        ${[
          ['Celular',     u.hasCellphone],
          ['Gov.br',      u.hasGovBr],
          ['Usou Gov',    u.usedGovBr],
          ['SUS Digital', u.hasSusDigital],
        ].map(([l, v]) => `<span class="badge ${v ? 'badge-green' : 'badge-gray'}">${l}: ${v ? 'Sim' : 'Nao'}</span>`).join('')}
      </div>
    </div>
    ${uCls.length > 0 ? `<div class="label-row" style="margin-bottom:14px">${uCls.map(c => `<span class="badge badge-blue">${c.name}</span>`).join('')}</div>` : ''}
    ${u.notes ? `<div class="detail-panel"><div class="detail-section">Observacoes</div><p style="font-size:13.5px;line-height:1.7;color:var(--text-secondary)">${u.notes}</p></div>` : ''}
    <div class="section-title" style="margin-bottom:10px">Historico de Avaliacoes (${hist.length})</div>
    ${hist.length === 0
      ? `<p style="font-size:13px;color:var(--text-tertiary)">Nenhuma avaliacao registrada.</p>`
      : hist.map(c => {
          const parts = c.sk.split('__');
          const ws = WORKSHOPS.find(w => w.id === parts[1]);
          return `<div class="history-item">
            <div class="history-meta">${ws?.shortLabel || ''} &middot; ${parts[2] || ''} ${c.level ? ' &middot; ' + c.level : ''} &middot; ${dateFmt(c.createdAt)}</div>
            <div class="history-text">${c.text}</div>
          </div>`;
        }).join('')
    }`;

  openModal('userDetailModal');
  refreshIcons();
}

function editFromDetail() {
  closeModal('userDetailModal');
  openUserForm(viewingUserId);
}

// ═══ COMMENTS ════════════════════════════════════════════════════════════════

function openCommentForm(userId, sk) {
  commentTargetUserId = userId;
  commentTargetSk = sk;
  commentTargetIdx = null;

  const u = db.users.find(x => x.id === userId);
  const parts = sk.split('__');
  const ws = WORKSHOPS.find(w => w.id === parts[1]);

  document.getElementById('commentModalTitle').textContent = u?.name || 'Avaliacao';
  document.getElementById('commentModalSub').textContent = `${ws?.shortLabel || ''} &middot; ${parts[2] || ''}`;
  document.getElementById('com-text').value = '';
  document.getElementById('com-date').value = new Date().toISOString().slice(0, 10);

  selectedComLit = u?.literacyLevel || '';

  document.getElementById('com-lit-pills').innerHTML = LITERACY.map((l, i) => {
    const keys = ['gray','amber','blue','purple','green'];
    return `<div class="pill${selectedComLit === l ? ' active-' + keys[i] : ''}" onclick="selectComLit('${l}',this)">${l}</div>`;
  }).join('');

  const desc = document.getElementById('com-lit-desc');
  if (desc) desc.style.display = 'none';

  openModal('commentModal');
}

function selectComLit(l, el) {
  selectedComLit = l;
  document.querySelectorAll('#com-lit-pills .pill').forEach((p, i) => {
    const keys = ['gray','amber','blue','purple','green'];
    p.className = 'pill' + (LITERACY[i] === l ? ' active-' + keys[i] : '');
  });
  const i = LITERACY.indexOf(l);
  const desc = document.getElementById('com-lit-desc');
  if (desc) {
    if (i >= 0 && l) {
      desc.style.borderLeftColor = LITERACY_COLORS[i];
      desc.style.background = LITERACY_BG[i];
      desc.textContent = LITERACY_DESC[i] || '';
      desc.style.display = 'block';
    } else {
      desc.style.display = 'none';
    }
  }
}

function saveComment() {
  const text = document.getElementById('com-text').value.trim();
  if (!text) { toast('Escreva a avaliacao.', 'error'); return; }

  const date = document.getElementById('com-date').value || new Date().toISOString().slice(0, 10);
  if (!db.comments[commentTargetSk]) db.comments[commentTargetSk] = {};
  if (!db.comments[commentTargetSk][commentTargetUserId])
    db.comments[commentTargetSk][commentTargetUserId] = [];

  db.comments[commentTargetSk][commentTargetUserId].push({
    text, level: selectedComLit, date,
    createdAt: new Date().toISOString(),
  });

  saveDb();
  toast('Avaliacao salva!');
  closeModal('commentModal');
  renderClassDetail();
}

function deleteComment(sk, userId, idx) {
  confirm('Remover Avaliacao', 'Remover esta avaliacao?', () => {
    if (db.comments[sk] && db.comments[sk][userId] && db.comments[sk][userId][idx]) {
      db.comments[sk][userId][idx].deletedAt = new Date().toISOString();
    }
    saveDb();
    toast('Avaliacao removida.', 'info');
    renderClassDetail();
  });
}

function markAbsent(userId, sk) {
  if (!db.comments[sk]) db.comments[sk] = {};
  if (!db.comments[sk][userId]) db.comments[sk][userId] = [];
  if (db.comments[sk][userId].some(c => c.isAbsent)) return;

  db.comments[sk][userId].push({
    text: 'O participante nao compareceu a este encontro.',
    level: '', isAbsent: true,
    createdAt: new Date().toISOString(),
  });

  saveDb();
  toast('Falta registrada!', 'warning');
  renderClassDetail();
}
