/* Aura portal, version 3: look and layout. Colours, shape, menu, dashboard and the words and fields of projects are chosen here, not in the code. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, put, $, $$, ic, toast, confirmBox, PAGES, run } = A, R = document.documentElement, copy = x => JSON.parse(JSON.stringify(x || {}));

  /* ================================================================ colours: what was chosen is always made readable */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2)).join('');
  const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t)), lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = h => { const c = rgb(h).map(lin); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** Moves a colour towards black or white until it can be read on every ground. */
  const until = (c, to, grounds, want) => { for (let i = 0; i < 60 && !grounds(c).every(g => con(c, g) >= want); i++) c = mix(c, to, 0.05); return c; };
  const lab = h => { const [r, g, b] = rgb(h).map(lin), f = Math.cbrt, l = f(0.4122214708 * r + 0.5363325363 * g + 0.0514459945 * b), m = f(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = f(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; }, far = (a, b) => { const x = lab(a), y = lab(b); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

  /* Each set was checked for colour-blind eyes, light and dark: neighbours never look the same. */
  const CH = {
    aura: ['Aura green', '#0e7c5a,#2f7fe0,#e09a0c,#e0517f,#6a4ce2,#f07030,#00a6b8,#a8662a', '#22a578,#4a95f0,#c98a0c,#e8638e,#9887ef,#ec7a3c,#0fa3b2,#c27a38'],
    ocean: ['Blue first', '#257de0,#f47230,#00b894,#f2a600,#ee7fac,#008a17,#6a4ce2,#ec4647', '#338ced,#e76624,#00a888,#d28e05,#e24d8b,#0aac23,#9887ef,#eb6263'],
    sunset: ['Orange first', '#f07030,#2f7fe0,#e09a0c,#0e7c5a,#6a4ce2,#e0517f,#00a6b8,#a8662a', '#ec7a3c,#4a95f0,#c98a0c,#22a578,#9887ef,#e8638e,#0fa3b2,#c27a38'],
    berry: ['Violet first', '#6a4ce2,#e09a0c,#e0517f,#00a6b8,#a8662a,#2f7fe0,#f07030,#0e7c5a', '#9887ef,#c98a0c,#e8638e,#0fa3b2,#c27a38,#4a95f0,#ec7a3c,#22a578'],
    rose: ['Rose first', '#e0517f,#2f7fe0,#e09a0c,#0e7c5a,#6a4ce2,#f07030,#00a6b8,#a8662a', '#e8638e,#4a95f0,#c98a0c,#22a578,#9887ef,#ec7a3c,#0fa3b2,#c27a38']
  };
  const near = b => Object.keys(CH).sort((x, y) => far(CH[x][1].split(',')[0], b) - far(CH[y][1].split(',')[0], b))[0];
  const GREEN = '#0d6b4f', GOLD = '#d3a129', BRANDS = { Green: GREEN, Blue: '#1d4ed8', Sea: '#0f6e84', Navy: '#24476b', Violet: '#6a3d9a', Rose: '#b0275f', Red: '#b4232f', Orange: '#b45309', Olive: '#5b6b12', Grey: '#3f4a55' }, ACC = { Gold: GOLD, Orange: '#e8772e', Rose: '#e0517f', Blue: '#2f7fe0', Teal: '#12a594', Violet: '#7c5ce0' };
  const GROUND = { light: { none: ['#f4f5f7', '#f9fafb', '#e5e7eb', '#d3d7dd', '#16191d', '#454b54', '#69707b'], warm: ['#f7f4ee', '#fbf9f4', '#eae4d8', '#dad2c2', '#231f18', '#524b3f', '#776d5c'] }, dark: { none: ['#0f1113', '#17191c', '#1d2024', '#2a2e33', '#383d44', '#e9ebee', '#aeb4bc', '#8a919b'], warm: ['#14110c', '#1d1913', '#241f18', '#322b21', '#433a2d', '#f0ebe2', '#bdb3a3', '#988d7c'] } };
  const FONTS = { manrope: '', device: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', verdana: 'Verdana, "DejaVu Sans", Geneva, sans-serif', georgia: 'Georgia, "Times New Roman", serif' }, ZOOM = { s: 0.92, m: 1, l: 1.1, xl: 1.22 };

  /** Everything the choices change, as CSS values. An empty choice leaves the look the portal came with. */
  function vars(L, dark) {
    const v = {}, own = L.brand && L.brand !== GREEN ? L.brand : '', tint = L.tint || 'brand', white = '#ffffff';
    let sf = dark ? '#121e19' : white;
    if (tint !== 'brand') { const g = GROUND[dark ? 'dark' : 'light'][tint].slice(); if (dark) { sf = g[1]; v['--bg'] = g[0]; v['--surface'] = g[1]; g.splice(1, 1); } else v['--bg'] = g[0]; ['--surface-2', '--line', '--line-2', '--ink', '--ink-2', '--ink-3'].forEach((k, i) => { v[k] = g[i + 1]; }); } if (v['--line']) v['--mute-bg'] = mix(v['--line'], sf, 0.35);
    else if (own) { if (dark) { sf = mix('#141618', own, 0.09); Object.assign(v, { '--bg': mix('#0b0c0e', own, 0.07), '--surface': sf, '--surface-2': mix('#1a1d20', own, 0.1), '--line': mix('#282c30', own, 0.13), '--line-2': mix('#373c42', own, 0.15), '--ink': '#e9ecef', '--ink-2': '#b0b7bf', '--ink-3': '#8b939d' }); }
      else Object.assign(v, { '--bg': mix('#f6f7f8', own, 0.035), '--surface-2': mix('#fafbfb', own, 0.02), '--line': mix('#e8eaed', own, 0.05), '--line-2': mix('#d8dce0', own, 0.07), '--ink': mix('#14171a', own, 0.08), '--ink-2': mix('#454c54', own, 0.06), '--ink-3': mix('#69717a', own, 0.05) }); }
    if (own) {
      const soft = c => mix(sf, c, dark ? 0.15 : 0.09), b = until(own, dark ? white : '#000000', c => [sf, soft(c), v['--bg'] || (dark ? '#0b1411' : '#f2f6f4')], 4.6);
      v['--brand'] = b; v['--brand-2'] = mix(b, dark ? white : '#000000', 0.1); v['--brand-ink'] = dark ? (con(mix('#000000', b, 0.1), b) >= 4.5 ? mix('#000000', b, 0.1) : white) : white; v['--brand-soft'] = soft(b); v['--brand-soft-2'] = mix(sf, b, dark ? 0.26 : 0.2);
    }
    if (own && v['--line']) v['--mute-bg'] = mix(v['--line'], sf, 0.35);
    const full = own || GREEN; v['--side-bg'] = L.side === 'dark' ? mix('#0c0f11', full, 0.1) : until(mix(full, '#000000', 0.28), '#000000', () => [white], 8.5);
    if (L.accent && L.accent !== GOLD) { v['--gold'] = until(L.accent, dark ? white : '#000000', () => [sf], 2.2); v['--gold-soft'] = mix(sf, L.accent, 0.16); }
    const set = L.charts || (own ? near(own) : 'aura'), cols = set === 'own' && L.own ? L.own.map(c => until(c, dark ? white : '#000000', () => [sf], 2)) : (CH[set] || CH.aura)[dark ? 2 : 1].split(','); if (set !== 'aura') cols.forEach((c, i) => { v['--s' + (i + 1)] = c; });
    if (L.corner === 'sharp') { v['--r'] = '4px'; v['--r-sm'] = '3px'; } if (L.corner === 'round') { v['--r'] = '22px'; v['--r-sm'] = '14px'; }
    if (FONTS[L.font]) v['--font'] = FONTS[L.font]; const z = ZOOM[L.size] || 1; if (z !== 1) { v['--zoom'] = z; v['--side'] = Math.round(252 * z) + 'px'; } return v;
  }
  let last = [], now = {}, wide = null;
  const isDark = () => R.dataset.aura === 'dark', sys = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function paint(L) {
    now = L || {}; const v = vars(now, isDark()); last.forEach(k => { if (!(k in v)) R.style.removeProperty(k); }); last = Object.keys(v); last.forEach(k => R.style.setProperty(k, String(v[k])));
    [['side', 'light'], ['corner', 'soft'], ['gap', 'roomy']].forEach(x => { if (now[x[0]] && now[x[0]] !== x[1]) R.dataset[x[0]] = now[x[0]]; else delete R.dataset[x[0]]; });
  }
  new MutationObserver(() => paint(now)).observe(R, { attributes: true, attributeFilter: ['data-aura'] });
  /** Light or dark: the moon button of this browser first, then the own choice, then the choice for everybody. */
  function mode(L) { let t = ''; try { t = localStorage.getItem('aura_theme') || ''; } catch (e) {} const want = t || (L.mode === 'auto' ? (sys && sys.matches ? 'dark' : 'light') : L.mode) || 'light'; if ((want === 'dark') !== isDark()) R.dataset.aura = want; }
  if (sys && sys.addEventListener) sys.addEventListener('change', () => mode(now));

  /* ================================================================ who chose what */
  const all = () => (S.boot && S.boot.look) || { org: {}, me: {}, pr: {} }, merge = l => Object.assign({}, l.org, l.me);
  const look = A.look = () => draft && S.route === 'look' && draft.who !== 'projects' ? merge(Object.assign({}, all(), draft.who === 'org' ? { org: draft.v, me: {} } : { me: draft.v })) : merge(all());
  let draft = null;
  const base = {}, words = () => { const n = all().org.names || {}; Object.keys(A.pages).forEach(k => { const p = A.pages[k]; if (!base[k]) base[k] = p.label; p.label = n[k] || base[k]; }); };
  /** Runs before the frame of the portal is drawn. */
  A.onShell = () => { const L = merge(all()); words(); mode(L); paint(L); if (L.dash && L.dash.period && !S.dashSet) S.dashF.period = L.dash.period; S.dashSet = true; try { localStorage.setItem('aura_look', JSON.stringify(Object.assign({}, L, { pins: undefined, off: undefined, names: undefined, heads: undefined }))); } catch (e) {} };
  A.groupName = g => (all().org.heads || {})[g] || g;
  const rank = (list, key, order) => { const at = k => { const i = (order || []).indexOf(k); return i < 0 ? 1e4 : i; }; return list.map((x, i) => [x, at(key(x)), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]); };
  /** The menu as this person wants it: [[group, pages]]. Pages that are not in the menu are still found with the search. */
  A.menuNow = nav => { const L = look(), off = L.off || [], pins = L.pins || [], G = rank(nav, g => g[0], L.groups).map(g => [g[0], g[1].filter(x => off.indexOf(x[0]) < 0 && pins.indexOf(x[0]) < 0)]), P = pins.map(k => { let f = null; nav.forEach(g => g[1].forEach(x => { if (x[0] === k) f = x; })); return f; }).filter(Boolean); return P.length ? [['Pinned', P]].concat(G) : G; };
  /** What is on the dashboard, in the chosen order. */
  A.dashNow = (list, key) => { const D = look().dash || {}; return rank(list, key, D.order).filter(x => (D.off || []).indexOf(key(x)) < 0); };
  A.dashSize = (k, d) => ((look().dash || {}).size || {})[k] || d;
  const SPAN = { s: 3, m: 4, l: 6, xl: 12 };
  /** Puts the cards into full rows: what is left in a row is shared by its cards, so there is never a hole. */
  A.dashPack = () => { const box = $('#d-cards'); if (!box) return; const w = window.innerWidth / (ZOOM[now.size] || 1), n = el => { const s = SPAN[el.dataset.size] || 4; return w <= 860 ? 12 : w <= 1100 ? (s > 6 ? 12 : 6) : w <= 1280 && s === 3 ? 6 : s; }; let row = [], sum = 0;
    const flush = () => { const add = 12 - sum; row.forEach((x, i) => { x[0].style.gridColumn = 'span ' + (x[1] + Math.floor(add / row.length) + (i < add % row.length ? 1 : 0)); }); row = []; sum = 0; };
    [...box.children].forEach(el => { const s = n(el); if (sum + s > 12) flush(); row.push([el, s]); sum += s; }); if (row.length) flush(); };
  window.addEventListener('resize', () => { if (wide !== window.innerWidth) { wide = window.innerWidth; A.dashPack(); } });

  /* ================================================================ words and colours of projects */
  const NAMED = { Green: '#0D6B4F', Blue: '#14658C', Navy: '#284B5A', Red: '#B4232F', Gold: '#8A5E04', Purple: '#6A3D8F' }, STONE = { Idea: '', Proposal: 'warn', Approved: 'info', Preparing: 'info', Event: 'brand', Report: 'warn', Closed: 'good' };
  const PR = () => (draft && draft.who === 'projects' && S.route === 'look' ? draft.v : all().pr) || {};
  A.stageName = s => ((PR().stages || {})[s] || {}).label || s;
  A.stageColour = s => ((PR().stages || {})[s] || {}).colour || '';
  A.stagePill = s => { const c = A.stageColour(s); return c ? html`<span class="pill own" style="--c:${c}">${A.stageName(s)}</span>` : html`<span class="pill ${STONE[s] || ''}">${A.stageName(s)}</span>`; };
  A.projColour = p => NAMED[p.colour] || p.colour || (PR().kindColours || {})[p.kind] || '';
  A.projFields = () => (PR().fields || []).filter(f => !f.off);
  A.projLine = k => { return (PR().lines || LINES0).indexOf(k) >= 0; };
  A.projTab = k => (PR().tabsOff || []).indexOf(k) < 0;
  A.projValue = (f, p) => { const v = (p.own || {})[f.k]; return v === undefined || v === '' ? '' : f.type === 'date' ? A.nice(v) : f.type === 'number' ? A.num(v) : v; };
  /** Colour buttons. The last one opens the colour chooser of the browser. */
  A.swatches = (id, set, val, none) => { const own = val && !Object.keys(set).some(k => set[k].toLowerCase() === String(val).toLowerCase()); return html`<div class="lk-sw" id="${id}" data-v="${val || ''}" role="group">${none ? html`<button type="button" data-c="" class="lk-no ${val ? '' : 'on'}" aria-pressed="${val ? 'false' : 'true'}">${none}</button>` : ''}${Object.keys(set).map(k => html`<button type="button" data-c="${set[k].toLowerCase()}" title="${k}" aria-label="${k}" aria-pressed="${String(val || '').toLowerCase() === set[k].toLowerCase() ? 'true' : 'false'}" class="${String(val || '').toLowerCase() === set[k].toLowerCase() ? 'on' : ''}"><i style="background:${set[k]}"></i></button>`)}<label class="lk-own ${own ? 'on' : ''}" title="Another colour"><input type="color" value="${val && /^#/.test(val) ? val : '#888888'}" aria-label="Another colour"><span>Other</span></label></div>`; };
  /** Gives the chosen colour to fn and marks it. */
  A.onSwatch = (box, fn) => { const set = (v, el) => { box.dataset.v = v; $$('button,label', box).forEach(x => { x.classList.toggle('on', x === el); if (x.tagName === 'BUTTON') x.setAttribute('aria-pressed', x === el ? 'true' : 'false'); }); fn(v); }; box.addEventListener('click', e => { const b = e.target.closest('button'); if (b && box.contains(b)) set(b.dataset.c, b); }); const i = box.querySelector('input'); i.addEventListener('input', () => set(i.value, i.parentElement)); };

  /** The views of the page Projects: kept for this person, without waiting. */
  let later = 0; A.projView = () => Object.assign({ view: 'cards', group: '', sort: 'urgent' }, all().org.proj, all().me.proj);
  A.setProjView = o => { const l = all(); if (!S.boot.look) return; l.me = Object.assign({}, l.me, { proj: Object.assign({}, l.me.proj, o) }); clearTimeout(later); later = setTimeout(() => A.api('lkSave', 'me', l.me).then(r => { if (S.boot) S.boot.look = r.look; }).catch(() => {}), 2500); };

  /* ================================================================ the page */
  A.addReads(['lkGet'], 'os'); A.addNav('Control', [['look', 'Look and layout', 'sliders', 'dashboard', 'Colours, text size, menu, dashboard and projects: change them here', () => !!(S.boot && S.boot.look)]]);
  const TAB = [['look', 'Colours and shape'], ['menu', 'Menu'], ['dashboard', 'Dashboard'], ['projects', 'Projects'], ['words', 'Words']];
  const seg = (k, val, L) => html`<div class="seg" data-pick="${k}" role="group">${L.map(x => html`<button type="button" data-val="${x[0]}" class="${val === x[0] ? 'on' : ''}" aria-pressed="${val === x[0] ? 'true' : 'false'}">${x[1]}</button>`)}</div>`;
  const row = (name, say, ctl) => html`<div class="lk-r"><div><b>${name}</b>${say ? html`<small>${say}</small>` : ''}</div><div>${ctl}</div></div>`;
  const move = (a, k, by) => { const i = a.indexOf(k), j = i + by; if (i < 0 || j < 0 || j >= a.length) return a; a.splice(i, 1); a.splice(j, 0, k); return a; };
  const arrows = (k, name) => html`<button type="button" class="lk-b" data-up="${k}" aria-label="${name}: up" title="Up">${ic('arrow')}</button><button type="button" class="lk-b" data-down="${k}" aria-label="${name}: down" title="Down">${ic('arrow')}</button>`;
  const show = (k, on, name) => html`<label class="check"><input type="checkbox" data-on="${k}" ${on ? A.raw('checked') : ''} aria-label="Show ${name}"></label>`;

  window.addEventListener('hashchange', () => { if (draft && !/^#\/?look/.test(location.hash)) { const dirty = draft.dirty; draft = null; if (dirty) { mode(merge(all())); paint(merge(all())); A.redraw(true); } } });
  PAGES.look = (m, arg) => {
    const l = all(), T = TAB.filter(t => (t[0] !== 'projects' || l.mayPr) && (t[0] !== 'words' || l.may)), tab = T.some(t => t[0] === arg) ? arg : 'look', who = tab === 'projects' ? 'projects' : tab === 'words' ? 'org' : draft && draft.who === 'org' && l.may ? 'org' : 'me';
    if (!draft || draft.who !== who) draft = { who: who, v: copy(who === 'projects' ? l.pr : l[who]), dirty: false };
    put(m, html`<div class="lk stack"><nav class="tabs" aria-label="What to change">${T.map(t => html`<a href="#/look/${t[0]}" class="${t[0] === tab ? 'on' : ''}" ${t[0] === tab ? A.raw('aria-current="page"') : ''}>${t[1]}</a>`)}</nav>
      ${l.may && tab !== 'projects' && tab !== 'words' ? html`<div class="gt-bar"><div class="seg" id="lk-who"><button type="button" data-who="me" class="${who === 'me' ? 'on' : ''}">For me</button><button type="button" data-who="org" class="${who === 'org' ? 'on' : ''}">For everybody</button></div><span class="small muted">${who === 'me' ? 'Only you see it.' : 'The start for all, on the member page and in Aura Tasks too. A person can still choose something else for themselves.'}</span></div>` : tab === 'projects' ? html`<p class="small muted" style="margin:0">For every project and everybody. Rules, numbers and approvals go on as before.</p>` : ''}
      <div id="lk-b"></div><div class="lk-save"><span class="small muted" id="lk-s"></span><button class="btn" data-reset>Back to normal</button><button class="btn" data-undo>Undo</button><button class="btn pri" data-save>Save</button></div></div>`);
    const box = $('#lk-b'), v = draft.v, touch = () => { draft.dirty = true; say(); if (draft.who !== 'projects') { mode(look()); paint(look()); } }, say = () => { $('#lk-s').textContent = draft.dirty ? 'Not saved yet.' : ''; $('[data-save]', m).disabled = $('[data-undo]', m).disabled = !draft.dirty; };
    const again = () => { put(box, ''); V[tab](box, v, touch, again); };
    again(); say();
    m.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.who && b.dataset.who !== draft.who) { if (draft.dirty && !(await confirmBox('Not saved yet', 'Leave the changes behind?', 'Leave them'))) return; draft = { who: b.dataset.who, v: copy(l[b.dataset.who]), dirty: false }; mode(look()); paint(look()); PAGES.look(m, tab); return; }
      if (b.hasAttribute('data-undo')) { draft = { who: who, v: copy(who === 'projects' ? all().pr : all()[who]), dirty: false }; mode(look()); paint(look()); PAGES.look(m, tab); return; }
      if (b.hasAttribute('data-reset')) { clear(tab, v); draft.dirty = true; if (tab === 'look') { try { localStorage.removeItem('aura_theme'); } catch (x) {} } touch(); again(); toast('This is the normal ' + (tab === 'look' ? 'look' : 'setting') + '. Press Save to keep it.'); return; }
      if (b.hasAttribute('data-save')) { try { const r = await run(b, 'lkSave', draft.who, draft.v); S.boot.look = r.look; draft = { who: who, v: copy(who === 'projects' ? r.look.pr : r.look[who]), dirty: false }; A.redraw(); } catch (x) {} }
    };
  };
  function clear(tab, v) { ({ look: ['brand', 'accent', 'side', 'tint', 'corner', 'size', 'gap', 'font', 'charts', 'own', 'mode'], menu: ['pins', 'off', 'groups'], dashboard: ['dash'], words: ['names', 'heads', 'sub', 'motto'], projects: ['stages', 'kinds', 'roles', 'files', 'kindsOff', 'kindColours', 'fields', 'lines', 'tabsOff'] })[tab].forEach(k => { delete v[k]; }); }

  const V = {};
  V.look = (box, v, touch, again) => {
    const L = look(), own = L.own || (CH[L.charts] || CH[L.brand ? near(L.brand) : 'aura'])[1].split(','), strip = cs => html`<span class="lk-st">${cs.map(c => html`<i style="background:${c}"></i>`)}</span>`;
    put(box, html`<div class="grid g2"><section class="card"><h3>${ic('sun')}Colours</h3>
        ${row('Main colour', 'Buttons, links and marks. It is made darker or lighter when it could not be read', A.swatches('lk-brand', BRANDS, L.brand || GREEN))}
        ${row('Second colour', 'Small marks beside the main colour', A.swatches('lk-acc', ACC, L.accent || GOLD))}
        ${row('Background', '', seg('tint', L.tint || 'brand', [['brand', 'Like the main colour'], ['none', 'Grey'], ['warm', 'Warm']]))}
        ${row('Menu', '', seg('side', L.side || 'light', [['light', 'Light'], ['brand', 'Main colour'], ['dark', 'Dark']]))}
        ${row('Light or dark', 'The moon button changes it for this browser only', seg('mode', L.mode || 'light', [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Like the device']]))}</section>
      <section class="card"><h3>${ic('sliders')}Shape and text</h3>
        ${row('Text size', '', seg('size', L.size || 'm', [['s', 'Small'], ['m', 'Normal'], ['l', 'Large'], ['xl', 'Very large']]))}
        ${row('Font', '', seg('font', L.font || 'manrope', [['manrope', 'Manrope'], ['device', 'Device'], ['verdana', 'Verdana'], ['georgia', 'Georgia']]))}
        ${row('Corners', '', seg('corner', L.corner || 'soft', [['sharp', 'Sharp'], ['soft', 'Soft'], ['round', 'Round']]))}
        ${row('Space', 'Close shows more on one screen', seg('gap', L.gap || 'roomy', [['roomy', 'Roomy'], ['close', 'Close']]))}
        <div class="lk-pv" aria-hidden="true"><span class="btn pri">Button</span><span class="btn">Button</span><span class="pill brand">Mark</span><span class="pill good">Done</span><a>Link</a></div></section></div>
      <section class="card" style="margin-top:16px"><h3>${ic('chart')}Colours of the charts</h3><div class="lk-ch"><button type="button" data-ch="" class="${L.charts ? '' : 'on'}"><b>Fits the main colour</b>${strip((CH[L.brand && L.brand !== GREEN ? near(L.brand) : 'aura'])[1].split(','))}</button>${Object.keys(CH).map(k => html`<button type="button" data-ch="${k}" class="${L.charts === k ? 'on' : ''}"><b>${CH[k][0]}</b>${strip(CH[k][1].split(','))}</button>`)}<button type="button" data-ch="own" class="${L.charts === 'own' ? 'on' : ''}"><b>Own colours</b>${strip(own)}</button></div>
        ${L.charts === 'own' ? html`<div class="lk-cs">${own.map((c, i) => html`<label><input type="color" value="${c}" data-own="${i}" aria-label="Chart colour ${i + 1}"><small>${i + 1}</small></label>`)}</div><p class="small" id="lk-w"></p>` : ''}</section>`);
    const warn = () => { const w = $('#lk-w'); if (!w) return; const o = v.own || own, bad = o.map((c, i) => i && far(c, o[i - 1]) < 15 ? i + ' and ' + (i + 1) : '').filter(Boolean); w.className = 'small ' + (bad.length ? 'bad-t' : 'muted'); w.textContent = bad.length ? 'Hard to tell apart: ' + bad.join(', ') + '.' : 'Neighbours can be told apart.'; }; warn();
    const key = (k, val) => { v[k] = val; touch(); }; let t = 0;
    A.onSwatch($('#lk-brand'), c => { key('brand', c); clearTimeout(t); t = setTimeout(() => { const f = box.querySelector('.lk-ch .lk-st'); if (f) f.outerHTML = String(strip(CH[c === GREEN ? 'aura' : near(c)][1].split(','))); }, 200); }); A.onSwatch($('#lk-acc'), c => key('accent', c));
    box.onclick = e => { const b = e.target.closest('[data-val]'), c = e.target.closest('[data-ch]'); if (b) { const k = b.parentElement.dataset.pick; if (k === 'mode') { try { localStorage.removeItem('aura_theme'); } catch (x) {} } key(k, b.dataset.val); $$('button', b.parentElement).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
      if (c) { if (c.dataset.ch) v.charts = c.dataset.ch; else delete v.charts; if (c.dataset.ch === 'own') v.own = own.slice(); touch(); again(); } };
    box.oninput = e => { const i = e.target.dataset.own; if (i === undefined) return; v.own = (v.own || own).slice(); v.own[+i] = e.target.value; touch(); warn(); };
  };
  V.menu = (box, v, touch, again) => {
    const L = look(), nav = rank(A.menu().map(g => [g[0], g[1].filter(x => A.mayOpen(x[0]))]).filter(g => g[1].length), g => g[0], L.groups), off = (L.off || []).slice(), pins = (L.pins || []).slice(), find = k => { let f; nav.forEach(g => g[1].forEach(x => { if (x[0] === k) f = x; })); return f; }, P = pins.filter(find);
    put(box, html`<section class="card"><h3>${ic('star')}Pinned</h3><p class="sub">These stand at the top of the menu. Up to 12.</p>${P.length ? P.map(k => html`<div class="lk-l"><span>${ic(find(k)[2])}${A.pages[k].label}</span>${arrows('p:' + k, A.pages[k].label)}<button type="button" class="btn sm" data-pin="${k}">Unpin</button></div>`) : html`<p class="muted small" style="margin:10px 0 0">Nothing yet. Press Pin beside a page.</p>`}</section>
      <div class="lk-g">${nav.map(g => html`<section class="card"><div class="lk-l lk-gh"><h3>${A.groupName(g[0])}</h3>${arrows('g:' + g[0], g[0])}</div>${g[1].map(x => html`<div class="lk-l">${show(x[0], off.indexOf(x[0]) < 0, A.pages[x[0]].label)}<span>${ic(x[2])}${A.pages[x[0]].label}</span>${pins.indexOf(x[0]) < 0 ? html`<button type="button" class="btn sm" data-pin="${x[0]}">Pin</button>` : html`<small class="muted">Pinned</small>`}</div>`)}</section>`)}</div><p class="small muted">A page without a tick is only out of the menu. The search still finds it, and no right changes.</p>`);
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const up = b.dataset.up || b.dataset.down, by = b.dataset.up ? -1 : 1;
      if (b.dataset.pin) { const i = pins.indexOf(b.dataset.pin); if (i >= 0) pins.splice(i, 1); else if (P.length >= 12) return toast('Twelve pages at most.', 'bad'); else pins.push(b.dataset.pin); v.pins = pins; } else if (up && up[0] === 'p') v.pins = move(P, up.slice(2), by); else if (up) v.groups = move(nav.map(g => g[0]), up.slice(2), by); else return; touch(); again(); A.redrawMenu(); };
    box.onchange = e => { const k = e.target.dataset.on; if (!k) return; const i = off.indexOf(k); if (e.target.checked) { if (i >= 0) off.splice(i, 1); } else if (i < 0) off.push(k); v.off = off; touch(); A.redrawMenu(); };
  };
  V.dashboard = (box, v, touch, again) => {
    const D = copy(look().dash), off = D.off || [], G = [['Parts of the page', A.dash.parts], ['Systems', (A.systems || []).filter(x => x.show()).map(x => ['sys:' + x.href, x.label])], ['Key numbers', A.dash.kpis], ['Charts and lists', A.dash.cards]].filter(g => g[1].length).map(g => [g[0], rank(g[1], x => x[0], D.order)]);
    const set = o => { v.dash = Object.assign({}, D, o); touch(); };
    put(box, html`<div class="card">${row('Period at the start', 'The filter you begin with', seg('period', D.period || '3m', [['month', 'This month'], ['3m', '3 months'], ['6m', '6 months'], ['12m', '12 months'], ['all', 'All time']]))}</div>
      <div class="lk-g">${G.map((g, n) => html`<section class="card"><h3>${g[0]}</h3>${g[1].map(x => html`<div class="lk-l">${show(x[0], off.indexOf(x[0]) < 0, x[1])}<span>${x[1]}</span>${x[2] ? html`<select class="input" data-size="${x[0]}" aria-label="Size of ${x[1]}">${[['s', 'Small'], ['m', 'Normal'], ['l', 'Half'], ['xl', 'Full']].map(o => html`<option value="${o[0]}" ${((D.size || {})[x[0]] || x[2]) === o[0] ? A.raw('selected') : ''}>${o[1]}</option>`)}</select>` : ''}${arrows(n + ':' + x[0], x[1])}</div>`)}</section>`)}</div><p class="small muted">Nothing is deleted. A card without a tick comes back with one click. Cards you hide are not loaded, so the page opens faster.</p>`);
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.val) { S.dashF.period = b.dataset.val; set({ period: b.dataset.val }); again(); return; } const k = b.dataset.up || b.dataset.down; if (!k) return; const n = +k.split(':')[0], id = k.slice(k.indexOf(':') + 1), o = G.map(g => g[1].map(x => x[0])); move(o[n], id, b.dataset.up ? -1 : 1); set({ order: [].concat(...o) }); again(); };
    box.onchange = e => { const t = e.target; if (t.dataset.size) { D.size = Object.assign({}, D.size, { [t.dataset.size]: t.value }); set({}); } if (t.dataset.on) { const i = off.indexOf(t.dataset.on); if (t.checked) { if (i >= 0) off.splice(i, 1); } else if (i < 0) off.push(t.dataset.on); D.off = off; set({}); } };
  };
  V.words = (box, v, touch) => {
    const pages = A.menu().filter(g => g[1].some(x => A.mayOpen(x[0])));
    put(box, html`<section class="card"><h3>${ic('edit')}Words of the portal</h3><p class="sub">Leave a field empty to keep the word that stands in it.</p><div class="fgrid" style="margin-top:12px"><div><label class="f" for="lk-sub">Under the logo</label><input class="input" id="lk-sub" data-w="sub" maxlength="40" placeholder="Operations portal" value="${v.sub || ''}"></div><div><label class="f" for="lk-mo">Motto below the menu</label><input class="input" id="lk-mo" data-w="motto" maxlength="90" placeholder="Protecting Today, Sustaining Tomorrow" value="${v.motto || ''}"></div></div></section>
      <div class="lk-g">${pages.map(g => html`<section class="card"><input class="input lk-hd" data-h="${g[0]}" maxlength="30" aria-label="Name of the group ${g[0]}" placeholder="${g[0]}" value="${(v.heads || {})[g[0]] || ''}">${g[1].filter(x => A.mayOpen(x[0])).map(x => html`<div class="lk-l">${ic(x[2])}<input class="input" data-n="${x[0]}" maxlength="30" aria-label="Name of the page ${base[x[0]] || x[1]}" placeholder="${base[x[0]] || x[1]}" value="${(v.names || {})[x[0]] || ''}"></div>`)}</section>`)}</div>`);
    box.oninput = e => { const d = e.target.dataset, put1 = (k, n) => { v[k] = Object.assign({}, v[k]); if (e.target.value.trim()) v[k][n] = e.target.value; else delete v[k][n]; }; if (d.w) v[d.w] = e.target.value; if (d.n) put1('names', d.n); if (d.h) put1('heads', d.h); touch(); };
  };
  const STAGES = ['Idea', 'Proposal', 'Approved', 'Preparing', 'Event', 'Report', 'Closed'], KINDS = ['One day event', 'Donation drive', 'CA phase', 'Programme', 'Training', 'Competition', 'Relief', 'Other'], TYPES = [['text', 'Short text'], ['long', 'Long text'], ['number', 'Number'], ['date', 'Date'], ['choice', 'Choice'], ['yes', 'Yes or no']], LINES = [['id', 'Number, kind and lead'], ['steps', 'Steps'], ['spent', 'Money spent'], ['team', 'Team'], ['next', 'Next date'], ['reach', 'People to reach'], ['place', 'Place'], ['goal', 'Goal'], ['need', 'What it needs now']], TABS = [['plan', 'Proposal'], ['steps', 'Steps'], ['team', 'Team'], ['acts', 'Activities'], ['care', 'Safety'], ['lists', 'Lists'], ['money', 'Money'], ['files', 'Files'], ['log', 'History']];
  const LINES0 = ['id', 'steps', 'spent', 'team', 'next', 'need'];
  V.projects = (box, v, touch, again) => {
    const st = v.stages = v.stages || {}, kinds = v.kinds = v.kinds || [], kc = v.kindColours = v.kindColours || {}, hid = v.kindsOff = v.kindsOff || [], F = v.fields = v.fields || [], lines = v.lines || LINES0, tabs = v.tabsOff = v.tabsOff || [], col = (id, c) => html`<label class="lk-dot ${c ? '' : 'no'}" title="Colour"><input type="color" value="${c || '#888888'}" data-col="${id}" aria-label="Colour"><i style="background:${c || 'transparent'}"></i></label>${c ? html`<button type="button" class="lk-b" data-nocol="${id}" title="No colour" aria-label="No colour">${ic('x')}</button>` : ''}`;
    const list = (k, name, say) => html`<section class="card"><h3>${name}</h3><p class="sub">${say}</p>${(v[k] || []).map((x, i) => html`<div class="lk-l"><span>${x}</span><button type="button" class="btn sm" data-rm="${k}:${i}">Remove</button></div>`)}<div class="lk-l"><input class="input" data-new="${k}" maxlength="30" placeholder="New one" aria-label="New: ${name}"><button type="button" class="btn sm" data-add="${k}">Add</button></div></section>`;
    put(box, html`<div class="lk-g two"><section class="card"><h3>${ic('flag')}Stages</h3><p class="sub">An own name and colour. The way from the first to the last stage stays the same.</p>${STAGES.map(s => html`<div class="lk-l">${col('s:' + s, (st[s] || {}).colour)}<input class="input" data-stage="${s}" maxlength="24" placeholder="${s}" aria-label="Name of the stage ${s}" value="${(st[s] || {}).label || ''}"></div>`)}</section>
        <section class="card"><h3>${ic('folder')}Kinds of project</h3><p class="sub">The colour is used when a project has none of its own.</p>${KINDS.slice(0, -1).map(k => html`<div class="lk-l">${show('k:' + k, hid.indexOf(k) < 0, k)}<span>${k}</span>${col('k:' + k, kc[k])}</div>`)}${kinds.map((k, i) => html`<div class="lk-l"><span>${k}</span>${col('k:' + k, kc[k])}<button type="button" class="btn sm" data-rm="kinds:${i}">Remove</button></div>`)}<div class="lk-l"><input class="input" data-new="kinds" maxlength="30" placeholder="New kind" aria-label="New kind"><button type="button" class="btn sm" data-add="kinds">Add</button></div></section></div>
      <section class="card" style="margin-top:16px"><h3>${ic('cols')}Own fields</h3><p class="sub">They stand in the details of every project. A field you hide keeps what was written in it.</p>
        ${F.map((f, i) => html`<div class="lk-f"><input class="input" data-f="${i}:name" maxlength="40" placeholder="Name of the field" aria-label="Name of field ${i + 1}" value="${f.name || ''}"><select class="input" data-f="${i}:type" aria-label="Type of field ${i + 1}">${TYPES.map(t => html`<option value="${t[0]}" ${f.type === t[0] ? A.raw('selected') : ''}>${t[1]}</option>`)}</select>${f.type === 'choice' ? html`<input class="input" data-f="${i}:options" placeholder="Choices, with commas" aria-label="Choices of field ${i + 1}" value="${Array.isArray(f.options) ? f.options.join(', ') : f.options || ''}">` : ''}<label class="check"><input type="checkbox" data-f="${i}:card" ${f.card ? A.raw('checked') : ''}>On the card</label><label class="check"><input type="checkbox" data-f="${i}:off" ${f.off ? A.raw('checked') : ''}>Hidden</label></div>`)}
        <button type="button" class="btn sm" data-fnew style="margin-top:12px">${ic('plus')}Add a field</button></section>
      <div class="lk-g two"><section class="card"><h3>On the card of a project</h3>${LINES.map(x => html`<div class="lk-l">${show('l:' + x[0], lines.indexOf(x[0]) >= 0, x[1])}<span>${x[1]}</span></div>`)}</section><section class="card"><h3>Tabs of a project</h3>${TABS.map(x => html`<div class="lk-l">${show('t:' + x[0], tabs.indexOf(x[0]) < 0, x[1])}<span>${x[1]}</span></div>`)}</section>${list('roles', 'Own roles in a team', 'Beside Co-Lead, HR, PR, Finance, Logistics and Member.')}${list('files', 'Own kinds of files', 'Beside Plan, Budget, Permission, Design, Photos and Report.')}</div>`);
    const paintCol = (id, c) => { const k = id.slice(2); if (id[0] === 's') { st[k] = Object.assign({}, st[k]); if (c) st[k].colour = c; else delete st[k].colour; } else if (c) kc[k] = c; else delete kc[k]; touch(); };
    const add = k => { const i = box.querySelector('[data-new="' + k + '"]'), x = i.value.trim(); if (x.length < 2) return i.focus(); v[k] = (v[k] || []).concat(x); touch(); again(); };
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.nocol) { paintCol(b.dataset.nocol, ''); again(); } if (b.dataset.rm) { const p = b.dataset.rm.split(':'); v[p[0]] = v[p[0]].filter((x, i) => i !== +p[1]); touch(); again(); } if (b.dataset.add) add(b.dataset.add); if (b.hasAttribute('data-fnew')) { F.push({ name: '', type: 'text', card: false }); touch(); again(); const n = $$('.lk-f input:not([type=checkbox])', box); if (n.length) n[n.length - 1].focus(); } };
    box.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.new) { e.preventDefault(); add(e.target.dataset.new); } };
    box.oninput = e => { const t = e.target, d = t.dataset; if (d.col) { paintCol(d.col, t.value); t.nextElementSibling.style.background = t.value; t.parentElement.classList.remove('no'); } if (d.stage) { st[d.stage] = Object.assign({}, st[d.stage], { label: t.value }); touch(); } if (d.f && t.type !== 'checkbox' && t.tagName === 'INPUT') { const p = d.f.split(':'); F[+p[0]][p[1]] = t.value; touch(); } };
    box.onchange = e => { const t = e.target, d = t.dataset; if (d.col) return again(); if (d.f && t.type === 'checkbox') { const p = d.f.split(':'); F[+p[0]][p[1]] = t.checked; touch(); } if (d.f && t.tagName === 'SELECT') { F[+d.f.split(':')[0]].type = t.value; touch(); again(); }
      if (d.on) { const k = d.on.slice(2), flip = (a, on) => { const i = a.indexOf(k); if (on && i < 0) a.push(k); if (!on && i >= 0) a.splice(i, 1); }; if (d.on[0] === 'k') flip(hid, !t.checked); if (d.on[0] === 't') flip(tabs, !t.checked); if (d.on[0] === 'l') { v.lines = (v.lines || LINES0).slice(); flip(v.lines, t.checked); } touch(); } };
  };

  try { const L = JSON.parse(localStorage.getItem('aura_look') || 'null'); if (L) { mode(L); paint(L); if (L.dash && L.dash.period) S.dashF.period = L.dash.period; } } catch (e) {}                 // the look of the last time, before anybody has signed in
})();
