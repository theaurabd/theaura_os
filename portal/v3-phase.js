/* Aura portal, version 3: start a phase of the CA cohort. Dates, a check of the dates, one button, and the files as they are made. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, $$, nice, ic, errorBox, PAGES, api, run, S } = A;
  A.addReads(['phaseGet', 'phaseCheck', 'phaseEnd'], 'os');
  A.addNav('CA cohort', [['cohort-phase', 'Start a phase', 'flag', 'cohort', 'Set the dates, and every team gets its sheets', 'desk']]);
  const F = [['start', 'Phase starts'], ['from', 'First team event'], ['to', 'Last team event'], ['reports', 'Reports due'], ['debrief', 'Debrief']];
  let live = 0;

  PAGES['cohort-phase'] = async m => {
    const turn = ++live; put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('phaseGet'); } catch (e) { put(m, errorBox(e)); return; }
    if (turn !== live) return;
    const again = () => PAGES['cohort-phase'](m); if (d.run) return making(m, d.run, turn, again);
    const p = d.draft, bad = d.teams.filter(t => !t.ok), row = (x, i) => html`<tr data-i="${i}"><td><input class="input" data-k="text" value="${x.text}" aria-label="Milestone ${i + 1}"></td><td><select class="input" data-k="stage" aria-label="Stage">${Array.from(new Set(['Plan', 'Execute', 'Report', 'Debrief', x.stage].filter(Boolean))).map(s => html`<option ${s === x.stage ? 'selected' : ''}>${s}</option>`)}</select></td><td><input class="input" type="date" data-k="date" value="${x.date}" aria-label="Day"></td><td><input class="input" type="number" data-k="days" value="${x.days}" style="width:80px" aria-label="Days from the event"></td><td><button class="btn sm" data-del aria-label="Remove">${ic('x')}</button></td></tr>`;
    put(m, html`<div class="stack">
      ${d.todo.length ? html`<div class="card"><h3>${ic('check')}Last clicks by hand</h3>${d.todo.map(t => html`<div class="list-i"><div class="t"><b><a href="${t.url}" target="_blank" rel="noopener">${t.name}</a></b><small style="white-space:normal">${t.note}.</small></div></div>`)}</div>` : ''}
      <div class="card"><h3 style="margin-bottom:12px">${ic('calendar')}1. Dates of phase ${p.phase}</h3>
        <label class="f" for="ph-name">Name</label><input class="input" id="ph-name" value="${p.name}" style="max-width:360px">
        <div class="row" style="flex-wrap:wrap;gap:12px;margin-top:12px">${F.map(f => html`<div><label class="f" for="ph-${f[0]}">${f[1]}</label><input class="input" type="date" id="ph-${f[0]}" value="${p[f[0]]}"></div>`)}</div>
        <div id="ph-say" aria-live="polite" style="margin-top:14px"></div></div>
      <div class="card"><details><summary><b>2. Milestones (<span id="ph-n">${p.miles.length}</span>)</b> <span class="small muted">taken from phase 1, change what is different</span></summary>
        <p class="small muted" style="margin:10px 0">A milestone has a day, or a number of days from the team's event: -1 is the day before. With both, the earlier one counts.</p>
        <div class="tbl-wrap" style="overflow-x:auto"><table class="tbl" style="min-width:680px"><thead><tr><th>Milestone</th><th>Stage</th><th>Day</th><th>From event</th><th></th></tr></thead><tbody id="ph-m">${p.miles.map(row)}</tbody></table></div><button class="btn sm" data-add style="margin-top:10px">${ic('plus')}Add</button></details></div>
      <div class="card"><h3>${ic('sheet')}3. Make the sheets</h3><p class="sub">${d.teams.length} teams, 4 sheets each, and the tracker: ${d.teams.length * 4 + 1} files. Nothing of an earlier phase is changed.</p>
        ${bad.length ? html`<div class="note" style="margin-top:10px">${bad.map(t => html`<div>${t.name}: not found: ${t.miss.join(', ')}</div>`)}</div>` : ''}
        ${d.manage ? html`<button class="btn pri" data-start style="margin-top:12px" ${bad.length ? 'disabled' : ''}>Start phase ${p.phase}</button><div id="ph-sure" style="margin-top:12px"></div>` : ''}</div>
      ${d.plans.length ? html`<div class="card"><h3>Made here</h3>${d.plans.map(x => html`<div class="list-i"><div class="t"><b>Phase ${x.phase}, ${x.name}</b><small>${nice(x.start)} to ${nice(x.debrief)}, started by ${x.by}</small></div><span class="pill good">${x.state}</span></div>`)}</div>` : ''}
      ${(d.ends || []).length ? html`<div class="card"><h3>${ic('shield')}End a phase</h3><p class="sub">Five checks, then nobody writes in its sheets any more. Everybody can still read them, and you can open them again.</p>${d.ends.map(x => html`<div class="list-i"><div class="t"><b>Phase ${x.phase}</b>${x.state && x.state !== 'Closed' ? html`<small>${x.done} of ${x.total} sheets</small>` : ''}</div>${x.state ? html`<span class="pill ${x.state === 'Closed' ? 'good' : 'info'}">${x.state}</span>` : ''}<button class="btn sm" data-end="${x.phase}">Look</button></div>`)}<div id="ph-end" aria-live="polite" style="margin-top:12px"></div></div>` : ''}</div>`);
    const endBox = x => put($('#ph-end'), html`<b>Phase ${x.phase}</b>${x.checks.map(c => html`<div class="list-i"><div class="t"><b style="white-space:normal">${c.text}</b></div><span class="pill ${c.ok ? 'good' : 'warn'}">${c.ok ? 'OK' : 'Look'}</span></div>`)}${x.bad.length ? html`<div class="note">Not possible: ${x.bad.join(', ')}. Share these sheets with info.theaura.bd as Editor.</div>` : ''}${d.manage ? html`<div class="row" style="margin-top:10px">${x.state === 'Closed' ? html`<button class="btn" data-open="${x.phase}">Open again</button>` : ''}${x.state !== 'Closed' || x.bad.length ? html`<button class="btn pri" data-close="${x.phase}" ${x.checks[0].ok ? '' : 'disabled'}>Close ${x.files} sheets</button>` : ''}</div><div id="ph-end2" style="margin-top:10px"></div>` : ''}`);
    const endRun = async (b, s) => { while (turn === live && m.isConnected && !s.finished) { put($('#ph-end'), html`<p class="sub">${s.state}: ${s.done} of ${s.total} sheets. You can close this page. The work goes on by itself.</p>`); try { s = await api('phaseEndStep', s.phase); } catch (e) { if ($('#ph-end')) put($('#ph-end'), html`<div class="note">${e.message} The rest comes by itself in a few minutes.</div>`); return; } } if (turn === live && m.isConnected) again(); };
    const read = () => { const o = { phase: p.phase, name: $('#ph-name').value.trim() }; F.forEach(f => { o[f[0]] = $('#ph-' + f[0]).value; }); o.miles = $$('#ph-m tr').map((r, i) => { const x = { id: 'TM-' + (i + 1) }; r.querySelectorAll('[data-k]').forEach(e => { x[e.dataset.k] = e.value; }); x.days = x.days === '' ? '' : Number(x.days); return x; }); return o; };
    const say = async () => { const o = read(); $('#ph-n').textContent = o.miles.length; $('#ph-sure') && put($('#ph-sure'), html``); let l; try { l = await api('phaseCheck', o); } catch (e) { return; } if (turn !== live || !$('#ph-say')) return;
      put($('#ph-say'), l.length ? html`${l.map(x => html`<div class="list-i"><div class="t"><b style="white-space:normal">${x.text}</b></div>${x.use ? html`<button class="btn sm" data-use="${x.use}" data-field="${x.field}">Use ${nice(x.use)}</button>` : ''}<span class="pill ${x.bad ? 'bad' : 'warn'}">${x.bad ? 'Does not fit' : 'Look'}</span></div>`)}` : html`<span class="pill good">The dates fit</span>`); };
    let wait; m.oninput = () => { clearTimeout(wait); wait = setTimeout(say, 600); }; say();
    m.onclick = async e => {
      let b; if ((b = e.target.closest('[data-use]'))) { $('#ph-' + b.dataset.field).value = b.dataset.use; say(); return; }
      if ((b = e.target.closest('[data-del]'))) { b.closest('tr').remove(); say(); return; }
      if (e.target.closest('[data-add]')) { const t = document.createElement('tbody'); put(t, row({ text: '', stage: 'Plan', date: '', days: '' }, $$('#ph-m tr').length)); $('#ph-m').append(t.firstElementChild); $$('#ph-m [data-k=text]').pop().focus(); return; }
      if ((b = e.target.closest('[data-end]'))) { try { endBox(await run(b, 'phaseEnd', b.dataset.end)); } catch (x) {} return; }
      if ((b = e.target.closest('[data-open]'))) { try { endRun(b, await run(b, 'phaseClose', b.dataset.open, false)); } catch (x) {} return; }
      if ((b = e.target.closest('[data-close]'))) { const sure = 'yes' in b.dataset; let r; try { r = await run(b, 'phaseClose', b.dataset.close, true, sure); } catch (x) { return; } if (r.needConfirm) put($('#ph-end2'), html`${r.red.length ? html`<div class="note">Still open: ${r.red.join('. ')}.</div>` : ''}<button class="btn pri" data-close="${b.dataset.close}" data-yes style="margin-top:10px">Yes, close them</button>`); else endRun(b, r); return; }
      if ((b = e.target.closest('[data-start],[data-sure]'))) { const sure = 'sure' in b.dataset; let r; try { r = await run(b, 'phaseStart', read(), sure); } catch (x) { return; }
        if (r.needConfirm) put($('#ph-sure'), html`<div class="note">${r.files} new files for ${r.teams} teams. ${r.warn.join(' ')}</div><button class="btn pri" data-sure style="margin-top:10px">Yes, make them</button>`); else making(m, r, turn, again); }
    };
  };
  async function making(m, s, turn, again) {
    m.onclick = m.oninput = null; let wrong = 0;
    const draw = (x, err) => put(m, html`<div class="card" aria-live="polite"><h3>${ic('sheet')}Phase ${x.phase}, ${x.name}</h3><p class="sub">${x.done} of ${x.total} files are ready.</p><div class="bar" style="margin:14px 0"><i style="width:${Math.round(100 * x.done / Math.max(x.total, 1))}%"></i></div><p class="small muted">${x.now ? 'Now: ' + x.now + '. ' : ''}You can close this page. The work goes on by itself.</p>${err ? html`<div class="note">${err} The next try comes by itself.</div>` : ''}</div>`);
    draw(s);
    while (turn === live && m.isConnected && !s.finished) { try { const n = await api('phaseStep'); wrong = 0; if (turn !== live || !/cohort-phase/.test(location.hash)) return; s = Object.assign({}, s, n); draw(s); } catch (e) { if (turn !== live || !/cohort-phase/.test(location.hash)) return; draw(s, e.message); if (++wrong > 4) return; await new Promise(r => setTimeout(r, 8000)); } }
    if (turn === live && s.finished) again();
  }
})();
