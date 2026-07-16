// ═══ REPORTS ═════════════════════════════════════════════════════════════════

function setRepTab(tab, el) {
  repTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderReports();
}

function renderReports() {
  const q = (document.getElementById('repSearch')?.value || '').toLowerCase();
  const classes = (db.classes || []).filter(c => !c.deletedAt);
  const users   = (db.users   || []).filter(u => !u.deletedAt);
  const { comments } = db;

  document.getElementById('rep-class-filters').innerHTML = [
    { id: '', name: 'Todas as turmas' },
    ...classes,
  ].map(c =>
    `<div class="pill${repClassFilter === c.id ? ' active-blue' : ''}" onclick="setRepClassFilter('${c.id}')">${c.name}</div>`
  ).join('');

  const filt = users.filter(u =>
    (!q || u.name.toLowerCase().includes(q) || (u.cpf || '').includes(q)) &&
    (!repClassFilter || (u.classIds || []).includes(repClassFilter))
  );

  const total = filt.length;
  const getTotComs = u =>
    Object.values(comments).reduce(
      (a, m) => a + (m[u.id] || []).filter(c => !c.isAbsent && !c.deletedAt).length, 0
    );
  const getProg = u => {
    let tot = 0, done = 0;
    WORKSHOPS.forEach(w =>
      w.sessions.forEach(s => {
        (u.classIds || []).forEach(cid => {
          if (repClassFilter && cid !== repClassFilter) return;
          tot++;
          const entries = ((comments[`${cid}__${w.id}__${s}`] || {})[u.id] || [])
            .filter(c => !c.isAbsent && !c.deletedAt);
          if (entries.length > 0) done++;
        });
      })
    );
    return { tot, done, pct: tot > 0 ? Math.round((done / tot) * 100) : 0 };
  };

  const withCom = filt.filter(u => getTotComs(u) > 0).length;
  const covRate = total > 0 ? Math.round((withCom / total) * 100) : 0;
  const avgProg = total > 0
    ? Math.round(filt.reduce((a, u) => a + getProg(u).pct, 0) / total)
    : 0;

  // Stats cards
  document.getElementById('rep-stats').innerHTML = [
    { label: 'Analisados',     value: total,   accent: 'var(--gov-blue)',   icon: 'users' },
    { label: 'Com avaliacao',  value: withCom, accent: 'var(--gov-green)',  icon: 'clipboard-check' },
    { label: 'Cobertura',      value: covRate + '%', accent: 'var(--gov-purple)', icon: 'percent' },
    { label: 'Prog. medio',    value: avgProg + '%', accent: 'var(--gov-teal)',   icon: 'trending-up' },
  ].map(s => `
    <div class="stat-card" style="--accent:${s.accent}">
      <div class="stat-header">
        <div class="stat-icon-wrap" style="--accent:${s.accent};--accent-bg:${s.accent}18">
          <i data-lucide="${s.icon}" class="icon"></i>
        </div>
      </div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-label">${s.label}</div>
    </div>
  `).join('');

  // Workshop progress
  const wsStats = WORKSHOPS.map(w => {
    let tot = 0, done = 0;
    filt.forEach(u =>
      w.sessions.forEach(s => {
        (u.classIds || []).forEach(cid => {
          if (repClassFilter && cid !== repClassFilter) return;
          tot++;
          const entries = ((comments[`${cid}__${w.id}__${s}`] || {})[u.id] || [])
            .filter(c => !c.isAbsent && !c.deletedAt);
          if (entries.length > 0) done++;
        });
      })
    );
    return { ...w, tot, done, pct: tot > 0 ? Math.round((done / tot) * 100) : 0 };
  });

  document.getElementById('rep-workshops').innerHTML = wsStats.map(w => `
    <div style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span style="font-size:13px;font-weight:700;color:${w.color};display:flex;align-items:center;gap:6px">
          <span style="width:8px;height:8px;border-radius:50%;background:${w.color};display:inline-block"></span>
          ${w.shortLabel}
        </span>
        <span style="font-size:12px;font-weight:600;color:var(--text-tertiary)">${w.done}/${w.tot} (${w.pct}%)</span>
      </div>
      ${pbar(w.pct, w.color)}
    </div>
  `).join('');

  // Tab content
  if (repTab === 'individual') {
    document.getElementById('rep-content').innerHTML =
      filt.length === 0
        ? `<div class="empty-state" style="padding:32px 16px;margin:0;border:none;background:transparent">
            <div class="empty-state-desc">Nenhum participante encontrado.</div>
          </div>`
        : filt.map(u => {
            const p = getProg(u);
            const nc = getTotComs(u);
            const uCls = classes.filter(c => (u.classIds || []).includes(c.id));
            const lastCom = (() => {
              let l = null;
              Object.values(comments).forEach(m =>
                (m[u.id] || []).forEach(c => {
                  if (!c.isAbsent && (!l || new Date(c.createdAt) > new Date(l.createdAt))) l = c;
                })
              );
              return l;
            })();
            const progColor = p.pct === 100 ? 'var(--gov-green)' : p.pct > 50 ? 'var(--gov-blue)' : 'var(--gov-amber)';
            return `
              <div class="card card-interactive" style="padding:16px;margin-bottom:10px" onclick="openDossie('${u.id}')">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
                  ${avatarHtml(u.name, 38)}
                  <div style="flex:1;min-width:0">
                    <div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-primary)">${u.name}</div>
                    ${u.cpf ? `<div style="font-size:11px;color:var(--text-tertiary)">CPF ${u.cpf}</div>` : ''}
                  </div>
                  ${litBadge(u.literacyLevel)}
                  <i data-lucide="chevron-right" class="icon" style="color:var(--text-tertiary);flex-shrink:0"></i>
                </div>
                ${uCls.length > 0 ? `<div class="label-row" style="margin-bottom:10px">${uCls.map(c => `<span class="badge badge-blue">${c.name}</span>`).join('')}</div>` : ''}
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <span style="font-size:12px;color:var(--text-secondary);font-weight:500">Progresso (${p.done}/${p.tot} encontros)</span>
                  <span style="font-size:12px;font-weight:800;color:${progColor}">${p.pct}%</span>
                </div>
                ${pbar(p.pct, progColor)}
                <div style="display:flex;justify-content:space-between;margin-top:10px;align-items:center">
                  <span class="badge ${nc > 0 ? 'badge-purple' : 'badge-gray'}">${nc} avaliacao${nc !== 1 ? 'es' : ''}</span>
                  ${lastCom ? `<span style="font-size:11px;color:var(--text-tertiary);font-weight:500">Ultima: ${dateFmt(lastCom.createdAt)}</span>` : ''}
                </div>
              </div>`;
          }).join('');
  } else {
    document.getElementById('rep-content').innerHTML = LITERACY.map((l, i) => {
      const grp = filt.filter(u => u.literacyLevel === l);
      return `
        <div class="card" style="padding:16px;margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span style="font-size:14px;font-weight:700;color:${LITERACY_COLORS[i]};display:flex;align-items:center;gap:8px">
              <span style="width:10px;height:10px;border-radius:50%;background:${LITERACY_COLORS[i]};display:inline-block"></span>
              ${l}
            </span>
            <span class="badge" style="background:${LITERACY_BG[i]};color:${LITERACY_COLORS[i]};border-color:${LITERACY_BORDER[i]}">${grp.length} participante${grp.length !== 1 ? 's' : ''}</span>
          </div>
          ${grp.length === 0
            ? `<p style="font-size:13px;color:var(--text-tertiary)">Nenhum participante neste nivel.</p>`
            : grp.map(u => `
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;cursor:pointer" onclick="openDossie('${u.id}')">
                  ${avatarHtml(u.name, 32)}
                  <div style="flex:1">
                    <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${u.name}</div>
                    ${u.cpf ? `<div style="font-size:11px;color:var(--text-tertiary)">CPF ${u.cpf}</div>` : ''}
                  </div>
                  <i data-lucide="chevron-right" class="icon" style="color:var(--text-tertiary)"></i>
                </div>
              `).join('')
          }
        </div>`;
    }).join('');
  }

  refreshIcons();
}

function setRepClassFilter(id) {
  repClassFilter = id;
  renderReports();
}

// ═══ DOSSIE ══════════════════════════════════════════════════════════════════

function openDossie(userId) {
  const u = db.users.find(x => x.id === userId);
  if (!u) return;

  const { comments } = db;
  const classes = (db.classes || []).filter(c => !c.deletedAt);

  document.getElementById('dossie-avatar').innerHTML = avatarHtml(u.name, 48);
  document.getElementById('dossie-name').textContent = u.name;

  const uCls = classes.filter(c => (u.classIds || []).includes(c.id));
  const metaParts = [];
  if (u.cpf) metaParts.push(`CPF ${u.cpf}`);
  if (uCls.length) metaParts.push(uCls.map(c => c.name).join(', '));
  document.getElementById('dossie-meta').textContent = metaParts.join(' \u00B7 ');

  let bodyHtml = '';
  if (WORKSHOPS.length === 0) {
    bodyHtml = `<p style="color:var(--text-tertiary);text-align:center;padding:24px">Nenhuma oficina cadastrada.</p>`;
  } else {
    WORKSHOPS.forEach(w => {
      const relevantClassIds = (u.classIds || []).filter(cid => !repClassFilter || cid === repClassFilter);
      if (relevantClassIds.length === 0) return;

      let sessionsHtml = '';
      w.sessions.forEach(s => {
        relevantClassIds.forEach(cid => {
          const cls = classes.find(c => c.id === cid);
          const key = `${cid}__${w.id}__${s}`;
          const entries = ((comments[key] || {})[u.id] || []).filter(e => !e.deletedAt);
          const absentEntry = entries.find(e => e.isAbsent);
          const evalEntries = entries.filter(e => !e.isAbsent);
          const lastEval = evalEntries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

          let statusHtml, dotColor;
          if (absentEntry) {
            dotColor = 'var(--gov-red)';
            statusHtml = `<span class="dossie-absent-tag"><i data-lucide="x" class="icon" style="width:10px;height:10px"></i> Falta</span>`;
            if (absentEntry.createdAt) statusHtml += `<span style="font-size:10px;color:var(--text-tertiary);margin-left:6px;font-weight:500">${dateFmt(absentEntry.createdAt)}</span>`;
          } else if (lastEval) {
            dotColor = 'var(--gov-green)';
            const levelLabel = lastEval.level ? ` \u00B7 Nivel: ${lastEval.level}` : '';
            statusHtml = `<span class="dossie-eval-tag"><i data-lucide="check" class="icon" style="width:10px;height:10px"></i> Avaliado${levelLabel}</span>`;
            if (lastEval.text) statusHtml += `<div style="font-size:12px;color:var(--text-secondary);margin-top:4px;line-height:1.5">"${lastEval.text}"</div>`;
            if (lastEval.createdAt) statusHtml += `<div style="font-size:10px;color:var(--text-tertiary);margin-top:2px;font-weight:500">${dateFmt(lastEval.createdAt)}</div>`;
          } else {
            dotColor = 'var(--border)';
            statusHtml = `<span class="dossie-empty-tag">Sem registro</span>`;
          }

          const clsLabel = relevantClassIds.length > 1 && cls
            ? `<span style="font-size:10px;color:var(--text-tertiary);font-weight:600;margin-left:4px">[${cls.name}]</span>`
            : '';

          sessionsHtml += `
            <div class="dossie-session-row">
              <div class="dossie-session-dot" style="background:${dotColor}"></div>
              <div style="flex:1;min-width:0">
                <div class="dossie-session-name">${s}${clsLabel}</div>
                <div class="dossie-session-text">${statusHtml}</div>
              </div>
            </div>`;
        });
      });

      if (!sessionsHtml) return;
      bodyHtml += `
        <div class="dossie-ws-block">
          <div class="dossie-ws-header" style="background:${w.color}12;border-bottom:1.5px solid ${w.color}25">
            <span style="width:10px;height:10px;border-radius:50%;background:${w.color};flex-shrink:0;display:inline-block"></span>
            <span style="color:${w.color};font-weight:700">${w.label}</span>
            <span style="font-size:11px;color:var(--text-tertiary);font-weight:500;margin-left:auto">${w.sessions.length} encontro${w.sessions.length !== 1 ? 's' : ''}</span>
          </div>
          ${sessionsHtml}
        </div>`;
    });
  }

  if (!bodyHtml) {
    bodyHtml = `<p style="color:var(--text-tertiary);text-align:center;padding:24px">Nenhum registro para exibir com o filtro atual.</p>`;
  }

  document.getElementById('dossie-body').innerHTML = bodyHtml;
  document.getElementById('dossieOverlay').style.display = 'flex';
  document.body.style.overflow = 'hidden';
  refreshIcons();
}

function closeDossie() {
  document.getElementById('dossieOverlay').style.display = 'none';
  document.body.style.overflow = '';
}
