// ═══ CLASSES ═════════════════════════════════════════════════════════════════

function renderClasses() {
  const q = document.getElementById('classSearch')?.value.toLowerCase() || '';
  const classes = (db.classes || []).filter(c => !c.deletedAt);
  const users   = (db.users   || []).filter(u => !u.deletedAt);

  document.getElementById('classes-sub').textContent =
    `${classes.length} turma${classes.length !== 1 ? 's' : ''}`;

  const filt = classes.filter(c => c.name.toLowerCase().includes(q));

  if (filt.length === 0) {
    document.getElementById('classes-list').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="calendar-x" class="icon"></i>
        </div>
        <div class="empty-state-title">${q ? 'Nenhuma turma encontrada' : 'Nenhuma turma'}</div>
        <div class="empty-state-desc">${q ? 'Tente outro termo de busca.' : 'Crie turmas para organizar os participantes por grupos.'}</div>
        ${!q ? '<button class="btn btn-primary" onclick="openClassForm()">Nova Turma</button>' : ''}
      </div>`;
    refreshIcons();
    return;
  }

  document.getElementById('classes-list').innerHTML = filt.map(c => {
    const mem = users.filter(u => (c.userIds || []).includes(u.id));
    return `
      <div class="class-card">
        <div class="class-card-body">
          <div class="class-card-header">
            <div style="flex:1;min-width:0">
              <div class="class-name">${c.name}</div>
              <div class="class-meta">
                <i data-lucide="calendar-days" class="icon"></i>
                ${c.day}${c.schedule ? ' &middot; ' + c.schedule : ''}
                ${c.location ? ' &middot; ' + c.location : ''}
              </div>
            </div>
            <div class="class-actions">
              <span class="badge badge-blue">${mem.length} part.</span>
              <button class="icon-btn primary" onclick="event.stopPropagation();openClassForm('${c.id}')" title="Editar turma">
                <i data-lucide="pencil" class="icon" style="width:13px;height:13px"></i>
              </button>
              <button class="icon-btn danger" onclick="event.stopPropagation();deleteClass('${c.id}')" title="Remover turma">
                <i data-lucide="trash-2" class="icon" style="width:13px;height:13px"></i>
              </button>
            </div>
          </div>
          ${c.description ? `<p class="class-desc">${c.description}</p>` : ''}
          ${c.workshops && c.workshops.length > 0 ? `
            <div class="label-row" style="margin-top:10px">
              ${WORKSHOPS.filter(w => c.workshops.includes(w.id)).map(w =>
                `<span class="badge" style="background:${w.light};color:${w.color};border-color:${w.color}30">${w.shortLabel}</span>`
              ).join('')}
            </div>
          ` : ''}
        </div>
        <div class="class-detail-btn" onclick="navigate('classDetail','${c.id}')">
          <i data-lucide="book-open" class="icon"></i>
          Acompanhar Encontros
          <i data-lucide="chevron-right" class="icon icon-arrow"></i>
        </div>
      </div>`;
  }).join('');

  refreshIcons();
}

// ═══ CLASS FORM ══════════════════════════════════════════════════════════════

function openClassForm(id) {
  editingClassId = id || null;
  document.getElementById('classModalTitle').textContent = id ? 'Editar Turma' : 'Nova Turma';
  const cls = id ? db.classes.find(c => c.id === id) : null;
  document.getElementById('cls-name').value = cls?.name || '';
  document.getElementById('cls-schedule').value = cls?.schedule || '';
  document.getElementById('cls-location').value = cls?.location || '';
  document.getElementById('cls-description').value = cls?.description || '';

  selectedClassDay = cls?.day || DAYS[0];
  document.getElementById('cls-days').innerHTML = DAYS.map(d =>
    `<div class="pill${d === selectedClassDay ? ' active-blue' : ''}" onclick="selectDay('${d}',this)">${d.replace('-feira','').replace('ca','ca')}</div>`
  ).join('');

  selectedClassWorkshopIds = [...(cls?.workshops || [])];
  document.getElementById('cls-workshops-select').innerHTML = WORKSHOPS.map(w =>
    `<div class="pill${selectedClassWorkshopIds.includes(w.id) ? ' active-green' : ''}" onclick="toggleClassWorkshop('${w.id}',this)">${w.shortLabel}</div>`
  ).join('');

  openModal('classModal');
}

function toggleClassWorkshop(id, el) {
  if (selectedClassWorkshopIds.includes(id)) {
    selectedClassWorkshopIds = selectedClassWorkshopIds.filter(x => x !== id);
    el.classList.remove('active-green');
  } else {
    selectedClassWorkshopIds.push(id);
    el.classList.add('active-green');
  }
}

function selectDay(day, el) {
  selectedClassDay = day;
  document.querySelectorAll('#cls-days .pill').forEach(p => p.classList.remove('active-blue'));
  el.classList.add('active-blue');
}

function saveClass() {
  const name = document.getElementById('cls-name').value.trim();
  if (!name) { toast('Informe o nome da turma.', 'error'); return; }

  const form = {
    name,
    day: selectedClassDay,
    schedule: document.getElementById('cls-schedule').value.trim(),
    location: document.getElementById('cls-location').value.trim(),
    description: document.getElementById('cls-description').value.trim(),
    workshops: [...selectedClassWorkshopIds],
  };

  if (editingClassId) {
    db.classes = db.classes.map(c =>
      c.id === editingClassId ? { ...c, ...form, updatedAt: new Date().toISOString() } : c
    );
    toast('Turma atualizada!');
  } else {
    db.classes.push({
      id: uid(),
      ...form,
      userIds: [],
      createdAt: new Date().toISOString(),
    });
    toast('Turma criada!');
  }
  saveDb();
  closeModal('classModal');
  renderClasses();
}

function deleteClass(id) {
  const cls = db.classes.find(c => c.id === id);
  confirm('Remover Turma', `Remover "${cls?.name}"? Esta acao nao pode ser desfeita.`, () => {
    const now = new Date().toISOString();
    db.classes = db.classes.map(c =>
      c.id === id ? { ...c, deletedAt: now, updatedAt: now } : c
    );
    saveDb();
    toast('Turma removida.', 'info');
    renderClasses();
  });
}

// ═══ CLASS DETAIL ════════════════════════════════════════════════════════════

function renderClassDetail() {
  const classes = (db.classes || []).filter(c => !c.deletedAt);
  const users   = (db.users   || []).filter(u => !u.deletedAt);
  const { comments } = db;
  const cls = classes.find(c => c.id === detailClassId);
  if (!cls) return;
  const mem = users.filter(u => (cls.userIds || []).includes(u.id));

  document.getElementById('detail-title').textContent = cls.name;
  const subText = `${cls.day}${cls.schedule ? ' &middot; ' + cls.schedule : ''}${cls.location ? ' &middot; ' + cls.location : ''} &middot; ${mem.length} participante${mem.length !== 1 ? 's' : ''}`;
  document.getElementById('detail-sub').textContent = subText;

  const pdfBtn = document.getElementById('detail-pdf-btn');
  if (pdfBtn) pdfBtn.style.display = '';

  const classWorkshops = cls.workshops && cls.workshops.length > 0
    ? WORKSHOPS.filter(w => cls.workshops.includes(w.id))
    : WORKSHOPS;

  // Workshop tabs
  document.getElementById('detail-wstabs').innerHTML = classWorkshops.map((w, i) => {
    const keys = ['blue','green','purple','amber','teal'];
    const key = keys[i % keys.length];
    return `<div class="ws-tab${detailWsIdx === i ? ' active-' + key : ''}" onclick="setWsTab(${i})">${w.shortLabel}</div>`;
  }).join('');

  // Session pills
  const ws = classWorkshops[detailWsIdx];
  document.getElementById('detail-sessions').innerHTML = ws.sessions.map((s, i) => {
    const k = `${detailClassId}__${ws.id}__${s}`;
    const done = mem.some(u => ((comments[k] || {})[u.id] || []).length > 0);
    const isActive = detailSiIdx === i;
    let clsName = isActive ? 'active' : done ? 'done' : '';
    const check = done ? `<i data-lucide="check" class="icon"></i>` : '';
    return `<div class="session-pill ${clsName}" onclick="setSession(${i})">${check}${s}</div>`;
  }).join('');

  // Topic box
  const topic = ws.topics[detailSiIdx];
  const session = ws.sessions[detailSiIdx];
  document.getElementById('detail-topic').innerHTML = topic
    ? `<div class="topic-box" style="border-color:${ws.color}40;background:${ws.color}10">
        <i data-lucide="info" class="icon" style="color:${ws.color}"></i>
        <div>
          <div class="topic-label" style="color:${ws.color}">${session}</div>
          <div class="topic-text">${topic}</div>
        </div>
      </div>`
    : '';

  // Materiais
  const matKey = `${ws.id}__${session}`;
  const mats = (db.materials || {})[matKey] || [];
  const matEl = document.getElementById('detail-materials');
  if (matEl) {
    const matBadge = mats.length > 0
      ? `<span style="background:var(--gov-blue);color:#fff;border-radius:99px;font-size:10px;font-weight:700;padding:1px 7px;margin-left:6px">${mats.length}</span>`
      : '';
    matEl.innerHTML = `
      <button class="btn btn-secondary btn-sm" onclick="openMaterialsModal('${matKey}')" style="width:100%;justify-content:center;margin-top:${topic ? '10px' : '0'}">
        <i data-lucide="folder-open" class="icon" style="width:14px;height:14px"></i>
        Materiais / Slides${matBadge}
      </button>`;
  }

  // Participants
  const sk = `${detailClassId}__${ws.id}__${session}`;
  const sessMap = comments[sk] || {};

  if (mem.length === 0) {
    document.getElementById('detail-participants').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="users" class="icon"></i>
        </div>
        <div class="empty-state-title">Nenhum participante nesta turma</div>
        <div class="empty-state-desc">Adicione participantes e vincule-os a esta turma.</div>
        <button class="btn btn-primary" onclick="openUserForm(null,'${detailClassId}')">Novo Participante</button>
      </div>`;
    refreshIcons();
    return;
  }

  document.getElementById('detail-participants').innerHTML = mem.map(u => {
    const uComs = (sessMap[u.id] || []).filter(c => !c.deletedAt);
    const hasCom = uComs.length > 0;
    const hasAbsence = uComs.some(c => c.isAbsent);
    const litIdx = LITERACY.indexOf(u.literacyLevel);

    return `
      <div class="participant-detail-card">
        <div class="pd-header">
          <div class="pd-user-row">
            ${avatarHtml(u.name, 40)}
            <div style="flex:1;min-width:0">
              <div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-primary)">${u.name}</div>
              ${u.cpf ? `<div style="font-size:11px;color:var(--text-tertiary);font-weight:500">CPF ${u.cpf}</div>` : ''}
            </div>
            ${litBadge(u.literacyLevel)}
          </div>
          <div class="pd-digital">
            ${[
              ['Celular', u.hasCellphone, 'var(--gov-blue)',   'var(--gov-blue-ghost)'],
              ['Gov.br',  u.hasGovBr,     'var(--gov-green)',  'var(--gov-green-pale)'],
              ['SUS',     u.hasSusDigital,'var(--gov-teal)',   'var(--gov-teal-light)'],
            ].map(([l, v, c, bg]) =>
              `<span class="mini-badge" style="color:${v ? c : 'var(--text-tertiary)'};border-color:${v ? c : 'var(--border)'};background:${v ? bg : 'var(--bg-elevated)'}">
                ${v ? '<i data-lucide="check" class="icon" style="width:10px;height:10px"></i>' : '<i data-lucide="x" class="icon" style="width:10px;height:10px"></i>'} ${l}
              </span>`
            ).join('')}
          </div>
          ${uComs.length > 0 ? `
            <div class="lit-select">
              <div class="lit-select-label">Nivel neste encontro</div>
              <div class="lit-pills">
                ${LITERACY.map((l, i) => {
                  const last = [...uComs].reverse()[0];
                  const active = last?.level === l;
                  const keys = ['gray','amber','blue','purple','green'];
                  return `<div class="pill pill-sm${active ? ' active-' + keys[i] : ''}" style="font-size:10.5px;padding:4px 9px">${l}</div>`;
                }).join('')}
              </div>
            </div>
          ` : ''}
          ${uComs.map((c, ci) => `
            <div class="comment-item">
              <div class="comment-meta">
                ${c.level ? litBadge(c.level) : ''}
                <span class="comment-date">${dateFmt(c.createdAt)}</span>
              </div>
              <div class="comment-text">${c.text}</div>
              <div class="comment-actions">
                <button class="icon-btn danger" onclick="deleteComment('${sk}','${u.id}',${ci})" title="Excluir avaliacao" style="width:28px;height:28px">
                  <i data-lucide="trash-2" class="icon" style="width:12px;height:12px"></i>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
        ${hasAbsence ? `
          <div style="padding:14px;text-align:center;font-size:12px;color:var(--gov-red);font-weight:700;background:var(--gov-red-light);border-top:1px solid var(--border-light)">
            <i data-lucide="alert-circle" class="icon" style="width:14px;height:14px;display:inline;vertical-align:middle;margin-right:4px"></i>
            Falta registrada. Remova o registro de falta acima para avaliar.
          </div>
        ` : `
          <div style="display:flex;border-top:1px solid var(--border-light)">
            <button class="reg-btn" style="flex:1;border-right:1px solid var(--border-light)" onclick="openCommentForm('${u.id}','${sk}')">
              <i data-lucide="file-edit" class="icon"></i>
              ${hasCom ? 'Nova Avaliacao' : 'Avaliar'}
            </button>
            <button class="reg-btn" style="flex:1;color:var(--gov-red)" onclick="markAbsent('${u.id}','${sk}')">
              <i data-lucide="user-x" class="icon"></i>
              Marcar Falta
            </button>
          </div>
        `}
      </div>`;
  }).join('');

  refreshIcons();
}

function setWsTab(idx) {
  detailWsIdx = idx;
  detailSiIdx = 0;
  renderClassDetail();
}

function setSession(idx) {
  detailSiIdx = idx;
  renderClassDetail();
}
