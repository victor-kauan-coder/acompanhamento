// ═══ DASHBOARD ═══════════════════════════════════════════════════════════════

function renderDashboard() {
  const classes = (db.classes || []).filter(c => !c.deletedAt);
  const users   = (db.users   || []).filter(u => !u.deletedAt);
  const { comments } = db;
  const now = new Date();
  const h = now.getHours();
  const greeting = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const sub = `${greeting} - ${now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}`;

  document.getElementById('dash-sub').textContent = sub;
  const mobileSub = document.getElementById('mobileSub');
  if (mobileSub) mobileSub.textContent = sub;

  const total    = users.length;
  const wPhone   = users.filter(u => u.hasCellphone).length;
  const wGov     = users.filter(u => u.hasGovBr).length;
  const wSus     = users.filter(u => u.hasSusDigital).length;
  const totalCom = Object.values(comments).reduce(
    (a, m) => a + Object.values(m).reduce(
      (b, arr) => b + arr.filter(c => !c.deletedAt).length, 0
    ), 0
  );

  // Stat cards com icones e layout melhorado
  document.getElementById('dash-stats').innerHTML = [
    {
      label: 'Participantes',
      value: total,
      desc: 'Cadastrados',
      accent: 'var(--gov-blue)',
      accentBg: 'var(--gov-blue-ghost)',
      icon: 'users',
    },
    {
      label: 'Turmas',
      value: classes.length,
      desc: 'Ativas',
      accent: 'var(--gov-green)',
      accentBg: 'var(--gov-green-pale)',
      icon: 'calendar-days',
    },
    {
      label: 'Avaliacoes',
      value: totalCom,
      desc: 'Registradas',
      accent: 'var(--gov-purple)',
      accentBg: 'var(--gov-purple-light)',
      icon: 'clipboard-check',
      onclick: 'openAvaliacoesModal()',
    },
    {
      label: 'SUS Digital',
      value: wSus,
      desc: `${total > 0 ? Math.round((wSus / total) * 100) : 0}% dos participantes`,
      accent: 'var(--gov-teal)',
      accentBg: 'var(--gov-teal-light)',
      icon: 'heart-pulse',
    },
  ].map(s => `
    <div class="stat-card" style="--accent:${s.accent};--accent-bg:${s.accentBg}${s.onclick ? ';cursor:pointer' : ''}" ${s.onclick ? `onclick="${s.onclick}"` : ''}>
      <div class="stat-header">
        <div class="stat-icon-wrap" style="--accent:${s.accent};--accent-bg:${s.accentBg}">
          <i data-lucide="${s.icon}" class="icon"></i>
        </div>
      </div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-label">${s.label}</div>
      <div class="stat-desc">${s.desc}</div>
    </div>
  `).join('');

  // Letramento Digital - progress bars com layout melhorado
  document.getElementById('dash-literacy').innerHTML =
    total === 0
      ? `<div class="empty-state" style="padding:24px 16px;margin:0;border:none;background:transparent">
          <div class="empty-state-desc">Nenhum participante cadastrado.</div>
        </div>`
      : LITERACY.map((l, i) => {
          const n = users.filter(u => u.literacyLevel === l).length;
          const pct = Math.round((n / total) * 100);
          return `
            <div style="margin-bottom:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span style="font-size:13px;font-weight:700;color:${LITERACY_COLORS[i]}">${l}</span>
                <span style="font-size:12px;font-weight:600;color:var(--text-tertiary)">${n} participantes (${pct}%)</span>
              </div>
              ${pbar(pct, LITERACY_COLORS[i])}
            </div>`;
        }).join('');

  // Perfil Digital
  document.getElementById('dash-digital').innerHTML = [
    { l: 'Possui celular', n: wPhone, c: 'var(--gov-blue)' },
    { l: 'Conta Gov.br',   n: wGov,   c: 'var(--gov-green)' },
    { l: 'Meu SUS Digital',n: wSus,   c: 'var(--gov-teal)' },
  ].map(x => {
    const pct = total > 0 ? Math.round((x.n / total) * 100) : 0;
    return `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span style="font-size:13px;font-weight:600;color:var(--text-secondary)">${x.l}</span>
          <span style="font-size:12px;font-weight:700;color:${x.c}">${x.n}/${total}</span>
        </div>
        ${pbar(pct, x.c)}
      </div>`;
  }).join('');

  // Turmas Recentes - cards melhorados
  document.getElementById('dash-classes').innerHTML =
    classes.length === 0
      ? `<p style="font-size:13px;color:var(--text-tertiary);margin-bottom:16px">Nenhuma turma cadastrada.</p>`
      : classes.slice(0, 3).map(c => `
          <div class="card card-interactive" style="padding:16px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center" onclick="navigate('classDetail','${c.id}')">
            <div style="min-width:0">
              <div style="font-size:14px;font-weight:700;color:var(--text-primary)">${c.name}</div>
              <div style="font-size:12px;color:var(--text-tertiary);margin-top:3px;display:flex;align-items:center;gap:4px">
                <i data-lucide="calendar-days" class="icon" style="width:12px;height:12px"></i>
                ${c.day}${c.schedule ? ' &middot; ' + c.schedule : ''}
              </div>
            </div>
            <span class="badge badge-blue">${(c.userIds || []).length} part.</span>
          </div>
        `).join('');

  // Avaliacoes Recentes
  const recent = [];
  Object.entries(comments).forEach(([sk, m]) =>
    Object.entries(m).forEach(([uid, arr]) => {
      const u = users.find(x => x.id === uid);
      if (u) arr.filter(c => !c.deletedAt).forEach(c =>
        recent.push({ ...c, name: u.name })
      );
    })
  );
  recent.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  document.getElementById('dash-recent').innerHTML =
    recent.length === 0
      ? `<div class="empty-state" style="padding:24px 16px;margin:0;border:none;background:transparent">
          <div class="empty-state-desc">Nenhuma avaliacao registrada ainda.</div>
        </div>`
      : recent.slice(0, 4).map(c => `
          <div class="card" style="padding:16px;margin-bottom:10px">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
              ${avatarHtml(c.name, 32)}
              <span style="font-size:13px;font-weight:700;flex:1;color:var(--text-primary)">${c.name}</span>
              ${c.level ? litBadge(c.level) : c.isAbsent ? '<span class="badge badge-red">FALTA</span>' : ''}
            </div>
            <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${c.text}</p>
            <div style="font-size:11px;color:var(--text-tertiary);margin-top:8px;font-weight:500">${dateFmt(c.createdAt)}</div>
          </div>
        `).join('');

  refreshIcons();
}

// ═══ MODAL: TODAS AS AVALIACOES ════════════════════════════════════════════

function openAvaliacoesModal() {
  renderAvaliacoesList();
  openModal('avaliacoesModal');
}

function renderAvaliacoesList() {
  const { comments } = db;
  const users = (db.users || []).filter(u => !u.deletedAt);
  const all = [];

  Object.entries(comments).forEach(([sk, m]) => {
    Object.entries(m).forEach(([uid, arr]) => {
      const u = users.find(x => x.id === uid);
      if (!u) return;
      arr.forEach((c, idx) => {
        if (c.deletedAt) return;
        all.push({ ...c, _sk: sk, _uid: uid, _idx: idx, _name: u.name });
      });
    });
  });

  all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const el = document.getElementById('avaliacoes-list');
  if (all.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:24px;margin:0;border:none;background:transparent">
      <div class="empty-state-desc">Nenhuma avaliacao registrada.</div>
    </div>`;
    return;
  }

  el.innerHTML = all.map(c => `
    <div class="card" style="padding:14px;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        ${avatarHtml(c._name, 28)}
        <span style="font-size:13px;font-weight:700;flex:1;color:var(--text-primary)">${c._name}</span>
        ${c.level ? litBadge(c.level) : c.isAbsent ? '<span class="badge badge-red">FALTA</span>' : ''}
        <span style="font-size:11px;color:var(--text-tertiary);font-weight:500;white-space:nowrap">${dateFmt(c.createdAt)}</span>
        <button class="icon-btn danger" onclick="deleteAvaliacaoFromModal('${c._sk}','${c._uid}',${c._idx})" title="Excluir avaliacao" style="width:28px;height:28px">
          <i data-lucide="trash-2" class="icon" style="width:12px;height:12px"></i>
        </button>
      </div>
      <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.6;margin:0">${c.text}</p>
    </div>
  `).join('');

  refreshIcons();
}

function deleteAvaliacaoFromModal(sk, uid, idx) {
  confirm('Remover Avaliacao', 'Remover esta avaliacao?', () => {
    if (db.comments[sk] && db.comments[sk][uid] && db.comments[sk][uid][idx]) {
      db.comments[sk][uid][idx].deletedAt = new Date().toISOString();
    }
    saveDb();
    toast('Avaliacao removida.', 'info');
    renderAvaliacoesList();
    renderDashboard();
  });
}
