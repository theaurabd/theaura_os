/* Aura portal, version 3: every project has one home. The list of projects, the page of one project, and the notes for a person. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, num, nice, today, can, ic, tk, toast, modal, closeLayer, confirmBox, errorBox, field, readForm, PAGES, api, run } = A;

  A.addReads(['projList', 'projGet', 'projCash', 'projTasks', 'projPeople', 'projImportList', 'vaBoot', 'vaLine', 'vaNotes'], 'pr', ['vaRuleTry']);
  A.addNav('Projects', [['projects', 'Projects', 'folder', 'projects', 'From the first idea to the last receipt, one page for each project']], 'People');
  A.addRoute('project', 'Project', 'folder', 'projects');
  A.addRoute('notes', 'Notes for you', 'inbox', 'dashboard');

  const skel = h => html`<div class="card"><div class="skel" style="height:${h}px"></div></div>`;
  const stage = s => A.stagePill(s), W = s => A.stageName(s), COL = { Green: '#0D6B4F', Blue: '#14658C', Navy: '#284B5A', Red: '#B4232F', Gold: '#8A5E04', Purple: '#6A3D8F', Orange: '#C2560C', Teal: '#0F766E', Rose: '#B0275F' }, hue = p => { const c = A.projColour(p); return '--pc:' + (c || 'var(--line)'); };
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const meter = (p, tone) => html`<span class="pj-bar ${tone || ''}"><i style="width:${raw(String(Math.min(Math.max(p, 0), 100)))}%"></i></span>`;
  const span = p => p.start && p.end && p.start !== p.end ? nice(p.start) + ' to ' + nice(p.end) : p.start || p.end ? nice(p.start || p.end) : 'No date yet';
  /** What the name field shows is "AUR-0001 · Name"; the server wants the ID. */
  const pickId = v => { const m = String(v || '').trim().split(' · ')[0]; return m; };
  const people = async () => { try { return (await api('projPeople')).rows; } catch (e) { return []; } };
  const plist = (id, ms) => html`<datalist id="${id}">${ms.map(x => html`<option value="${x[0]} · ${x[1]}">`)}</datalist>`;

  A.systems.push({ show: () => can('projects', 'view'), label: 'Projects', icon: 'folder', href: 'projects', load: async () => {
    const d = await api('projList'), on = d.rows.filter(x => x.stage !== 'Closed'), late = on.reduce((n, x) => n + x.late, 0), first = on.find(x => x.first && x.first.tone === 'bad');
    return html`<div class="sys-n"><div><small>Running</small><b>${on.length}</b></div><div><small>Late steps</small><b>${late}</b></div></div><div class="small muted">${first ? first.name + ': ' + first.first.text : on.length ? 'Nothing is urgent' : 'No project is running'}</div>`; } });
  A.systems.push({ show: () => !!(S.boot && S.boot.notes), label: 'Notes for you', icon: 'inbox', href: 'notes', load: async () => {
    const r = (await api('vaNotes')).rows; return r.length ? html`<div class="sys-n"><div><small>Open</small><b>${r.length}</b></div></div><div class="small muted">${r[0].text}</div>` : html`<span class="small muted">All done</span>`; } });

  /* ================================================================ all projects */
  PAGES.projects = async m => {
    put(m, html`${skel(60)}<div style="height:16px"></div>${skel(300)}`);
    let d; try { d = await api('projList'); } catch (e) { put(m, errorBox(e)); return; }
    const f = S.projF = S.projF || { show: 'on', q: '' }, own = A.projFields().filter(x => x.card), L = k => A.projLine(k), O = A.projView(), again = () => { if (S.route === 'projects') PAGES.projects(m); };
    const card = x => html`<a class="card pj-c" style="${hue(x)}" href="#/project/${x.id}">
      <div class="pj-ct"><h3>${x.name}</h3>${stage(x.stage)}</div>
      ${L('id') ? html`<p class="small muted">${x.id}, ${x.under ? 'part of ' + x.under : x.kind}${x.lead ? ', led by ' + x.lead : ''}</p>` : ''}${L('goal') && x.goal ? html`<p class="small">${x.goal}</p>` : ''}
      <dl class="pj-cn">${L('steps') ? html`<div><dt>Steps</dt><dd>${x.steps ? x.done + ' of ' + x.steps : 'None yet'}${x.steps ? meter(pct(x.done, x.steps)) : ''}</dd></div>` : ''}
        ${x.money && L('spent') ? html`<div><dt>Spent</dt><dd>${tk(x.money.spent)}${x.money.budget ? html` <small>of ${tk(x.money.budget)}</small>${meter(pct(x.money.spent, x.money.budget), x.money.spent > x.money.budget ? 'bad' : '')}` : ''}</dd></div>` : ''}
        ${L('team') ? html`<div><dt>Team</dt><dd>${x.team}</dd></div>` : ''}${L('reach') && x.target ? html`<div><dt>People to reach</dt><dd>${num(x.target)}</dd></div>` : ''}${L('place') && x.place ? html`<div><dt>Place</dt><dd>${x.place}</dd></div>` : ''}${own.filter(o => A.projValue(o, x) !== '').map(o => html`<div><dt>${o.name}</dt><dd>${A.projValue(o, x)}</dd></div>`)}${L('next') ? html`<div><dt>Next date</dt><dd>${x.next ? html`${nice(x.next.due)}<small class="on-own ${x.next.late ? 'bad-t' : ''}">${x.next.step}</small>` : span(x)}</dd></div>` : ''}</dl>
      ${x.first && L('need') ? html`<p class="pj-need ${x.first.tone}">${x.first.text}${x.needs > 1 ? html` <span>and ${x.needs - 1} more</span>` : ''}</p>` : ''}</a>`;
    const at = x => d.stages.indexOf(x.stage), day = x => x.start || '9', SORT = { urgent: (a, b) => b.late - a.late || b.needs - a.needs || day(a).localeCompare(day(b)), start: (a, b) => day(a).localeCompare(day(b)), name: (a, b) => a.name.localeCompare(b.name), stage: (a, b) => at(a) - at(b) || day(a).localeCompare(day(b)), new: (a, b) => b.id.localeCompare(a.id) };
    const table = l => html`<div class="card"><table class="pj-tb"><thead><tr><th>Project</th><th>Stage</th><th>Lead</th><th>Steps</th>${l.some(x => x.money) ? html`<th class="r">Spent</th>` : ''}<th class="r">Team</th><th>Next date</th>${own.map(o => html`<th>${o.name}</th>`)}</tr></thead><tbody>${l.map(x => html`<tr style="${hue(x)}"><td><a href="#/project/${x.id}"><b>${x.name}</b></a><br><small class="muted">${x.id}, ${x.kind}</small></td><td>${stage(x.stage)}</td><td>${x.lead || 'Nobody yet'}</td><td>${x.steps ? x.done + ' of ' + x.steps : ''}${x.late ? html` <span class="bad-t">${x.late} late</span>` : ''}</td>${l.some(y => y.money) ? html`<td class="r">${x.money ? tk(x.money.spent) : ''}</td>` : ''}<td class="r">${x.team}</td><td>${x.next ? nice(x.next.due) + ', ' + x.next.step : span(x)}</td>${own.map(o => html`<td>${A.projValue(o, x)}</td>`)}</tr>`)}</tbody></table></div>`;
    const groups = l => { const k = O.group, G = []; l.forEach(x => { const n = x[k] || (k === 'lead' ? 'Nobody yet' : 'Other'); let g = G.find(y => y[0] === n); if (!g) G.push(g = [n, []]); g[1].push(x); }); return k === 'stage' ? G.sort((a, b) => d.stages.indexOf(a[0]) - d.stages.indexOf(b[0])) : G.sort((a, b) => a[0].localeCompare(b[0])); };
    const board = l => d.stages.filter(s => s !== 'Closed' || l.some(x => x.stage === s)).map(s => { const g = l.filter(x => x.stage === s), c = A.stageColour(s); return html`<section class="pj-col" style="${c ? '--pc:' + c : ''}"><h3>${W(s)}<span class="muted">${g.length}</span></h3>${g.length ? g.map(card) : html`<p class="small muted">Nothing here</p>`}</section>`; });
    const list = () => { const q = f.q.toLowerCase(); return d.rows.filter(x => (f.show === 'all' || (f.show === 'mine' ? x.mine : f.show === 'done' ? x.stage === 'Closed' : x.stage !== 'Closed')) && (!q || (x.name + ' ' + x.id + ' ' + x.lead + ' ' + x.kind).toLowerCase().indexOf(q) >= 0)).sort(SORT[O.sort] || SORT.urgent); };
    const n = k => d.rows.filter(x => k === 'all' || (k === 'mine' ? x.mine : k === 'done' ? x.stage === 'Closed' : x.stage !== 'Closed')).length;
    put(m, html`<div class="stack"><div class="gt-bar">
        <div class="seg">${[['on', 'Running'], ['mine', 'Mine'], ['done', 'Closed'], ['all', 'All']].map(x => html`<button type="button" data-show="${x[0]}" class="${f.show === x[0] ? 'on' : ''}">${x[1]} ${n(x[0])}</button>`)}</div>
        <input class="input pj-q" id="pj-q" type="search" placeholder="Find a project" aria-label="Find a project" value="${f.q}">
        <div class="seg sm" role="group" aria-label="View">${[['cards', 'Cards'], ['board', 'Board'], ['table', 'Table']].map(x => html`<button type="button" data-view="${x[0]}" class="${O.view === x[0] ? 'on' : ''}">${x[1]}</button>`)}</div>
        <select class="input pj-o2" data-o="sort" aria-label="Order">${[['urgent', 'Most urgent first'], ['start', 'By date'], ['name', 'By name'], ['stage', 'By stage'], ['new', 'Newest first']].map(x => html`<option value="${x[0]}" ${O.sort === x[0] ? raw('selected') : ''}>${x[1]}</option>`)}</select><select class="input pj-o2" data-o="group" aria-label="Groups" ${O.view === 'board' ? raw('disabled') : ''}>${[['', 'No groups'], ['stage', 'Groups: stage'], ['kind', 'Groups: kind'], ['lead', 'Groups: lead']].map(x => html`<option value="${x[0]}" ${O.group === x[0] ? raw('selected') : ''}>${x[1]}</option>`)}</select>
        ${d.manage && S.boot.look ? html`<a class="btn" href="#/look/projects">${ic('sliders')}Colours and fields</a>` : ''}${d.manage && d.open ? html`<button class="btn" data-import>${ic('coins')}Bring in from Finance (${d.open})</button>` : ''}${d.canStart ? html`<button class="btn pri" data-new>${ic('plus')}New project</button>` : ''}</div>
      <div class="pj-l" id="pj-l"></div></div>`);
    const draw = () => { const l = list(), show = l => O.view === 'table' ? table(l) : html`${l.map(card)}`; $('#pj-l').className = 'pj-l' + (l.length && O.view !== 'cards' ? ' ' + O.view : ''); put($('#pj-l'), l.length ? (O.view === 'board' ? html`${board(l)}` : O.group ? html`${groups(l).map(g => html`<h3 class="pj-gh">${O.group === 'stage' ? W(g[0]) : g[0]} <small>${g[1].length}</small></h3>${show(g[1])}`)}` : show(l)) : html`<div class="card pj-e"><div class="empty">${ic('folder')}<b>${f.q ? 'Nothing found' : 'No project here'}</b>${f.q ? 'Try another word.' : d.manage && d.open ? 'Finance has ' + d.open + ' projects without a home. Bring them in with one click; Finance is not changed.' : d.canStart ? 'Start one with New project.' : 'A project shows up here when you are in its team.'}</div></div>`); };
    draw(); $('#pj-q').oninput = e => { f.q = e.target.value; draw(); };
    m.onchange = e => { const k = e.target.dataset.o; if (!k) return; O[k] = e.target.value; A.setProjView({ [k]: O[k] }); draw(); };
    m.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.view) { O.view = b.dataset.view; A.setProjView({ view: O.view }); $$('[data-view]', m).forEach(x => x.classList.toggle('on', x === b)); m.querySelector('[data-o=group]').disabled = O.view === 'board'; draw(); }
      if (b.dataset.show) { f.show = b.dataset.show; $$('[data-show]', m).forEach(x => x.classList.toggle('on', x === b)); draw(); }
      if (b.hasAttribute('data-new')) A.newProject(await people(), r => { location.hash = '#/project/' + r.id; });
      if (b.hasAttribute('data-import')) bringIn(again);
    };
  };

  async function bringIn(after) {
    const el = modal('Bring in from Finance', 'Each one gets an ID and its own page. Nothing changes in the Finance sheet.', html`<div class="skel" style="height:220px"></div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok disabled>Bring in</button>`);
    el.querySelector('[data-no]').onclick = closeLayer; let r; try { r = (await api('projImportList')).rows; } catch (e) { closeLayer(); toast(e.message, 'bad'); return; }
    put(el.querySelector('.body'), html`<div class="pj-im">${r.map(x => html`<label class="check"><input type="checkbox" value="${x.name}" ${x.fund ? '' : raw('checked')}><span><b>${x.name}</b><small>${x.fund ? 'A fund, not a project. ' : ''}${tk(x.spent)} spent${x.lead ? ', ' + x.lead : ', no lead'}${x.status === 'Closed' ? ', closed' : ''}</small></span></label>`)}</div>`);
    const ok = el.querySelector('[data-ok]'), got = () => $$('input:checked', el).map(x => x.value), say = () => { const n = got().length; ok.disabled = !n; ok.textContent = 'Bring in ' + n; }; say(); el.onchange = say;
    ok.onclick = async () => { try { await run(ok, 'projImport', got()); closeLayer(); after(); } catch (e) {} };
  }

  /** The details of a project: new (p = null) or changed. */
  async function details(p, d, after) {
    const ms = await people(), who = p && p.leadId ? p.leadId + ' · ' + p.lead : '', all = !p || d.right.manage;
    const F = { 'Name': 'name', 'Kind of project': 'kind', 'Lead': 'leadId', 'Goal': 'goal', 'Place': 'place', 'Start': 'start', 'End': 'end', 'People to reach': 'target', 'Project in Finance': 'fin', 'Project in Activities': 'act', 'Folder link': 'folder', 'Lesson for the next team': 'lesson' };
    const v = p || {}, OF = A.projFields(), el = modal(p ? 'Details' : 'New project', p ? p.id : 'Name, kind and lead are enough to start. Everything else can wait.', html`${plist('pj-ppl', ms)}<div class="fgrid" id="pj-df">
      ${field('Name', v.name || '', { full: true })}${field('Kind of project', v.kind || '', { options: d.kinds })}${field('Lead', who, { list: 'pj-ppl', ph: 'Name or Member ID', ro: !!p && !all && !!p.leadId })}
      ${field('Goal', v.goal || '', { type: 'long' })}${field('Start', v.start || '', { type: 'date' })}${field('End', v.end || '', { type: 'date' })}${field('Place', v.place || '')}${field('People to reach', v.target || '', { type: 'number' })}
      ${p ? html`${all ? field('Project in Finance', v.fin || '', { options: d.finNames.length ? d.finNames : (v.fin ? [v.fin] : ['']) }) : ''}${field('Project in Activities', v.act || '', { options: d.actNames.length ? d.actNames : [''] })}${field('Folder link', v.folder || '', { full: true, ph: 'https://drive.google.com/…' })}${field('Lesson for the next team', v.lesson || '', { type: 'long' })}` : ''}</div>
      ${OF.length ? html`<div class="fgrid" id="pj-of" style="margin-top:12px">${OF.map(f => { const x = (v.own || {})[f.k]; return field(f.name, f.type === 'yes' ? x === 'Yes' : x === undefined ? '' : x, f.type === 'yes' ? { type: 'bool' } : f.type === 'choice' ? { options: f.options } : { type: f.type }); })}</div>` : ''}
      <div style="margin-top:14px"><span class="f small muted">Colour</span>${A.swatches('pj-hue', COL, /^#/.test(v.colour || '') ? v.colour : COL[v.colour] || '', 'Like its kind')}</div>`,
      html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>${p ? 'Save' : 'Start the project'}</button>`);
    el.querySelector('[data-no]').onclick = closeLayer; let paint; A.onSwatch(el.querySelector('#pj-hue'), c => { paint = c; });
    el.querySelector('[data-ok]').onclick = async e => {
      const got = readForm(el.querySelector('#pj-df')), o = p ? Object.assign({}, p) : {}; Object.keys(got).forEach(k => { o[F[k]] = got[k]; }); o.leadId = 'Lead' in got ? pickId(got.Lead) : (p && p.leadId) || '';
      if (paint !== undefined) o.colour = paint; if (OF.length) { const g = readForm(el.querySelector('#pj-of')); o.own = {}; OF.forEach(f => { o.own[f.k] = g[f.name]; }); }
      try { const r = await run(e.currentTarget, 'projSave', o); closeLayer(); after(r); } catch (x) {}
    };
  }

  /* ================================================================ one project */
  const TABS = [['over', 'Overview'], ['plan', 'Proposal'], ['steps', 'Steps'], ['team', 'Team'], ['acts', 'Activities'], ['care', 'Safety'], ['lists', 'Lists'], ['money', 'Money'], ['files', 'Files'], ['log', 'History']];
  const NEXT = { Idea: ['Proposal', 'Send the proposal'], Proposal: ['Approved', 'Approve'], Approved: ['Preparing', 'Start preparing'], Preparing: ['Event', 'The event starts'], Event: ['Report', 'The event is over'], Report: ['Closed', 'Close the project'] };
  PAGES.project = async (m, id) => {
    if (!m.firstChild) put(m, html`${skel(120)}<div style="height:16px"></div>${skel(320)}`);
    let d; try { d = await api('projGet', id); } catch (e) { put(m, errorBox(e)); return; }
    const p = d.p, R = d.right, open = p.stage !== 'Closed', lead = R.lead && open, again = () => { if (S.route === 'project') PAGES.project(m, id); }, done = d.steps.filter(s => s.done).length, late = d.steps.filter(s => s.late).length, M = d.money && !d.money.missing ? d.money : null, at = d.stages.indexOf(p.stage);
    if (S.projT && S.projT.id !== id) S.projT = null; const PG = p.kind === 'Programme', T = S.projT = S.projT || { id: id, tab: PG ? 'prog' : 'over' }, tabs = (PG ? A.programmeTabs.slice(0, 1) : []).concat(TABS.filter(t => t[0] === 'over' || A.projTab(t[0])), PG ? A.programmeTabs.slice(1).filter(t => t[0] !== 'donor' || R.lead) : []).filter(t => (t[0] !== 'money' || R.money) && (t[0] !== 'lists' || lead || (d.lists || []).length)), next = NEXT[p.stage], needsBoss = next && (next[0] === 'Approved' || next[0] === 'Closed');
    A.setTitle(p.name, p.id + ', ' + p.kind + (p.lead ? ', led by ' + p.lead : ''), 'folder');
    const count = { steps: d.steps.length, team: d.team.length, acts: d.acts.length, files: d.files.length };
    const tile = (lab, val, sub, tone) => html`<div class="card kpi pj-k"><div class="lab">${lab}</div><div class="val">${val}</div><div class="small ${tone || 'muted'}">${sub}</div></div>`;
    put(m, html`<div class="stack" style="${hue(p)}">${A.projColour(p) ? html`<div class="pj-hc"></div>` : ''}
      <div class="gt-bar">${p.parent && p.under ? html`<a class="small" href="#/project/${p.parent}" style="flex:1">Back to ${p.under}</a>` : html`<a class="small" href="#/projects" style="flex:1">All projects</a>`}${p.folder ? html`<a class="btn" href="${p.folder}" target="_blank" rel="noopener">${ic('folder')}Folder</a>` : ''}${lead ? html`<button class="btn" data-do="details">${ic('edit')}Details</button>` : ''}
        ${!open ? (R.boss ? html`<button class="btn" data-do="reopen">Open again</button>` : '') : lead && next ? (needsBoss && !R.boss ? html`<span class="small muted">${next[0] === 'Approved' ? 'Waiting for approval' : 'Project Operations closes it'}</span>` : html`<button class="btn pri" data-do="stage" data-to="${next[0]}">${next[1]}</button>`) : ''}</div>
      <ol class="pj-s" aria-label="Stage">${d.stages.map((s, i) => html`<li ${i === at && A.stageColour(s) ? raw('style="--c:' + A.stageColour(s) + '"') : ''} class="${i < at ? 'was' : i === at ? 'now' : ''}" ${i === at ? raw('aria-current="step"') : ''}>${R.lead && i < at && open ? html`<button type="button" data-do="stage" data-to="${s}" title="Go back to ${W(s)}">${W(s)}</button>` : html`<span>${W(s)}</span>`}</li>`)}</ol>
      <div class="grid g4 pj-ks">${tile('Steps done', d.steps.length ? html`${pct(done, d.steps.length)}%` : '0', d.steps.length ? done + ' of ' + d.steps.length : 'No steps yet')}
        ${R.money ? (M ? tile('Spent', tk(M.spent), M.budget ? 'of ' + tk(M.budget) : 'No budget in Finance', M.budget && M.spent > M.budget ? 'bad-t' : '') : tile('Spent', '-', d.money ? 'Finance project not found' : 'Not connected to Finance')) : tile('Team', d.team.length, 'people')}
        ${tile('People reached', num(d.reached), p.target ? 'of ' + num(p.target) : d.came + ' volunteers came')}${tile('Late', late, late ? (late === 1 ? 'step is over its date' : 'steps are over their date') : 'Nothing is late', late ? 'bad-t' : '')}</div>
      <div class="tabs" role="tablist">${tabs.map(t => html`<button type="button" role="tab" data-tab="${t[0]}" aria-selected="${T.tab === t[0] ? 'true' : 'false'}" class="${T.tab === t[0] ? 'on' : ''}">${t[1]}${count[t[0]] ? ' ' + count[t[0]] : ''}</button>`)}</div>
      <div id="pj-t"></div></div>`);
    const step = s => html`<li class="${s.done ? 'done' : s.late ? 'late' : ''}">
      <button type="button" class="pj-tick" data-tick="${s.id}" aria-pressed="${s.done ? 'true' : 'false'}" aria-label="${s.done ? 'Open again: ' : 'Done: '}${s.step}" ${open && (R.lead || (s.ownerId && s.ownerId === d.me)) ? '' : raw('disabled')}>${s.done ? ic('check') : ''}</button>
      <div><b>${s.step}</b><small>${s.owner || (s.role ? 'Nobody has it yet, for ' + s.role : 'Nobody has it')}${s.done && s.doneAt ? ', done ' + nice(s.doneAt.slice(0, 10)) : ''}${s.task ? html`, <span data-ts="${s.id}">in Aura Tasks</span>` : ''}</small></div>
      <span class="pj-due ${s.late ? 'bad-t' : ''}">${s.due ? (s.late ? 'Late, ' : '') + (s.due === today() ? 'Today' : nice(s.due)) : 'No date'}</span>${lead && !s.done ? html`<button class="btn sm" data-edit="${s.id}">Change</button>` : ''}</li>`;
    const V = {
      plan: () => html`<div id="pj-pl"></div>`,
      over: () => { const nx = d.steps.filter(s => !s.done).slice(0, 7); return html`<div class="pj-o"><section class="card"><div class="card-h"><h3>Next dates</h3>${lead ? html`<button class="btn sm" data-do="step">${ic('plus')}Step</button>` : ''}</div>
          ${nx.length ? html`<ul class="pj-st">${nx.map(step)}</ul>` : html`<p class="muted">${d.steps.length ? 'Every step is done.' : 'No steps yet. Write the first one: what, who and until when.'}</p>`}</section>
        <div class="stack"><section class="card"><div class="card-h"><h3>Needs you</h3></div>${d.needs.length ? html`<ul class="pj-n">${d.needs.map(n => html`<li class="${n.tone}">${n.text}</li>`)}</ul>` : html`<p class="muted">${open ? 'Nothing. Well done.' : 'The project is closed.'}</p>`}</section>
          <section class="card"><div class="card-h"><h3>Before closing</h3><span class="small muted">${d.checks.filter(c => c.ok).length} of 5</span></div><ul class="pj-ck">${d.checks.map(c => html`<li class="${c.ok ? 'ok' : ''}">${ic(c.ok ? 'check' : 'clock')}<div><b>${c.label}</b><small>${c.say}</small></div></li>`)}</ul></section></div>
        ${p.goal || p.place || p.start || p.note || p.lesson || A.projFields().some(f => A.projValue(f, p) !== '') ? html`<section class="card pj-w"><dl class="kv">${[['Goal', p.goal], ['When', p.start || p.end ? span(p) : ''], ['Place', p.place], ['Lesson', p.lesson], ['Note on closing', p.note]].concat(A.projFields().map(f => [f.name, A.projValue(f, p)])).filter(x => x[1]).map(x => html`<dt>${x[0]}</dt><dd>${x[1]}</dd>`)}</dl></section>` : ''}</div>`; },
      steps: () => html`<section class="card"><div class="card-h"><h3>Steps</h3>${R.manage && d.steps.length && p.start ? html`<button class="btn sm" data-do="keep">Keep as a template</button>` : ''}${lead ? html`<button class="btn sm pri" data-do="step">${ic('plus')}Add a step</button>` : ''}</div>${d.steps.length ? html`<ul class="pj-st">${d.steps.map(step)}</ul>` : html`<p class="muted">No steps yet.</p>`}</section>`,
      team: () => html`<section class="card"><div class="card-h"><h3>Team</h3>${lead ? html`<button class="btn sm pri" data-do="team">${ic('plus')}Add a person</button>` : ''}</div>${d.team.length ? html`<ul class="pj-tm">${d.team.map(t => html`<li><div>${can('members', 'view') ? html`<a href="#/member/${t.id}"><b>${t.name}</b></a>` : html`<b>${t.name}</b>`}<small>${t.id}, ${(n => n + (n === 1 ? ' open step' : ' open steps'))(d.steps.filter(s => s.ownerId === t.id && !s.done).length)}</small></div><span class="pill ${t.id === p.leadId ? 'brand' : ''}">${t.id === p.leadId ? 'Lead' : t.role}</span>${lead && t.id !== p.leadId ? html`<button class="btn sm" data-leave="${t.id}">Leaves the team</button>` : ''}</li>`)}</ul>` : html`<p class="muted">Nobody yet.</p>`}</section>`,
      acts: () => html`<div id="pj-ev"></div><div id="pj-mt" style="margin-top:16px"></div><section class="card" style="margin-top:16px"><div class="card-h"><h3>Activities</h3><span class="small muted">${p.act || 'by the project name'}</span></div>${d.acts.length ? html`<ul class="pj-tm">${d.acts.map(a => html`<li><div><b>${a.name}</b><small>${a.day ? nice(a.day) : 'No date'}${a.wing ? ', ' + a.wing : ''}</small></div><span class="small">${a.came} came${a.reached ? ', ' + num(a.reached) + ' reached' : ''}</span>${a.past && !a.came ? html`<span class="pill warn">No attendance</span>` : ''}${can('attendance', 'mark') ? html`<a class="btn sm" href="#/attendance/${a.id}">Attendance</a>` : ''}</li>`)}</ul>` : html`<p class="muted">No activity has this project yet. ${lead ? 'Under Details, choose "Project in Activities"; every activity with that name is counted here.' : ''}</p>`}</section>`,
      lists: () => html`<div id="pj-l"></div>`,
      money: () => html`<div id="pj-m"></div>`,
      files: () => html`<section class="card"><div class="card-h"><h3>Files</h3>${lead ? html`<button class="btn sm pri" data-do="file">${ic('plus')}Add a link</button>` : ''}</div>${d.files.length ? html`<ul class="pj-tm">${d.files.map(f => html`<li><div><a href="${f.link}" target="_blank" rel="noopener"><b>${f.name}</b></a><small>${nice(f.at.slice(0, 10))}</small></div><span class="pill">${f.kind}</span>${lead ? html`<button class="btn sm" data-unfile="${f.id}">Take off</button>` : ''}</li>`)}</ul>` : html`<p class="muted">No files yet. The report and the photo folder are needed before the project is closed.</p>`}</section>`,
      log: () => html`<section class="card"><div class="card-h"><h3>History</h3></div>${d.log.length ? html`<ul class="pj-tm">${d.log.map(l => html`<li><div><b>${l.label}${l.what ? ': ' + W(l.what) : ''}</b><small>${nice(l.at.slice(0, 10))}, ${l.at.slice(11)}, ${l.by}${l.result ? '. ' + l.result : ''}</small></div></li>`)}</ul>` : html`<p class="muted">Nothing has happened here yet.</p>`}</section>`
    };
    V.care = () => html`<div id="pj-sa"></div>`;
    A.programmeTabs.forEach(t => { V[t[0]] = () => html`<div id="pj-pg"></div>`; });
    const draw = () => { if (!V[T.tab] || (T.tab === 'money' && !R.money)) T.tab = 'over'; put($('#pj-t'), V[T.tab]()); $('#pj-t').onclick = null; if (T.tab === 'money') A.projectMoney($('#pj-m'), id, again); if (T.tab === 'plan') A.projectPlan($('#pj-pl'), id, again); if (PG && A.programmeTabs.some(t => t[0] === T.tab)) A.programme($('#pj-pg'), id, T.tab, again); if (T.tab === 'care') A.projectSafety($('#pj-sa'), id); if (T.tab === 'acts' && A.projectMeetings) A.projectMeetings($('#pj-mt'), id); if (T.tab === 'acts') A.projectEvent($('#pj-ev'), id, again); if (T.tab === 'lists') A.projectLists($('#pj-l'), d, lead, again); if (d.steps.some(s => s.task) && can('tasks', 'dashboard') && T.tab === 'steps') api('projTasks', id).then(r => r.rows.forEach(x => { const el = $('[data-ts="' + x.step + '"]'); if (el) el.textContent = 'in Aura Tasks: ' + x.status; })).catch(() => {}); }; draw();
    const move = async (b, to, why) => { try { const r = await run(b, 'projStage', id, to, why || ''); if (r && r.needConfirm) return closing(r.missing, w => move(null, to, w)); again(); } catch (e) {} };
    m.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset, act = async (fn, ...a) => { try { await run(b, fn, id, ...a); again(); } catch (x) {} };
      if (D.tab) { T.tab = D.tab; $$('[data-tab]', m).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); return draw(); }
      if (D.tick) return act('projStepDo', D.tick, b.getAttribute('aria-pressed') === 'true' ? 'open' : 'done');
      if (D.edit) return stepForm(d, d.steps.find(s => s.id === D.edit), again);
      if (D.leave) { const t = d.team.find(x => x.id === D.leave); if (await confirmBox('Leaves the team', t.name + ' will not see this project any more. The history stays.', 'Take out of the team')) act('projTeam', { member: D.leave, leave: true }); return; }
      if (D.unfile) return act('projFile', { remove: D.unfile });
      if (D.do === 'details') return details(p, d, again); if (D.do === 'step') return stepForm(d, null, again); if (D.do === 'team') return teamForm(d, again); if (D.do === 'file') return fileForm(d, again);
      if (D.do === 'keep') return A.keepTemplate(p);
      if (D.do === 'reopen') { const w = await A.askText('Open again', 'Why?', 'For example: one receipt came later', 'Open again'); if (w) move(null, 'Report', w); return; }
      if (D.do === 'stage') { const back = d.stages.indexOf(D.to) < at; if (back && !(await confirmBox('Go back to ' + W(D.to), 'The project goes back from ' + W(p.stage) + ' to ' + W(D.to) + '. Nothing else changes.', 'Go back'))) return; move(b, D.to); }
    };
  };

  function closing(missing, go) {
    const el = modal('Not everything is there yet', 'Close it when these are done, or write why it is closed without them.', html`<ul class="pj-n">${missing.map(x => html`<li class="warn">${x}</li>`)}</ul><label class="f" for="pj-why" style="margin-top:14px">Reason</label><textarea class="input" id="pj-why" rows="3"></textarea>`, html`<button class="btn" data-no>Not yet</button><button class="btn pri" data-ok>Close anyway</button>`);
    el.querySelector('[data-no]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = () => { const w = $('#pj-why').value.trim(); if (w.length < 5) { toast('Write the reason first.', 'bad'); return; } closeLayer(); go(w); };
  }
  async function stepForm(d, s, after) {
    const ms = await people(), v = s || {}, canTask = s && d.canTask && !s.task && s.ownerId && s.due >= today(), el = modal(s ? 'Change the step' : 'Add a step', '', html`${plist('pj-ppl', ms)}<div class="fgrid">${field('What has to be done', v.step || '', { full: true })}${field('Who', v.ownerId ? v.ownerId + ' · ' + v.owner : '', { list: 'pj-ppl', ph: 'Name or Member ID' })}${field('Until', v.due || '', { type: 'date' })}</div>
      ${canTask ? html`<p class="small muted" style="margin:14px 0 6px">${v.owner} can also get it as a task in Aura Tasks, with an email.</p><button class="btn sm" data-task>${ic('task')}Send to Aura Tasks</button>` : ''}`, html`${s ? html`<button class="btn danger" data-drop>Leave out</button>` : ''}<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Save</button>`);
    el.querySelector('[data-no]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => { const g = readForm(el); try { await run(e.currentTarget, 'projStep', d.p.id, { id: v.id, step: g['What has to be done'], ownerId: pickId(g.Who), due: g.Until }); closeLayer(); after(); } catch (x) {} };
    const dr = el.querySelector('[data-drop]'); if (dr) dr.onclick = async () => { try { await run(dr, 'projStepDo', d.p.id, s.id, 'drop'); closeLayer(); after(); } catch (x) {} };
    const tb = el.querySelector('[data-task]'); if (tb) tb.onclick = async () => {
      let u; try { u = (await api('tkLeader')).units; } catch (x) { toast(x.message, 'bad'); return; }
      const box = modal('Send to Aura Tasks', s.step + ', for ' + s.owner, html`<label class="f" for="pj-u">Which team is it for?</label><select class="input" id="pj-u">${u.map(x => html`<option value="${x.id}">${x.name}</option>`)}</select>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Send the task</button>`);
      box.querySelector('[data-no]').onclick = closeLayer; box.querySelector('[data-ok]').onclick = async e => { try { await run(e.currentTarget, 'projStepTask', d.p.id, s.id, $('#pj-u').value); closeLayer(); after(); } catch (x) {} };
    };
  }
  async function teamForm(d, after) {
    const el = modal('Add a person', '', html`${plist('pj-ppl', await people())}<div class="fgrid">${field('Person', '', { list: 'pj-ppl', ph: 'Name or Member ID' })}${field('Role', 'Member', { options: d.roles.slice(1) })}</div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Add</button>`);
    el.querySelector('[data-no]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async e => { const g = readForm(el); try { await run(e.currentTarget, 'projTeam', d.p.id, { member: pickId(g.Person), role: g.Role }); closeLayer(); after(); } catch (x) {} };
  }
  function fileForm(d, after) {
    const el = modal('Add a link', 'The file stays where it is, for example in Google Drive.', html`<div class="fgrid">${field('Name', '')}${field('Kind', '', { options: d.fileKinds })}${field('Link', '', { full: true, ph: 'https://drive.google.com/…' })}</div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Add</button>`);
    el.querySelector('[data-no]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async e => { const g = readForm(el); try { await run(e.currentTarget, 'projFile', d.p.id, { name: g.Name, kind: g.Kind, link: g.Link }); closeLayer(); after(); } catch (x) {} };
  }

  /* ================================================================ notes for you */
  PAGES.notes = async m => {
    put(m, skel(200)); let r; try { r = (await api('vaNotes')).rows; } catch (e) { put(m, errorBox(e)); return; } if (S.boot) S.boot.notes = r.length;
    put(m, r.length ? html`<section class="card"><ul class="pj-tm">${r.map(x => html`<li><div>${x.link ? html`<a href="#/${x.link}"><b>${x.text}</b></a>` : html`<b>${x.text}</b>`}<small>${nice(x.at.slice(0, 10))}, ${x.from}</small></div><button class="btn sm" data-done="${x.id}">${ic('check')}Done</button></li>`)}</ul></section>` : html`<div class="card"><div class="empty">${ic('check')}<b>No open notes</b>When a rule has something for you, it is here.</div></div>`);
    m.onclick = async e => { const b = e.target.closest('[data-done]'); if (!b) return; try { await run(b, 'vaNoteDone', b.dataset.done); PAGES.notes(m); } catch (x) {} };
  };
})();
