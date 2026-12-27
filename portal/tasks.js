/* Aura portal: Aura Tasks. Same data and rules as the members' own Aura Tasks page; the portal acts as your Member ID. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, num, today, can, copy, ic, toast, drawer, modal, closeLayer, confirmBox, askText, pill, barChart, hbars, Table, errorBox, PAGES, api, run, waLink } = A;
  const DAY = 864e5, OPEN = ['Not started', 'Active', 'Review', 'Blocked'];
  const isOpen = t => OPEN.indexOf(t.stage) >= 0;
  const stCls = s => ({ 'Not started': 'warn', 'Active': 'info', 'Review': 'brand', 'Done': 'good', 'Blocked': 'bad', 'Closed': '' })[s] || '';
  const stPill = t => html`<span class="pill ${stCls(t.stage)}">${t.status}</span>`;
  const fmtD = iso => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
  const fmtDT = iso => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const isoDay = iso => iso ? new Date(new Date(iso).getTime() + 6 * 3600000).toISOString().slice(0, 10) : '';
  function due(t) {
    if (!t.deadline) return { text: 'No deadline', cls: '' };
    if (t.stage === 'Done' || t.stage === 'Closed') return { text: fmtD(t.deadline), cls: '' };
    const d = new Date(t.deadline), now = new Date(), days = Math.round((new Date(isoDay(t.deadline)) - new Date(today())) / DAY);
    if (d < now) { const n = Math.max(1, Math.ceil((now - d) / DAY)); return { text: n + ' day' + (n > 1 ? 's' : '') + ' overdue', cls: 'bad-t' }; }
    if (days <= 0) return { text: 'Due today', cls: 'warn-t' }; if (days === 1) return { text: 'Due tomorrow', cls: 'warn-t' };
    return { text: days + ' days left · ' + fmtD(t.deadline), cls: days <= 2 ? 'warn-t' : '' };
  }
  const rank = t => t.overdue ? 0 : ({ 'Not started': 1, 'Blocked': 2, 'Active': 3, 'Review': 4, 'Done': 5, 'Closed': 6 })[t.stage] || 7;
  const byUrgency = (a, b) => rank(a) - rank(b) || ((a.deadline ? new Date(a.deadline) : 9e15) - (b.deadline ? new Date(b.deadline) : 9e15));
  const bar = t => html`<div class="meter ${t.stage === 'Blocked' ? 'blk' : ''}"><i style="width:${Math.max(0, Math.min(100, t.progress || 0))}%" class="${t.stage === 'Done' ? 'done' : ''}"></i></div><small class="muted">${t.progress || 0}% done</small>`;
  const links = t => [t.workFolder ? html`<a href="${t.workFolder}" target="_blank" rel="noopener">${ic('folder')}Work folder</a>` : '', t.proof && t.proof !== t.workFolder ? html`<a href="${t.proof}" target="_blank" rel="noopener">${ic('eye')}Proof</a>` : '', t.publishLink ? html`<a href="${t.publishLink}" target="_blank" rel="noopener">${ic('ext')}Live post</a>` : ''].filter(Boolean);
  const steps = t => t.approvalTotal > 1 ? (t.approvalStep ? 'Approval ' + (t.approvalStep + 1) + ' of ' + t.approvalTotal : 'QA, step 1 of ' + t.approvalTotal) : '';
  const notConnected = e => /not connected/i.test(e.message) ? html`<div class="card"><div class="empty">${ic('plug')}<b>Aura Tasks is not connected yet</b>${e.message}${S.boot.me.owner ? html`<br><a class="btn sm" href="#/system" style="margin-top:10px">Open Connections</a>` : ''}</div></div>` : errorBox(e);

  A.addNav('Aura Tasks', [
    ['tasks', 'My tasks', 'task', 'tasks', 'Your own tasks from Aura Tasks'],
    ['tasks-team', 'Team tasks', 'team', 'tasks', 'Assign, review and follow up the units you lead', 'lead'],
    ['tasks-org', 'All tasks', 'grid', 'tasks', 'Every wing and team at a glance', 'dashboard'],
    ['tasks-structure', 'Wings & positions', 'layers', 'tasks', 'Who holds which position, and temporary teams', 'structure'],
    ['tasks-system', 'Tasks system', 'server', 'tasks', 'Health check, mail queue, settings and links', 'system']
  ], 'People');
  A.systems.push({ show: () => can('tasks', 'dashboard'), label: 'Aura Tasks', icon: 'task', href: 'tasks-org', load: async () => {
    const d = await api('tkMini'), m = d.metrics;
    return html`<div class="sys-n"><div><small>Open</small><b>${m.open}</b></div><div><small>Overdue</small><b class="${m.overdue ? 'bad-t' : ''}">${m.overdue}</b></div><div><small>Done this week</small><b>${m.doneWeek}</b></div></div>
      <div class="small ${d.attention ? 'warn-t' : 'muted'}">${d.attention ? d.attention + ' need attention' : 'Nothing is stuck'} · ${m.onTime}% on time</div>`; } });

  /* ------------------------------------------------------------------ actions shared by every page */
  async function act(btn, id, action, payload, msg, after) {
    try { const t = await run(btn, 'tkAct', action, id, payload || {}); if (msg) toast(msg, 'good'); after && after(t); return t; } catch (e) { return null; }
  }
  function qaFields(t) { return (t.qaChecks || []).map((c, i) => html`<div><label class="f">${c.name}</label><select class="input" id="qa${i}"><option value="">Choose</option><option value="pass">Pass</option><option value="fail">Fail</option></select>${c.help ? html`<small class="muted">${c.help}</small>` : ''}</div>`); }
  const qaRead = t => { const q = {}; (t.qaChecks || []).forEach((c, i) => { q[c.name] = ($('#qa' + i) || {}).value || ''; }); return q; };
  function approve(t, btn, after) {
    if (!(t.qaChecks && t.qaChecks.length)) return act(btn, t.id, 'approve', {}, t.approvalTotal > 1 && t.approvalStep + 1 < t.approvalTotal ? 'Approved. Sent to the next approver.' : 'Approved. It goes to Aura OS as a contribution for HR.', after);
    const el = modal('QA check · ' + t.title, t.ownerName + (steps(t) ? ' · ' + steps(t) : ''), html`<div class="fgrid">${qaFields(t)}<div class="full"><label class="f">Note (optional)</label><input class="input" id="qa-note"></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Approve</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const q = qaRead(t), bad = Object.keys(q).filter(k => q[k] !== 'pass'); if (bad.length) { toast('Every check must pass to approve. Use Send back for: ' + bad.join(', '), 'bad'); return; }
      const r = await act(ev.currentTarget, t.id, 'approve', { qa: q, note: $('#qa-note').value }, 'Approved.', after); if (r) closeLayer(); };
  }
  function sendBack(t, after) {
    const el = modal('Send back · ' + t.title, t.ownerName, html`<div class="fgrid">${qaFields(t)}<div class="full"><label class="f">What needs to change</label><textarea class="input" id="rb-why" placeholder="e.g. Make the logo bigger, and the date is wrong"></textarea></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Send back</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const why = $('#rb-why').value.trim(); if (why.length < 5) { toast('Write what needs to change.', 'bad'); return; } const r = await act(ev.currentTarget, t.id, 'return', { reason: why, qa: qaRead(t) }, 'Sent back to ' + t.ownerName + '.', after); if (r) closeLayer(); };
  }
  function simple(title, label, ph, action, t, msg, after, min) {
    const el = modal(title, t.title, html`<label class="f">${label}</label><textarea class="input" id="sf-v" placeholder="${ph || ''}"></textarea>`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>${title}</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const x = $('#sf-v').value.trim(); if (x.length < (min || 3)) { toast('Please add a little more detail.', 'bad'); return; } const key = action === 'block' || action === 'cancel' ? 'reason' : 'note'; const p = {}; p[key] = x; const r = await act(ev.currentTarget, t.id, action, p, msg, after); if (r) closeLayer(); };
  }
  function submitWork(t, after) {
    const el = modal('Submit work', t.title, html`<div class="fgrid"><div class="full"><label class="f">Proof link (optional)</label><input class="input" id="sw-p" placeholder="https://drive.google.com/…" value="${t.workFolder || ''}"></div>
      <div><label class="f">Hours spent (optional)</label><input class="input" id="sw-h" type="number" min="0" max="500" step="0.5"></div><div class="full"><label class="f">Note for the reviewer</label><textarea class="input" id="sw-n"></textarea></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Submit</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const p = $('#sw-p').value.trim(); if (p && !/^https?:\/\/\S+$/i.test(p)) { toast('The proof link must start with https.', 'bad'); return; } const r = await act(ev.currentTarget, t.id, 'submit', { proof: p, hours: $('#sw-h').value, note: $('#sw-n').value }, 'Submitted. Your reviewer was told.', after); if (r) closeLayer(); };
  }
  async function history(t) {
    const el = drawer('History · ' + t.title, t.id, html`<div class="skel" style="height:200px"></div>`);
    try { const rows = await api('tkHistory', t.id); if (!document.body.contains(el)) return;
      put(el.querySelector('.body'), rows.length ? html`<ol class="chain">${rows.map(r => html`<li><b>${r.actor}</b> ${r.action.toLowerCase().replace(/_/g, ' ')}${r.to && r.from !== r.to ? ' → ' + r.to : ''}${r.note ? html`<div class="small">${r.note}</div>` : ''}<small>${fmtDT(r.time)}</small></li>`)}</ol>` : html`<div class="empty">No history yet.</div>`);
    } catch (e) { put(el.querySelector('.body'), errorBox(e)); }
  }

  /* ------------------------------------------------------------------ my tasks */
  const card = (t, extra) => { const d = due(t); return html`<article class="card tcard ${t.overdue ? 'late' : ''}"><div class="row sb"><span class="small muted">${t.unitName}${t.taskType ? ' · ' + t.taskType : ''}</span>${stPill(t)}</div>
    <h3 class="ttl">${t.title}</h3><div class="row small"><span class="${d.cls}">${d.text}</span><span class="muted">From ${t.assignedByName}</span>${t.priority !== 'Normal' ? html`<span class="pill ${t.priority === 'Urgent' ? 'bad' : 'warn'}">${t.priority}</span>` : ''}${t.isCollab && !t.isMine ? html`<span class="muted">Helping ${t.ownerName}</span>` : ''}</div>
    ${bar(t)}${links(t).length ? html`<div class="row small tlinks">${links(t)}</div>` : ''}
    ${t.returnReason && t.stage === 'Active' ? html`<div class="note warn"><b>Sent back:</b> ${t.returnReason}</div>` : ''}${t.stage === 'Blocked' ? html`<div class="note bad"><b>Blocked:</b> ${t.blockReason}</div>` : ''}
    ${t.details ? html`<details class="small"><summary>Details</summary><p style="white-space:pre-wrap">${t.details}</p></details>` : ''}<div class="tact">${extra}</div></article>`; };
  function myActions(t) {
    const id = t.id;
    if (t.isCollab && !t.isMine) return t.stage === 'Active' ? html`<div class="seg sm">${[25, 50, 75, 90].map(p => html`<button data-a="progress" data-p="${p}" data-id="${id}" class="${t.progress >= p ? 'on' : ''}">${p}%</button>`)}</div><span class="small muted">${t.ownerName} submits the work.</span>` : html`<span class="small muted">Waiting for ${t.ownerName}.</span>`;
    if (t.stage === 'Not started') return html`<button class="btn pri" data-a="accept" data-id="${id}">Accept</button><span class="small muted">Tells your leader the task reached you.</span>`;
    if (t.stage === 'Active') return html`<div class="seg sm">${[25, 50, 75, 90].map(p => html`<button data-a="progress" data-p="${p}" data-id="${id}" class="${t.progress >= p ? 'on' : ''}">${p}%</button>`)}</div><button class="btn pri" data-a="submit" data-id="${id}">Submit work</button><button class="btn" data-a="block" data-id="${id}">I'm blocked</button>`;
    if (t.stage === 'Blocked') return html`<button class="btn" data-a="resume" data-id="${id}">Resume work</button>`;
    if (t.stage === 'Review') return html`<span class="small muted">${steps(t) ? steps(t) + ' · ' : ''}Waiting for ${t.reviewerName}</span>`;
    if (t.stage === 'Done') return html`<span class="small good-t">${ic('check')} Done${t.osSynced ? ' · sent to Aura OS for HR approval' : ''}</span>`;
    return html`<span class="small muted">${t.status}</span>`;
  }
  const reviewBtns = t => t.canReview ? html`<button class="btn pri" data-r="approve" data-id="${t.id}">${t.qaChecks && t.qaChecks.length ? 'Run QA' : 'Approve'}</button><button class="btn" data-r="return" data-id="${t.id}">Send back</button>`
    : t.canPublish ? html`<button class="btn pri" data-r="publish" data-id="${t.id}">Mark published</button>` : t.canArchive ? html`<button class="btn" data-r="archive" data-id="${t.id}">Archive now</button>` : '';
  function reviewAction(kind, t, btn, after) {
    if (kind === 'approve') return approve(t, btn, after);
    if (kind === 'return') return sendBack(t, after);
    if (kind === 'archive') return act(btn, t.id, 'archive', {}, 'Archived.', after);
    if (kind === 'publish') { const el = modal('Mark as published', t.title, html`<label class="f">Link to the live post${t.needsPublishLink ? '' : ' (optional)'}</label><input class="input" id="pb-l" placeholder="https://facebook.com/…">`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
      el.querySelector('[data-c]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async ev => { const r = await act(ev.currentTarget, t.id, 'publish', { link: $('#pb-l').value.trim() }, 'Marked as published.', after); if (r) closeLayer(); }; }
  }

  PAGES.tasks = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:260px"></div></div>`);
    let d; try { d = await api('tkMe'); } catch (e) { put(m, notConnected(e)); return; }
    const f = S.tkMine || 'open', mine = d.tasks.filter(t => t.isMine || t.isCollab), todo = d.tasks.filter(t => t.canReview || t.canPublish || t.canArchive).sort(byUrgency);
    const open = mine.filter(isOpen).sort(byUrgency), done = mine.filter(t => !isOpen(t)).sort((a, b) => new Date(b.doneAt || b.lastUpdate) - new Date(a.doneAt || a.lastUpdate));
    const late = open.filter(t => t.overdue).length, toAccept = open.filter(t => t.stage === 'Not started').length;
    put(m, html`<div class="stack"><div class="hero-t"><h2>${open.length ? open.length + ' task' + (open.length > 1 ? 's' : '') + ' in progress' : 'Nothing on your plate'}</h2>
        <p class="muted">${[toAccept ? toAccept + ' to accept' : '', late ? late + ' overdue' : ''].filter(Boolean).join(', ') || 'Everything is on track'} · ${d.me.name} (${d.me.id})${d.me.positions.length ? ' · ' + d.me.positions.join(', ') : ''}</p>
        ${d.pageUrl ? html`<p class="small muted">Members use their own Aura Tasks link from email. This page shows the same tasks.</p>` : ''}</div>
      ${todo.length ? html`<h3>${ic('check')}Waiting for you (${todo.length})</h3><div class="tgrid">${todo.map(t => card(t, reviewBtns(t)))}</div>` : ''}
      <div class="row"><button class="chip ${f === 'open' ? 'on' : ''}" data-mf="open">Active <b>${open.length}</b></button><button class="chip ${f === 'done' ? 'on' : ''}" data-mf="done">Done <b>${done.length}</b></button></div>
      ${(f === 'open' ? open : done).length ? html`<div class="tgrid">${(f === 'open' ? open : done).map(t => card(t, myActions(t)))}</div>` : html`<div class="card"><div class="empty">${ic('check')}<b>${f === 'open' ? 'All clear' : 'Nothing finished in the last 30 days'}</b></div></div>`}</div>`);
    const find = id => d.tasks.find(x => x.id === id), reload = () => PAGES.tasks(m);
    m.onclick = e => {
      const mf = e.target.closest('[data-mf]'); if (mf) { S.tkMine = mf.dataset.mf; return reload(); }
      const r = e.target.closest('[data-r]'); if (r) return reviewAction(r.dataset.r, find(r.dataset.id), r, reload);
      const a = e.target.closest('[data-a]'); if (!a) return; const t = find(a.dataset.id), k = a.dataset.a;
      if (k === 'accept') return act(a, t.id, 'accept', {}, 'Accepted. Good luck!', reload);
      if (k === 'progress') return act(a, t.id, 'progress', { progress: Number(a.dataset.p) }, 'Progress set to ' + a.dataset.p + '%.', reload);
      if (k === 'resume') return act(a, t.id, 'resume', {}, 'Back in progress.', reload);
      if (k === 'submit') return submitWork(t, reload);
      if (k === 'block') return simple('Notify my leader', 'What is blocking you?', 'e.g. The venue has not replied', 'block', t, 'Your leader was told.', reload, 5);
    };
  };

  /* ------------------------------------------------------------------ team (leader) */
  PAGES['tasks-team'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`);
    let L; try { L = await api('tkLeader'); } catch (e) { put(m, notConnected(e)); return; }
    const unit = S.tkUnit || 'ALL', treeOf = id => { const out = [id]; let ch = true; while (ch) { ch = false; L.units.forEach(u => { if (out.indexOf(u.parent) >= 0 && out.indexOf(u.id) < 0) { out.push(u.id); ch = true; } }); } return out; };
    const ids = unit === 'ALL' ? L.units.map(u => u.id) : treeOf(unit), me = S.boot.me.memberId.toUpperCase();
    const scoped = L.tasks.filter(t => ids.indexOf(t.unitId) >= 0 || (t.reviewerId === me && !t.canManage)), open = scoped.filter(isOpen);
    const review = scoped.filter(t => t.stage === 'Review' && t.canReview), pub = scoped.filter(t => t.canPublish);
    const alerts = [];
    open.forEach(t => { const h = t.created ? (Date.now() - new Date(t.created)) / 36e5 : 0;
      if (t.stage === 'Blocked') alerts.push([t, 'bad', 'Blocked: ' + t.blockReason, 'what is holding up "' + t.title + '"? How can I help?']);
      else if (t.overdue) alerts.push([t, 'bad', due(t).text, 'the deadline for "' + t.title + '" has passed. When can you finish it?']);
      else if (t.stage === 'Not started' && h >= L.settings.acceptHours) alerts.push([t, 'warn', 'Not accepted after ' + Math.round(h) + ' hours', 'you have been given "' + t.title + '". The link is in your email, please accept it.']);
      else if (t.silent) alerts.push([t, '', 'No update for a while', 'how is "' + t.title + '" going? Please update your progress.']); });
    put(m, html`<div class="stack"><div class="row sb"><select class="input" id="tk-unit" style="width:auto"><option value="ALL">All my units</option>${L.units.map(u => html`<option value="${u.id}" ${unit === u.id ? raw('selected') : ''}>${'  '.repeat(u.depth)}${u.name}</option>`)}</select>
        <div class="row"><button class="btn" data-req>${ic('send')}Request from another wing</button><button class="btn pri" data-new>${ic('plus')}New task</button></div></div>
      <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="card kpi"><div class="lab">Open</div><div class="val">${open.length}</div></div><div class="card kpi"><div class="lab">Overdue</div><div class="val ${open.filter(t => t.overdue).length ? 'neg' : ''}">${open.filter(t => t.overdue).length}</div></div>
        <div class="card kpi"><div class="lab">In review</div><div class="val">${review.length}</div></div><div class="card kpi"><div class="lab">Blocked</div><div class="val">${open.filter(t => t.stage === 'Blocked').length}</div></div></div>
      ${review.length || pub.length ? html`<h3>${ic('check')}Waiting for your review</h3><div class="tgrid">${review.concat(pub).map(t => card(t, reviewBtns(t)))}</div>` : ''}
      <div class="card"><h3>${ic('alert')}Needs attention</h3>${alerts.length ? html`<div class="list">${alerts.map(a => { const w = waLink(a[0].ownerWa ? '0' + String(a[0].ownerWa).replace(/^880/, '') : ''); return html`<div class="list-i" data-t="${a[0].id}"><span class="dot ${a[1]}"></span><div class="t"><b>${a[0].title}</b><small>${a[0].ownerName} · ${a[2]}</small></div>${w ? html`<a class="btn sm wa" href="${w}?text=${encodeURIComponent('Hi ' + a[0].ownerName + ', ' + a[3])}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>`; })}</div>` : html`<div class="empty">${ic('check')}<b>Nothing is stuck</b></div>`}</div>
      <div class="card" id="tk-all"></div></div>`);
    Table($('#tk-all'), { data: { cols: ['_r', 'ID', 'Task', 'Owner', 'Unit', 'Status', 'Deadline', 'Progress', 'Priority'], rows: scoped.sort(byUrgency).map(t => [t.id, t.id, t.title, t.ownerName, t.unitName, t.status, due(t).text, t.progress, t.priority]), key: 'ID' },
      quick: { col: 'Status', values: Array.from(new Set(scoped.map(t => t.status))).slice(0, 7) }, facets: ['Owner', 'Unit'], pageSize: 25, csvName: 'team-tasks', pdfTitle: 'Team tasks',
      render: { Status: (v, r) => stPill(scoped.find(t => t.id === r.ID)), Progress: v => v + '%' }, onRow: r => taskDrawer(scoped.find(t => t.id === r.ID), L, () => PAGES['tasks-team'](m)) });
    const reload = () => PAGES['tasks-team'](m);
    $('#tk-unit').onchange = e => { S.tkUnit = e.target.value; reload(); };
    m.onclick = e => { const t = e.target;
      if (t.closest('[data-new]')) return newTask(L, {}, reload);
      if (t.closest('[data-req]')) return requestTask(L, reload);
      const r = t.closest('[data-r]'); if (r) return reviewAction(r.dataset.r, L.tasks.find(x => x.id === r.dataset.id), r, reload);
      const li = t.closest('[data-t]'); if (li && !t.closest('a')) return taskDrawer(L.tasks.find(x => x.id === li.dataset.t), L, reload); };
  };
  function memberOpts(L, unitId, exclude) {
    const tree = (() => { const out = [unitId]; let ch = true; while (ch) { ch = false; L.units.forEach(u => { if (out.indexOf(u.parent) >= 0 && out.indexOf(u.id) < 0) { out.push(u.id); ch = true; } }); } return out; })(), seen = {};
    return L.members.filter(x => (tree.indexOf(x.unitId) >= 0 || (L.admin && !x.unitId)) && x.id !== exclude && !seen[x.id] && (seen[x.id] = 1)).map(x => html`<option value="${x.id}">${x.name} (${x.title})${x.hasEmail ? '' : ', no email'}</option>`);
  }
  function taskDrawer(t, L, after) {
    if (!t) return;
    const d = due(t), w = waLink(t.ownerWa ? '0' + String(t.ownerWa).replace(/^880/, '') : '');
    const el = drawer(t.title, t.id + ' · ' + t.unitName, html`<div class="row" style="margin-bottom:8px">${stPill(t)}<span class="${d.cls}">${d.text}</span>${t.priority !== 'Normal' ? pill(t.priority) : ''}</div>${bar(t)}
      <dl class="kv" style="margin-top:12px"><dt>Owner</dt><dd>${t.ownerName}</dd><dt>Assigned by</dt><dd>${t.assignedByName}</dd><dt>Reviewer</dt><dd>${t.reviewerName}${steps(t) && t.stage === 'Review' ? ' · ' + steps(t) : ''}</dd>
        ${t.collaborators.length ? html`<dt>Helpers</dt><dd>${t.collaborators.map(c => c.name).join(', ')}</dd>` : ''}${t.taskType ? html`<dt>Type</dt><dd>${t.taskType}</dd>` : ''}${t.eventDate ? html`<dt>Event</dt><dd>${fmtD(t.eventDate)}</dd>` : ''}
        <dt>Created</dt><dd>${fmtDT(t.created)}</dd><dt>Last update</dt><dd>${fmtDT(t.lastUpdate)}</dd>${t.hours ? html`<dt>Hours</dt><dd>${t.hours}</dd>` : ''}${t.kids ? html`<dt>Subtasks</dt><dd>${t.kids}</dd>` : ''}</dl>
      ${links(t).length ? html`<div class="row small tlinks">${links(t)}</div>` : ''}${t.details ? html`<p style="white-space:pre-wrap" class="small">${t.details}</p>` : ''}
      ${t.blockReason && t.stage === 'Blocked' ? html`<div class="note bad"><b>Blocked:</b> ${t.blockReason}</div>` : ''}${t.returnReason && t.stage === 'Active' ? html`<div class="note warn"><b>Sent back:</b> ${t.returnReason}</div>` : ''}`,
      html`<button class="btn" data-h>History</button>${w ? html`<a class="btn wa" href="${w}?text=${encodeURIComponent('Hi ' + t.ownerName + ', any update on "' + t.title + '"?')}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
        ${t.canManage && isOpen(t) ? html`<button class="btn" data-k="sub">Subtask</button><button class="btn" data-k="status">Status</button><button class="btn" data-k="extend">Deadline</button><button class="btn" data-k="reassign">Reassign</button><button class="btn" data-k="people">Reviewer & helpers</button><button class="btn" data-k="edit">Edit</button>${t.stage === 'Blocked' ? html`<button class="btn" data-k="resume">Resume</button>` : ''}<button class="btn danger" data-k="cancel">Cancel</button>` : t.canManage ? html`<button class="btn" data-k="status">Status</button>` : ''}
        ${reviewBtns(t)}`);
    el.querySelector('[data-h]').onclick = () => history(t);
    el.onclick = async e => { const r = e.target.closest('[data-r]'); if (r) return reviewAction(r.dataset.r, t, r, after);
      const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
      if (k === 'resume') return act(b, t.id, 'resume', {}, 'Back in progress.', () => { closeLayer(); after(); });
      if (k === 'cancel') return simple('Cancel task', 'Why cancel it?', '', 'cancel', t, 'Task cancelled.', after, 3);
      if (k === 'sub') return newTask(L, { unitId: L.units.some(u => u.id === t.unitId) ? t.unitId : L.units[0].id, parentId: t.id, parentTitle: t.title }, after);
      const form = (title, body, payload, msg) => { const el2 = modal(title, t.title, body, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
        el2.querySelector('[data-c]').onclick = closeLayer; el2.querySelector('[data-ok]').onclick = async ev => { const p = payload(); if (!p) return; const x = await act(ev.currentTarget, t.id, k === 'extend' ? 'extend' : k === 'status' ? 'setStatus' : k, p, msg, after); if (x) closeLayer(); }; };
      if (k === 'extend') return form('Change deadline', html`<label class="f">New deadline</label><input class="input" type="date" id="x-d" min="${today()}" value="${isoDay(t.deadline)}"><label class="f">Note</label><input class="input" id="x-n">`, () => ({ deadline: $('#x-d').value, note: $('#x-n').value }), 'Deadline updated.');
      if (k === 'reassign') return form('Reassign', html`<label class="f">New owner</label><select class="input" id="x-o"><option value="">Choose</option>${memberOpts(L, t.unitId, t.ownerId)}</select>`, () => $('#x-o').value ? { ownerId: $('#x-o').value } : (toast('Choose someone.', 'bad'), null), 'The new owner was emailed.');
      if (k === 'edit') return form('Edit task', html`<label class="f">Title</label><input class="input" id="x-t" value="${t.title}"><label class="f">Details</label><textarea class="input" id="x-de">${t.details}</textarea><label class="f">Priority</label><select class="input" id="x-p">${L.priorities.map(p => html`<option ${p === t.priority ? raw('selected') : ''}>${p}</option>`)}</select>`, () => ({ title: $('#x-t').value, details: $('#x-de').value, priority: $('#x-p').value }), 'Saved.');
      if (k === 'status') { const u = L.units.find(x => x.id === t.unitId), set = (u && L.statusSets[u.statusSet]) || []; return form('Change status', html`<label class="f">New status</label><select class="input" id="x-s">${set.map(s => html`<option value="${s.status}" ${s.status === t.status ? raw('selected') : ''}>${s.status} (${s.stage})</option>`)}</select><p class="small muted">A Done status finishes the task and sends it to Aura OS.</p><label class="f">Note</label><input class="input" id="x-n">`, () => ({ status: $('#x-s').value, note: $('#x-n').value }), 'Status updated.'); }
      if (k === 'people') return form('Reviewer and helpers', html`<label class="f">Reviewer</label><select class="input" id="x-r"><option value="">Keep ${t.reviewerName}</option>${memberOpts(L, t.unitId, t.ownerId)}</select><label class="f">Helpers (Ctrl or Cmd to pick several)</label><select class="input" id="x-c" multiple size="5">${memberOpts(L, t.unitId, t.ownerId)}</select>`,
        () => ({ reviewerId: $('#x-r').value, collaborators: Array.from($('#x-c').selectedOptions).map(o => o.value) }), 'Saved.');
    };
  }
  /** Said before the button is pressed: which tasks this type makes, and for whom. */
  const autoBox = (list, type, id) => { const x = (list || []).find(y => y.type === type), p = (x && x.parts) || []; return p.length ? html`<div class="note"><b>This also creates ${p.length} ${p.length === 1 ? 'task' : 'tasks'}.</b> You are shown as the person who gave them.<details><summary>See who gets what</summary><ul>${p.map(y => html`<li>${y.title} <span class="small muted">${y.who}</span></li>`)}</ul></details><label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="${id}"> Give only this one task</label></div>` : ''; };
  function newTask(L, pre, after) {
    pre = pre || {}; const unitId = pre.unitId || (S.tkUnit && S.tkUnit !== 'ALL' ? S.tkUnit : L.units[0].id);
    const typeOpts = uid => { const u = L.units.find(x => x.id === uid), list = (u && L.types && L.types[u.statusSet]) || []; return html`<option value="">No type (simple task)</option>${list.map(x => html`<option value="${x.type}">${x.type}${x.noticeDays ? ' (' + x.noticeDays + ' days notice)' : ''}</option>`)}`; };
    const el = modal(pre.parentId ? 'Add subtask' : 'New task', pre.parentTitle ? 'Part of: ' + pre.parentTitle : 'One owner per task. The owner gets an email with their link.', html`<div class="fgrid">
      <div><label class="f">Unit</label><select class="input" id="n-u">${L.units.map(u => html`<option value="${u.id}" ${u.id === unitId ? raw('selected') : ''}>${'  '.repeat(u.depth)}${u.name}</option>`)}</select></div>
      <div><label class="f">Assign to</label><select class="input" id="n-o">${L.admin ? html`<option value="__UNIT__">The unit's intake or leader</option>` : ''}<option value="" selected>Choose a member</option>${memberOpts(L, unitId, '')}</select></div>
      ${pre.parentId ? '' : html`<div><label class="f">Type</label><select class="input" id="n-ty">${typeOpts(unitId)}</select></div><div id="n-evw" style="display:none"><label class="f">Event date</label><input class="input" type="date" id="n-ev" min="${today()}"></div><div class="full" id="n-auto"></div>`}
      <div class="full"><label class="f">Task</label><input class="input" id="n-t" maxlength="200" placeholder="e.g. NexImpact poster final design"></div>
      <div class="full"><label class="f">Details</label><textarea class="input" id="n-d" placeholder="What is needed, where to submit, reference links"></textarea></div>
      <div><label class="f">Deadline</label><input class="input" type="date" id="n-dl" min="${today()}"></div><div><label class="f">Priority</label><select class="input" id="n-p">${L.priorities.map(p => html`<option ${p === 'Normal' ? raw('selected') : ''}>${p}</option>`)}</select></div>
      <div class="full"><label class="f">Helpers (optional, Ctrl or Cmd to pick several)</label><select class="input" id="n-c" multiple size="4">${memberOpts(L, unitId, '')}</select></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Assign task</button>`, true);
    $('#n-u').onchange = e => { put($('#n-o'), html`${L.admin ? html`<option value="__UNIT__">The unit's intake or leader</option>` : ''}<option value="" selected>Choose a member</option>${memberOpts(L, e.target.value, '')}`); put($('#n-c'), html`${memberOpts(L, e.target.value, '')}`); if ($('#n-ty')) { put($('#n-ty'), typeOpts(e.target.value)); put($('#n-auto'), ''); } };
    if ($('#n-ty')) $('#n-ty').onchange = () => { const u = L.units.find(x => x.id === $('#n-u').value), ty = ((u && L.types && L.types[u.statusSet]) || []).find(x => x.type === $('#n-ty').value); $('#n-evw').style.display = ty && ty.template ? '' : 'none'; put($('#n-auto'), autoBox(u && L.types && L.types[u.statusSet], $('#n-ty').value, 'n-plain')); };
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => {
      const o = $('#n-o').value; if (!o) { toast('Choose who does it.', 'bad'); return; }
      const p = { unitId: $('#n-u').value, title: $('#n-t').value, details: $('#n-d').value, deadline: $('#n-dl').value, priority: $('#n-p').value, parentId: pre.parentId || '', taskType: $('#n-ty') ? $('#n-ty').value : '', eventDate: $('#n-ev') ? $('#n-ev').value : '', collaborators: Array.from($('#n-c').selectedOptions).map(x => x.value) };
      if ($('#n-plain') && $('#n-plain').checked) p.plain = true;
      if (o === '__UNIT__') p.toUnit = true; else p.ownerId = o;
      try { const t = await run(ev.currentTarget, 'tkCreate', p); toast('Assigned to ' + t.ownerName + '. They get an email.', 'good'); closeLayer(); after && after(); } catch (x) {}
    };
  }
  function requestTask(L, after) {
    const el = modal('Request from another wing', 'It goes to that wing\'s intake (for PR, the Desk B deputy). You get status emails.', html`<div class="fgrid">
      <div class="full"><label class="f">Wing or team</label><select class="input" id="q-u"><option value="">Choose one</option>${L.requestUnits.map(u => html`<option value="${u.id}">${u.name}</option>`)}</select></div>
      <div class="full"><label class="f">What you need</label><input class="input" id="q-t" placeholder="e.g. Poster for CA recruitment"></div><div class="full"><label class="f">Details</label><textarea class="input" id="q-d" placeholder="Size, text, references, where it will be used"></textarea></div>
      <div><label class="f">Needed by</label><input class="input" type="date" id="q-dl" min="${today()}"></div><div><label class="f">Type</label><select class="input" id="q-ty"><option value="">Not sure / other</option></select></div><div class="full" id="q-auto"></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Send request</button>`);
    $('#q-u').onchange = () => { const u = L.requestUnits.find(x => x.id === $('#q-u').value), list = (u && L.types && L.types[u.statusSet]) || []; put($('#q-ty'), html`<option value="">Not sure / other</option>${list.map(x => html`<option value="${x.type}">${x.type}${x.noticeDays ? ' (' + x.noticeDays + ' days notice)' : ''}</option>`)}`); put($('#q-auto'), ''); };
    $('#q-ty').onchange = () => { const u = L.requestUnits.find(x => x.id === $('#q-u').value); put($('#q-auto'), autoBox(u && L.types && L.types[u.statusSet], $('#q-ty').value, 'q-plain')); };
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { try { const t = await run(ev.currentTarget, 'tkCreate', { plain: !!($('#q-plain') && $('#q-plain').checked), unitId: $('#q-u').value, title: $('#q-t').value, details: $('#q-d').value, deadline: $('#q-dl').value, source: 'Request', taskType: $('#q-ty').value }); toast('Request sent (' + t.id + ').', 'good'); closeLayer(); after && after(); } catch (x) {} };
  }

  /* ------------------------------------------------------------------ organisation dashboard */
  PAGES['tasks-org'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`);
    let D; try { D = await api('tkDash'); } catch (e) { put(m, notConnected(e)); return; }
    const M = D.metrics, why = { escalated: ['bad', 'Overdue for days'], blocked: ['bad', 'Blocked'], notAccepted: ['warn', 'Not accepted'], silent: ['', 'No update for a while'] };
    put(m, html`<div class="stack"><div class="kpis"><div class="card kpi"><div class="lab">Open tasks</div><div class="val">${M.open}</div></div><div class="card kpi"><div class="lab">Overdue</div><div class="val ${M.overdue ? 'neg' : ''}">${M.overdue}</div></div>
        <div class="card kpi"><div class="lab">In review</div><div class="val">${M.review}</div></div><div class="card kpi"><div class="lab">Done this week</div><div class="val">${M.doneWeek}</div></div><div class="card kpi"><div class="lab">On time, 30 days</div><div class="val">${M.onTime}%</div></div></div>
      <div class="grid g2"><div class="card"><h3>${ic('layers')}Wings and teams <span class="small muted">last 90 days</span></h3><div class="list">${D.units.map(u => html`<div class="list-i"><div class="t"><b>${u.fileUrl ? html`<a href="${u.fileUrl}" target="_blank" rel="noopener">${u.name}</a>` : u.name}</b><small>${u.open} open · ${u.overdue} overdue · ${u.total} tasks</small></div><div style="width:40%"><div class="meter"><i style="width:${u.pct}%"></i></div></div><b>${u.pct}%</b></div>`)}</div></div>
        <div class="card"><h3>${ic('chart')}Done in the last 7 days</h3><div class="chart" id="tk-week"></div></div></div>
      <div class="grid g2"><div class="card"><h3>${ic('alert')}Needs attention (${D.attention.length})</h3>${D.attention.length ? html`<div class="list">${D.attention.map(t => html`<div class="list-i" data-t="${t.id}"><span class="dot ${(why[t.reason] || [''])[0]}"></span><div class="t"><b>${t.title}</b><small>${t.ownerName} · ${t.topName} · ${(why[t.reason] || ['', t.reason])[1]}</small></div></div>`)}</div>` : html`<div class="empty">Nothing is stuck.</div>`}</div>
        <div class="card"><h3>${ic('users')}Workload <span class="small muted">open tasks per person</span></h3><div id="tk-load"></div></div></div>
      <div class="card" id="tk-list"></div><div class="small muted">${D.hubUrl ? html`<a href="${D.hubUrl}" target="_blank" rel="noopener">${ic('sheet')}Open the Aura Tasks Hub</a> · ` : ''}Updated ${fmtDT(D.generated)}</div></div>`);
    barChart($('#tk-week'), D.week.map(w => w.label), [{ name: 'Done', values: D.week.map(w => w.count) }], { labels: true });
    hbars($('#tk-load'), D.load.map(l => ({ k: l.name + (l.heavy ? ' (heavy)' : ''), v: l.open })), { fmt: v => num(v, 0) });
    Table($('#tk-list'), { data: { cols: ['_r', 'ID', 'Task', 'Owner', 'Wing', 'Status', 'Deadline', 'Progress'], rows: D.list.sort(byUrgency).map(t => [t.id, t.id, t.title, t.ownerName, t.topName, t.status, due(t).text, t.progress]), key: 'ID' },
      facets: ['Wing', 'Owner'], quick: { col: 'Status', values: Array.from(new Set(D.list.map(t => t.status))).slice(0, 7) }, pageSize: 30, csvName: 'aura-tasks', pdfTitle: 'All tasks',
      render: { Status: (v, r) => stPill(D.list.find(t => t.id === r.ID)), Progress: v => v + '%' }, onRow: r => history(D.list.find(t => t.id === r.ID)) });
    m.onclick = e => { const li = e.target.closest('[data-t]'); if (li) history(D.attention.find(t => t.id === li.dataset.t)); };
  };

  /* ------------------------------------------------------------------ structure */
  PAGES['tasks-structure'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`);
    let d; try { d = await api('tkStruct'); } catch (e) { put(m, notConnected(e)); return; }
    const kids = id => d.units.filter(u => u.parent === id), roots = d.units.filter(u => !u.parent || !d.units.some(x => x.id === u.parent));
    const unitBox = (u, depth) => { const pos = d.positions.filter(p => p.unit === u.id);
      return html`<div class="ubox ${u.active ? '' : 'off'}" style="margin-left:${depth * 18}px"><div class="row sb"><div><b>${u.name}</b> <span class="small muted">${u.type} · ${u.id}${u.active ? '' : ' · archived'}</span></div><div class="row">${u.fileUrl ? html`<a class="btn sm" href="${u.fileUrl}" target="_blank" rel="noopener">${ic('sheet')}File</a>` : ''}${u.type === 'Temp Team' && u.active ? html`<button class="btn sm" data-arch="${u.id}">Archive</button>` : ''}</div></div>
        ${pos.map(p => { const hold = d.assignments.filter(a => a.positionId === p.id && a.active); return html`<div class="posrow"><span>${p.title}${p.isLeader ? html` <span class="pill brand">Leader</span>` : ''}${p.isAdmin ? html` <span class="pill warn">Admin</span>` : ''}</span>
          <span class="holders">${hold.length ? hold.map(a => html`<span class="chip on">${a.name}<button title="End this assignment" data-end="${a.id}" aria-label="End">×</button></span>`) : html`<span class="small muted">Vacant</span>`}<button class="chip" data-add="${p.id}">${ic('plus')}Add</button></span></div>`; })}</div>
        ${kids(u.id).map(k => unitBox(k, depth + 1))}`; };
    put(m, html`<div class="stack"><div class="row sb"><span class="small muted">Who holds which position decides who leads, reviews and gets alerts in Aura Tasks. New holders get their Aura Tasks link by email.</span><button class="btn pri" data-team>${ic('plus')}New temporary team</button></div>
      <div class="card">${roots.map(u => unitBox(u, 0))}</div></div>`);
    const reload = () => PAGES['tasks-structure'](m);
    // a picked "ID · Name", a typed ID, or a typed name when only one person has it
    const memberId = v => { const s = String(v || '').split('·')[0].trim(), same = d.members.filter(x => x.name.toLowerCase() === s.toLowerCase()); return same.length === 1 ? same[0].id : s; };
    m.onclick = async e => { const t = e.target;
      const end = t.closest('[data-end]'); if (end) { if (!await confirmBox('End assignment', 'This person stops holding the position now. Their open tasks stay with them until reassigned.', 'End', true)) return; try { await run(end, 'tkUnassign', end.dataset.end); reload(); } catch (x) {} return; }
      const add = t.closest('[data-add]'); if (add) { const p = d.positions.find(x => x.id === add.dataset.add);
        const el = modal('Add to ' + p.title, 'They get the Aura Tasks link by email if they have none.', html`<label class="f">Member</label><input class="input" id="as-q" list="as-l" placeholder="Type a name or ID"><datalist id="as-l">${d.members.map(x => html`<option value="${x.id} · ${x.name}">`)}</datalist><label class="f">From</label><input class="input" type="date" id="as-f" value="${today()}">`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Add</button>`);
        el.querySelector('[data-c]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async ev => { const id = memberId($('#as-q').value); try { await run(ev.currentTarget, 'tkAssign', { memberId: id, positionId: p.id, from: $('#as-f').value }); closeLayer(); reload(); } catch (x) {} }; return; }
      const ar = t.closest('[data-arch]'); if (ar) { if (!await confirmBox('Archive team', 'The file is kept; leaders lose access.', 'Archive', true)) return; try { await run(ar, 'tkArchive', ar.dataset.arch); reload(); } catch (x) {} return; }
      if (t.closest('[data-team]')) { const el = modal('New temporary team', 'For an event or a short project. It gets its own file and a lead position.', html`<div class="fgrid"><div class="full"><label class="f">Team name</label><input class="input" id="tm-n" placeholder="e.g. Winter Relief 2026"></div>
          <div><label class="f">Short code (2–5)</label><input class="input" id="tm-c" placeholder="WR26"></div><div><label class="f">End date (optional)</label><input class="input" type="date" id="tm-e"></div>
          <div class="full"><label class="f">Team lead</label><input class="input" id="tm-l" list="tm-ll" placeholder="Type a name or ID"><datalist id="tm-ll">${d.members.map(x => html`<option value="${x.id} · ${x.name}">`)}</datalist></div></div>`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Create team</button>`);
        el.querySelector('[data-c]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'tkTeam', { name: $('#tm-n').value, code: $('#tm-c').value, end: $('#tm-e').value, leaderId: memberId($('#tm-l').value) }); closeLayer(); reload(); } catch (x) {} }; }
    };
  };

  /* ------------------------------------------------------------------ system */
  PAGES['tasks-system'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`);
    let d; try { d = await api('tkSys'); } catch (e) { put(m, notConnected(e)); return; }
    const jobs = [['health', 'Run the health check'], ['queue', 'Send the mail queue now'], ['members', 'Sync members from Aura OS'], ['links', 'Send links to new position holders'], ['access', 'Sync wing file access'], ['files', 'Refresh every wing file'], ['reminders', 'Run reminders and daily mails now']];
    put(m, html`<div class="stack"><div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="card kpi"><div class="lab">Version</div><div class="val">${d.version}</div></div><div class="card kpi"><div class="lab">Mails waiting</div><div class="val">${d.pending}</div></div>
        <div class="card kpi"><div class="lab">Mail quota left today</div><div class="val">${d.quota}</div></div><div class="card kpi"><div class="lab">Recent errors</div><div class="val ${d.errors.length ? 'neg' : ''}">${d.errors.length}</div></div></div>
      <div class="grid g2"><div class="card"><h3>${ic('server')}Jobs</h3>${jobs.map(j => html`<div class="list-i"><div class="t"><b>${j[1]}</b></div><button class="btn sm" data-job="${j[0]}">Run</button></div>`)}
          <div class="list-i"><div class="t"><b>Email a member their link again</b></div><input class="input" id="rl-id" placeholder="Member ID" style="width:140px"><button class="btn sm" data-rl>Send</button></div>
          <p class="small muted" style="margin-top:8px"><a href="${d.hubUrl}" target="_blank" rel="noopener">Open the Hub</a>${d.pageUrl ? html` · <a href="${d.pageUrl}" target="_blank" rel="noopener">Members' page</a>` : ''}</p></div>
        <div class="card"><h3>${ic('pulse')}Health check</h3>${d.health.length ? html`<div class="list">${d.health.map(h => html`<div class="list-i"><span class="pill ${h.result === 'OK' ? 'good' : h.result === 'WARN' ? 'warn' : 'bad'}">${h.result}</span><div class="t"><b>${h.check}</b><small style="white-space:normal">${h.details}</small></div></div>`)}</div>` : html`<div class="empty">Run the health check.</div>`}</div></div>
      <div class="card" id="tq"></div><div class="card" id="te"></div><div class="card"><h3>${ic('sliders')}Settings</h3><p class="sub">Timings, limits and switches of Aura Tasks.</p><div class="list">${d.settings.map(s => html`<div class="list-i"><div class="t"><b>${s.key}</b><small style="white-space:normal">${s.description}</small></div><input class="input" data-sk="${s.key}" value="${s.value}" style="width:220px"><button class="btn sm" data-ss="${s.key}">Save</button></div>`)}</div></div></div>`);
    Table($('#tq'), { data: { cols: ['_r', 'Created', 'To', 'Subject', 'Status', 'Sent at', 'Error'], rows: d.queue.map((q, i) => [i, fmtDT(q.created), q.to, q.subject, q.status, fmtDT(q.sentAt), q.error]) }, quick: { col: 'Status', values: ['Pending', 'Sent', 'Failed'] }, pageSize: 20, csvName: 'tasks-mail-queue', pdfTitle: 'Aura Tasks mail queue', render: { Status: pill } });
    Table($('#te'), { data: { cols: ['_r', 'Time', 'Where', 'Message'], rows: d.errors.map((x, i) => [i, fmtDT(x.time), x.where, x.message]) }, pageSize: 10, csvName: 'tasks-errors', pdfTitle: 'Aura Tasks errors' });
    m.onclick = async e => { const t = e.target;
      const j = t.closest('[data-job]'); if (j) { await run(j, 'tkSysRun', j.dataset.job).catch(() => {}); if (j.dataset.job === 'health') PAGES['tasks-system'](m); return; }
      const ss = t.closest('[data-ss]'); if (ss) { await run(ss, 'tkSetting', ss.dataset.ss, $('[data-sk="' + ss.dataset.ss + '"]', m).value).catch(() => {}); return; }
      const rl = t.closest('[data-rl]'); if (rl) await run(rl, 'tkResendLink', $('#rl-id').value).catch(() => {});
    };
  };
})();
