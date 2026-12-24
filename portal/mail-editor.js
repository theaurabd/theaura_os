/* Email editor, part 2: the Templates page and the drag-and-drop editor. The email on the screen is drawn by mailkit.js,
   the same code that makes the real email. mail-blocks.js turns the text of a template into blocks and back. */
(function () {
  'use strict';
  const { S, html, raw, esc, put, $, $$, can, ic, toast, modal, closeLayer, confirmBox, askText, errorBox, PAGES, api, run, debounce } = window.AuraApp;
  const { parse, build, one, title, groupOf, BANNERS, READY, PARTS, BLOCKS, BNAME } = window.AuraMail;
  const DEMO = !!(window.AURA_PORTAL || {}).DEMO;
  const copyOf = o => JSON.parse(JSON.stringify(o));
  const bic = p => raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>');
  const TYPED = ['text', 'head', 'list', 'steps', 'box'], DETAIL = /\{([A-Za-z][A-Za-z0-9 \-]{0,40})\}/g;
  const LINKIC = '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', OPTIC = '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>';
  const DOTS = raw('<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>');

  /** Only harmless HTML goes into the page, whatever a template holds. */
  function clean(h) {
    const d = new DOMParser().parseFromString(String(h), 'text/html');
    d.querySelectorAll('script,iframe,object,embed,form,input,link,meta,style,base,svg').forEach(x => x.remove());
    d.querySelectorAll('*').forEach(x => Array.from(x.attributes).forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|action)$/i.test(a.name) && /^\s*(javascript|data:text|vbscript):/i.test(a.value))) x.removeAttribute(a.name); }));
    return d.body.innerHTML;
  }

  let L = null, K = null;
  const base = () => String(L.kit.settings['Email banner link'] || 'https://theaurabd.github.io/theaura_os/portal/email/').replace(/\/*$/, '/');
  const local = h => DEMO && window.__PIC ? String(h).split(base()).map((x, i) => i ? x.replace(/^([a-z0-9-]+)\.jpeg/, (y, k) => window.__PIC[k] || y) : x).join('')   // the demo carries its pictures inside
    : String(h).split(base()).join(DEMO ? '../portal/email/' : 'email/');        // our own pictures load from this site
  const picOf = k => local(base() + k + '.jpeg');
  function thumb(t) {
    const u = K.banner(t), c = K.colours(t.colour), w = String(t.hero || '').replace(DETAIL, (m, k) => L.kit.sample[k] || k);
    return u ? html`<img src="${local(u)}" alt="" loading="lazy">` : html`<span class="em-th" style="background:${c.a};color:${c.fg}">${w && w !== '-' ? w : 'The Aura'}</span>`;
  }
  async function need() {
    L = await api('tplList');
    if (!L.kit) throw new Error('The server needs its update before this editor can open. Ask an Aura admin to deploy the new version.');
    K = window.AuraMailKit(L.kit.settings);
  }

  /* ---------------------------------------------------------------- unsaved work stays on this computer */
  const dk = k => 'aura_draft_' + k;
  const hasDraft = k => { try { return !!localStorage.getItem(dk(k)); } catch (e) { return false; } };
  const dropDraft = k => { try { localStorage.removeItem(dk(k)); } catch (e) {} };

  /* ---------------------------------------------------------------- all emails */
  PAGES.templates = async (m, arg) => {
    put(m, html`<div class="em-cards">${[1, 2, 3, 4, 5, 6, 7, 8].map(() => html`<div class="skel" style="height:190px"></div>`)}</div>`);
    try { await need(); } catch (e) { put(m, errorBox(e)); return; }
    if (arg && L.items.some(i => i.key === arg)) { open(m, arg); return; }
    const edit = can('emails', 'edit'), st = { q: '', g: '' };
    const groups = ['Your emails'].concat(Array.from(new Set(L.items.slice().sort((a, b) => !!b.group - !!a.group).map(groupOf))).filter(g => g !== 'Your emails'));
    put(m, html`<div class="stack">${edit ? html`<section><h2 class="em-h">Start a new email</h2><p class="sub">Pick a design. You can change every word, picture and colour.</p>
        <div class="em-row">${READY.map((r, i) => html`<button class="em-card" data-ready="${i}">${r.b ? html`<img src="${picOf(r.b)}" alt="" loading="lazy">` : html`<span class="em-th em-blank">${ic('plus')}</span>`}<b>${r.name}</b></button>`)}</div></section>` : ''}
      <section id="em-ideas"></section>
      <section><div class="row sb" style="margin-bottom:12px"><h2 class="em-h">All emails</h2><input class="input" id="em-q" type="search" placeholder="Search emails" style="max-width:260px" aria-label="Search emails"></div>
        <div class="row" id="em-g" style="gap:8px;margin-bottom:16px"></div><div id="em-list"></div></section></div>`);
    const paint = () => {
      put($('#em-g', m), html`${[''].concat(groups).map(g => html`<button class="chip ${st.g === g ? 'on' : ''}" data-g="${g}">${g || 'All'}</button>`)}`);
      const list = L.items.filter(t => (!st.g || groupOf(t) === st.g) && (title(t) + ' ' + t.subject + ' ' + t.key + ' ' + groupOf(t)).toLowerCase().indexOf(st.q) >= 0);
      const card = t => html`<button class="em-card" data-k="${t.key}">${thumb(t)}<b>${title(t)}</b><small>${t.subject}</small>${hasDraft(t.key) ? html`<span class="em-flag">Unsaved changes</span>` : ''}</button>`;
      put($('#em-list', m), html`${groups.map(g => {
        const x = list.filter(t => groupOf(t) === g);
        if (x.length) return html`<h3 class="em-sub">${g}</h3><div class="em-cards">${x.map(card)}</div>`;
        return g === 'Your emails' && !st.q && (!st.g || st.g === g) && edit ? html`<h3 class="em-sub">${g}</h3><p class="sub" style="margin-bottom:20px">You have not made one yet. Pick a design above to start.</p>` : '';
      })}${list.length ? '' : html`<div class="empty">No email matches. Try another word.</div>`}`);
    };
    paint(); if (edit) ideas($('#em-ideas', m));
    $('#em-q', m).oninput = e => { st.q = e.target.value.trim().toLowerCase(); paint(); };
    m.onclick = e => {
      const g = e.target.closest('[data-g]'), k = e.target.closest('[data-k]'), r = e.target.closest('[data-ready]');
      if (g) { st.g = g.dataset.g; paint(); } else if (k) location.hash = '#/templates/' + k.dataset.k; else if (r) start(m, READY[+r.dataset.ready]);
    };
  };
  /* ---------------------------------------------------------------- ideas: emails we write again and again without a template */
  async function ideas(el) {
    const look = t => { const p = String(t).replace(/\*\*/g, '').replace(/\[\[button ([^|\]]*)[^\]]*\]\]/g, '[$1]').replace(/\[\[[^\]]*\]\]/g, '').replace(/^- /gm, '· '); return p.length > 260 ? p.slice(0, 260) + ' ...' : p; };
    let D; try { D = await api('tplIdeas'); } catch (e) { return; } if (!el.isConnected) return;
    const draw = () => { put(el, html`<div class="row sb" style="margin-bottom:8px"><h2 class="em-h">Ideas from your sent emails</h2><button class="btn sm" data-i="look" ${D.busy || !D.ready ? raw('disabled') : ''}>${D.busy ? 'Looking through the emails ...' : 'Look for new ones'}</button></div>
      <p class="sub" style="margin-bottom:12px">${D.ideas.length ? 'Emails you write again and again. Keep the ones you like, the others disappear for good.' : D.ready ? 'Once a month Aura looks through what you sent and makes a template of what you write often. Names, phones and numbers are taken out first.' : 'This starts when the mail server and the AI desk are on.'}</p>
      ${D.ideas.length ? html`<div class="em-ideas">${D.ideas.map(x => html`<article class="card"><b>${x.name}</b><small>${x.subject}</small><p>${look(x.body)}</p><small>${x.seen > 1 ? 'Written ' + x.seen + ' times' : 'Written once'}</small><div class="row"><button class="btn sm pri" data-i="keep" data-id="${x.id}">Look and keep</button><button class="btn sm" data-i="no" data-id="${x.id}">No, thanks</button></div></article>`)}</div>` : ''}`); }; draw();
    const act = async (b, what, o) => { b.disabled = true; try { const r = await api('tplIdeaDo', what, o); toast(r.msg, 'good'); return r; } catch (e) { toast(e.message, 'bad'); b.disabled = false; return null; } };
    el.onclick = async e => {
      const b = e.target.closest('[data-i]'); if (!b) return; e.stopPropagation(); const x = D.ideas.find(y => y.id === b.dataset.id);
      if (b.dataset.i === 'look') { if (await act(b, 'look', {})) { D.busy = true; draw(); } return; }
      if (b.dataset.i === 'no') { if (await act(b, 'no', { id: x.id })) { D.ideas = D.ideas.filter(y => y !== x); draw(); } return; }
      const w = modal('Keep as a template', 'Change the words as you like. What stands in curly brackets is filled in later.', html`<label class="f" for="ei-n">Name</label><input class="input" id="ei-n" maxlength="60" value="${x.name}"><label class="f" for="ei-s">Subject</label><input class="input" id="ei-s" maxlength="250" value="${x.subject}"><label class="f" for="ei-b">Text</label><textarea class="input" id="ei-b" rows="14">${x.body}</textarea>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Keep</button>`, true);
      w.querySelector('[data-no]').onclick = closeLayer; w.querySelector('[data-ok]').onclick = async ev => { const r = await act(ev.currentTarget, 'keep', { id: x.id, name: $('#ei-n', w).value, subject: $('#ei-s', w).value, body: $('#ei-b', w).value }); if (r) { closeLayer(); if (r.key) location.hash = '#/templates/' + r.key; } };
    };
  }
  function keyFrom(n) {
    let k = String(n).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 34);
    if (k.length < 3) k = 'email_' + (k || '1');
    let x = k, i = 2; while (L.items.some(t => t.key === x)) x = k + '_' + i++;
    return x;
  }
  async function start(m, r, from) {
    const name = await askText('Name this email', 'Only your team sees this name', '', 'Start', from ? title(from) + ' copy' : r.name);
    if (!name) return;
    const t = from ? copyOf(from) : { subject: r.subject, hero: r.b ? base() + r.b + '.jpeg' : 'Your title', tag: r.tag, colour: 'Green', mode: 'Normal', body: r.body };
    editor(m, Object.assign(t, { key: keyFrom(name), name: name, isNew: true, system: false }));
  }
  async function open(m, key) {
    put(m, html`<div class="skel" style="height:520px"></div>`);
    let t; try { t = await api('tplLoad', key); } catch (e) { put(m, errorBox(e)); return; }
    editor(m, Object.assign({ name: (L.items.find(i => i.key === key) || {}).name }, t));
  }

  /* ---------------------------------------------------------------- the editor */
  function editor(old, t) {
    const m = old.cloneNode(false); old.replaceWith(m);             // no listeners of the page before
    S.hold = true;                                                  // newer data never redraws the page while someone writes
    window.scrollTo(0, 0);
    const canEdit = can('emails', 'edit'), code = t.mode === 'Full HTML' || t.mode === 'Body HTML', sample = L.kit.sample;
    const E = { B: code ? [] : parse(t.body), sel: null, undo: [], redo: [], phone: false, saved: '', hk: '', old: null, dragged: 0 };
    const draft = () => ({ key: t.key, isNew: !!t.isNew, name: t.name || '', subject: t.subject, hero: t.hero, tag: t.tag, colour: t.colour, mode: t.mode || 'Normal', body: code ? t.body : build(E.B) });
    const look = () => { const d = draft(); d.isNew = false; return JSON.stringify(d); };
    const snap = () => JSON.stringify({ B: E.B, t: { subject: t.subject, hero: t.hero, tag: t.tag, colour: t.colour, body: code ? t.body : '' } });
    const used = ((String(t.body) + ' ' + t.subject).match(DETAIL) || []).map(x => x.slice(1, -1));
    const details = Array.from(new Set(['First Name', 'Name'].concat(L.kit.forAll || L.placeholders, used))).filter(x => x !== 'Summary Table' && !/^No /.test(x));
    E.saved = t.isNew ? '' : look(); E.last = snap();
    const detailBtn = id => html`<button class="em-det" type="button" data-det="${id}" title="Add the member's own detail, like the name">+ Detail</button>`;

    put(m, html`<div class="em">
      <div class="em-bar"><a class="btn em-all" href="#/templates" aria-label="All emails">${bic('<path d="M15 5l-7 7 7 7"/>')}<span>All emails</span></a><div class="em-name"><b id="em-title">${title(t)}</b><small id="em-state"></small></div><span class="sp"></span>
        <button class="icon-btn" id="em-undo" title="Undo (Ctrl Z)" aria-label="Undo">${bic('<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>')}</button><button class="icon-btn" id="em-redo" title="Redo" aria-label="Redo">${bic('<path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>')}</button>
        <button class="btn" id="em-prev">${ic('eye')}<span>Preview</span></button>${can('emails', 'send') ? html`<button class="btn" id="em-test">${ic('send')}<span>Test to me</span></button>` : ''}
        ${canEdit ? html`<button class="btn pri" id="em-save">Save</button>` : ''}<button class="icon-btn" id="em-more" title="More" aria-label="More">${bic('<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>')}</button></div>
      <div id="em-note"></div>
      ${code ? html`<div class="card"><p class="sub" style="margin:0 0 10px">This email is written as code (${t.mode}), so it opens as text.</p><label class="f" for="em-subject">Subject</label><input class="input" id="em-subject" value="${t.subject}">
          <label class="f" style="margin-top:10px" for="em-code">Code</label><textarea class="input code" id="em-code" style="min-height:420px">${t.body}</textarea></div>`
      : html`<div class="em-grid ${canEdit ? '' : 'ro'}">
        <aside class="em-side em-add card"><div class="em-tabs"><button class="on" data-tab="blocks">Blocks</button><button data-tab="ready">Ready parts</button></div>
          <div data-pane="blocks"><p class="sub">Click a block to add it, or drag it into the email.</p><div class="em-pal">${BLOCKS.map(b => html`<button data-new="${b[0]}">${bic(b[2])}<span>${b[1]}</span></button>`)}</div></div>
          <div data-pane="ready" class="hide"><p class="sub">Several blocks at once.</p><div class="em-parts">${PARTS.map((p, i) => html`<button data-part="${i}"><b>${p[0]}</b><small>${p[1]}</small></button>`)}</div></div></aside>
        <div class="em-stage"><div class="em-inbox"><label class="f" for="em-subject">Subject</label><div class="em-field"><input class="input" id="em-subject" value="${t.subject}" maxlength="200" placeholder="What is this email about?">${detailBtn('em-subject')}</div></div>
          <div class="em-view" id="em-view"></div></div>
        <aside class="em-side em-props card" id="em-props"></aside></div>
      <div class="em-dock"><button class="btn" id="em-dadd">${ic('plus')}Add a block</button><button class="btn" id="em-dset">${bic(OPTIC)}Options</button></div>`}</div>`);

    /* ---- saved, undo, redo */
    function state() {
      const dirty = look() !== E.saved;
      put($('#em-state'), t.isNew ? 'New, not saved yet' : dirty ? 'Changes not saved yet' : t.system ? 'Automatic email, saved' : 'Saved');
      $('#em-undo').disabled = !E.undo.length; $('#em-redo').disabled = !E.redo.length;
      if (dirty && canEdit) { try { localStorage.setItem(dk(t.key), JSON.stringify({ at: Date.now(), d: draft() })); } catch (e) {} } else if (!t.isNew) dropDraft(t.key);
      checks();
    }
    function commit() { if (!$('.em', m)) return; const s = snap(); if (s !== E.last) { E.undo.push(E.last); if (E.undo.length > 80) E.undo.shift(); E.redo = []; E.last = s; } state(); }
    const lateState = debounce(commit, 450);
    function back(from, to) {
      commit(); if (!from.length) return;
      to.push(snap()); const s = JSON.parse(from.pop());
      E.B = s.B; Object.assign(t, s.t); if (!code) t.body = build(E.B); E.last = snap(); E.sel = null; E.hk = '';
      $('#em-subject').value = t.subject; if (code) $('#em-code').value = t.body; else paint();
      state();
    }

    /* ---- drawing the email */
    const fillMark = s => s.replace(DETAIL, (x, k, at) => {
      const hit = Object.keys(sample).find(y => y.toLowerCase() === k.toLowerCase()), v = hit === undefined ? '' : String(sample[hit]);
      if (!v.trim() && (s.slice(at - 2, at) === '](' || /\[\[(button|image) [^\]\n]*\|$/.test(s.slice(0, at)))) return 'https://example.com/';      // a link without a sample still looks like a link
      return !v.trim() ? '\uE000' + k + '\uE001' : /^https?:/.test(v) || k === 'Summary Table' ? v : '\uE000' + esc(v) + '\uE001';
    });
    const marks = h => h.replace(/\uE000([^\uE001]*)\uE001/g, '<span class="em-auto" title="Filled in for each member">$1</span>').replace(/[\uE000\uE001]/g, '');
    const open2 = s => s.replace(/\[\[if ([^\]]+)\]\]([\s\S]*?)\[\[\/if\]\]/g, (x, k, i) => i);
    function view(b, i) {
      const src = one(b), later = E.B.slice(0, i).some(x => x.t === 'button');
      if (!src) return '<div class="em-empty">' + (b.t === 'image' ? 'Click to choose a picture' : 'Empty: click to write') + '</div>';
      let h = (later ? K.later : K.html)(fillMark(open2(src)));
      if ((b.t === 'photo' || b.t === 'person') && !b.v[0]) h = '<div class="em-empty em-mini">Choose a picture</div>' + h;
      return marks(clean(local(h)));
    }
    const noLinks = el => el.querySelectorAll('a').forEach(a => a.removeAttribute('href'));
    function paint(headOnly) {
      const f = K.render({ key: t.key, subject: '', hero: t.hero, tag: t.tag, colour: t.colour, mode: 'Body HTML', body: '<div id="em-blocks"></div>' }, sample);
      const v = $('#em-view'); v.className = 'em-view' + (E.phone ? ' phone' : ''); v.innerHTML = clean(local(f.html));
      const row = v.querySelector('table table tr');
      if (row) { row.classList.add('em-hero'); row.tabIndex = 0; row.setAttribute('aria-label', 'Email header. Press Enter to change it'); if (E.sel === 'hero') row.classList.add('on'); }
      noLinks(v); blocks(); if (!headOnly) props();
    }
    function tools(b, i) {
      return html`<div class="em-tools"><button data-drag title="Drag to move" aria-label="Drag to move">${DOTS}</button>
        <button data-up title="Move up" aria-label="Move up" ${i ? '' : raw('disabled')}>${bic('<path d="M6 14l6-6 6 6"/>')}</button><button data-down title="Move down" aria-label="Move down" ${i < E.B.length - 1 ? '' : raw('disabled')}>${bic('<path d="M6 10l6 6 6-6"/>')}</button>
        ${TYPED.indexOf(b.t) >= 0 ? html`<i></i><button data-cmd="bold" title="Bold (Ctrl B)" aria-label="Bold"><b>B</b></button><button data-cmd="link" title="Add a link" aria-label="Add a link">${bic(LINKIC)}</button><button data-cmd="detail" class="wd" title="Add the member's own detail, like the name">+ Detail</button>` : ''}
        <i></i><button data-opt class="em-opt" title="Options" aria-label="Options">${bic(OPTIC)}</button><button data-dup title="Make a copy" aria-label="Make a copy">${ic('copy')}</button><button data-del title="Delete" aria-label="Delete">${ic('trash')}</button></div>`;
    }
    function blocks() {
      const box = $('#em-blocks'); if (!box) return;
      put(box, html`${E.B.map((b, i) => html`<div class="em-b ${E.sel === i ? 'on' : ''}" data-i="${i}" tabindex="0" aria-label="${BNAME[b.t]}">${b.c ? html`<span class="em-cond">Only when “${b.c}” is filled</span>` : ''}${canEdit ? tools(b, i) : ''}<div class="em-v">${raw(view(b, i))}</div></div>`)}${E.B.length ? '' : html`<div class="em-drop">Drag a block here</div>`}`);
      noLinks(box);
      if (canEdit && typeof E.sel === 'number' && E.B[E.sel] && TYPED.indexOf(E.B[E.sel].t) >= 0) surface(E.sel);
    }
    function redraw() {
      if (E.sel === 'hero') paint(true);
      else { const v = $('#em-blocks .em-b[data-i="' + E.sel + '"] .em-v'); if (v) { v.innerHTML = view(E.B[E.sel], E.sel); noLinks(v); } }
      lateState();
    }

    /* ---- typing in place */
    const chip = k => '<span class="em-chip" contenteditable="false" data-k="' + esc(k) + '">' + esc(k) + '</span>';
    const rich = s => esc(s).replace(/&amp;(lt|gt|amp|quot);/g, '&$1;')
      .replace(/\[([^\]\n[]+)\]\(([^)\s][^)\n]*)\)/g, (x, a, u) => '<a data-u="' + u.replace(/"/g, '').replace(/\{/g, '\uE002') + '">' + a + '</a>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/\[\[if ([^\]]+)\]\]/g, (x, k) => '<span class="em-chip if" contenteditable="false" data-r="' + x + '">if ' + k + ':</span>').replace(/\[\[\/if\]\]/g, '<span class="em-chip if" contenteditable="false" data-r="[[/if]]">end</span>')
      .replace(DETAIL, (x, k) => chip(k)).replace(/\uE002/g, '{');
    function read(el) {
      let o = '';
      const go = n => n.childNodes.forEach(c => {
        if (c.nodeType === 3) { o += c.data.replace(/\u00a0/g, ' ').replace(/\u200b/g, '').replace(/<(?=[a-z/!])/gi, '&lt;'); return; }
        if (c.nodeType !== 1) return;
        const g = c.tagName, a = o.length;
        if (c.dataset.k) { o += '{' + c.dataset.k + '}'; return; }
        if (c.dataset.r) { o += c.dataset.r; return; }
        if (g === 'BR') { o += '\n'; return; }
        if (g === 'B' || g === 'STRONG') { go(c); const s = o.slice(a); if (s.trim() && s.indexOf('\n') < 0) o = o.slice(0, a) + s.match(/^\s*/)[0] + '**' + s.trim() + '**' + s.match(/\s*$/)[0]; return; }
        if (g === 'A') { go(c); const s = o.slice(a).trim(), u = c.dataset.u || ''; if (s && u) o = o.slice(0, a) + '[' + s + '](' + u + ')'; return; }
        if (/^(DIV|P|LI)$/.test(g) && o && !/\n$/.test(o)) o += '\n';
        go(c);
      });
      go(el);
      return o.replace(/\*\*\*\*/g, '').replace(/\s+$/, '').replace(/^\n+/, '');
    }
    const edEl = () => $('#em-blocks .em-ed');
    function surface(i) {
      const b = E.B[i], v = $('#em-blocks .em-b[data-i="' + i + '"] .em-v'); if (!v) return;
      const multi = b.t === 'list' || b.t === 'steps';
      v.innerHTML = '<div class="em-ed ' + b.t + ' ' + (b.st || '') + '" contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + BNAME[b.t] + '" data-empty="Write here">' +
        (multi ? String(b.s || '').split('\n').map(l => '<div>' + (rich(l) || '<br>') + '</div>').join('') : rich(b.s || '').replace(/\n/g, '<br>')) + '</div>';
      const ed = v.firstChild;
      ed.oninput = () => { b.s = read(ed); ed.classList.toggle('none', !b.s); lateState(); };
      ed.classList.toggle('none', !b.s);
      ed.onpaste = e => {
        e.preventDefault();
        (e.clipboardData.getData('text/plain') || '').replace(/\r/g, '').split('\n').forEach((l, n) => { if (n) document.execCommand(multi ? 'insertParagraph' : 'insertLineBreak'); if (l) document.execCommand('insertText', false, l); });
      };
      ed.onkeydown = e => {
        if (e.ctrlKey || e.metaKey) return;
        if (e.key === 'Enter' && b.t === 'head') { e.preventDefault(); insert(i + 1, [{ t: 'text', s: '' }]); }
        else if (e.key === 'Enter' && !multi) { e.preventDefault(); document.execCommand('insertLineBreak'); }
        else if (e.key === 'Escape') { e.preventDefault(); select(null); }
        else if (e.key === 'Backspace' && !read(ed)) { e.preventDefault(); remove(i); }
        e.stopPropagation();
      };
    }
    function caret(x, y, all) {
      const ed = edEl(); if (!ed) return;
      ed.focus({ preventScroll: true });
      const r = !all && x !== undefined && document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null, s = getSelection();
      s.removeAllRanges();
      if (r && ed.contains(r.startContainer)) return s.addRange(r);
      const q = document.createRange(); q.selectNodeContents(ed); if (!all) q.collapse(false); s.addRange(q);
    }
    /** What was typed may be something else now: "- milk" is a list, an empty line starts a new block. Returns how many blocks were added. */
    function settle() {
      const i = E.sel, b = typeof i === 'number' ? E.B[i] : null;
      if (!b || TYPED.indexOf(b.t) < 0) return 0;
      if (!one(b)) { E.B.splice(i, 1); if (E.B[i]) delete E.B[i].near; E.sel = null; return -1; }
      if (b.t !== 'text') return 0;
      const p = parse(one(b));
      if (!p.length || (p.length === 1 && p[0].t === 'text')) return 0;
      p.forEach((x, n) => { if (b.c) x.c = b.c; if (!n) { if (b.near) x.near = 1; else delete x.near; } else if (b.st && x.t === 'text') x.st = b.st; });
      E.B.splice(i, 1, ...p);
      return p.length - 1;
    }
    function select(i, x, y, all) {
      const was = E.sel;
      if (was !== i) { const d = settle(); if (typeof i === 'number' && typeof was === 'number' && i > was) i += d; }
      if (typeof i === 'number') i = E.B.length ? Math.max(0, Math.min(i, E.B.length - 1)) : null;
      E.sel = i; if (i !== 'hero') E.hk = '';
      commit();
      if (i === 'hero' || was === 'hero') paint(); else { blocks(); props(); }
      if (canEdit && typeof i === 'number' && TYPED.indexOf(E.B[i].t) >= 0) caret(x, y, all);
    }
    function insert(at, list) {
      const was = E.sel, d = settle(); if (typeof was === 'number' && was < at) at += d;
      at = Math.max(0, Math.min(at, E.B.length));
      delete list[0].near; if (E.B[at]) delete E.B[at].near;
      E.B.splice(at, 0, ...list); E.sel = null; select(at, undefined, undefined, true); sheet('');
      const el = $('#em-blocks .em-b[data-i="' + at + '"]'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    let told = false;
    function remove(i) { E.B.splice(i, 1); if (E.B[i]) delete E.B[i].near; E.sel = null; commit(); blocks(); props(); if (!told) { told = true; toast('Deleted. Press Undo to bring it back.'); } }
    function move(i, to) {
      if (to === i || to === i + 1) return;
      const b = E.B.splice(i, 1)[0]; if (E.B[i]) delete E.B[i].near;
      delete b.near; if (to > i) to--;
      if (E.B[to]) delete E.B[to].near;
      E.B.splice(to, 0, b); E.sel = to; commit(); blocks(); props();
      const el = $('#em-blocks .em-b.on'); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); }
    }
    const fresh = k => Object.assign({ t: k }, copyOf(BLOCKS.find(b => b[0] === k)[3]));
    const spot = () => typeof E.sel === 'number' ? E.sel + 1 : E.B.length;

    /* ---- dragging with a mouse, a pen or a finger */
    function drag(e, make, label, from) {
      if (e.button) return;
      const x0 = e.clientX, y0 = e.clientY; let on = false, at = null, ghost, line, raf, x = x0, y = y0;
      const gap = () => {
        const box = $('#em-blocks'), r0 = $('#em-view').getBoundingClientRect(), bs = $$('.em-b', box);
        at = null;
        if (x < r0.left - 30 || x > r0.right + 30 || y < r0.top - 20 || y > r0.bottom + 60) { line.style.display = 'none'; return; }
        at = bs.findIndex(b => { const r = b.getBoundingClientRect(); return y < r.top + r.height / 2; }); if (at < 0) at = bs.length;
        const b0 = box.getBoundingClientRect(), top = !bs.length ? b0.top + 4 : at < bs.length ? bs[at].getBoundingClientRect().top : bs[bs.length - 1].getBoundingClientRect().bottom;
        line.style.cssText = 'display:block;left:' + b0.left + 'px;width:' + b0.width + 'px;top:' + (top - 2) + 'px';
      };
      const tick = () => { if (y < 130) window.scrollBy(0, -(130 - y) / 6); else if (y > innerHeight - 90) window.scrollBy(0, (y - innerHeight + 90) / 6); gap(); raf = requestAnimationFrame(tick); };
      const mv = ev => {
        x = ev.clientX; y = ev.clientY;
        if (!on) {
          if (Math.hypot(x - x0, y - y0) < 6) return;
          on = true; sheet(''); document.body.classList.add('em-dragging');
          ghost = document.createElement('div'); ghost.className = 'em-ghost'; ghost.textContent = label; line = document.createElement('div'); line.className = 'em-line'; document.body.append(ghost, line);
          raf = requestAnimationFrame(tick);
        }
        ev.preventDefault(); ghost.style.transform = 'translate(' + (x + 12) + 'px,' + (y + 10) + 'px)';
      };
      const end = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        if (!on) return;
        cancelAnimationFrame(raf); if (ev.type === 'pointerup') gap(); else at = null;
        ghost.remove(); line.remove(); document.body.classList.remove('em-dragging'); E.dragged = Date.now();
        if (at === null) return;
        if (from === undefined) insert(at, make()); else { const was = E.sel, d = settle(); if (typeof was === 'number') { if (from > was) from += d; if (at > was) at += d; } move(from, at); }
      };
      addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    }

    /* ---- options of the chosen part */
    const seg = (name, list, v) => html`<div class="seg sm" data-seg="${name}">${list.map(x => html`<button type="button" class="${v === x[0] ? 'on' : ''}" aria-pressed="${v === x[0]}" data-v="${x[0]}">${x[1]}</button>`)}</div>`;
    const set = (lab, name, list, v) => html`<div class="em-f"><label class="f">${lab}</label>${seg(name, list, v)}</div>`;
    const inp = (lab, id, v, ph, area) => html`<div class="em-f"><label class="f" for="${id}">${lab}</label><div class="em-field">${area ? html`<textarea class="input" id="${id}" data-in="${id}" rows="3" placeholder="${ph || ''}">${String(v || '').replace(/\\n/g, '\n')}</textarea>`
      : html`<input class="input" id="${id}" data-in="${id}" value="${v || ''}" placeholder="${ph || ''}">`}${detailBtn(id)}</div></div>`;
    const pic = (id, v) => html`<div class="em-f"><label class="f">Picture</label>${/^(https?:|data:image)/.test(v || '') ? html`<img class="em-pic" src="${local(K.img(v))}" alt="">` : ''}
      <div class="row" style="gap:8px"><label class="btn sm">${ic('upload')}Choose a picture<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" data-file="${id}" class="sr"></label>${v ? html`<button class="btn sm" type="button" data-nopic="${id}">Remove</button>` : ''}</div>
      <input class="input" style="margin-top:8px" data-in="${id}" id="${id}" value="${/^data:/.test(v || '') ? '' : v || ''}" placeholder="or paste a picture link" aria-label="Picture link"></div>`;
    const rows = (b, a, c, add) => html`<div class="em-rows">${b.rows.map((r, n) => html`<div class="em-r"><input class="input" data-row="${n}" data-c="0" value="${r[0]}" placeholder="${a}" aria-label="${a}"><input class="input" data-row="${n}" data-c="1" value="${r[1]}" placeholder="${c}" aria-label="${c}"><button class="icon-btn" type="button" data-rdel="${n}" aria-label="Delete this row">${ic('x')}</button></div>`)}</div><button class="btn sm" type="button" data-radd>${ic('plus')}${add}</button>`;
    function heroProps(p) {
      const u = K.banner(t), own = /^https?:|^data:/.test(t.hero || '');
      if (!E.hk) E.hk = String(t.hero).trim() === '-' ? 'none' : own && t.hero.indexOf(base()) !== 0 ? 'pic' : u ? 'ready' : 'words';
      put(p, html`<h3>Header</h3>${seg('hk', [['ready', 'Banner'], ['words', 'Words'], ['pic', 'Picture'], ['none', 'Logo']], E.hk)}
        ${E.hk === 'ready' ? html`<div class="em-bans">${BANNERS.map(k => html`<button type="button" data-ban="${k}" class="${u === base() + k + '.jpeg' ? 'on' : ''}" title="${k.replace(/-/g, ' ')}"><img src="${picOf(k)}" alt="${k.replace(/-/g, ' ')}" loading="lazy"></button>`)}</div>` : ''}
        ${E.hk === 'words' ? html`${inp('Headline', 'h-words', own || t.hero === '-' ? '' : t.hero, 'Two to four words work best')}${set('Colour', 'colour', L.colours.map(c => [c, c]), t.colour)}` : ''}
        ${E.hk === 'pic' ? html`${pic('h-pic', own ? t.hero : '')}<p class="sub">A poster works well here. Best size: 1200 × 750.</p>` : ''}
        ${inp('Small line under the header', 'h-tag', t.tag, 'Leave empty for none')}`);
    }
    function props() {
      const p = $('#em-props'); if (!p) return;
      const i = E.sel, b = typeof i === 'number' ? E.B[i] : null;
      if (i === 'hero') { heroProps(p); return lock(p); }
      if (!b) {
        put(p, html`<h3>${title(t)}</h3><p class="sub">Click any part of the email to change it. Drag the dots to move it.</p><button class="btn" type="button" data-hero style="width:100%;justify-content:center">Change the header</button>
          ${set('Screen', 'phone', [['', 'Computer'], ['1', 'Phone']], E.phone ? '1' : '')}<div id="em-checks"></div>`);
        return checks();
      }
      const s = ' ' + (b.st || '') + ' ', has = l => l.find(x => s.indexOf(' ' + x + ' ') >= 0) || '';
      const form = {
        text: () => html`<p class="sub">Type straight into the email.</p>${set('Place', 'al', [['', 'Left'], ['center', 'Centre']], has(['center']))}${set('Size', 'sz', [['', 'Normal'], ['big', 'Large']], has(['big']))}`,
        head: () => html`<p class="sub">Type straight into the email.</p>${set('Place', 'al', [['', 'Left'], ['center', 'Centre']], has(['center']))}`,
        lines: () => html`<p class="sub">Type straight into the email. Press Enter for a new line.</p>${set('Show as', 'kind', [['list', 'Bullets'], ['steps', 'Steps'], ['box', 'Box'], ['text', 'Text']], b.t)}`,
        button: () => html`${inp('Words on the button', 'b-l', b.label, 'Register now')}${inp('Link to open', 'b-u', b.url, 'https://')}<p class="sub">Pick the detail “Link” to open each member’s own page.</p>${set('Colour', 'col', [['', 'Auto'], ['gold', 'Gold'], ['green', 'Green'], ['red', 'Red'], ['outline', 'Line']], has(['gold', 'green', 'red', 'outline']))}${set('Place', 'pl', [['', 'Left'], ['center', 'Centre'], ['wide', 'Full width']], has(['center', 'wide']))}`,
        image: () => html`${pic('i-u', b.url)}${set('Size', 'isz', [['', 'Full'], ['half', 'Medium'], ['small', 'Small']], has(['half', 'small']))}${inp('Link to open on click', 'i-l', b.link, 'Optional')}`,
        facts: () => rows(b, 'Label', 'Value', 'Add a row'),
        cards: () => html`${rows(b, 'What it is', 'Number', 'Add a number')}<p class="sub">Two or three look best side by side.</p>`,
        event: () => html`<div class="em-f"><label class="f" for="em-pick">Pick the date</label><input class="input" type="date" id="em-pick"></div>${inp('Date', 'v-0', b.v[0], '28 June')}${inp('Name of the event', 'v-1', b.v[1])}${inp('Time', 'v-2', b.v[2], '3:00 PM')}${inp('Place', 'v-3', b.v[3])}`,
        photo: () => html`${pic('v-0', b.v[0])}${inp('Title', 'v-1', b.v[1])}${inp('Text', 'v-2', b.v[2], '', true)}`,
        person: () => html`${pic('v-0', b.v[0])}${inp('Name', 'v-1', b.v[1])}${inp('Role', 'v-2', b.v[2])}${inp('A few words', 'v-3', b.v[3], 'Optional', true)}`,
        strip: () => html`${inp('Words', 'v-1', b.v[1])}${set('Colour', 'sc', [['Green', 'Green'], ['Gold', 'Gold'], ['Red', 'Red'], ['Mint', 'Light']], b.v[0])}`,
        quote: () => html`${inp('Quote', 'v-0', b.v[0], '', true)}${inp('Who said it', 'v-1', b.v[1])}`,
        html: () => html`<textarea class="input code" data-in="x-s" id="x-s" style="min-height:180px" aria-label="Code">${b.s}</textarea>`
      };
      form.list = form.steps = form.box = form.lines;
      put(p, html`<h3>${BNAME[b.t]}</h3>${form[b.t] ? form[b.t]() : ''}<div class="em-f em-when"><label class="f" for="em-c">Show this part</label><select class="input" id="em-c"><option value="">Always</option>${details.concat(b.c && details.indexOf(b.c) < 0 ? [b.c] : []).map(d => html`<option value="${d}" ${b.c === d ? raw('selected') : ''}>Only when “${d}” is filled</option>`)}</select></div>`);
      lock(p);
    }
    const lock = p => { if (!canEdit) $$('input,select,textarea,button', p).forEach(x => { x.disabled = true; }); };
    function setIn(id, v) {
      const b = E.B[E.sel];
      if (id === 'h-words') t.hero = v || 'Your title'; else if (id === 'h-tag') t.tag = v; else if (id === 'h-pic') t.hero = v.trim() || 'Your title';
      else if (!b) return;
      else if (id === 'b-l') b.label = v; else if (id === 'b-u') b.url = v.trim(); else if (id === 'i-u') b.url = v.trim(); else if (id === 'i-l') b.link = v.trim(); else if (id === 'x-s') b.s = v;
      else { const n = +id.slice(2); while (b.v.length <= n) b.v.push(''); b.v[n] = v; }
      redraw();
    }

    /* ---- is it ready to send? */
    function problems() {
      const d = draft(), all = [d.subject, d.body.replace(/\[\[(?:if|\/if|style|space|card|image|event|photo|person|strip|quote|button)\b/g, '[[').replace(/\[\[|\]\]/g, ' '), d.tag].join(' '), P = [];
      if (!String(d.subject || '').trim()) P.push(['bad', 'Write a subject.']); else if (d.subject.length > 78) P.push(['warn', 'The subject is long. A phone shows about 40 letters.']);
      E.B.forEach((b, i) => {
        if (b.t === 'button' && !/^(https?:\/\/[^\s/]+\.[^\s]|\{|mailto:)/.test(b.url || '')) P.push(['bad', 'The button “' + b.label + '” has no link yet.', i]);
        if (b.t === 'image' && !b.url) P.push(['warn', 'A picture block has no picture. It will not be sent.', i]);
        if ((b.t === 'photo' || b.t === 'person') && !b.v[0]) P.push(['warn', 'Choose a picture for “' + b.v[1] + '”.', i]);
      });
      Array.from(new Set((all.match(/\[[a-z][^[\]|\n]{2,40}\](?!\()/gi) || []))).slice(0, 4).forEach(x => P.push(['bad', 'Replace ' + x + ' with the real words.']));
      if (!t.system) {
        const known = {}; L.kit.forAll.forEach(x => { known[x.toLowerCase()] = 1; });
        Array.from(new Set((d.body.replace(/\[\[if [\s\S]*?\[\[\/if\]\]/g, '') + d.subject).match(DETAIL) || [])).forEach(x => { if (!known[x.slice(1, -1).toLowerCase()]) P.push(['warn', x + ' is not known for a group email. People without it are skipped.']); });
      }
      return P;
    }
    function checks() {
      const c = $('#em-checks'); if (!c) return; const P = problems();
      put(c, html`<b>Before you send</b>${P.length ? P.map(p => html`<button type="button" class="em-chk ${p[0]}" data-go="${p[2] === undefined ? '' : p[2]}">${p[1]}</button>`) : html`<div class="em-chk good">Everything looks ready.</div>`}`);
    }

    /* ---- small menus */
    function pop(el, cls) {
      $$('.em-menu').forEach(x => x.remove());
      const d = document.createElement('div'); d.className = 'em-menu ' + (cls || ''); document.body.appendChild(d);
      const off = ev => { if (!d.contains(ev.target)) close(); }, esc2 = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } },
        close = () => { d.remove(); removeEventListener('pointerdown', off, true); removeEventListener('keydown', esc2, true); };
      addEventListener('keydown', esc2, true);
      setTimeout(() => addEventListener('pointerdown', off, true), 0);
      const place = () => { const r = el.getBoundingClientRect(), top = r.bottom + 6; d.style.left = Math.max(8, Math.min(r.left, innerWidth - d.offsetWidth - 8)) + 'px'; d.style.top = (top + d.offsetHeight > innerHeight - 8 ? Math.max(8, r.top - d.offsetHeight - 6) : top) + 'px'; };
      return { d, close, place };
    }
    function menuAt(el, list, pick) {
      const x = pop(el); put(x.d, html`${list.map(i => html`<button type="button" data-v="${i[0]}"><b>${i[1]}</b>${i[2] ? html`<small>${i[2]}</small>` : ''}</button>`)}`); x.place();
      x.d.onmousedown = ev => ev.preventDefault();
      x.d.onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { x.close(); pick(b.dataset.v); } };
    }
    const detailList = () => details.map(k => [k, k, sample[k] ? 'Example: ' + String(sample[k]).slice(0, 34) : '']);
    function sheet(w) { const e = $('.em', m); if (e) { e.classList.toggle('show-add', w === 'add'); e.classList.toggle('show-props', w === 'props'); } }
    function command(btn, cmd) {
      const ed = edEl(); if (!ed) return;
      const s = getSelection(); let r = s.rangeCount && ed.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
      const again = () => { ed.focus(); s.removeAllRanges(); if (!r) { r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); } s.addRange(r); };
      const done = () => ed.dispatchEvent(new Event('input'));
      const gap = () => { const q = document.createRange(), w = s.getRangeAt(0); q.setStart(ed, 0); q.setEnd(w.startContainer, w.startOffset); return /[\p{L}\p{N}\p{M}.,!?:;)]$/u.test(q.toString().replace(/\u200b/g, '')) ? ' ' : ''; };   // a word and the new part never stick together
      if (cmd === 'bold') { again(); document.execCommand('bold'); return done(); }
      if (cmd === 'detail') return menuAt(btn, detailList(), k => { again(); document.execCommand('insertHTML', false, gap() + chip(k) + '\u200b'); done(); });
      const words = r ? r.toString() : '', x = pop(btn, 'em-lk');
      put(x.d, html`<input class="input" placeholder="https://" aria-label="Link"><button type="button" class="btn pri sm">Add link</button>`); x.place();
      const f = x.d.querySelector('input'); f.focus();
      const go = () => { let u = f.value.trim().replace(/[")\s]/g, ''); if (!u) return; if (!/^(https?:|\{|mailto:)/.test(u)) u = 'https://' + u; x.close(); again(); document.execCommand('insertHTML', false, (words ? '' : gap()) + '<a data-u="' + esc(u) + '">' + esc(words || 'this link') + '</a>\u200b'); done(); };
      x.d.querySelector('button').onclick = go; f.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); go(); } if (ev.key === 'Escape') x.close(); ev.stopPropagation(); };
    }

    /* ---- a picture from this computer: made smaller first, so emails open fast */
    async function upload(file) {
      if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPG, GIF or WebP picture.');
      let data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('The picture could not be read.')); r.readAsDataURL(file); });
      if (file.type !== 'image/gif') {
        const im = new Image(), src = data; await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('This file is not a picture.')); im.src = src; });
        const k = Math.min(1, 1200 / im.width), c = document.createElement('canvas'), g = c.getContext('2d'), png = file.type === 'image/png' && file.size < 400000;
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(im, 0, 0, c.width, c.height); data = c.toDataURL(png ? 'image/png' : 'image/jpeg', .86);
      }
      if (data.length > 4200000) throw new Error('This picture is too big. Use one under 3 MB.');
      if (DEMO) { const k = 'demo-' + Date.now(); (window.__PIC = window.__PIC || {})[k] = data; return base() + k + '.jpeg'; }
      return (await api('imgUpload', { name: file.name, data: data })).url;
    }

    /* ---- save, preview, more */
    async function save(force) {
      if (E.sel !== null) select(null); else commit();
      const d = draft(), b = $('#em-save'); d.force = force === true; b.disabled = true; b.classList.add('busy');
      try {
        const r = await api('tplSave', d);
        if (r.needConfirm) { if (await confirmBox('Details removed', r.msg, 'Save anyway', true)) return await save(true); return; }
        const first = t.isNew; t.isNew = false; E.saved = JSON.stringify(Object.assign({}, d, { isNew: false, force: undefined })); dropDraft(t.key); toast(r.msg || 'Saved.', 'good'); state();
        if (first) history.replaceState(null, '', '#/templates/' + t.key);
        try { L = await api('tplList'); } catch (e) {}
      } catch (e) { toast(e.message, 'bad'); } finally { b.disabled = false; b.classList.remove('busy'); }
    }
    function preview() {
      if (E.sel !== null && !code) select(null);
      const r = K.render(draft(), sample), doc = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><base href="' + esc(location.href.split('#')[0]) + '"><body style="margin:0">' + local(r.html);
      const el = modal('Preview', 'With sample details', html`<div class="em-pv"><div><b>Computer</b><iframe sandbox="" title="On a computer"></iframe></div><div class="ph"><b>Phone</b><iframe sandbox="" title="On a phone"></iframe></div></div>`, html`<span class="small muted" style="margin-right:auto">Subject: ${r.subject}</span><button class="btn pri" data-no>Close</button>`, true);
      $$('iframe', el).forEach(f => { f.srcdoc = doc; }); el.querySelector('[data-no]').onclick = closeLayer;
    }
    function useVersion(r) {
      ['subject', 'hero', 'tag', 'colour', 'body'].forEach(k => { t[k] = r[k]; }); $('#em-subject').value = t.subject;
      if (code) $('#em-code').value = t.body; else { E.B = parse(r.body); E.sel = null; E.hk = ''; paint(); }
      commit();
    }
    const ACT = {
      dup: () => start(m, READY[0], draft()),
      send: () => { if (look() !== E.saved) return toast('Save your changes first.', 'bad'); location.hash = '#/send-email/' + t.key; },
      write: () => { if (look() !== E.saved) return toast('Save your changes first.', 'bad'); location.hash = '#/mailroom/write/' + t.key; },
      txt: () => {
        const x = modal('Email as text', 'Copy it, or change it here', html`<textarea class="input code" id="em-txt" style="min-height:360px" aria-label="Email as text">${draft().body}</textarea>`, html`<button class="btn" data-no>Cancel</button>${canEdit ? html`<button class="btn pri" data-ok>Use this text</button>` : ''}`, true), ok = x.querySelector('[data-ok]');
        x.querySelector('[data-no]').onclick = closeLayer; if (ok) ok.onclick = () => { const s = $('#em-txt').value; closeLayer(); useVersion({ subject: t.subject, hero: t.hero, tag: t.tag, colour: t.colour, body: s }); };
      },
      ren: async () => { const n = await askText('Rename this email', 'Only your team sees this name', '', 'Rename', title(t)); if (n) { t.name = n; put($('#em-title'), title(t)); state(); toast('Press Save to keep the new name.'); } },
      reset: async () => { if (await confirmBox('Back to the original', 'Put “' + title(t) + '” back to its first words and design? Your own version stays under Earlier versions.', 'Put back')) { try { await run(null, 'tplReset', t.key); dropDraft(t.key); open(m, t.key); } catch (e) {} } },
      del: async () => { if (await confirmBox('Delete this email', 'Delete “' + title(t) + '”? Emails already sent are not affected.', 'Delete', true)) { try { await run(null, 'tplDelete', t.key); dropDraft(t.key); location.hash = '#/templates'; } catch (e) {} } },
      ver: async () => {
        let list; try { list = await api('tplVersions', t.key); } catch (e) { return toast(e.message, 'bad'); }
        const x = modal('Earlier versions', 'Open one to look at it. Nothing changes until you press Save.', list.length ? html`${list.map((r, n) => html`<div class="list-i"><div class="t"><b>${r.at}</b><small>Replaced by ${r.by}. ${r.subject}</small></div><button class="btn sm" data-n="${n}">Open</button></div>`)}` : html`<div class="empty">No earlier version yet. From now on, every save keeps the one before it.</div>`, html`<button class="btn" data-no>Close</button>`);
        x.querySelector('[data-no]').onclick = closeLayer;
        x.addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (!b) return; const r = list[+b.dataset.n]; closeLayer(); useVersion(r); toast('This is the version from ' + r.at + '. Press Save to use it.'); });
      }
    };
    function more(btn) {
      menuAt(btn, [].concat(canEdit ? [['dup', 'Make a copy', 'As a new email']] : [], !t.isNew && !t.system && can('emails', 'send') ? [['send', 'Send to members', 'Choose who gets it']] : [], !t.isNew && !t.system && can('mailroom', 'view') ? [['write', 'Write to one person', 'Opens in the Mail Room, from any account']] : [], t.isNew ? [] : [['ver', 'Earlier versions', 'Bring an old one back']], [['txt', 'See as text', 'To copy the whole email']],
        canEdit && t.system ? [['reset', 'Back to the original', 'Words and design']] : [], canEdit && !t.system ? [['ren', 'Rename', '']] : [], canEdit && !t.system && !t.isNew ? [['del', 'Delete this email', '']] : []), v => ACT[v]());
    }

    /* ---- clicks, typing, keys */
    const justDragged = () => Date.now() - E.dragged < 350;
    m.onpointerdown = e => {
      if (!canEdit) return;
      const n = e.target.closest('[data-new]'), p = e.target.closest('[data-part]'), h = e.target.closest('[data-drag]');
      if (h) { e.preventDefault(); const i = +h.closest('.em-b').dataset.i; drag(e, null, BNAME[E.B[i].t], i); }
      else if ((n || p) && e.pointerType !== 'touch') { e.preventDefault(); if (n) drag(e, () => [fresh(n.dataset.new)], BNAME[n.dataset.new]); else { const q = PARTS[+p.dataset.part]; drag(e, () => parse(q[2]), q[0]); } }
    };
    m.onmousedown = e => { if (e.target.closest('.em-tools')) e.preventDefault(); };          // the words stay selected
    const PLAIN = { 'em-prev': preview, 'em-save': () => save(), 'em-undo': () => back(E.undo, E.redo), 'em-redo': () => back(E.redo, E.undo), 'em-more': b => more(b),
      'em-test': b => { if (E.sel !== null && !code) select(null); run(b, 'tplTest', draft()).catch(() => {}); },
      'em-dadd': () => sheet($('.em', m).classList.contains('show-add') ? '' : 'add'), 'em-dset': () => sheet($('.em', m).classList.contains('show-props') ? '' : 'props') };
    function onBlock(e, bl, q) {
      const i = +bl.dataset.i; let x;
      if (justDragged()) return;
      if (!q('.em-tools')) { if (E.sel !== i) select(i, e.clientX, e.clientY); return; }
      if (q('[data-up]')) return move(i, i - 1);
      if (q('[data-down]')) return move(i, i + 2);
      if (q('[data-del]')) return remove(i);
      if (q('[data-dup]')) return insert(i + 1, [copyOf(E.B[i])]);
      if ((x = q('[data-cmd]'))) return command(x, x.dataset.cmd);
      if (E.sel !== i) select(i);
      if (q('[data-opt]')) sheet('props');
    }
    const swap = (b, all, v) => { b.st = String(b.st || '').split(' ').filter(y => y && all.indexOf(y) < 0).concat(v || []).join(' '); if (!b.st && b.t !== 'button' && b.t !== 'image') delete b.st; };
    function onSeg(n, v) {
      const b = E.B[E.sel];
      if (n === 'phone') E.phone = !!v;
      else if (n === 'hk') {
        E.hk = v;
        if (v === 'none') t.hero = '-'; else if (v === 'words' && (/^(https?|data):/.test(t.hero) || t.hero === '-')) t.hero = 'Your title';
        else if (v === 'ready' && (!K.banner(t) || t.hero.indexOf(base()) !== 0)) { const d = t.system && K.heroOf(t.key); if (d) { t.hero = d[0]; t.colour = d[2]; } if (!K.banner(t)) t.hero = base() + 'event.jpeg'; }
      } else if (n === 'colour') t.colour = v; else if (n === 'sc') b.v[0] = v; else if (n === 'kind') { b.t = v; delete b.st; }
      else swap(b, { al: ['center'], sz: ['big'], col: ['gold', 'green', 'red', 'outline'], pl: ['center', 'wide'], isz: ['half', 'small', 'full'] }[n], v);
      commit(); if (E.sel === 'hero' || n === 'phone') paint(); else { blocks(); props(); }
    }
    m.onclick = e => {
      const q = s => e.target.closest(s), b = E.B[E.sel]; let x;
      if ((x = q('button[id]')) && PLAIN[x.id]) return PLAIN[x.id](x);
      if ((x = q('[data-tab]'))) { $$('[data-tab]', m).forEach(y => y.classList.toggle('on', y === x)); $$('[data-pane]', m).forEach(y => y.classList.toggle('hide', y.dataset.pane !== x.dataset.tab)); return; }
      if (q('[data-restore]')) { put($('#em-note'), ''); t.name = E.old.name || t.name; return useVersion(E.old); }
      if (q('[data-forget]')) { dropDraft(t.key); put($('#em-note'), ''); return; }
      if ((x = q('[data-new]'))) { if (!justDragged()) insert(spot(), [fresh(x.dataset.new)]); return; }
      if ((x = q('[data-part]'))) { if (!justDragged()) insert(spot(), parse(PARTS[+x.dataset.part][2])); return; }
      if (q('[data-hero]') || q('.em-hero')) { if (E.sel !== 'hero') select('hero'); if (innerWidth <= 1100) sheet('props'); return; }
      if ((x = q('[data-go]'))) { if (x.dataset.go === '') return; select(+x.dataset.go); if (innerWidth <= 1100) sheet('props'); const el = $('#em-blocks .em-b.on'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      if ((x = q('[data-det]'))) {
        const el = document.getElementById(x.dataset.det);
        return menuAt(x, detailList(), k => { const a = el.selectionStart === null ? el.value.length : el.selectionStart, z = el.selectionEnd === null ? a : el.selectionEnd; el.value = el.value.slice(0, a) + '{' + k + '}' + el.value.slice(z); el.focus(); el.setSelectionRange(a + k.length + 2, a + k.length + 2); el.dispatchEvent(new Event('input', { bubbles: true })); });
      }
      if ((x = q('.em-b'))) return onBlock(e, x, q);
      if ((x = q('[data-seg] [data-v]'))) return onSeg(x.closest('[data-seg]').dataset.seg, x.dataset.v);
      if ((x = q('[data-ban]'))) {
        const u = base() + x.dataset.ban + '.jpeg', d = t.system && K.heroOf(t.key); t.hero = u;
        if (d && K.banner({ key: t.key, hero: d[0], colour: d[2] }) === u) { t.hero = d[0]; t.colour = d[2]; }
        commit(); paint(true); $$('[data-ban]', m).forEach(y => y.classList.toggle('on', y === x)); return;
      }
      if ((x = q('[data-rdel]'))) { b.rows.splice(+x.dataset.rdel, 1); if (!b.rows.length) return remove(E.sel); commit(); blocks(); return props(); }
      if (q('[data-radd]')) { b.rows.push(['', '', 0]); props(); const r = $$('#em-props .em-r'); return r[r.length - 1].querySelector('input').focus(); }
      if ((x = q('[data-nopic]'))) { setIn(x.dataset.nopic, ''); return props(); }
      if (q('.em-stage') && !q('.em-inbox') && E.sel !== null) select(null);
    };
    m.oninput = e => {
      const x = e.target;
      if (x.id === 'em-subject') { t.subject = x.value; lateState(); } else if (x.id === 'em-code') { t.body = x.value; lateState(); }
      else if (x.dataset.in) setIn(x.dataset.in, x.value);
      else if (x.dataset.row !== undefined) { E.B[E.sel].rows[+x.dataset.row][+x.dataset.c] = x.value; redraw(); }
    };
    m.onchange = async e => {
      const x = e.target, b = E.B[E.sel];
      if (x.id === 'em-c') { if (x.value) b.c = x.value; else delete b.c; delete b.near; if (E.B[E.sel + 1]) delete E.B[E.sel + 1].near; commit(); blocks(); }
      if (x.id === 'em-pick' && x.value) { const p = x.value.split('-'), mon = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; b.v[0] = +p[2] + ' ' + mon[+p[1] - 1]; $('#v-0').value = b.v[0]; redraw(); }
      if (x.dataset.file && x.files[0]) {
        const id = x.dataset.file, at = E.sel, lab = x.closest('label'), target = at === 'hero' ? null : b; lab.classList.add('busy');
        try { const u = await upload(x.files[0]); if (E.sel === at && (at === 'hero' || E.B[at] === target)) { setIn(id, u); props(); } else if (target) { if (id === 'i-u') target.url = u; else target.v[0] = u; commit(); blocks(); } } catch (err) { toast(err.message, 'bad'); }
        lab.classList.remove('busy');
      }
    };
    /** On the whole page: after a button, a move or Undo the keyboard is no longer inside the email, and Ctrl Z and Ctrl S must still work. */
    const keys = e => {
      if (!m.isConnected || !$('.em', m)) return document.removeEventListener('keydown', keys);
      if ($('.modal,.drawer') || (e.target !== document.body && !m.contains(e.target))) return;
      const z = e.ctrlKey || e.metaKey ? e.key.toLowerCase() : '';
      if (z === 's') { e.preventDefault(); if (canEdit) save(); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (z === 'z' || z === 'y') { e.preventDefault(); return e.shiftKey || z === 'y' ? back(E.redo, E.undo) : back(E.undo, E.redo); }
      if (e.key === 'Enter' && e.target.classList.contains('em-hero')) return select('hero');
      const b = e.target.classList.contains('em-b') ? e.target : null; if (!b || !canEdit) return;
      const i = +b.dataset.i;
      if (e.key === 'Enter') { e.preventDefault(); select(i); } else if (e.key === 'Delete') remove(i);
      else if (e.altKey && e.key === 'ArrowUp' && i) { e.preventDefault(); move(i, i - 1); } else if (e.altKey && e.key === 'ArrowDown' && i < E.B.length - 1) { e.preventDefault(); move(i, i + 2); }
    };
    document.addEventListener('keydown', keys);

    /* ---- begin */
    if (!code) paint();
    try {
      const o = JSON.parse(localStorage.getItem(dk(t.key)) || 'null');
      if (o && canEdit && !t.isNew && JSON.stringify(Object.assign({}, o.d, { isNew: false })) !== E.saved) {
        E.old = o.d;
        put($('#em-note'), html`<div class="note em-old"><span>You changed this email on ${new Date(o.at).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true })} but did not save it.</span><button class="btn sm pri" data-restore>Continue with it</button><button class="btn sm" data-forget>Throw it away</button></div>`);
      }
    } catch (e) {}
    if (E.old) { put($('#em-state'), t.system ? 'Automatic email, saved' : 'Saved'); $('#em-undo').disabled = $('#em-redo').disabled = true; checks(); } else state();
  }
})();
