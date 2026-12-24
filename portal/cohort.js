/* Aura portal: the CA cohort (Desk B and facilitators) and connected sheets. The Google Sheets stay where they are; each person edits only their own columns. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, can, copy, csv, tsv, printTable, ic, toast, modal, closeLayer, confirmBox, errorBox, PAGES, api, run } = A;
  const GOOD = ['done', 'verified', 'checked', 'approved', 'completed', 'on track', 'published', 'all given', 'banner given', 'yes', 'submitted'];
  const BAD = ['query', 'rejected', 'at risk', 'overdue', 'blocked', 'late', 'returned', 'not given'];
  const WARN = ['pending', 'pending review', 'in progress', 'not started', 'draft', 'in design', 'in qa', 'planned'];
  const toneOf = v => { const s = String(v || '').trim().toLowerCase(); return GOOD.indexOf(s) >= 0 ? 'good' : BAD.indexOf(s) >= 0 ? 'bad' : WARN.indexOf(s) >= 0 ? 'warn' : ''; };
  // the search button only where a search can help. A sheet that is not shared needs the owner of the folder, and a page that did not load needs a second try
  const notReady = (e) => { const none = /No .*(sheets?|tracker) (was|were) found|cohort folder/i.test(e.message), shut = e.code === 'CLOSED' || /not shared with the portal/i.test(e.message); return html`<div class="card"><div class="empty">${ic(shut ? 'shield' : 'folder')}<b>${shut ? 'Not shared with the portal yet' : none ? 'Cohort sheets not found yet' : 'This did not load'}</b>${e.message}${none && can('cohort', 'scan') ? html`<br><button class="btn sm pri" data-scan style="margin-top:10px">${ic('search')}Find cohort sheets</button>` : shut ? '' : html`<br><button class="btn sm" data-again style="margin-top:10px">Try again</button>`}</div></div>`; };
  const load2 = async f => { try { return await f(); } catch (e) { if (e.code || /not shared|was found|were found|does not allow/i.test(e.message)) throw e; await new Promise(r => setTimeout(r, 1500)); return f(); } };

  A.addNav('CA cohort', [
    ['cohort', 'Cohort overview', 'star', 'cohort', 'Phase tracker, milestones and leaderboard'],
    ['cohort-team', 'Team sheets', 'team', 'cohort', 'Each team\'s activities, cash flow and tasks, with facilitator checks'],
    ['cohort-desk', 'Desk B', 'task', 'cohort', 'Desk tasks, central fund and logistics', 'desk']
  ], 'Activities');
  A.addNav('Sheets', [['sheets', 'Connected sheets', 'sheet', 'sheets', 'Other Aura sheets, each with its own access']], 'Admin');
  A.addRoute('sheet', 'Sheet', 'sheet', 'sheets');
  A.systems.push({ show: () => can('cohort', 'view'), label: 'CA cohort', icon: 'star', href: 'cohort', load: async () => {
    const d = await api('coMini'); if (!d.phase) return html`<span class="small muted">No phase tracker found yet</span>`;
    const k = d.kpis.slice(0, 3);
    return html`<div class="sys-n">${k.map(x => html`<div><small>${x.label}</small><b>${x.value}</b></div>`)}</div><div class="small muted">Phase ${d.phase} · ${d.teams} teams</div>`; } });

  /* ------------------------------------------------------------------ editable grid for any sheet tab */
  function Grid(mount, d, o) {
    o = o || {};
    const st = { q: '' }, cols = d.cols, edit = d.edit || {}, numIdx = cols.map((c, i) => /\(৳\)|amount|balance|hours|point|qty|rate|weight|value/i.test(c) ? i : -1).filter(i => i >= 0);
    const vis = () => d.rows.filter(r => !st.q || r.v.join(' ').toLowerCase().indexOf(st.q) >= 0);
    const cell = (r, c, i) => {
      const val = r.v[i], locked = r.lock && r.lock.indexOf(i) >= 0, opts = edit[c];
      if (opts !== undefined && !locked && o.onSave) {
        if (Array.isArray(opts) && opts.length) return html`<select class="cell-in ${toneOf(val)}" data-r="${r.r}" data-c="${c}">${opts.indexOf(val) < 0 ? html`<option ${raw('selected')}>${val}</option>` : ''}${opts.map(x => html`<option ${x === val ? raw('selected') : ''}>${x}</option>`)}</select>`;
        return html`<input class="cell-in" data-r="${r.r}" data-c="${c}" value="${val}">`;
      }
      if (r.lk && r.lk[i]) return html`<a href="${r.lk[i]}" target="_blank" rel="noopener">${val && val.length < 40 && !/^https?:/.test(val) ? val : 'Open'} ${ic('ext')}</a>`;
      const t = toneOf(val); if (t && val.length < 24) return html`<span class="pill ${t}">${val}</span>`;
      return val;
    };
    function draw() {
      const rows = vis();
      put(mount.querySelector('tbody'), rows.length ? html`${rows.map(r => html`<tr data-row="${r.r}">${cols.map((c, i) => html`<td class="${numIdx.indexOf(i) >= 0 ? 'num' : ''} ${edit[c] !== undefined && !(r.lock || []).includes(i) && o.onSave ? 'edc' : ''}">${cell(r, c, i)}</td>`)}</tr>`)}`
        : html`<tr><td colspan="${cols.length}"><div class="empty">${ic('search')}<b>Nothing here</b></div></td></tr>`);
      put(mount.querySelector('.pager'), html`<span>${rows.length} of ${d.rows.length} rows${Object.keys(edit).length && o.onSave ? ' · you can change: ' + Object.keys(edit).filter(k => k !== '*').join(', ') : ''}</span>`);
    }
    put(mount, html`${d.kpis && d.kpis.length ? html`<div class="minikpis">${d.kpis.map(k => html`<div><small>${k.label}</small><b>${k.value}</b></div>`)}</div>` : ''}
      ${d.sub ? html`<p class="small muted" style="margin:0 0 10px">${d.sub}</p>` : ''}
      <div class="tbar"><div class="search-t">${ic('search')}<input class="input" data-q placeholder="Search ${d.rows.length} rows"></div><span class="sp"></span>${o.tools || ''}
        <button class="btn sm" data-cp>${ic('copy')}Copy</button><button class="btn sm" data-pdf>${ic('print')}PDF</button><button class="btn sm" data-csv>${ic('down')}CSV</button>${d.url || d.fileUrl ? html`<a class="btn sm" href="${d.url || d.fileUrl}" target="_blank" rel="noopener">${ic('sheet')}Open sheet</a>` : ''}</div>
      <div class="twrap"><table class="t grid-t"><thead><tr>${cols.map((c, i) => html`<th class="${numIdx.indexOf(i) >= 0 ? 'num' : ''}">${c}</th>`)}</tr></thead><tbody></tbody></table></div><div class="pager"></div>`);
    draw();
    mount.querySelector('[data-q]').oninput = A.debounce(e => { st.q = e.target.value.trim().toLowerCase(); draw(); }, 120);
    mount.querySelector('[data-cp]').onclick = () => copy(tsv(cols, vis().map(r => r.v)), vis().length + ' rows');
    mount.querySelector('[data-csv]').onclick = () => csv((o.name || d.tab || 'sheet').replace(/\W+/g, '-').toLowerCase(), cols, vis().map(r => r.v));
    mount.querySelector('[data-pdf]').onclick = () => printTable(o.title || d.title || d.tab, cols, vis().map(r => r.v), { sub: d.sub || '', numCols: numIdx.map(i => cols[i]) });
    mount.addEventListener('change', async e => {
      const el = e.target.closest('.cell-in'); if (!el || !o.onSave) return;
      const row = d.rows.find(x => String(x.r) === el.dataset.r); if (!row) return;
      el.disabled = true; el.classList.add('saving');
      try { const res = await o.onSave(row, el.dataset.c, el.value); row.v[cols.indexOf(el.dataset.c)] = res.value; row.fp = res.fp; el.classList.remove('saving'); el.classList.add('saved'); if (el.tagName === 'SELECT') el.className = 'cell-in saved ' + toneOf(res.value); setTimeout(() => el.classList.remove('saved'), 1400); }
      catch (x) { toast(x.message, 'bad'); el.value = row.v[cols.indexOf(el.dataset.c)]; el.classList.remove('saving'); }
      el.disabled = false;
    });
    return { draw: draw };
  }
  A.Grid = Grid;

  /* ------------------------------------------------------------------ boot and shared pieces */
  const teamLabel = (b, code) => { const t = b.teams.find(x => x.team === String(code || '').toUpperCase() && x.name); return t ? t.name + ' (' + t.team + ')' : code; };
  const CB = () => S.coB || (S.coB = load2(() => api('coBoot')).catch(e => { S.coB = null; throw e; }));
  async function scan(btn, after) { try { await run(btn, 'coScan'); S.coB = null; after && after(); } catch (e) {} }
  const phaseSel = (b, ph) => b.phases.length > 1 ? html`<select class="input" id="co-ph" style="width:auto">${b.phases.map(p => html`<option value="${p}" ${p === ph ? raw('selected') : ''}>Phase ${p}</option>`)}</select>` : html`<span class="phase-l">Phase ${ph}</span>`;
  const saver = (ph, team, view) => (row, col, value) => api('coSave', { phase: ph, team: team, view: view, row: row.r, col: col, value: value, fp: row.fp });
  function tabsView(m, b, ph, team, views, key) {
    const file = k => (b.views.find(v => v.key === k) || {}).file, shut = k => (b.closed || []).some(x => x.kind === file(k) && x.phase === ph && (!team || x.team === team)), free = views.find(x => !shut(x.key)) || views[0];      // a tab whose sheet is not shared is never the first one
    const cur = S[key] && views.find(x => x.key === S[key]) && !shut(S[key]) ? S[key] : free.key;
    put(m.querySelector('#co-tabs'), html`<div class="tabs">${views.map(x => html`<button data-view="${x.key}" class="${x.key === cur ? 'on' : ''}">${x.label}</button>`)}</div><div class="card" id="co-grid"></div>`);
    const load = async view => {
      S[key] = view; $$('[data-view]', m).forEach(x => x.classList.toggle('on', x.dataset.view === view));
      const g = $('#co-grid'); put(g, html`<div class="skel" style="height:260px"></div>`);
      let d; try { d = await load2(() => api('coView', ph, team, view)); } catch (e) { put(g, notReady(e)); const ag = g.querySelector('[data-again]'); if (ag) ag.onclick = ev => { ev.stopPropagation(); load(view); }; return; }
      const canEdit = Object.keys(d.edit || {}).length > 0;
      Grid(g, d, { onSave: canEdit ? saver(ph, team, view) : null, title: d.title || d.label, name: (team ? team + '-' : '') + view, tools: d.canAdd ? html`<button class="btn sm pri" data-addrow>${ic('plus')}Add row</button>` : '' });
      const ad = g.querySelector('[data-addrow]'); if (ad) ad.onclick = () => addRow(d, ph, team, view, () => load(view));
    };
    m.querySelector('#co-tabs').onclick = e => { const t = e.target.closest('[data-view]'); if (t) load(t.dataset.view); };
    load(cur);
  }
  function addRow(d, ph, team, view, after) {
    const fields = Object.keys(d.edit).indexOf('*') >= 0 || d.edit['*'] !== undefined ? d.cols : Object.keys(d.edit);
    const el = modal('Add a row', d.label + ' · ' + d.tab, html`<div class="fgrid">${fields.filter(Boolean).map((c, i) => html`<div><label class="f">${c}</label>${Array.isArray(d.edit[c]) && d.edit[c].length ? html`<select class="input" data-af="${c}"><option></option>${d.edit[c].map(x => html`<option>${x}</option>`)}</select>` : html`<input class="input" data-af="${c}" ${/date|deadline/i.test(c) ? raw('type="date"') : ''}>`}</div>`)}</div><p class="small muted">Columns that fill in automatically are left alone.</p>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Add row</button>`, true);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const vals = {}; $$('[data-af]', el).forEach(x => { if (x.value.trim()) vals[x.dataset.af] = x.value.trim(); }); try { await run(ev.currentTarget, 'coAdd', { phase: ph, team: team, view: view, values: vals }); closeLayer(); after(); } catch (x) {} };
  }

  /* ------------------------------------------------------------------ overview */
  PAGES.cohort = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let b; try { b = await CB(); } catch (e) { put(m, notReady(e)); return; }
    m.onclick = e => { const s = e.target.closest('[data-scan]'); if (s) scan(s, () => PAGES.cohort(m)); if (e.target.closest('[data-again]')) PAGES.cohort(m); const tc = e.target.closest('[data-team]'); if (tc) { S.coTeam = tc.dataset.team; location.hash = '#/cohort-team'; } };
    if (!b.phases.length) { put(m, notReady(new Error('No cohort sheets were found yet. They are found by name, for example "P1 Phase Tracker" and "Team Agami_P1_Cash Flow".'))); return; }
    const ph = S.coPh && b.phases.indexOf(S.coPh) >= 0 ? S.coPh : b.phases[b.phases.length - 1];
    A.setTitle(b.name, 'Phase tracker, milestones and leaderboard' + (b.limited ? ' · your teams: ' + b.myTeams.join(', ') : ''), 'star');
    put(m, html`<div class="stack"><div class="row sb"><div class="row">${phaseSel(b, ph)}<span class="small muted">${b.count} sheets found${b.scannedAt ? ' · last search ' + b.scannedAt : ''}</span></div>
        <div class="row">${b.trackers[ph] ? html`<a class="btn" href="${b.trackers[ph]}" target="_blank" rel="noopener">${ic('sheet')}Tracker</a>` : ''}${b.summaryUrl && !b.limited ? html`<a class="btn" href="${b.summaryUrl}" target="_blank" rel="noopener">${ic('trophy')}Summary</a>` : ''}${b.can.scan ? html`<button class="btn" data-scan title="Look for new phase or team sheets in the cohort folder">${ic('search')}Find new sheets</button>` : ''}</div></div>
      <div id="co-cards"><div class="skel" style="height:140px"></div></div><div id="co-tabs"></div></div>`);
    const ps = $('#co-ph'); if (ps) ps.onchange = () => { S.coPh = ps.value; PAGES.cohort(m); };
    load2(() => api('coView', ph, '', 'tracker')).then(d => {
      const ci = n => d.cols.indexOf(n), g = (r, n) => ci(n) >= 0 ? r.v[ci(n)] : '';
      put($('#co-cards'), html`${d.kpis.length ? html`<div class="minikpis">${d.kpis.map(k => html`<div><small>${k.label}</small><b>${k.value}</b></div>`)}</div>` : ''}
        <div class="pgrid">${d.rows.map(r => { const prog = parseInt(g(r, 'Task progress'), 10) || 0; return html`<button class="pcard" data-team="${g(r, 'Team')}"><div class="row sb"><b>${teamLabel(b, g(r, 'Team'))}</b>${g(r, 'Status') ? html`<span class="pill ${toneOf(g(r, 'Status'))}">${g(r, 'Status')}</span>` : ''}</div>
          <div class="small muted">${g(r, 'Facilitator')}${g(r, 'Execution date') ? ' · event ' + g(r, 'Execution date') : ''}${g(r, 'Venue') ? ' · ' + g(r, 'Venue') : ''}</div>
          <div class="meter"><i style="width:${Math.min(100, prog)}%"></i></div><div class="small">${prog}% tasks · milestones ${g(r, 'Milestones') || '—'}${Number(g(r, 'Overdue')) ? html` · <span class="bad-t">${g(r, 'Overdue')} overdue</span>` : ''}</div>
          <div class="small muted">Balance ৳${g(r, 'Balance (৳)') || 0}${Number(g(r, 'Receipt missing')) ? html` · <span class="warn-t">${g(r, 'Receipt missing')} receipts missing</span>` : ''}${Number(g(r, 'Review pending')) ? ' · ' + g(r, 'Review pending') + ' to review' : ''}</div>
          ${g(r, 'Next milestone') ? html`<div class="small">${ic('flag')} ${g(r, 'Next milestone')}</div>` : ''}${g(r, 'Flags') ? html`<div class="small bad-t">${g(r, 'Flags')}</div>` : ''}</button>`; })}</div>`);
    }).catch(e => put($('#co-cards'), notReady(e)));
    tabsView(m, b, ph, '', [{ key: 'tracker', label: 'Phase tracker' }, { key: 'checklist', label: 'Milestones' }, { key: 'leaderboard', label: 'Leaderboard' }], 'coOvTab');
  };

  /* ------------------------------------------------------------------ team sheets (facilitators) */
  PAGES['cohort-team'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let b; try { b = await CB(); } catch (e) { put(m, notReady(e)); return; }
    m.onclick = e => { const s = e.target.closest('[data-scan]'); if (s) scan(s, () => PAGES['cohort-team'](m)); if (e.target.closest('[data-again]')) PAGES['cohort-team'](m); };
    if (!b.teams.length) { put(m, notReady(new Error(b.limited ? 'No team sheets were found for your teams.' : 'No team sheets were found yet.'))); return; }
    const ph = S.coPh && b.phases.indexOf(S.coPh) >= 0 ? S.coPh : b.phases[b.phases.length - 1];
    const teams = b.teams.filter(t => t.phase === ph).map(t => t.team).sort(), team = S.coTeam && teams.indexOf(S.coTeam) >= 0 ? S.coTeam : teams[0], T = b.teams.find(t => t.phase === ph && t.team === team) || { links: {} };
    put(m, html`<div class="stack"><div class="row sb"><div class="row">${phaseSel(b, ph)}<div class="seg">${teams.map(t => html`<button data-tm="${t}" class="${t === team ? 'on' : ''}">${teamLabel(b, t)}</button>`)}</div></div>
        <div class="row small">${[['verify', 'Verification'], ['cash', 'Cash flow'], ['tasks', 'Tasks'], ['activity', 'Activity']].filter(x => T.links[x[0]]).map(x => html`<a class="btn sm" href="${T.links[x[0]]}" target="_blank" rel="noopener">${ic('sheet')}${x[1]}</a>`)}</div></div>
      ${b.can.verify ? html`<div class="note">${ic('check')} Grey cells fill in from the team's own sheets. Pick values in the white cells: they save straight into the facilitator's sheet.</div>` : ''}<div id="co-tabs"></div></div>`);
    const ps = $('#co-ph'); if (ps) ps.onchange = () => { S.coPh = ps.value; PAGES['cohort-team'](m); };
    $$('[data-tm]', m).forEach(x => { x.onclick = () => { S.coTeam = x.dataset.tm; PAGES['cohort-team'](m); }; });
    A.setTitle('Team ' + teamLabel(b, team), 'Phase ' + ph + ' · activities, cash flow and tasks, with facilitator checks', 'team');
    tabsView(m, b, ph, team, [{ key: 'verification', label: 'Verify activities' }, { key: 'cash', label: 'Cash flow' }, { key: 'fchecklist', label: 'Checklist' }, { key: 'teamtasks', label: 'Team tasks' },
      { key: 'fsummary', label: 'Points' }, { key: 'budget', label: 'Budget plan' }, { key: 'report', label: 'Financial report' }, { key: 'activity', label: 'Activity sheet' }], 'coTeamTab');
  };

  /* ------------------------------------------------------------------ Desk B */
  PAGES['cohort-desk'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let b; try { b = await CB(); } catch (e) { put(m, notReady(e)); return; }
    m.onclick = e => { const s = e.target.closest('[data-scan]'); if (s) scan(s, () => PAGES['cohort-desk'](m)); if (e.target.closest('[data-again]')) PAGES['cohort-desk'](m); };
    if (!b.phases.length) { put(m, notReady(new Error('No phase tracker was found yet.'))); return; }
    const ph = S.coPh && b.phases.indexOf(S.coPh) >= 0 ? S.coPh : b.phases[b.phases.length - 1];
    put(m, html`<div class="stack"><div class="row sb">${phaseSel(b, ph)}${b.trackers[ph] ? html`<a class="btn" href="${b.trackers[ph]}" target="_blank" rel="noopener">${ic('sheet')}Open the tracker</a>` : ''}</div><div id="co-tabs"></div></div>`);
    const ps = $('#co-ph'); if (ps) ps.onchange = () => { S.coPh = ps.value; PAGES['cohort-desk'](m); };
    tabsView(m, b, ph, '', [{ key: 'desk', label: 'Desk tasks' }, { key: 'fund', label: 'Central fund' }, { key: 'logistics', label: 'Logistics' }], 'coDeskTab');
  };

  /* ------------------------------------------------------------------ connected sheets */
  PAGES.sheets = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:240px"></div></div>`);
    let d; try { d = await api('shList'); } catch (e) { put(m, errorBox(e)); return; }
    const groups = {}; d.sheets.forEach(x => { (groups[x.group] = groups[x.group] || []).push(x); });
    put(m, html`<div class="stack"><div class="row sb"><span class="small muted">Any Aura Google Sheet can open here, with only the rows and columns each role should see or change.</span>${d.manage ? html`<button class="btn pri" data-add>${ic('plus')}Connect a sheet</button>` : ''}</div>
      ${d.sheets.length ? Object.keys(groups).sort().map(g => html`<h3>${ic('folder')}${g}</h3><div class="pgrid">${groups[g].map(x => html`<div class="card acard"><div class="row sb"><b>${x.name}</b>${x.canEdit ? html`<span class="pill good">Can edit</span>` : html`<span class="pill">View</span>`}</div>
        <div class="small muted">${x.tab}${x.teamCol ? ' · rows by ' + x.teamCol : ''}${x.editable.length ? ' · editable: ' + x.editable.join(', ') : ''}</div>${d.manage ? html`<div class="small muted">Seen by: ${x.viewRoles.join(', ') || 'Owners only'} · Edited by: ${x.editRoles.join(', ') || 'Owners only'}</div>` : ''}
        <div class="row" style="margin-top:8px"><a class="btn sm pri" href="#/sheet/${x.id}">Open</a>${d.manage ? html`<button class="btn sm" data-ed="${x.id}">${ic('edit')}Settings</button>` : ''}</div></div>`)}</div>`)
        : html`<div class="card"><div class="empty">${ic('sheet')}<b>No sheets connected yet</b>${d.manage ? 'Connect a sheet: paste its link, pick the tab, and choose who can see and change it.' : 'Nothing has been shared with your role yet.'}</div></div>`}</div>`);
    m.onclick = e => { if (e.target.closest('[data-add]')) sheetForm(d, null, () => PAGES.sheets(m)); const ed = e.target.closest('[data-ed]'); if (ed) sheetForm(d, d.sheets.find(x => x.id === ed.dataset.ed), () => PAGES.sheets(m)); };
  };
  function sheetForm(d, x, after) {
    x = x || { name: '', group: '', fileId: '', tab: '', headerRow: '', editable: [], teamCol: '', viewRoles: [], editRoles: [] };
    const roles = ['All'].concat(d.roles.filter(r => r !== 'Owner'));
    const chips = (id, sel) => html`<div class="tokens" id="${id}">${roles.map(r => html`<button type="button" class="chip ${sel.indexOf(r) >= 0 ? 'on' : ''}" data-v="${r}">${r}</button>`)}</div>`;
    const el = modal(x.id ? 'Sheet settings · ' + x.name : 'Connect a sheet', 'The portal account must be able to open the sheet (share it with the portal account if needed).', html`<div class="fgrid">
      <div class="full"><label class="f">Google Sheet link</label><div class="row"><input class="input" id="sh-l" value="${x.fileId ? 'https://docs.google.com/spreadsheets/d/' + x.fileId : ''}" placeholder="https://docs.google.com/spreadsheets/d/…" style="flex:1"><button class="btn sm" data-look>Look</button></div></div>
      <div><label class="f">Name in the portal</label><input class="input" id="sh-n" value="${x.name}"></div><div><label class="f">Group</label><input class="input" id="sh-g" value="${x.group}" placeholder="e.g. PR wing"></div>
      <div><label class="f">Tab</label><select class="input" id="sh-t"><option>${x.tab}</option></select></div><div><label class="f">Header row (empty = find it)</label><input class="input" id="sh-h" type="number" min="1" value="${x.headerRow || ''}"></div>
      <div class="full"><label class="f">Columns people may change</label><div class="tokens" id="sh-e">${x.editable.map(c => html`<button type="button" class="chip on" data-v="${c}">${c}</button>`)}</div></div>
      <div class="full"><label class="f">Show each person only rows where this column matches their team or wing (optional)</label><select class="input" id="sh-tc"><option value="">Everyone sees every row</option>${x.teamCol ? html`<option selected>${x.teamCol}</option>` : ''}</select></div>
      <div class="full"><label class="f">Who can see it</label>${chips('sh-vr', x.viewRoles)}</div><div class="full"><label class="f">Who can change it</label>${chips('sh-er', x.editRoles)}</div></div>`,
      html`${x.id ? html`<button class="btn danger" data-rm>Remove</button>` : ''}<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`, true);
    el.addEventListener('click', e => { const c = e.target.closest('.tokens .chip'); if (c) c.classList.toggle('on'); });
    const look = async tab => { try { const r = await api('shTabs', $('#sh-l').value, tab || x.tab || ''), sel = $$('#sh-e .chip.on', el).map(c => c.dataset.v).concat(x.editable), tc = $('#sh-tc').value; if (!$('#sh-n').value) $('#sh-n').value = r.name;
      put($('#sh-t'), html`${r.tabs.map(t => html`<option ${t === r.tab ? raw('selected') : ''}>${t}</option>`)}`);
      put($('#sh-e'), html`${r.headers.filter(Boolean).map(c => html`<button type="button" class="chip ${sel.indexOf(c) >= 0 ? 'on' : ''}" data-v="${c}">${c}</button>`)}`);
      put($('#sh-tc'), html`<option value="">Everyone sees every row</option>${r.headers.filter(Boolean).map(c => html`<option ${c === (tc || x.teamCol) ? raw('selected') : ''}>${c}</option>`)}`); toast('Columns are from the "' + r.tab + '" tab.', 'good'); } catch (e) { toast(e.message, 'bad'); } };
    el.querySelector('[data-look]').onclick = () => look();
    $('#sh-t').onchange = e => look(e.target.value);
    el.querySelector('[data-c]').onclick = closeLayer;
    const rm = el.querySelector('[data-rm]'); if (rm) rm.onclick = async () => { if (!await confirmBox('Remove', 'Remove ' + x.name + ' from the portal? The sheet itself is not touched.', 'Remove', true)) return; try { await run(null, 'shRemove', x.id); after(); } catch (e) {} };
    const on = id => $$('#' + id + ' .chip.on', el).map(c => c.dataset.v);
    el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'shUpsert', { id: x.id, name: $('#sh-n').value, group: $('#sh-g').value, fileId: $('#sh-l').value, tab: $('#sh-t').value, headerRow: $('#sh-h').value, editable: on('sh-e'), teamCol: $('#sh-tc').value, viewRoles: on('sh-vr'), editRoles: on('sh-er') }); closeLayer(); after(); } catch (e) {} };
  }
  PAGES.sheet = async (m, id) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('shRead', id); } catch (e) { put(m, errorBox(e)); return; }
    A.setTitle(d.name, d.title || d.tab, 'sheet');
    put(m, html`<div class="stack"><a class="small" href="#/sheets">← All connected sheets</a><div class="card" id="sg"></div></div>`);
    Grid($('#sg'), d, { onSave: d.canEdit ? (row, col, value) => api('shSave', { id: id, row: row.r, col: col, value: value, fp: row.fp }) : null, title: d.name, name: d.name });
  };
})();
