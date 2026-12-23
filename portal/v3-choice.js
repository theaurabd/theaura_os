/* Aura portal, version 3: times and rules. The hours, limits and sentences of the automatic work, chosen by the team. The list itself comes from the server (V3Choice.gs). */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, $$, errorBox, PAGES, api, run, toast } = A, DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  A.addReads(['chPage'], 'os');
  A.addNav('Control', [['choices', 'Times and rules', 'clock', 'settings', 'When the automatic work runs, what it may do alone, and how Aura speaks']]);
  const clock = h => (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), idOf = k => 'ch-' + k.replace(/\W/g, '-');
  const say = (i, v) => (i.type === 'hour' ? clock(v) : i.type === 'yes' ? (v ? 'on' : 'off') : i.type === 'num' ? v + ' ' + i.unit : v);
  const start = (i, v) => (i.type !== 'text' && i.type !== 'many' && !same(v, i.def) ? 'Normally ' + say(i, i.def) : '');
  let draft = null;
  window.addEventListener('hashchange', () => { if (!/^#\/?choices/.test(location.hash)) draft = null; });

  function field(i, v, may) {
    const id = idOf(i.k), dis = may ? '' : A.raw('disabled'), opt = L => L.map(o => html`<option value="${o[0]}" ${same(o[0], v) ? A.raw('selected') : ''}>${o[1]}</option>`);
    if (i.type === 'yes') return html`<div class="seg" role="group" aria-label="${i.label}"><button type="button" data-yes="${i.k}" ${dis} class="${v ? 'on' : ''}" aria-pressed="${v ? 'true' : 'false'}">On</button><button type="button" data-no="${i.k}" ${dis} class="${v ? '' : 'on'}" aria-pressed="${v ? 'false' : 'true'}">Off</button></div>`;
    if (i.type === 'hour') { const H = []; for (let h = i.min; h <= i.max; h++) H.push([h, clock(h)]); return html`<select class="input" id="${id}" data-v="${i.k}" ${dis}>${opt(H)}</select>`; }
    if (i.type === 'day' || i.type === 'pick') return html`<select class="input" id="${id}" data-v="${i.k}" ${dis}>${opt(i.type === 'day' ? DAYS.map(d => [d, d]) : i.options)}</select>`;
    if (i.type === 'num') return html`<div class="row" style="gap:8px"><input class="input" id="${id}" type="number" inputmode="numeric" min="${i.min}" max="${i.max}" step="1" value="${v}" data-v="${i.k}" ${dis} style="width:92px"><span class="small muted">${i.unit}</span></div>`;
    if (i.type === 'many') return html`<div class="ch-m">${i.options.map(o => html`<label class="check"><input type="checkbox" data-m="${i.k}" value="${o[0]}" ${v.indexOf(o[0]) >= 0 ? A.raw('checked') : ''} ${dis}><span>${o[1]}</span></label>`)}</div>`;
    return html`<textarea class="input" id="${id}" rows="${i.max > 400 ? 3 : 2}" maxlength="${i.max}" data-v="${i.k}" placeholder="${i.def}" ${dis}>${v}</textarea>`;
  }

  PAGES.choices = async m => {
    if (!m.firstChild) put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`);
    let d; try { d = await api('chPage'); } catch (e) { return put(m, errorBox(e)); }
    let all = {};
    const val = i => (draft && i.k in draft ? draft[i.k] : i.value);
    const told = () => { const n = Object.keys(draft || {}).length, s = $('#ch-s', m); if (!s) return; s.textContent = n ? 'Not saved yet: ' + n + (n === 1 ? ' change' : ' changes') : ''; $('[data-save]', m).disabled = $('[data-undo]', m).disabled = !n; };
    const set = (k, v) => { draft = draft || {}; draft[k] = v; if (same(v, all[k].value)) draft = Object.fromEntries(Object.entries(draft).filter(x => x[0] !== k)); const s = $$('[data-s]', m).filter(x => x.dataset.s === k)[0]; if (s) s.textContent = start(all[k], v); told(); };
    const line = (g, i) => html`<div class="lk-r ${i.type === 'text' || i.type === 'many' ? 'wide' : ''}"><div><b>${i.type === 'yes' || i.type === 'many' ? i.label : html`<label for="${idOf(i.k)}">${i.label}</label>`}</b>${i.hint ? html`<small>${i.hint}</small>` : ''}${i.off && !g.off ? html`<small>Switched off now</small>` : ''}<small data-s="${i.k}">${start(i, val(i))}</small></div><div>${field(i, val(i), d.may)}</div></div>`;
    const show = () => {
      all = {}; d.groups.forEach(g => g.items.forEach(i => { all[i.k] = i; }));
      put(m, html`<div class="lk stack">${d.may ? '' : html`<div class="note">You can read this page. Only who may change the settings can change it.</div>`}
        <div class="ch-g">${d.groups.map((g, n) => html`<section class="card"><div class="row sb"><h3>${g.name}</h3>${d.may ? html`<button class="btn sm" data-normal="${n}">Back to normal</button>` : ''}</div><p class="sub">${g.about}${g.off ? ' This work is switched off now.' : ''}</p>${g.items.map(i => line(g, i))}</section>`)}</div>
        ${d.may ? html`<div class="lk-save"><span class="small muted" id="ch-s"></span><button class="btn" data-undo>Undo</button><button class="btn pri" data-save>Save</button></div>` : ''}</div>`);
      told();
    };
    const again = () => { const y = window.scrollY; show(); window.scrollTo(0, y); };
    show(); if (!d.may) return;
    m.oninput = e => {
      const t = e.target, k = t.dataset.v;
      if (t.dataset.m) return set(t.dataset.m, $$('[data-m]', m).filter(x => x.dataset.m === t.dataset.m && x.checked).map(x => x.value));
      if (k) set(k, all[k].type === 'hour' || all[k].type === 'num' ? (t.value === '' ? '' : Number(t.value)) : t.value);
    };
    m.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
      if (x.yes || x.no) { set(x.yes || x.no, !!x.yes); $$('button', b.parentNode).forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-pressed', y === b ? 'true' : 'false'); }); return; }
      if ('normal' in x) { d.groups[Number(x.normal)].items.forEach(i => set(i.k, i.type === 'text' ? '' : i.def)); again(); toast('These are the normal values. Press Save to keep them.'); return; }
      if ('undo' in x) { draft = null; again(); return; }
      if ('save' in x) { try { const r = await run(b, 'chSave', draft || {}); d = r.page; draft = null; again(); } catch (z) {} }
    };
  };
})();
