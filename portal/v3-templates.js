/* Aura portal, version 3: a new project from a template, the lists of a project, and the public account. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, raw, put, $, $$, nice, can, ic, tk, toast, modal, closeLayer, askText, confirmBox, errorBox, field, readForm, printDoc, api, run } = A;
  A.addReads(['tplAll', 'projPublic'], 'pr');
  const ICON = { 'One day event': 'calendar', 'Donation drive': 'hand', 'CA phase': 'team', Programme: 'flag', Training: 'award', Competition: 'trophy', Relief: 'siren', Other: 'folder' };
  const shift = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, away = n => n === 0 ? 'on the day' : Math.abs(n) + (Math.abs(n) === 1 ? ' day ' : ' days ') + (n < 0 ? 'before' : 'after');

  A.newProject = async (people, after) => {
    let d; try { d = await api('tplAll'); } catch (e) { toast(e.message, 'bad'); return; }
    const el = modal('New project', 'What kind is it? The steps, lists and budget lines come with it.', html`<div class="tp-g">${d.rows.map(r => html`<button type="button" class="tp-c" data-t="${r.key}">${ic(ICON[r.kind] || 'folder')}<span><b>${r.name}</b><small>${r.say}</small>${r.steps.length || r.lists.length ? html`<small>${r.steps.length} steps${r.lists.length ? ', ' + r.lists.length + (r.lists.length === 1 ? ' list' : ' lists') : ''}</small>` : ''}</span></button>`)}</div>${d.manage && d.rows.some(r => r.own) ? html`<p class="small muted" style="margin:12px 0 0">${d.rows.filter(r => r.own).map(r => html`<button class="lnk" type="button" data-drop="${r.key}">Take "${r.name}" off the list</button> `)}</p>` : ''}`, html`<button class="btn" data-no>Cancel</button>`, true);
    el.addEventListener('click', async e => { const c = e.target.closest('[data-t]'), x = e.target.closest('[data-drop]'); if (e.target.closest('[data-no]')) closeLayer(); if (c) second(d, d.rows.find(r => r.key === c.dataset.t), people, after); if (x) { try { await run(x, 'tplDrop', x.dataset.drop); closeLayer(); A.newProject(people, after); } catch (y) {} } });
  };
  function second(d, t, people, after) {
    const money = t.money.map(h => ({ head: h, amount: '' })), el = modal(t.name === 'Empty home' ? 'New project' : 'New project: ' + t.name, 'Take away what you do not need. Everything can be changed later.', html`<datalist id="tp-p">${people.map(p => html`<option value="${p[0]} · ${p[1]}">`)}</datalist>
      <div class="fgrid">${field('Name', '', { full: true })}${field('Lead', '', { list: 'tp-p', ph: d.manage ? 'Name or Member ID' : 'Empty: you lead it' })}${field(t.event ? 'Day of the event' : t.fast ? 'Starts on' : 'Start', '', { type: 'date' })}${field('Place', '')}${field('People to reach', '', { type: 'number' })}${field('Goal', '', { type: 'long' })}</div>
      ${t.steps.length ? html`<div class="tp-h"><h4>Steps</h4><button class="lnk" type="button" data-all>Take all away</button></div><div class="tp-s">${t.steps.map((s, i) => html`<label class="check"><input type="checkbox" data-step="${i}" checked><span>${s.step}<small><b>${s.role}</b> <i data-d="${s.day}">${away(s.day)}</i></small></span></label>`)}</div>` : ''}
      ${t.lists.length ? html`<div class="tp-h"><h4>Lists</h4></div>${t.lists.map(l => html`<label class="check"><input type="checkbox" data-list="${l.name}" checked><span>${l.name}<small>${l.about}</small></span></label>`)}` : ''}
      ${money.length ? html`<div class="tp-h"><h4>First idea of the budget</h4><span class="small muted">Goes to Finance as a proposal. You can leave it empty.</span></div><div class="fgrid">${money.map((m, i) => html`<div><label class="f" for="tp-m${i}">${m.head}</label><input class="input" type="number" min="0" id="tp-m${i}" data-money="${m.head}"></div>`)}</div>` : ''}`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Start the project</button>`, true);
    const day = el.querySelector('input[type=date]'); day.addEventListener('change', () => $$('[data-d]', el).forEach(x => { x.textContent = day.value ? nice(shift(day.value, +x.dataset.d)) : away(+x.dataset.d); }));
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-no]')) return closeLayer(); const al = e.target.closest('[data-all]'); if (al) { const on = !$$('[data-step]:checked', el).length; $$('[data-step]', el).forEach(c => { c.checked = on; }); al.textContent = on ? 'Take all away' : 'Pick all'; return; } const ok = e.target.closest('[data-ok]'); if (!ok) return;
      const g = readForm(el), f = { name: g.Name, leadId: String(g.Lead || '').split(' · ')[0].trim(), start: day.value, end: t.event ? day.value : '', place: g.Place, target: g['People to reach'], goal: g.Goal };
      try { const r = await run(ok, 'projNew', { key: t.key, f: f, steps: $$('[data-step]:checked', el).map(c => +c.dataset.step), lists: $$('[data-list]:checked', el).map(c => c.dataset.list), money: $$('[data-money]', el).filter(x => Number(x.value) > 0).map(x => ({ head: x.dataset.money, amount: Number(x.value) })) }); closeLayer(); after(r); } catch (x) {}
    });
  }

  /** The tab "Lists" of a project. */
  A.projectLists = (box, d, lead, after) => {
    const L = d.lists || [], T = A.S.projT || {}; if (!L.some(l => l.id === T.list)) T.list = L.length ? L[0].id : '';
    put(box, html`<div class="stack"><div class="gt-bar"><div class="ib-tabs">${L.map(l => html`<button class="chip ${l.id === T.list ? 'on' : ''}" type="button" data-l="${l.id}">${l.name}</button>`)}${L.length ? '' : html`<p>No list yet. A list keeps what goes out, who comes, or anything else with lines.</p>`}</div>${lead ? html`<button class="btn" data-new>${ic('plus')}New list</button>` : ''}</div><div id="pj-lv"></div></div>`);
    const show = () => { if (T.list) A.systemView($('#pj-lv'), T.list, false); }; show();
    $$('[data-l]', box).forEach(b => { b.onclick = () => { T.list = b.dataset.l; A.projectLists(box, d, lead, after); }; }); const n = $('[data-new]', box); if (n) n.onclick = () => addList(d, after);
  };
  function addList(d, after) {
    const R = [['Logistics', 'What we need, where it comes from and who brings it'], ['Distribution list', 'What went where'], ['Sponsor follow-up', 'Whom we asked and when we call again'], ['Library', 'Things that go out and come back'], ['', 'An own list with your own columns']], el = modal('New list', d.p.name, html`${R.map((r, i) => html`<label class="check"><input type="radio" name="tp-l" value="${r[0]}" ${i ? '' : raw('checked')}><span>${r[0] || 'Own list'}<small>${r[1]}</small></span></label>`)}<div class="fgrid" id="tp-own" hidden>${field('Name of the list', '')}${field('Columns, with commas', '', { full: true, ph: 'Name, Phone, Size, Note' })}</div><label class="check" id="tp-tw" hidden><input type="checkbox" id="tp-team" checked> The whole team may write in it</label>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Make the list</button>`);
    const val = () => el.querySelector('[name=tp-l]:checked').value; el.addEventListener('change', () => { ['#tp-own', '#tp-tw'].forEach(s => { $(s).hidden = !!val(); }); }); el.querySelector('[data-no]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => { const g = readForm(el), v = val(), cols = String(g['Columns, with commas'] || '').split(',').map(x => x.trim()).filter(Boolean); try { const r = await run(e.currentTarget, 'projListAdd', d.p.id, v ? { ready: v } : { name: g['Name of the list'], team: $('#tp-team').checked, fields: cols.map((c, i) => [c, /phone/i.test(c) ? 'phone' : /date|day/i.test(c) ? 'date' : 'text', '', i ? 0 : 1, 0]) }); if (A.S.projT) A.S.projT.list = r.id; closeLayer(); after(); } catch (x) {} };
  }

  A.publicAccount = async id => {
    let p; try { p = await api('projPublic', id); } catch (e) { toast(e.message, 'bad'); return; } if (!p.ready) { toast('This project has no fund in Finance yet.', 'bad'); return; }
    const T = p.total, text = [p.name + ', account of ' + nice(p.day), '', 'Raised: ' + tk(p.income), 'Spent: ' + tk(p.spent)].concat(p.heads.map(h => '  ' + h.head + ': ' + tk(h.amount)), 'Left: ' + tk(p.left), T.families ? ['', 'Reached: ' + T.families + ' families in ' + T.areas + (T.areas === 1 ? ' area' : ' areas')] : [], p.given.map(g => '  ' + g.what + ': ' + g.n), p.waiting ? ['', tk(p.waiting) + ' is still being checked and is not counted.'] : [], '', 'The Aura').join('\n');
    const el = modal('Public account', 'Sums only. No names of donors or families.', html`<textarea class="input" id="tp-pa" rows="14" aria-label="Text of the public account">${text}</textarea>`, html`<button class="btn" data-print>${ic('print')}Print</button><button class="btn pri" data-cp>${ic('copy')}Copy the text</button>`);
    el.querySelector('[data-cp]').onclick = async () => { try { await navigator.clipboard.writeText($('#tp-pa').value); toast('Copied.', 'good'); } catch (e) { $('#tp-pa').select(); toast('Press Ctrl and C to copy.'); } }; el.querySelector('[data-print]').onclick = () => printDoc('Public account', html`<p style="white-space:pre-line">${$('#tp-pa').value}</p>`, { ref: p.id, file: 'Public account ' + p.name });
  };
  A.keepTemplate = async p => { const n = await askText('Keep as a template', 'Name of the template', 'For example: Winter drive', 'Keep it', p.name); if (!n) return; try { await run(null, 'tplKeep', p.id, n, ''); } catch (e) {} };
})();
