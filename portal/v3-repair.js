/* Aura portal, version 3: repair the data. The portal proposes, a person decides, and everything can be undone. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, $$, nice, ic, errorBox, PAGES, api, run, toast } = A;
  A.addReads(['repairGet'], 'os');
  A.addNav('Reports', [['repair', 'Repairs', 'edit', 'health', 'Double rows, activities without project or wing']]);
  PAGES.repair = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('repairGet'); } catch (e) { put(m, errorBox(e)); return; }
    const again = () => PAGES.repair(m), a = d.acts, can = d.manage, dis = can ? '' : 'disabled', opt = (l, v) => html`<option value=""></option>${l.map(x => html`<option ${x === v ? 'selected' : ''}>${x}</option>`)}`;
    const grp = g => html`<tr data-g="${g.key}"><td><b>${g.name}</b><br><small class="muted">${g.n} ${g.n === 1 ? 'activity' : 'activities'}, ${nice(g.first)}${g.last !== g.first ? ' to ' + nice(g.last) : ''}${g.why ? '. ' + g.why : ''}</small></td><td>${g.noProject ? html`<select class="input" data-p aria-label="Project" ${dis}>${opt(a.projects, g.project)}</select>` : html`<span class="small muted">set</span>`}</td><td>${g.noWing ? html`<select class="input" data-w aria-label="Wing" ${dis}>${opt(a.wings, g.wing)}</select>` : html`<span class="small muted">set</span>`}</td>${can ? html`<td><input type="checkbox" data-ok aria-label="Take this" ${(!g.noProject || g.project) && (!g.noWing || g.wing) ? 'checked' : ''}></td>` : ''}</tr>`;
    put(m, html`<div class="stack">
      <div class="card"><div class="card-h"><div><h3>${ic('users')}Double attendance <span class="pill ${d.doubleRows ? 'warn' : 'good'}">${d.doubleRows}</span></h3><p class="sub">The same member stands twice at the same activity.</p></div>${can && d.sure ? html`<button class="btn pri" data-sure>Remove ${d.sureRows} equal rows</button>` : ''}</div>
        ${d.sure ? html`<p class="small muted">${d.sureRows} rows say exactly the same as another one. The first row stays.</p>` : ''}
        ${d.double.length ? html`<p class="small muted" style="margin-top:10px">In these the rows differ. Choose the right one.</p>${d.double.map(x => html`<div class="list-i" data-k="${x.key}" style="flex-wrap:wrap"><div class="t"><b>${x.name || x.member}</b><small style="white-space:normal">${x.what}, ${nice(x.day)}</small></div><div class="row" style="flex-wrap:wrap;gap:10px">${x.rows.map(r => html`<label style="display:flex;gap:6px;align-items:center"><input type="radio" name="k-${x.key}" value="${r.row}" ${r.row === x.keep ? 'checked' : ''} ${dis}> ${r.status}${r.role ? ', ' + r.role : ''}, ${r.pts || 0} points</label>`)}</div>${can ? html`<button class="btn sm" data-one>Keep this one</button>` : ''}</div>`)}` : !d.sure ? html`<div class="empty">${ic('check')}<b>No double rows</b></div>` : ''}</div>
      <div class="card"><div class="card-h"><div><h3>${ic('folder')}Activities without project or wing</h3><p class="sub">${a.noProject} of ${a.all} have no project, ${a.noWing} no wing. The same titles are put together. Empty fields only, nothing is overwritten.</p></div>${can && a.groups.length ? html`<button class="btn pri" data-acts>Save ticked</button>` : ''}</div>
        ${a.groups.length ? html`<div class="tbl-wrap" style="overflow-x:auto"><table class="tbl" style="min-width:640px"><thead><tr><th>Activity</th><th>Project</th><th>Wing</th>${can ? html`<th>Take</th>` : ''}</tr></thead><tbody id="rp-g">${a.groups.slice(0, 40).map(grp)}</tbody></table></div>${a.groups.length > 40 ? html`<button class="btn sm" data-more style="margin-top:10px">Show all ${a.groups.length}</button>` : ''}` : html`<div class="empty">${ic('check')}<b>Every activity has both</b></div>`}</div>
      <div class="grid g2"><div class="card"><h3>Phone numbers in another format <span class="pill ${d.phones.length ? 'warn' : 'good'}">${d.phones.length}</span></h3><p class="sub">The same number, written as 01XXXXXXXXX.</p>${can && d.phones.length ? html`<button class="btn" data-ph>Write them all the same way</button>` : ''}</div>
      <div class="card"><h3>Other issues</h3>${d.issues.length ? d.issues.map(x => html`<div class="list-i"><div class="t"><b>${x.issue}</b></div><span>${x.n}</span></div>`) : html`<div class="empty"><b>None</b></div>`}<a class="btn sm" href="#/health" style="margin-top:10px">Open Data health</a></div></div>
      ${d.runs.length ? html`<div class="card"><h3>Done here</h3>${d.runs.map(r => html`<div class="list-i"><div class="t"><b>${r.kind}: ${r.n}</b><small>${nice(r.day)}, ${r.by}</small></div>${r.undone >= r.n ? html`<span class="pill">Undone</span>` : can ? html`<button class="btn sm" data-undo="${r.id}">Undo</button>` : ''}</div>`)}</div>` : ''}</div>`);
    if (!can) return;
    m.onclick = async e => {
      let b; try {
        if ((b = e.target.closest('[data-more]'))) { put($('#rp-g'), html`${a.groups.map(grp)}`); b.remove(); return; }
        if ((b = e.target.closest('[data-sure]'))) { let r = { left: 1 }, n = 0; while (r.left) { r = await run(b, 'repairDouble', { sure: true, run: r.run || '' }); n += r.done; if (r.left) b.textContent = r.left + ' left'; } toast(n + ' rows removed. Undo is at the bottom.'); return again(); }
        if ((b = e.target.closest('[data-one]'))) { const x = b.closest('[data-k]'); await run(b, 'repairDouble', { keep: { [x.dataset.k]: Number(x.querySelector('input:checked').value) } }); x.remove(); return; }
        if ((b = e.target.closest('[data-acts]'))) { const l = $$('#rp-g tr').filter(t => t.querySelector('[data-ok]').checked).map(t => ({ key: t.dataset.g, project: (t.querySelector('[data-p]') || {}).value || '', wing: (t.querySelector('[data-w]') || {}).value || '' })); if (!l.length) return toast('Tick at least one.', 'bad'); for (let i = 0; i < l.length; i += 100) await run(b, 'repairActs', l.slice(i, i + 100)); return again(); }
        if ((b = e.target.closest('[data-ph]'))) { await run(b, 'repairPhones'); return again(); }
        if ((b = e.target.closest('[data-undo]'))) { const r = await run(b, 'repairUndo', b.dataset.undo); toast(r.done + ' put back' + (r.left ? ', ' + r.left + ' were changed since then and stay' : '') + '.'); return again(); }
      } catch (x) {}
    };
  };
})();
