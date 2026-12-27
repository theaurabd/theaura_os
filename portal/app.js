/* Aura OS Portal — single-page app. No third-party JavaScript: every value from the server is escaped before it is shown. */
(function () {
  'use strict';
  const CFG = window.AURA_PORTAL || {};
  if (!window.AURA_PORTAL) { let n = 0; try { n = +sessionStorage.getItem('aura_rc') || 0; sessionStorage.setItem('aura_rc', n + 1); } catch (e) { n = 9; } if (n < 3) setTimeout(() => location.reload(), 1200); return; }      // config.js did not arrive
  const DEMO = !!CFG.DEMO;
  const S = { token: '', boot: null, members: null, membersAt: 0, acts: null, route: '', view: null, dashF: { period: '3m' } };

  /* ================================================================ utils */
  class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
  const raw = s => new Safe(String(s));
  const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function html(str, ...vals) {
    let o = '';
    str.forEach((s, i) => {
      o += s;
      if (i < vals.length) { const v = vals[i]; o += v instanceof Safe ? v.s : Array.isArray(v) ? v.map(x => x instanceof Safe ? x.s : esc(x)).join('') : esc(v); }
    });
    return new Safe(o);
  }
  const $ = (q, r) => (r || document).querySelector(q);
  const $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const put = (el, h) => { if (!el) return null; el.innerHTML = h instanceof Safe ? h.s : esc(h); return el; };
  const num = (v, d) => { const n = Number(v); if (v === '' || v === null || v === undefined || isNaN(n)) return '—'; return n.toLocaleString('en-US', { maximumFractionDigits: d === undefined ? 1 : d }); };
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const nice = d => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/); return m ? (+m[3]) + ' ' + MO[+m[2] - 1] + ' ' + m[1] + (m[4] || '') : String(d || ''); };
  const monLab = k => { const m = String(k).match(/^(\d{4})-(\d{2})/); return m ? MO[+m[2] - 1] : k; };
  const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
  const today = () => { const d = new Date(Date.now() + 6 * 3600000); return d.toISOString().slice(0, 10); };
  const can = (mod, act) => { const b = S.boot; if (!b) return false; if (b.me.owner) return true; const p = b.me.perms[mod]; return !!(p && p.indexOf(act) >= 0); };
  const copy = async (t, what) => { try { await navigator.clipboard.writeText(t); toast((what || 'Text') + ' copied.', 'good'); } catch (e) { prompt('Copy this:', t); } };
  function csv(name, cols, rows) {
    const q = v => { let s = String(v === null || v === undefined ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const blob = new Blob(['﻿' + [cols.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '-' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  /** Copy rows as tab-separated text: pastes straight into Google Sheets, Excel, WhatsApp or email. */
  const tsv = (cols, rows) => [cols.join('\t')].concat(rows.map(r => r.map(v => String(v === null || v === undefined ? '' : v).replace(/[\t\n\r]+/g, ' ')).join('\t'))).join('\n');
  /** Taka in words, the Bangladesh way (lakh, crore). */
  function takaWords(n) {
    n = Math.round(Number(n) * 100) / 100; if (!isFinite(n)) return '';
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const t = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const two = x => x < 20 ? a[x] : t[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '');
    const three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
    const words = x => { if (!x) return 'Zero'; const parts = []; const cr = Math.floor(x / 1e7); x %= 1e7; const lk = Math.floor(x / 1e5); x %= 1e5; const th = Math.floor(x / 1000); x %= 1000;
      if (cr) parts.push(words(cr) + ' Crore'); if (lk) parts.push(two(lk) + ' Lakh'); if (th) parts.push(two(th) + ' Thousand'); if (x) parts.push(three(x)); return parts.join(' '); };
    const tk = Math.floor(Math.abs(n)), ps = Math.round((Math.abs(n) - tk) * 100);
    return (n < 0 ? 'Minus ' : '') + 'Taka ' + words(tk) + (ps ? ' and ' + two(ps) + ' Paisa' : '') + ' Only';
  }
  const tk = v => (v === '' || v === null || v === undefined || isNaN(Number(v))) ? '—' : (Number(v) < 0 ? '-' : '') + '৳' + Math.abs(Number(v)).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  /** Print-ready page with the Aura header; the browser's print dialog saves it as a PDF. */
  function printDoc(title, body, o) {
    o = o || {};
    let root = document.getElementById('print-root');
    if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
    const me = (S.boot && S.boot.me) || {};
    put(root, html`<div class="pdoc ${o.wide ? 'wide' : ''}"><header class="ph"><img src="logo-wide.png" alt="The Aura"><div class="pt"><h1>${title}</h1>${o.sub ? html`<p>${o.sub}</p>` : ''}</div></header>
      <div class="pbody">${body}</div>
      ${o.signs ? html`<div class="psign">${o.signs.map(x => html`<div><span></span><b>${x[0]}</b>${x[1] ? html`<small>${x[1]}</small>` : ''}</div>`)}</div>` : ''}
      <footer class="pf"><span>The Aura · Protecting Today, Sustaining Tomorrow</span><span>${o.ref ? o.ref + ' · ' : ''}Printed ${new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}${me.name ? ' by ' + me.name : ''}</span></footer></div>`);
    if (printDoc.undo) printDoc.undo();
    const old = document.title; document.title = String(o.file || ('The Aura - ' + title)).replace(/[\\/:*?"<>|#]+/g, ' ').slice(0, 120);
    document.body.classList.add('printing');
    let timer = 0;
    const done = () => { clearTimeout(timer); document.body.classList.remove('printing'); document.title = old; window.removeEventListener('afterprint', done); document.removeEventListener('click', done); printDoc.undo = null; };
    printDoc.undo = done;
    window.addEventListener('afterprint', done);
    setTimeout(() => { try { window.print(); } catch (e) {} }, 80);
    timer = setTimeout(() => document.addEventListener('click', done), 1200);
  }
  const ptable = (cols, rows, numCols) => html`<table class="ptable"><thead><tr>${cols.map(c => html`<th class="${(numCols || []).indexOf(c) >= 0 ? 'num' : ''}">${c}</th>`)}</tr></thead><tbody>${rows.map(r => html`<tr>${r.map((v, i) => html`<td class="${(numCols || []).indexOf(cols[i]) >= 0 ? 'num' : ''}">${v instanceof Safe ? v : String(v === null || v === undefined ? '' : v)}</td>`)}</tr>`)}</tbody></table>`;
  function printTable(title, cols, rows, o) { o = o || {}; if (o.wide === undefined) o.wide = cols.length > 8; printDoc(title, html`${o.intro || ''}${ptable(cols, rows, o.numCols)}<p class="pnote">${rows.length} rows${o.filters ? ' · ' + o.filters : ''}</p>`, o); }
  /** Small pop-up menu next to a button. */
  function popMenu(btn, items) {
    $$('.pop').forEach(x => x.remove());
    const m = document.createElement('div'); m.className = 'pop'; m.setAttribute('role', 'menu');
    put(m, html`${items.map((it, i) => it ? html`<button role="menuitem" data-pi="${i}">${it.icon ? ic(it.icon) : ''}${it.label}${it.sub ? html`<small>${it.sub}</small>` : ''}</button>` : raw('<hr>'))}`);
    document.body.appendChild(m);
    const r = btn.getBoundingClientRect(); m.style.top = (r.bottom + window.scrollY + 6) + 'px'; m.style.left = Math.max(8, Math.min(r.left + window.scrollX, window.innerWidth - m.offsetWidth - 12)) + 'px';
    m.onclick = e => { const b = e.target.closest('[data-pi]'); if (!b) return; m.remove(); items[+b.dataset.pi].run(); };
    setTimeout(() => document.addEventListener('click', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', off); } }), 0);
  }
  const waLink = p => { const d = String(p || '').replace(/\D/g, '').replace(/^880/, '').replace(/^0/, ''); return d.length === 10 ? 'https://wa.me/880' + d : ''; };

  /* ================================================================ icons */
  const IC = {
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16" cy="14" r="1.5"/>',
    receipt: '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 1V2l-1 1-3-2-3 2-3-2-3 2-3-2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    task: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M8 13l2.5 2.5L16 10"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M15 11.5c3.3 0 6 1.3 6 3s-2.7 3-6 3-6-1.3-6-3"/>',
    flag: '<path d="M4 22V3M4 3h13l-2 4 2 4H4"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 2 6 5.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    check: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1"/>',
    cert: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="14" r="3"/>',
    hand: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    up: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    drop: '<path d="M12 2.7s7 7.3 7 12.3a7 7 0 0 1-14 0c0-5 7-12.3 7-12.3z"/>',
    siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 21h14v-3H5zM12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4"/>',
    chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    server: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    cols: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
    sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'
  };
  const ic = n => raw('<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || IC.grid) + '</svg>');

  /* ================================================================ api */
  /* Google needs 2 to 4 seconds to answer any request, however small. So: answers are kept for this tab and shown at once while a
     newer copy is fetched behind the page, requests made together travel as one, and likely next pages are fetched ahead. */
  const READS = { dashboard: 'os', membersList: 'os', memberGet: 'os', tabList: 'os', leaderboard: 'os', impact: 'os', alerts: 'os', health: 'os', wings: 'os', certTypes: 'os', inbox: 'os',
    tplList: 'mail', tplLoad: 'mail', mailInfo: 'mail', accList: 'acc', audit: 'acc', settingsGet: 'set', sysStatus: 'set', controlGet: 'set', planList: 'mail',
    finBoot: 'fin', finSummary: 'fin', finLedger: 'fin', finDonations: 'fin', finProject: 'fin', finRequests: 'fin', finAccounts: 'fin', finReport: 'fin', finMini: 'fin', finSettingsGet: 'fin', feeBoard: 'fin', evGet: 'os', hoList: 'os',
    tkMe: 'tk', tkLeader: 'tk', tkDash: 'tk', tkMini: 'tk', tkStruct: 'tk', tkSys: 'tk', coBoot: 'co', coMini: 'co', coView: 'co', shList: 'co', gtBoot: 'gt', gtLists: 'gt' };
  // Always fetched, but they change nothing
  const LOOKS = /^(tabRow|attLoad|attQr|bloodSearch|finVoucher|tplPreview|tplTest|tkHistory|mailPreview|certCheck|certLoad|mergePreview|shRead|shTabs|connGet|connTest|ping|ver|boot|login|logout|batch|memberLink|attFind|gtLive|gtFind|gtCheck)$/, LOOKS2 = {};
  const FRESH = 20000, KEEP = 30 * 60000, kept = new Map(), flying = new Map();
  const keyOf = (fn, args) => fn + JSON.stringify(args);
  /** Pages of version 3 name their own reads here: they are kept and shared like the others. looks = asked each time, changes nothing. */
  const addReads = (names, group, looks) => { names.forEach(n => { READS[n] = group; }); (looks || []).forEach(n => { LOOKS2[n] = 1; }); };
  const groupOf = fn => READS[fn] || (/^(proj|va)[A-Z]/.test(fn) ? 'pr' : /^(fin|fee|due|item)/.test(fn) ? 'fin' : /^tk/.test(fn) ? 'tk' : /^gt/.test(fn) ? 'gt' : /^(co|sh)[A-Z]/.test(fn) ? 'co' : /^(tpl|mail|plan|room)/.test(fn) ? 'mail' : /^(acc|user|role|signOut)/.test(fn) ? 'acc' : /^(setting|sys|conn|control)/.test(fn) ? 'set' : 'os');
  let used = new Set(), touched = false, noBatch = DEMO, noVer = DEMO, busyN = 0, lastAt = 0;

  async function post(fn, args, quick) {
    let res;
    try {
      res = await fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(quick ? { t: S.token, fn: fn, args: args, q: 1 } : { t: S.token, fn: fn, args: args }), redirect: 'follow', cache: 'no-store', credentials: 'omit' });
    } catch (e) { throw new Error('Could not reach the server. Check your internet connection.'); }
    let j;
    try { j = await res.json(); } catch (e) { throw new Error('The server sent an unexpected answer. Is the API URL in config.js right?'); }
    if (j.v && j.v !== S.ver) { S.ver = j.v; kept.forEach(x => { x.at = 0; }); }        // something changed since the kept answers
    return j;
  }
  function open_(j, fn) {
    if (j.ok) return j.data;
    if (j.code === 'AUTH' && fn !== 'login') signOut(j.error);
    const e = new Error(j.error || 'Something went wrong.'); e.code = j.code; throw e;
  }
  let queue = null;
  /** Reads asked for at the same moment go out as one request. */
  function net(fn, args, box) {
    if (DEMO) return window.AURA_DEMO(fn, args);
    if (noBatch || (!READS[fn] && fn !== 'boot')) return post(fn, args).then(j => open_(j, fn));
    return new Promise((ok, no) => {
      if (!queue) { queue = []; setTimeout(flush, 0); }
      queue.push({ fn: fn, args: args, ok: ok, no: no, box: box || {} });
    });
  }
  async function flush() {
    const q = queue; queue = null;
    const got = (x, j) => { const d = open_(j, x.fn); x.box.stale = !!(j.stale || (d && d.stale)); x.ok(d); }, each = x => post(x.fn, x.args, x.box.q).then(j => got(x, j)).catch(x.no);
    // Finance, Aura Tasks, the cohort and the gate are other sheets, each slow to open: one request each, side by side, so nobody waits for the sum of them
    const lanes = {}, parts = []; q.forEach(x => { const g = READS[x.fn], l = /^(fin|tk|co|gt)$/.test(g) ? g : 'os'; (lanes[l] = lanes[l] || []).push(x); });
    Object.keys(lanes).forEach(l => { for (let i = 0; i < lanes[l].length; i += 6) parts.push(lanes[l].slice(i, i + 6)); });
    for (const part of parts) {
      if (part.length === 1) { each(part[0]); continue; }
      post('batch', [part.map(x => x.box.q ? [x.fn, x.args, 1] : [x.fn, x.args])]).then(j => {
        if (!j.ok && /Unknown request/.test(j.error || '')) { noBatch = true; part.forEach(each); return; }
        const list = open_(j, 'batch');
        part.forEach((x, n) => { try { got(x, list[n]); } catch (e) { x.no(e); } });
      }).catch(e => part.forEach(x => x.no(e)));
    }
  }
  function live(n) { busyN = Math.max(0, busyN + n); paintLive(); }
  function paintLive() {
    const el = $('#live'); if (!el) return;
    const s = Math.round((Date.now() - lastAt) / 1000);
    el.classList.toggle('busy', busyN > 0);
    el.lastChild.textContent = busyN ? 'Updating' : s < 60 ? 'Up to date' : s < 3600 ? Math.round(s / 60) + ' min ago' : 'Refresh';
  }
  setInterval(() => paintLive(), 20000);
  function keep(key, data) { const s = JSON.stringify(data), old = kept.get(key); kept.set(key, { s: s, at: Date.now() }); lastAt = Date.now(); saveKept(); return !old || old.s !== s; }
  /** A page this tab does not have yet asks for the last answer the server kept: it comes at once, is marked as older, and the new one is fetched right after it.
      Once something was changed in this tab, only new answers are asked for. */
  let changedHere = false;
  function fetchRead(fn, args, quiet) {
    const key = keyOf(fn, args), box = { q: !changedHere && !kept.has(key) };
    if (flying.has(key)) return flying.get(key);
    if (!quiet) live(1);
    const p = net(fn, args, box).then(d => { const changed = keep(key, d); if (box.stale) kept.get(key).at = 0; return { data: d, changed: changed, stale: box.stale }; }).finally(() => { flying.delete(key); if (!quiet) live(-1); });
    flying.set(key, p); return p;
  }
  async function api(fn, ...args) {
    while (args.length && args[args.length - 1] === undefined) args.pop();
    if (!READS[fn]) {
      const d = await net(fn, args);
      if (!LOOKS.test(fn) && !LOOKS2[fn] && !(d && d.needConfirm)) wrote(fn);
      if (paid(fn, args) && !DEMO) feesSoon();
      if (d && d.mailWaits && !d.msg) setTimeout(() => toast('Not sent yet. It waits for a yes on Telegram: ' + d.mailWaits, 'good'), 60);
      return d;
    }
    const key = keyOf(fn, args), hit = kept.get(key); used.add(key);
    if (!hit) { const r = await fetchRead(fn, args); if (r.stale) fetchRead(fn, args).then(n => { if (n.changed) fresh_(key); }).catch(() => {}); return r.data; }
    if (Date.now() - hit.at > FRESH) fetchRead(fn, args).then(r => { if (r.changed) fresh_(key); }).catch(() => {});
    return JSON.parse(hit.s);
  }
  /** A payment was just verified: its fee goes to Finance behind the page. Without this the timer does it within 15 minutes. */
  const paid = (fn, a) => (fn === 'inboxDo' && a[2] === true && ['applications', 'ca', 'promotions'].indexOf(a[0]) >= 0) || (fn === 'tabSave' && a[2] && a[2].Payment === 'Verified');
  const feesSoon = debounceLate(() => { net('feeSync', []).then(r => { if (r && r.n) { wrote('feeSync'); toast(r.msg, 'good'); } }).catch(() => {}); }, 1200);
  function fresh_(key) { S.members = null; S.acts = null; S.finB = null; S.coB = null; if (used.has(key)) newer(); }
  /** After a change: its own area is fetched again, the rest is shown at once and checked behind the page. */
  function wrote(fn) {
    const g = groupOf(fn); changedHere = true;
    kept.forEach((x, k) => { if (READS[k.slice(0, k.indexOf('['))] === g) kept.delete(k); else x.at = 0; });
    if (g === 'os') { S.members = null; S.acts = null; } if (g === 'fin') S.finB = null; if (g === 'co') S.coB = null;
  }
  /** A newer copy arrived for the open page: redraw it, or ask first when the person is already working on it. */
  const newer = debounceLate(() => {
    if (!S.boot || !$('#content') || S.hold) return;
    if (!touched && !$('.drawer,.modal')) { route(true); return; }
    if ($('#newer')) return;
    const b = document.createElement('button'); b.id = 'newer'; b.className = 'newer'; b.type = 'button'; b.textContent = 'New data is ready. Show it';
    b.onclick = () => { b.remove(); route(true); }; document.body.appendChild(b);
  }, 80);
  function debounceLate(f, ms) { let t; return () => { clearTimeout(t); t = setTimeout(f, ms); }; }
  /** Fetches ahead without showing anything; errors do not matter here. */
  function ahead(list) { list.forEach(x => { const key = keyOf(x[0], x.slice(1)), h = kept.get(key); if (!h || Date.now() - h.at > 5 * 60000) fetchRead(x[0], x.slice(1)).catch(() => {}); }); }
  const NEXT = { dashboard: () => [['dashboard', S.dashF]], members: () => [['membersList']], attendance: () => [['tabList', 'activities']], activities: () => [['tabList', 'activities']], alerts: () => [['alerts']],
    wings: () => [['wings']], health: () => [['health']], templates: () => [['tplList']], 'send-email': () => [['mailInfo'], ['planList']], inbox: () => [['inbox']], control: () => [['controlGet'], ['planList']], access: () => [['accList']], settings: () => [['settingsGet']],
    fin: () => [['finBoot'], ['finSummary', { board: '' }]], fees: () => [['feeBoard']], 'fin-ledger': () => [['finBoot'], ['finLedger']], 'fin-requests': () => [['finBoot'], ['finRequests']], 'fin-donations': () => [['finBoot'], ['finDonations']], 'fin-accounts': () => [['finBoot'], ['finAccounts']],
    tasks: () => [['tkMe']], 'tasks-team': () => [['tkLeader']], 'tasks-org': () => [['tkDash']], 'tasks-structure': () => [['tkStruct']], 'tasks-system': () => [['tkSys']], 'fin-settings': () => [['finSettingsGet']], certificates: () => [['tabList', 'certificates'], ['certTypes']], cohort: () => [['coBoot']], sheets: () => [['shList']], gate: () => [['gtBoot']], 'gate-lists': () => [['gtLists']],
    mailroom: () => [['roomBoot']], social: () => [['soPage', '', 7]], money: () => [['moneyPage', '']], autopilot: () => [['auPage']], ahead: () => [['aheadGet']], setup: () => [['setupGet']], projects: () => [['projList']], brief: () => [['briefGet', '']], telegram: () => [['tgPage']], workers: () => [['workers']], meetings: () => [['meetList']], partners: () => [['partList']], watch: () => [['watchGet']] };
  function aheadOf(name) { const n = NEXT[name] || (TBL[name] ? () => [['tabList', TBL[name].res]] : null); if (n && !DEMO) ahead(n()); }

  /* Kept answers survive a page reload in this tab only: not after sign-out, another sign-in, closing the tab or 30 minutes. */
  const saveKept = debounceLate(() => {
    if (DEMO || !S.token || !S.boot) return;
    let room = 3500000; const out = [];
    Array.from(kept).sort((x, y) => y[1].at - x[1].at).forEach(x => { if (x[1].s.length < 900000 && x[1].s.length < room) { room -= x[1].s.length; out.push([x[0], x[1].s]); } });
    try { sessionStorage.setItem('aura_c', JSON.stringify({ t: S.token.slice(-24), at: Date.now(), boot: S.boot, list: out })); } catch (e) { try { sessionStorage.removeItem('aura_c'); } catch (x) {} }
  }, 1500);
  function loadKept(token) {
    try {
      const c = JSON.parse(sessionStorage.getItem('aura_c') || 'null');
      if (!c || c.t !== token.slice(-24) || Date.now() - c.at > KEEP) { sessionStorage.removeItem('aura_c'); return null; }
      c.list.forEach(x => kept.set(x[0], { s: x[1], at: 0 })); return c.boot;
    } catch (e) { return null; }
  }
  function forget() { kept.clear(); flying.clear(); used = new Set(); try { sessionStorage.removeItem('aura_c'); } catch (e) {} }

  /** Once a minute, while the portal is in view: did anyone change anything, here or in the sheets? */
  setInterval(async () => {
    if (noVer || !S.boot || !S.token || document.hidden) return;
    const old = S.ver;
    try {
      const j = await post('ver', []);
      if (!j.ok) { if (j.code === 'AUTH') signOut(j.error); else if (/Unknown request/.test(j.error || '')) noVer = true; return; }
      if (old && j.v !== old) used.forEach(k => { const i = k.indexOf('['), fn = k.slice(0, i); fetchRead(fn, JSON.parse(k.slice(i))).then(r => { if (r.changed && used.has(k)) newer(); }).catch(() => {}); });
    } catch (e) {}
  }, 60000);
  ['pointerdown', 'keydown'].forEach(n => document.addEventListener(n, e => { if (e.target.closest && e.target.closest('#content')) touched = true; }, true));
  async function run(btn, fn, ...args) {
    if (btn) { btn.disabled = true; btn.classList.add('busy'); }
    try { const r = await api(fn, ...args); if (r && r.msg && !r.needConfirm) toast(r.msg, 'good'); return r; }
    catch (e) { toast(e.message, 'bad'); throw e; }
    finally { if (btn) { btn.disabled = false; btn.classList.remove('busy'); } }
  }
  async function membersLite(force) {
    if (!can('members', 'view')) return [];
    if (!S.members || force || Date.now() - S.membersAt > 300000) {
      const d = await api('membersList');
      const ci = n => d.cols.indexOf(n);
      S.members = d.rows.map(r => ({ id: r[ci('Member ID')], name: r[ci('Full Name')], stage: r[ci('Current Stage')], wing: r[ci('Wing')], status: r[ci('Status')] }));
      S.membersFull = d; S.membersAt = Date.now();
    }
    return S.members;
  }

  /* ================================================================ toast, modal, drawer */
  function toast(msg, tone) {
    const box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast ' + (tone || ''); t.setAttribute('role', 'status');
    put(t, html`<span>${msg}</span>`); box.appendChild(t);
    setTimeout(() => t.remove(), tone === 'bad' ? 7000 : 4200);
  }
  function closeLayer() { $$('.scrim,.drawer,.modal').forEach(x => x.remove()); document.body.style.overflow = ''; }
  function layer(kind, title, sub, body, foot, wide) {
    closeLayer();
    const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.onclick = closeLayer;
    const el = document.createElement('div'); el.className = kind + (wide ? ' wide' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    put(el, html`<header><div><h2>${title}</h2>${sub ? html`<p>${sub}</p>` : ''}</div><button class="icon-btn" data-close aria-label="Close">${ic('x')}</button></header>
      <div class="body">${body}</div>${foot ? html`<footer>${foot}</footer>` : ''}`);
    el.querySelector('[data-close]').onclick = closeLayer;
    document.body.append(scrim, el); document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = el.querySelector('input:not([type=hidden]),select,textarea,button.pri'); if (f) f.focus(); }, 30);
    return el;
  }
  const drawer = (t, s, b, f) => layer('drawer', t, s, b, f);
  const modal = (t, s, b, f, wide) => layer('modal', t, s, b, f, wide);
  function confirmBox(title, text, okLabel, danger) {
    return new Promise(res => {
      const m = modal(title, '', html`<p style="margin:0">${text}</p>`, html`<button class="btn" data-no>Cancel</button><button class="btn ${danger ? 'danger' : 'pri'}" data-ok>${okLabel || 'Confirm'}</button>`);
      m.querySelector('[data-no]').onclick = () => { closeLayer(); res(false); };
      m.querySelector('[data-ok]').onclick = () => { closeLayer(); res(true); };
    });
  }
  function askText(title, label, ph, okLabel, value, free) {      // free: an empty answer is an answer too
    return new Promise(res => {
      const m = modal(title, '', html`<label class="f">${label}</label><input class="input" id="askv" placeholder="${ph || ''}" value="${value || ''}">`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>${okLabel || 'Save'}</button>`);
      m.querySelector('[data-no]').onclick = () => { closeLayer(); res(null); };
      m.querySelector('[data-ok]').onclick = () => { const v = $('#askv').value.trim(); closeLayer(); res(v || (free ? '' : null)); };
      $('#askv').onkeydown = e => { if (e.key === 'Enter') m.querySelector('[data-ok]').click(); };
      setTimeout(() => { const i = $('#askv'); if (i) i.select(); }, 60);
    });
  }
  document.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); copy(c.dataset.copy, c.dataset.copyWhat || 'Copied text'); } }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('.results:not(.hide)')) $('.results').classList.add('hide'); else closeLayer(); $('#menu') && $('#menu').classList.add('hide'); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); const s = $('#gsearch'); if (s) s.focus(); }
  });

  /* ================================================================ status tones */
  const TONE = {
    good: ['active', 'approved', 'issued', 'valid', 'present', 'complete', 'verified', 'sent', 'fulfilled', 'eligible', 'selected', 'added', 'yes', 'mandatory', 'ok', 'agreement signed'],
    warn: ['pending', 'recommended', 'late', 'queued', 'applied', 'agreement sent', 'donor found', 'review', 'waitlist', 'hold', 'needs review', 'inactive', 'optional'],
    bad: ['rejected', 'absent', 'failed', 'revoked', 'problem', 'not eligible', 'not selected', 'terminated', 'open', 'violation', 'denied', 'churn risk', 'expired'],
    info: ['leave', 'alumni', 'in', 'out', 'online', 'offline', 'already member', 'birthday this month', 'work anniversary', 'new, no activity yet']
  };
  function tone(v) { const s = String(v || '').trim().toLowerCase(); if (!s) return ''; for (const k in TONE) if (TONE[k].indexOf(s) >= 0) return k; if (/^former|cancel|withdrawn|merged|ignored/.test(s)) return ''; return 'brand'; }
  const pill = v => v === '' || v === null || v === undefined ? raw('<span class="muted">—</span>') : html`<span class="pill ${tone(v)}">${v}</span>`;
  const PILL_COLS = ['status', 'payment', 'eligibility', 'decision', 'kind', 'required', 'mode', 'result', 'track', 'type'];

  /* ================================================================ charts (SVG, no libraries) */
  const SER = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
  function niceMax(v) { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  function tipAt(box, x, y, h) { let t = box.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; box.appendChild(t); } put(t, h); const z = parseFloat(document.documentElement.style.getPropertyValue('--zoom')) || 1; t.style.left = x / z + 'px'; t.style.top = y / z + 'px'; t.style.display = ''; }
  function tipOff(box) { const t = box.querySelector('.tip'); if (t) t.style.display = 'none'; }
  function axes(W, H, P, max, fmt) {
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = max * i / 4, y = H - P.b - (H - P.t - P.b) * i / 4; g += `<line class="grid-l" x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}"/><text class="ax" x="${P.l - 6}" y="${y + 4}" text-anchor="end">${esc(fmt(v))}</text>`; }
    return g;
  }
  /** Line chart with area, crosshair and tooltip. series: [{name, values, color}] */
  const W_OF = box => Math.max(280, Math.round(box.clientWidth || (box.parentElement && box.parentElement.clientWidth) || 600));
  function lineChart(box, labels, series, o) { if (!box) return;
    box.__redraw = () => lineChart(box, labels, series, o);
    o = o || {}; const W = W_OF(box), H = o.h || 220, P = { l: 40, r: 14, t: 12, b: 26 }, fmt = o.fmt || (v => num(v, 0));
    const vals = series.flatMap(s => s.values.filter(v => v !== null && v !== undefined));
    const max = o.max || niceMax(Math.max(1, ...vals)), n = labels.length, xw = (W - P.l - P.r) / Math.max(n - 1, 1);
    const X = i => P.l + i * xw, Y = v => H - P.b - (H - P.t - P.b) * (v / max);
    let svg = axes(W, H, P, max, fmt);
    const step = Math.max(1, Math.ceil(30 / xw));
    labels.forEach((l, i) => { if (i % step === 0) svg += `<text class="ax" x="${X(i)}" y="${H - 7}" text-anchor="middle">${esc(l)}</text>`; });
    series.forEach((s, k) => {
      const c = s.color || SER[k], pts = s.values.map((v, i) => v === null || v === undefined ? null : [X(i), Y(v)]).filter(Boolean);
      if (!pts.length) return;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if (o.area !== false && series.length === 1) svg += `<path d="${d} L${pts[pts.length - 1][0]} ${H - P.b} L${pts[0][0]} ${H - P.b} Z" fill="${c}" opacity=".12"/>`;
      svg += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
      pts.forEach(p => { svg += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${c}" stroke="var(--surface)" stroke-width="2"/>`; });
    });
    svg += `<line class="xh" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}" stroke="var(--ink-3)" stroke-dasharray="3 3" opacity="0"/>`;
    put(box, raw(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Line chart')}">${svg}<rect class="hit" x="${P.l - xw / 2}" y="0" width="${W - P.l - P.r + xw}" height="${H}" fill="transparent"/></svg>`));
    const sv = box.querySelector('svg'), xh = sv.querySelector('.xh');
    sv.addEventListener('mousemove', e => {
      const r = sv.getBoundingClientRect(), sx = (e.clientX - r.left) * W / r.width, i = Math.max(0, Math.min(n - 1, Math.round((sx - P.l) / xw)));
      xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('opacity', '1');
      tipAt(box, X(i) * r.width / W, P.t * r.height / H + 4, html`<b>${o.full ? o.full[i] : labels[i]}</b>${series.map((s, k) => html`<span><i style="background:${raw(s.color || SER[k])}"></i>${s.name}: ${s.values[i] === null ? '—' : fmt(s.values[i])}</span>`)}`);
    });
    sv.addEventListener('mouseleave', () => { xh.setAttribute('opacity', '0'); tipOff(box); });
  }
  /** Grouped bar chart with rounded data-ends and hover tooltip. */
  function barChart(box, labels, series, o) { if (!box) return;
    box.__redraw = () => barChart(box, labels, series, o);
    o = o || {}; const W = W_OF(box), H = o.h || 220, P = { l: 40, r: 10, t: 14, b: 26 }, fmt = o.fmt || (v => num(v, 0));
    const max = niceMax(Math.max(1, ...series.flatMap(s => s.values.map(v => Number(v) || 0)))), n = labels.length, band = (W - P.l - P.r) / n;
    const gw = Math.min(band * 0.72, 46), bw = (gw - (series.length - 1) * 2) / series.length;
    let svg = axes(W, H, P, max, fmt);
    labels.forEach((l, i) => {
      const x0 = P.l + i * band + (band - gw) / 2;
      series.forEach((s, k) => {
        const v = Number(s.values[i]) || 0, h = (H - P.t - P.b) * v / max, x = x0 + k * (bw + 2), y = H - P.b - h, r = Math.min(4, bw / 2, h);
        if (h > 0) svg += `<path d="M${x} ${H - P.b} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + bw - r} Q${x + bw} ${y} ${x + bw} ${y + r} V${H - P.b} Z" fill="${s.color || SER[k]}"/>`;
        if (o.labels && series.length === 1 && v > 0) svg += `<text class="ax" x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" style="fill:var(--ink-2);font-weight:700">${esc(fmt(v))}</text>`;
      });
      if (i % Math.max(1, Math.ceil(30 / band)) === 0) svg += `<text class="ax" x="${P.l + i * band + band / 2}" y="${H - 7}" text-anchor="middle">${esc(l)}</text>`;
      svg += `<rect class="hb" data-i="${i}" x="${P.l + i * band}" y="0" width="${band}" height="${H - P.b}" fill="transparent"/>`;
    });
    put(box, raw(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Bar chart')}">${svg}</svg>`));
    const sv = box.querySelector('svg');
    sv.querySelectorAll('.hb').forEach(rc => {
      rc.addEventListener('mouseenter', () => {
        const i = +rc.dataset.i, r = sv.getBoundingClientRect();
        rc.setAttribute('fill', 'color-mix(in srgb, var(--ink) 5%, transparent)');
        tipAt(box, (P.l + i * band + band / 2) * r.width / W, P.t * r.height / H, html`<b>${o.full ? o.full[i] : labels[i]}</b>${series.map((s, k) => html`<span><i style="background:${raw(s.color || SER[k])}"></i>${s.name}: ${fmt(s.values[i] || 0)}</span>`)}`);
      });
      rc.addEventListener('mouseleave', () => { rc.setAttribute('fill', 'transparent'); tipOff(box); });
    });
  }
  /** Donut with 2px surface gaps, a total in the middle and a legend with values. */
  function donut(box, items, o) { if (!box) return;
    o = o || {}; items = items.filter(x => x.v > 0);
    if (items.length > 7) { const rest = items.slice(6).reduce((a, x) => a + x.v, 0); items = items.slice(0, 6).concat([{ k: 'Other', v: rest }]); }
    const tot = items.reduce((a, x) => a + x.v, 0) || 1, R = 60, r = 40, C = 75;
    let a0 = -Math.PI / 2, paths = '';
    items.forEach((x, k) => {
      const a1 = a0 + 2 * Math.PI * x.v / tot, big = a1 - a0 > Math.PI ? 1 : 0, p = (rad, a) => [C + rad * Math.cos(a), C + rad * Math.sin(a)];
      const [x1, y1] = p(R, a0), [x2, y2] = p(R, a1 - 0.0001), [x3, y3] = p(r, a1 - 0.0001), [x4, y4] = p(r, a0);
      paths += `<path data-k="${k}" d="M${x1} ${y1} A${R} ${R} 0 ${big} 1 ${x2} ${y2} L${x3} ${y3} A${r} ${r} 0 ${big} 0 ${x4} ${y4} Z" fill="${SER[k]}" stroke="var(--surface)" stroke-width="2"/>`;
      a0 = a1;
    });
    box.classList.add('donut-box'); put(box, html`<div class="donut-wrap"><div class="chart">${raw(`<svg viewBox="0 0 150 150" role="img" aria-label="${esc(o.label || 'Donut chart')}">${paths}<text x="75" y="72" text-anchor="middle" style="font-size:22px;font-weight:800;fill:var(--ink)">${esc(num(o.total !== undefined ? o.total : tot, 0))}</text><text x="75" y="90" text-anchor="middle" class="ax">${esc(o.center || 'total')}</text></svg>`)}</div>
      <div class="legend dl">${items.map((x, k) => html`<span><em title="${x.k}"><i style="background:${raw(SER[k])}"></i>${x.k}</em><b>${num(x.v, 0)}</b><small>${Math.round(x.v / tot * 100)}%</small></span>`)}</div></div>`);
    if (!items.length) put(box, html`<div class="empty">No data in this view.</div>`);
  }
  function hbars(box, items, o) { if (!box) return;
    o = o || {}; const max = Math.max(1, ...items.map(x => x.v)), fmt = o.fmt || (v => num(v));
    put(box, items.length ? html`<div class="hbar">${items.map((x, k) => html`<span class="lab" title="${x.k}">${x.k}</span><div><div class="bar" style="width:${raw((x.v / max * 100).toFixed(1))}%;background:${raw(o.color || SER[0])}"></div></div><span class="v">${fmt(x.v)}</span>`)}</div>` : html`<div class="empty">No data in this view.</div>`);
  }

  /* ================================================================ generic data table */
  /**
   * opts: { data: {cols, rows, types, options, editable, key, canCreate}, show, facets, quick, select, csvName,
   *         render: {col: (v,row)=>Safe}, onRow(row), tools: Safe, bulk: [{label, run(ids)}], pageSize }
   * rows are arrays: first item is the sheet row number (or '_r' column for membersList).
   */
  function Table(mount, opts) {
    const d = opts.data, cols = d.cols.filter(c => c !== '_r');
    const rIdx = d.cols.indexOf('_r');
    const rows = d.rows.map(r => { const o = {}; if (rIdx >= 0) { d.cols.forEach((c, i) => { o[c] = r[i]; }); o._r = r[rIdx]; } else { o._r = r[0]; cols.forEach((c, i) => { o[c] = r[i + 1]; }); } return o; });
    const st = { q: '', f: {}, sort: opts.sort || null, page: 0, size: opts.pageSize || 50, vis: (opts.show || cols).filter(c => cols.indexOf(c) >= 0), sel: new Set(), quick: opts.quickDefault || '', view: '' };
    const views = opts.views || [], vk = opts.saveAs ? 'aura_lists_' + opts.saveAs : '';
    let mine = []; try { mine = vk ? JSON.parse(localStorage.getItem(vk) || '[]') : []; } catch (e) {}
    const viewNow = () => views.find(v => v.name === st.view);
    if (!st.vis.length) st.vis = cols.slice(0, 8);
    Object.assign(st.f, opts.filterDefault || {});
    const facets = (opts.facets || []).filter(c => cols.indexOf(c) >= 0);
    const uniq = c => Array.from(new Set(rows.map(r => String(r[c] === undefined ? '' : r[c])).filter(Boolean))).sort();
    const keyOf = r => d.key ? r[d.key] : r._r;
    function filtered() {
      const q = st.q.toLowerCase();
      let out = rows.filter(r => {
        if (st.view && viewNow() && !viewNow().test(r)) return false;
        for (const c in st.f) if (st.f[c] && String(r[c]) !== st.f[c]) return false;
        if (st.quick && opts.quick && String(r[opts.quick.col]) !== st.quick) return false;
        if (q && !cols.some(c => String(r[c] === undefined ? '' : r[c]).toLowerCase().indexOf(q) >= 0)) return false;
        return true;
      });
      if (st.sort) {
        const c = st.sort.col, dir = st.sort.dir;
        out = out.slice().sort((a, b) => { const x = a[c], y = b[c], nx = Number(x), ny = Number(y);
          const v = (x !== '' && y !== '' && !isNaN(nx) && !isNaN(ny)) ? nx - ny : String(x).localeCompare(String(y)); return dir * v; });
      }
      return out;
    }
    function cell(c, r) {
      const v = r[c];
      if (opts.render && opts.render[c]) return opts.render[c](v, r);
      if (v === true) return raw('<span class="pill good">Yes</span>');
      if (v === false) return raw('<span class="muted">—</span>');
      if (PILL_COLS.indexOf(c.toLowerCase()) >= 0 && v !== '') return pill(v);
      if (/^member id$/i.test(c) && v && can('members', 'view')) return html`<a href="#/member/${encodeURIComponent(v)}" data-stop>${v}</a>`;
      if ((d.types || {})[c] === 'date') return nice(v);
      if ((d.types || {})[c] === 'number' && v !== '') return num(v);
      return v;
    }
    const isNum = c => (d.types || {})[c] === 'number' || ['Points', 'Hours', 'Participation %', 'Missed in a Row'].indexOf(c) >= 0;
    put(mount, html`<div class="tbar folds">
        <div class="search-t">${ic('search')}<input class="input" data-q placeholder="Search ${num(rows.length, 0)} rows" aria-label="Search"></div>
        <button class="btn fold" data-fold aria-expanded="false">${ic('cols')}Filters and tools<b data-fn></b></button>
        ${facets.map(c => html`<select class="input" data-f="${c}" aria-label="${c}"><option value="">${c}: all</option>${uniq(c).map(v => html`<option value="${v}" ${st.f[c] === v ? raw('selected') : ''}>${c}: ${v}</option>`)}</select>`)}
        <span class="sp"></span>${opts.tools || ''}
        <button class="btn sm" data-cols title="Choose columns">${ic('cols')}Columns</button>
        ${opts.noCsv ? '' : html`<button class="btn sm" data-copyt title="Copy the filtered rows, or one column, to paste anywhere">${ic('copy')}Copy</button><button class="btn sm" data-pdf title="Print or save the filtered rows as a PDF">${ic('print')}PDF</button><button class="btn sm" data-csv title="Download the filtered rows as CSV">${ic('down')}CSV</button>`}
      </div>
      ${opts.quick ? html`<div class="row" style="margin-bottom:12px">${[''].concat(opts.quick.values).map(v => html`<button class="chip ${st.quick === v ? 'on' : ''}" data-quick="${v}">${v || 'All'} <b>${v ? rows.filter(r => String(r[opts.quick.col]) === v).length : rows.length}</b></button>`)}</div>` : ''}
      ${views.length ? html`<div class="row" data-views style="margin-bottom:12px"></div>` : ''}<div data-bulk></div><div class="twrap"><table class="t"><thead></thead><tbody></tbody></table></div><div class="pager"></div>`);
    function draw() {
      const fn = mount.querySelector('[data-fn]'), nf = Object.keys(st.f).filter(k => st.f[k]).length; if (fn) fn.textContent = nf ? ' · ' + nf : '';
      const list = filtered(), pages = Math.max(1, Math.ceil(list.length / st.size));
      if (st.page >= pages) st.page = pages - 1;
      const slice = list.slice(st.page * st.size, (st.page + 1) * st.size);
      put(mount.querySelector('thead'), html`<tr>${opts.select ? html`<th class="cb nos"><input type="checkbox" data-all aria-label="Select all"></th>` : ''}${st.vis.map(c => html`<th data-sort="${c}" class="${isNum(c) ? 'num' : ''}">${c.replace(/ \(auto\)$/, '')}${st.sort && st.sort.col === c ? html`<span class="ar">${st.sort.dir > 0 ? '▲' : '▼'}</span>` : ''}</th>`)}</tr>`);
      put(mount.querySelector('tbody'), slice.length ? html`${slice.map(r => html`<tr data-k="${keyOf(r)}" class="${st.sel.has(String(keyOf(r))) ? 'sel' : ''}">${opts.select ? html`<td class="cb"><input type="checkbox" data-sel="${keyOf(r)}" ${st.sel.has(String(keyOf(r))) ? raw('checked') : ''} aria-label="Select row"></td>` : ''}${st.vis.map(c => html`<td class="${isNum(c) ? 'num' : ''}" title="${typeof r[c] === 'string' && r[c].length > 40 ? r[c] : ''}">${cell(c, r)}</td>`)}</tr>`)}`
        : html`<tr><td colspan="${st.vis.length + 1}"><div class="empty">${ic('search')}<b>Nothing matches</b>Clear the search or filters to see more.</div></td></tr>`);
      put(mount.querySelector('.pager'), html`<span>${num(list.length, 0)} of ${num(rows.length, 0)} rows</span>${pages > 1 ? html`<button class="btn sm" data-pg="-1" ${st.page ? '' : raw('disabled')}>Previous</button><span>Page ${st.page + 1} of ${pages}</span><button class="btn sm" data-pg="1" ${st.page < pages - 1 ? '' : raw('disabled')}>Next</button>` : ''}`);
      const bb = mount.querySelector('[data-bulk]');
      put(bb, opts.select && st.sel.size ? html`<div class="bulkbar">${st.sel.size} selected ${(opts.bulk || []).map((b, i) => html`<button class="btn sm" data-bulkrun="${i}">${b.label}</button>`)}<button class="btn sm ghost" data-clear>Clear</button></div>` : '');
      api.last = list;
    }
    function drawViews() {
      const b = mount.querySelector('[data-views]'); if (!b) return;
      put(b, html`${views.map(v => [v, rows.filter(v.test).length]).filter(x => x[1] || st.view === x[0].name).map(x => html`<button class="chip ${st.view === x[0].name ? 'on' : ''}" data-view="${x[0].name}" title="${x[0].hint || ''}">${x[0].name} <b>${x[1]}</b></button>`)}
        ${mine.map((v, i) => html`<span class="chip ${st.mine === i ? 'on' : ''}"><button data-mine="${i}">${v.name}</button><button data-minedel="${i}" aria-label="${'Remove the list ' + v.name}">${ic('x')}</button></span>`)}${vk ? html`<button class="chip add" data-keep title="Keep this search, filters and columns on this device">${ic('plus')}Save this list</button>` : ''}`);
    }
    function showState() { mount.querySelector('[data-q]').value = st.q; $$('[data-f]', mount).forEach(x => { x.value = st.f[x.dataset.f] || ''; }); st.page = 0; drawViews(); draw(); }
    const keepMine = () => { try { localStorage.setItem(vk, JSON.stringify(mine)); } catch (e) {} };
    async function viewClick(t) {
      if (t.dataset.view !== undefined) { const v = views.find(x => x.name === t.dataset.view), off = st.view === v.name; st.mine = undefined; st.view = off ? '' : v.name; st.f = Object.assign({}, opts.filterDefault || {}, off ? {} : v.f || {}); if (opts.show) st.vis = opts.show.slice(0, 2).concat(off ? [] : v.cols || [], opts.show.slice(2)).filter((c, i, a) => cols.indexOf(c) >= 0 && a.indexOf(c) === i); st.sort = !off && v.sort ? v.sort : opts.sort || null; return showState(); }
      if (t.dataset.mine !== undefined) { const i = +t.dataset.mine, v = mine[i]; if (st.mine === i) { st.mine = undefined; st.view = ''; st.q = ''; st.f = Object.assign({}, opts.filterDefault || {}); } else { st.mine = i; st.view = v.view || ''; st.q = v.q || ''; st.f = Object.assign({}, v.f); st.sort = v.sort || st.sort; const c = (v.vis || []).filter(x => cols.indexOf(x) >= 0); if (c.length) st.vis = c; } return showState(); }
      if (t.dataset.minedel !== undefined) { const v = mine[+t.dataset.minedel]; if (!await confirmBox('Remove saved list', 'Remove “' + v.name + '”? No member is changed.', 'Remove')) return; mine.splice(+t.dataset.minedel, 1); st.mine = undefined; keepMine(); return drawViews(); }
      const n = await askText('Save this list', 'Keeps the search, filters, order and columns on this device', '', 'Save', ''); if (!n) return;
      mine.push({ name: n.slice(0, 40), view: st.view, q: st.q, f: st.f, sort: st.sort, vis: st.vis }); st.mine = mine.length - 1; keepMine(); drawViews(); toast('Saved. You find it above the table.', 'good');
    }
    mount.addEventListener('click', e => { const t = e.target.closest('[data-view],[data-mine],[data-minedel],[data-keep]'); if (t) viewClick(t);
      const f = e.target.closest('[data-fold]'); if (f) f.setAttribute('aria-expanded', f.parentNode.classList.toggle('open')); });
    drawViews();
    mount.addEventListener('input', debounce(e => { if (e.target.matches('[data-q]')) { st.q = e.target.value.trim(); st.page = 0; draw(); } }, 150));
    mount.addEventListener('change', e => {
      const t = e.target;
      if (t.matches('[data-f]')) { st.f[t.dataset.f] = t.value; st.page = 0; draw(); }
      if (t.matches('[data-sel]')) { const k = t.dataset.sel; t.checked ? st.sel.add(k) : st.sel.delete(k); draw(); }
      if (t.matches('[data-all]')) { filtered().slice(st.page * st.size, (st.page + 1) * st.size).forEach(r => t.checked ? st.sel.add(String(keyOf(r))) : st.sel.delete(String(keyOf(r)))); draw(); }
    });
    mount.addEventListener('click', e => {
      const t = e.target.closest('[data-sort],[data-pg],[data-quick],[data-cols],[data-csv],[data-copyt],[data-pdf],[data-bulkrun],[data-clear],tr[data-k],[data-stop],input,a');
      if (!t) return;
      if (t.matches('input,[data-stop],a')) return;
      if (t.dataset.sort) { st.sort = st.sort && st.sort.col === t.dataset.sort ? { col: t.dataset.sort, dir: -st.sort.dir } : { col: t.dataset.sort, dir: isNum(t.dataset.sort) ? -1 : 1 }; draw(); }
      else if (t.dataset.pg) { st.page += +t.dataset.pg; draw(); mount.querySelector('.twrap').scrollTop = 0; }
      else if (t.dataset.quick !== undefined) { st.quick = t.dataset.quick; st.page = 0; $$('[data-quick]', mount).forEach(x => x.classList.toggle('on', x.dataset.quick === st.quick)); draw(); }
      else if (t.matches('[data-cols]')) pickCols();
      else if (t.matches('[data-csv]')) csv(opts.csvName || 'aura', st.vis, filtered().map(r => st.vis.map(c => r[c])));
      else if (t.matches('[data-copyt]')) {
        const list = st.sel.size ? filtered().filter(r => st.sel.has(String(keyOf(r)))) : filtered(), what = st.sel.size ? 'selected' : 'filtered';
        popMenu(t, [{ label: 'Copy ' + list.length + ' ' + what + ' rows', sub: 'Paste into Sheets, Excel or a message', icon: 'copy', run: () => copy(tsv(st.vis, list.map(r => st.vis.map(c => r[c]))), list.length + ' rows') }, null]
          .concat(st.vis.slice(0, 14).map(c => ({ label: 'Only "' + c.replace(/ \(auto\)$/, '') + '"', sub: 'One per line, no repeats', run: () => { const v = Array.from(new Set(list.map(r => String(r[c] === undefined ? '' : r[c]).trim()).filter(Boolean))); copy(v.join('\n'), v.length + ' values'); } }))));
      }
      else if (t.matches('[data-pdf]')) {
        const list = st.sel.size ? filtered().filter(r => st.sel.has(String(keyOf(r)))) : filtered();
        const fl = Object.keys(st.f).filter(k => st.f[k]).map(k => k + ': ' + st.f[k]).concat(st.q ? ['Search: ' + st.q] : []).concat(st.quick ? [opts.quick.col + ': ' + st.quick] : []).join(' · ');
        printTable(opts.pdfTitle || (document.title || 'Aura').split(' · ')[0], st.vis.map(c => c.replace(/ \(auto\)$/, '')), list.map(r => st.vis.map(c => opts.pdfValue ? opts.pdfValue(c, r[c], r) : r[c])), { filters: fl, numCols: st.vis.filter(isNum) });
      }
      else if (t.dataset.bulkrun) opts.bulk[+t.dataset.bulkrun].run(Array.from(st.sel));
      else if (t.matches('[data-clear]')) { st.sel.clear(); draw(); }
      else if (t.dataset.k !== undefined && opts.onRow) { const r = rows.find(x => String(keyOf(x)) === t.dataset.k); if (r) opts.onRow(r); }
    });
    function pickCols() {
      const m = modal('Columns', 'Pick the columns to show in this table.', html`<div class="row" style="gap:10px 18px">${cols.map(c => html`<label class="check"><input type="checkbox" value="${c}" ${st.vis.indexOf(c) >= 0 ? raw('checked') : ''}>${c}</label>`)}</div>`,
        html`<button class="btn" data-none>Clear all</button><button class="btn pri" data-ok>Show these</button>`);
      m.querySelector('[data-none]').onclick = () => $$('input', m).forEach(x => { x.checked = false; });
      m.querySelector('[data-ok]').onclick = () => { const v = $$('input:checked', m).map(x => x.value); if (v.length) st.vis = cols.filter(c => v.indexOf(c) >= 0); closeLayer(); draw(); };
    }
    draw();
    return { rows: rows, st: st, redraw: draw, selected: () => Array.from(st.sel) };
  }

  /* ---------- form fields from column types */
  function field(name, value, o) {
    o = o || {};
    const id = 'f_' + name.replace(/\W+/g, '_'), type = o.type || 'text', opts = o.options;
    const lab = html`<label class="f" for="${id}">${name.replace(/ \(auto\)$/, '')}</label>`;
    if (o.ro) return html`<div class="${o.full ? 'full' : ''}">${lab}<div class="field-ro">${value === true ? 'Yes' : value === false ? 'No' : (value === '' || value === undefined ? '—' : String(value))}</div></div>`;
    let inp;
    if (type === 'bool') inp = html`<label class="check"><input type="checkbox" id="${id}" data-field="${name}" data-type="bool" ${value === true ? raw('checked') : ''}> Yes</label>`;
    else if (opts && opts.length) {
      const list = opts.indexOf(String(value)) < 0 && value !== '' && value !== undefined ? [String(value)].concat(opts) : opts;
      inp = html`<select class="input" id="${id}" data-field="${name}"><option value=""></option>${list.map(x => html`<option ${String(value) === String(x) ? raw('selected') : ''}>${x}</option>`)}</select>`;
    } else if (type === 'long') inp = html`<textarea class="input" id="${id}" data-field="${name}">${value}</textarea>`;
    else if (type === 'date') inp = html`<input class="input" type="date" id="${id}" data-field="${name}" value="${String(value || '').slice(0, 10)}">`;
    else if (type === 'number') inp = html`<input class="input" type="number" step="any" id="${id}" data-field="${name}" value="${value}" ${o.ph ? raw('placeholder="' + esc(o.ph) + '"') : ''}>`;
    else if (type === 'time') inp = html`<input class="input" type="time" id="${id}" data-field="${name}" value="${value || ''}">`;
    else inp = html`<input class="input" id="${id}" data-field="${name}" value="${value === undefined ? '' : value}" ${o.list ? raw('list="' + o.list + '"') : ''} ${o.ph ? raw('placeholder="' + esc(o.ph) + '"') : ''}>`;
    return html`<div class="${o.full || type === 'long' ? 'full' : ''}">${lab}${inp}</div>`;
  }
  function readForm(root, orig) {
    const out = {};
    $$('[data-field]', root).forEach(el => {
      const k = el.dataset.field, v = el.dataset.type === 'bool' ? el.checked : el.value;
      if (!orig || String(orig[k] === undefined ? '' : orig[k]).slice(0, el.type === 'date' ? 10 : 99999) !== String(v)) out[k] = v;
    });
    return out;
  }
  async function memberDatalist() {
    if (!can('members', 'view')) return '';
    const m = await membersLite().catch(() => []);
    return html`<datalist id="memlist">${m.map(x => html`<option value="${x.id}">${x.name} · ${x.stage || ''}</option>`)}</datalist>`;
  }

  /* ---------- the row drawer used by every data page */
  async function rowDrawer(cfg, data, row, after) {
    const ref = data.key ? { key: row[data.key] } : { row: row._r };
    const d0 = drawer(cfg.title + (data.key ? ' · ' + row[data.key] : ''), 'Loading…', html`<div class="skel" style="height:300px"></div>`);
    let fresh;
    try { fresh = await api('tabRow', data.res, ref); } catch (e) { closeLayer(); toast(e.message, 'bad'); return; }
    if (!document.body.contains(d0)) return;
    if (!data.key) ref.fp = fresh.fp;
    const v = fresh.values, editable = data.editable || [];
    const memberCol = Object.keys(v).find(k => k === 'Member ID');
    const fieldsH = Object.keys(v).filter(k => k).map(k => field(k, v[k], { ro: editable.indexOf(k) < 0, type: (data.types || {})[k] || ((data.heavy || []).indexOf(k) >= 0 ? 'long' : 'text'), options: (data.options || {})[k], full: String(v[k]).length > 60 }));
    const extra = cfg.drawerActions ? cfg.drawerActions(v, ref) : [];
    const el = drawer(cfg.title + (data.key ? ' · ' + v[data.key] : ''), editable.length ? 'Grey fields are filled by the system.' : 'Read-only for your role.',
      html`${cfg.drawerTop ? cfg.drawerTop(v) : ''}${v.Payment === 'Pending' && S.feeSay && S.feeSay[v['Application ID']] ? html`<div class="note ${S.feeSay[v['Application ID']].tone}" style="margin-bottom:14px"><b>Statement:</b> ${S.feeSay[v['Application ID']].t}</div>` : ''}<div class="fgrid">${fieldsH}</div>`,
      html`${memberCol && v[memberCol] && can('members', 'view') ? html`<a class="btn" href="#/member/${encodeURIComponent(v[memberCol])}">${ic('user')}Open member</a>` : ''}
        <button class="btn" data-rcopy title="Copy every field">${ic('copy')}Copy</button><button class="btn" data-rpdf title="Print or save as PDF">${ic('print')}PDF</button>
        ${extra.map((a, i) => html`<button class="btn ${a.tone || ''}" data-x="${i}">${a.icon ? ic(a.icon) : ''}${a.label}</button>`)}
        ${editable.length ? html`<button class="btn pri" data-save>Save changes</button>` : ''}`);
    const pairs = Object.keys(v).filter(k => k && String(v[k] === undefined ? '' : v[k]) !== '');
    el.querySelector('[data-rcopy]').onclick = () => copy(pairs.map(k => k.replace(/ \(auto\)$/, '') + ': ' + v[k]).join('\n'), cfg.title);
    el.querySelector('[data-rpdf]').onclick = () => printDoc(cfg.title + (data.key ? ' · ' + v[data.key] : ''), html`<dl class="pkv">${pairs.map(k => html`<dt>${k.replace(/ \(auto\)$/, '')}</dt><dd>${String(v[k])}</dd>`)}</dl>`, { ref: data.key ? v[data.key] : '' });
    const saveBtn = el.querySelector('[data-save]');
    if (saveBtn) saveBtn.onclick = async () => {
      const ch = readForm(el, v);
      if (!Object.keys(ch).length) { toast('Nothing changed.'); return; }
      try { await run(saveBtn, 'tabSave', data.res, ref, ch); closeLayer(); after && after(); } catch (e) {}
    };
    $$('[data-x]', el).forEach(b => { b.onclick = async () => { const a = extra[+b.dataset.x]; try { const done = await a.run(b, readForm(el, v)); if (done !== false) { closeLayer(); after && after(); } } catch (e) {} }; });
  }
  async function createDrawer(cfg, data, after) {
    const fields = (cfg.create || data.editable).filter(c => data.cols.indexOf(c) >= 0 || (cfg.create || []).indexOf(c) >= 0);
    const dl = await memberDatalist();
    const el = drawer('New ' + cfg.one, 'Fill what you know; IDs and dates are added for you.',
      html`${dl}<div class="fgrid">${fields.map(k => field(k, cfg.defaults ? (cfg.defaults[k] || '') : '', { type: (data.types || {})[k], options: (data.options || {})[k], list: k === 'Member ID' ? 'memlist' : '' }))}</div>`,
      html`<button class="btn" data-close2>Cancel</button><button class="btn pri" data-add>Add ${cfg.one}</button>`);
    el.querySelector('[data-close2]').onclick = closeLayer;
    el.querySelector('[data-add]').onclick = async e => {
      const vals = readForm(el); Object.keys(vals).forEach(k => { if (vals[k] === '' || vals[k] === false) delete vals[k]; });
      try { await run(e.currentTarget, 'tabCreate', data.res, vals); closeLayer(); after && after(); } catch (x) {}
    };
  }

  /* ---------- handover: when somebody passes a post on */
  async function handoverPage(m) {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('hoList'); } catch (e) { put(m, errorBox(e)); return; }
    const open = d.list.filter(x => x.status === 'Open'), shut = d.list.filter(x => x.status !== 'Open'), again = () => PAGES.handover(m);
    const card = x => html`<button type="button" class="fe-it" data-ho="${x.id}"><div class="row sb"><b>${x.post}</b>${x.late ? html`<span class="pill bad">Late</span>` : x.status === 'Open' ? '' : pill('Done')}</div><div class="small">${x.fromName}${x.toName ? ' to ' + x.toName : ''}</div><div class="meter"><i style="width:${x.n ? Math.round(x.done / x.n * 100) : 0}%"></i></div><div class="small muted">${x.done} of ${x.n} steps${x.status === 'Open' && x.due ? ', until ' + nice(x.due) : x.closed ? ', closed ' + nice(x.closed) : ''}</div></button>`;
    put(m, html`<div class="stack"><div class="row sb"><p class="sub" style="margin:0">When somebody passes a post to the next person: access, files, cash, logins and open work, so nothing is forgotten.</p>${can('members', 'edit') ? html`<button class="btn pri" data-newho>${ic('plus')}Start a handover</button>` : ''}</div>
      ${open.length ? html`<div class="fe-its">${open.map(card)}</div>` : html`<div class="card empty"><b>No handover is running</b>Start one when somebody leaves a post or a new board takes over.</div>`}
      ${shut.length ? html`<details class="fn-opt"><summary>${shut.length} finished</summary><div class="fe-its">${shut.map(card)}</div></details>` : ''}</div>`);
    m.onclick = e => { const b = e.target.closest('[data-ho]'); if (b) return handover(b.dataset.ho, again); if (e.target.closest('[data-newho]')) return newHandover(again); };
  }
  async function newHandover(after) {
    const ms = await membersLite(), dl = html`<datalist id="ho-ppl">${ms.filter(x => x.status === 'Active').map(x => html`<option value="${x.id} · ${x.name}">`)}</datalist>`;
    const el = modal('Start a handover', 'The usual steps are added by themselves. You can add your own.', html`<div class="fgrid"><div class="full"><label class="f" for="h-p">Post</label><input class="input" id="h-p" placeholder="e.g. Finance Executive"></div>
      <div><label class="f" for="h-f">Hands over</label><input class="input" id="h-f" list="ho-ppl" placeholder="Name or Member ID"></div><div><label class="f" for="h-t">Takes over (optional)</label><input class="input" id="h-t" list="ho-ppl" placeholder="Name or Member ID"></div>
      <div><label class="f" for="h-d">Done by</label><input class="input" id="h-d" type="date" value="${new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10)}"></div>${dl}</div>`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Start</button>`);
    const val = id => { const v = $('#' + id).value.trim(), hit = ms.find(x => (x.id + ' · ' + x.name) === v || x.id === v.toUpperCase() || x.name.toLowerCase() === v.toLowerCase()); return hit ? hit.id : v; };
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { try { const r = await run(ev.currentTarget, 'hoSave', { post: $('#h-p').value, from: val('h-f'), to: val('h-t'), due: $('#h-d').value }); closeLayer(); await after(); handover(r.id, after); } catch (x) {} };
  }
  async function handover(id, after) {
    const d0 = drawer('Handover', '', html`<div class="skel" style="height:300px"></div>`); let x; try { x = await api('hoGet', id); } catch (e) { closeLayer(); toast(e.message, 'bad'); return; }
    if (!document.body.contains(d0)) return; const can2 = can('members', 'edit') && x.status === 'Open';
    const el = drawer(x.post, x.fromName + (x.toName ? ' to ' + x.toName : '') + ', ' + x.done + ' of ' + x.n + ' done', html`<div class="meter"><i style="width:${x.n ? Math.round(x.done / x.n * 100) : 0}%"></i></div>
      <h3 style="margin:14px 0 6px">What the systems know</h3><div class="list">${x.facts.map(f => html`<div class="list-i"><div class="t"><b class="${f.warn ? 'warn-t' : ''}">${f.what}</b><small>${f.text}</small></div></div>`)}</div>
      <h3 style="margin:16px 0 6px">Steps</h3><div class="ho-l">${x.items.map((it, i) => html`<label class="ho-i"><input type="checkbox" data-i="${i}" ${it.done ? raw('checked') : ''} ${can2 ? '' : raw('disabled')}><span><b>${it.t}</b>${it.done ? html`<small>${it.by}, ${nice(it.done)}</small>` : ''}</span></label>`)}</div>
      ${can2 ? html`<div class="row" style="margin-top:10px"><input class="input" id="ho-new" placeholder="Another step" style="flex:1"><button class="btn sm" data-add>Add</button></div>` : ''}
      <h3 style="margin:16px 0 6px">Notes</h3>${can2 ? html`<textarea class="input" id="ho-note" rows="3">${x.note}</textarea><button class="btn sm" data-note style="margin-top:6px">Save notes</button>` : html`<p class="small" style="white-space:pre-wrap">${x.note || 'No notes.'}</p>`}`,
      html`<button class="btn" data-copy>Copy the list</button>${can('members', 'edit') ? (x.status === 'Open' ? html`<button class="btn pri" data-close>Close the handover</button>` : html`<button class="btn" data-open>Open again</button>`) : ''}`);
    const reload = async () => { closeLayer(); await after(); handover(id, after); };
    el.addEventListener('change', async e => { const c = e.target.closest('[data-i]'); if (!c) return; c.disabled = true; try { await api('hoDo', id, 'tick', Number(c.dataset.i), c.checked); } catch (y) { c.checked = !c.checked; toast(y.message, 'bad'); } c.disabled = false; });
    el.addEventListener('click', async e => {
      const g = s => e.target.closest(s);
      if (g('[data-add]')) { try { await run(null, 'hoDo', id, 'add', $('#ho-new').value); reload(); } catch (y) {} return; }
      if (g('[data-note]')) { try { await run(null, 'hoDo', id, 'note', $('#ho-note').value); } catch (y) {} return; }
      if (g('[data-copy]')) return copy(x.post + ': ' + x.fromName + (x.toName ? ' to ' + x.toName : '') + '\n' + x.items.map(it => (it.done ? '[x] ' : '[ ] ') + it.t).join('\n'), 'List');
      if (g('[data-open]')) { try { await run(null, 'hoDo', id, 'open'); reload(); } catch (y) {} return; }
      if (g('[data-close]')) { try { let r = await api('hoDo', id, 'close'); if (r.needConfirm) { if (!await confirmBox('Close with open steps', r.left + (r.left === 1 ? ' step is' : ' steps are') + ' not ticked. Close anyway? This is written in the notes.', 'Close')) return; r = await api('hoDo', id, 'close', null, true); } toast(r.msg, 'good'); closeLayer(); after(); } catch (y) { toast(y.message, 'bad'); } }
    });
  }

  /* ---------- who is coming, and how it was */
  async function whoComes(id) {
    const d0 = drawer('Who is coming', '', html`<div class="skel" style="height:260px"></div>`); let d; try { d = await api('evGet', id); } catch (e) { closeLayer(); toast(e.message, 'bad'); return; }
    if (!document.body.contains(d0)) return;
    const names = l => html`<div class="list">${l.map(p => html`<div class="list-i"><div class="t"><b>${p.name}</b><small>${p.why || p.wing || ''}</small></div></div>`)}</div>`, part = (t, l, open) => l.length ? html`<details class="fn-opt" ${open ? raw('open') : ''}><summary>${t} ${l.length}</summary>${names(l)}</details>` : '', F = d.fb, top = Math.max(1, ...F.stars);
    const said = d.yes.length + d.maybe.length + d.no.length;
    const el = drawer(d.name, nice(d.day) + ', ' + d.invited + ' invited', html`<div class="ev-n"><div><b>${d.yes.length}</b><small>Coming</small></div><div><b>${d.maybe.length}</b><small>Maybe</small></div><div><b>${d.no.length}</b><small>Not coming</small></div><div><b>${d.silent.length}</b><small>No answer</small></div></div>
      ${!said && !d.past ? html`<p class="small muted">Members answer on their own page, under Coming up.</p>` : ''}
      ${F.n ? html`<h3 style="margin:18px 0 8px">Feedback, ${F.avg} of 5</h3><div class="ev-s">${[5, 4, 3, 2, 1].map(n => html`<span>${n}</span><div class="meter"><i style="width:${Math.round(F.stars[n - 1] / top * 100)}%"></i></div><span>${F.stars[n - 1]}</span>`)}</div>
        ${F.hidden ? html`<p class="small muted">The words show from three answers on, so nobody can be recognised.</p>` : ''}${F.good.length ? html`<h3 style="margin:14px 0 6px">What was good</h3><ul class="ev-l">${F.good.map(x => html`<li>${x}</li>`)}</ul>` : ''}${F.better.length ? html`<h3 style="margin:14px 0 6px">What could be better</h3><ul class="ev-l">${F.better.map(x => html`<li>${x}</li>`)}</ul>` : ''}` : d.past ? html`<p class="small muted" style="margin-top:14px">No feedback yet. People who were present are asked on their page for ten days.</p>` : ''}
      ${part('Coming', d.yes, true)}${part('Maybe', d.maybe)}${part('Not coming', d.no, true)}${part('No answer', d.silent)}`,
      html`${said ? html`<button class="btn" data-cp>Copy the list</button>` : ''}${d.canMail && d.silent.length ? html`<button class="btn pri" data-ml>Email ${d.silent.length} who have not answered</button>` : ''}`);
    const on = (s, f) => { const b = el.querySelector(s); if (b) b.onclick = f; };
    on('[data-cp]', () => copy([d.name + ', ' + nice(d.day)].concat([['Coming', d.yes], ['Maybe', d.maybe], ['Not coming', d.no]].filter(x => x[1].length).map(x => '\n' + x[0] + ' (' + x[1].length + ')\n' + x[1].map((p, i) => (i + 1) + '. ' + p.name).join('\n'))).join('\n'), 'List'));
    on('[data-ml]', async () => { if (!await confirmBox('Send the emails', d.silent.length + ' members get one email with the link to their page. Nobody gets it twice.', 'Send')) return; try { await run(null, 'evMail', d.id, true); closeLayer(); } catch (e) {} });
  }

  /* ================================================================ data pages (config) */
  const GM_ST = ['Applied', 'Hold', 'Agreement sent', 'Agreement signed', 'Complete', 'Rejected'];
  const TBL = {
    activities: { res: 'activities', title: 'Activity', one: 'activity', icon: 'calendar', sub: 'Every activity with its audience, duty and points',
      show: ['Activity ID', 'Activity Name', 'Date', 'Type', 'Wing', 'Project', 'Audience', 'Required', 'Duration (hrs)', 'Base Points', 'Mode'], facets: ['Type', 'Wing', 'Project', 'Required', 'Mode'],
      sort: { col: 'Date', dir: -1 },
      create: ['Activity Name', 'Date', 'Start Time', 'Location', 'Type', 'Wing', 'Project', 'Audience', 'Required', 'Series', 'Duration (hrs)', 'Base Points', 'People Reached', 'Mode', 'Note'],
      drawerActions: (v, ref) => [
        can('attendance', 'mark') ? { label: 'Take attendance', icon: 'check', run: () => { location.hash = '#/attendance/' + encodeURIComponent(v['Activity ID']); return false; } } : null,
        { label: 'Who is coming', icon: 'users', run: () => { whoComes(v['Activity ID']); return false; } },
        can('attendance', 'checkin') ? { label: 'Check-in QR', icon: 'qr', run: () => { showQr(v['Activity ID']); return false; } } : null,
        can('activities', 'delete') ? { label: 'Delete', icon: 'trash', tone: 'danger', run: async b => { if (!await confirmBox('Delete activity', 'Delete ' + v['Activity ID'] + '? Activities with attendance cannot be deleted.', 'Delete', true)) return false; await run(b, 'tabDelete', 'activities', ref); } } : null
      ].filter(Boolean) },
    'attendance-log': { res: 'attendance', title: 'Attendance row', one: 'row', icon: 'list', sub: 'The attendance record. Newest first.',
      show: ['Member ID', 'Name (auto)', 'Activity ID', 'Status', 'Role', 'Points Awarded', 'Recorded By', 'Recorded At'], facets: ['Activity ID', 'Status', 'Role'] },
    checkins: { res: 'checkins', title: 'Check-in', one: 'check-in', icon: 'qr', sub: 'Check-ins from the QR code or meeting link',
      show: ['Time', 'Activity ID', 'Kind', 'Member ID', 'Name (auto)', 'Phone Given', 'Status', 'Note'], facets: ['Activity ID', 'Status', 'Kind'] },
    recognition: { res: 'recognition', title: 'Recognition', one: 'recognition', icon: 'award', sub: 'From recommendation to hand-over. Approving gives the item number.',
      show: ['Recognition ID', 'Date', 'Member ID', 'Name', 'Award Title', 'Item', 'Item No.', 'Status', 'Recommended By'], facets: ['Item', 'Recognition Type', 'Period'],
      quick: { col: 'Status', values: ['Recommended', 'Approved', 'Issued', 'Rejected'] },
      create: ['Member ID', 'Recognition Type', 'Award Title', 'Item', 'Program / Activity', 'Period', 'Reason', 'Remarks'],
      drawerActions: (v, ref) => can('recognition', 'approve') ? [
        v.Status === 'Recommended' ? { label: 'Approve', tone: 'pri', run: b => run(b, 'tabSave', 'recognition', ref, { Status: 'Approved' }) } : null,
        v.Status === 'Approved' ? { label: 'Mark issued', run: b => run(b, 'tabSave', 'recognition', ref, { Status: 'Issued' }) } : null,
        v.Status === 'Recommended' ? { label: 'Reject', tone: 'danger', run: b => run(b, 'tabSave', 'recognition', ref, { Status: 'Rejected' }) } : null].filter(Boolean) : [] },
    leave: { res: 'leave', title: 'Leave', one: 'leave', icon: 'calendar', sub: 'Members ask on their page. Approved leave is marked by itself when you take attendance.',
      show: ['Leave ID', 'Name', 'From', 'To', 'Reason', 'Status', 'Decided By'], facets: ['Status'], quick: { col: 'Status', values: ['Pending', 'Approved', 'Rejected', 'Cancelled'] }, sort: { col: 'From', dir: -1 },
      create: ['Member ID', 'From', 'To', 'Reason', 'Status', 'Note'],
      drawerActions: (v, ref) => can('attendance', 'edit') && v.Status === 'Pending' ? [
        { label: 'Approve', tone: 'pri', run: (b, f) => run(b, 'tabSave', 'leave', ref, Object.assign({}, f, { Status: 'Approved' })) },
        { label: 'Not approved', tone: 'danger', run: (b, f) => run(b, 'tabSave', 'leave', ref, Object.assign({}, f, { Status: 'Rejected' })) }] : [] },
    contributions: { res: 'contributions', title: 'Contribution', one: 'contribution', icon: 'hand', sub: 'Work done outside events. Only approved rows count.',
      show: ['Contribution ID', 'Date', 'Member ID', 'Name (auto)', 'Wing', 'Task', 'Hours', 'Points', 'Status', 'Source'], facets: ['Wing', 'Source'],
      quick: { col: 'Status', values: ['Pending', 'Approved', 'Rejected'] }, create: ['Member ID', 'Date', 'Wing', 'Task', 'Hours', 'Points', 'Proof / Link', 'Note'],
      drawerActions: (v, ref) => can('contributions', 'approve') && v.Status === 'Pending' ? [
        { label: 'Approve', tone: 'pri', run: (b, f) => { const pts = f.Points !== undefined ? f.Points : v.Points; if (pts === '' || pts === undefined) { toast('Set the Points first.', 'bad'); return Promise.reject(); } return run(b, 'tabSave', 'contributions', ref, Object.assign({}, f, { Status: 'Approved' })); } },
        { label: 'Reject', tone: 'danger', run: (b, f) => run(b, 'tabSave', 'contributions', ref, Object.assign({}, f, { Status: 'Rejected' })) }] : [] },
    gm: { res: 'applications', title: 'GM application', one: 'application', icon: 'inbox', sub: 'Apply → agreement (Mon & Thu) → TrxID check → member added + welcome',
      show: ['Application ID', 'Applied On', 'Full Name', 'Phone', 'Email', 'Institution', 'Status', 'Payment', 'TrxID', 'Payment Method', 'Member ID'], facets: ['Payment', 'Area', 'Gender'],
      quick: { col: 'Status', values: GM_ST }, sort: { col: 'Applied On', dir: -1 },
      drawerTop: v => v.Payment === 'Pending' ? html`<div class="note warn" style="margin-bottom:14px">Check TrxID <b>${v.TrxID || 'not given'}</b> (${v['Payment Method'] || 'method not given'}) in bKash/Nagad. Verified adds the member and sends the welcome email.</div>` : '',
      drawerActions: (v, ref) => can('gm', 'verify') && v.Payment === 'Pending' ? [
        { label: 'Payment verified', tone: 'pri', run: async b => { if (!await confirmBox('Verify payment', 'This adds ' + v['Full Name'] + ' to 01 Members and queues the welcome email.', 'Verify and add')) return false; return run(b, 'tabSave', 'applications', ref, { Payment: 'Verified' }); } },
        { label: 'Payment problem', tone: 'danger', run: b => run(b, 'tabSave', 'applications', ref, { Payment: 'Problem' }) }] : [],
      tools: () => can('gm', 'send') ? html`<button class="btn sm" data-tool="gmAgreements">${ic('send')}Send agreements now</button>` : '' },
    ca: { res: 'ca', title: 'CA applicant', one: 'applicant', icon: 'star', sub: 'Screening, interviews, results, agreements and orientation',
      show: ['Application ID', 'Cohort', 'Applied On', 'Full Name', 'Phone', 'Institution', 'Age', 'Location', 'Eligibility', 'Reject Reason', 'Shortlisted', 'Interview Total', 'Decision', 'BOD Endorsed', 'Payment', 'Member ID'],
      facets: ['Cohort', 'Eligibility', 'Decision', 'Payment', 'Reject Reason'] },
    promotions: { res: 'promotions', title: 'CM / EM application', one: 'application', icon: 'up', sub: 'Each row shows the member\'s last 6 months',
      show: ['Application ID', 'Applied On', 'Track', 'Member ID', 'Full Name', 'Current Position', 'Participation (6m)', 'Hours (6m)', 'Violations (6m)', 'Eligibility', 'Decision', 'Wing', 'Payment', 'Done'],
      facets: ['Track', 'Eligibility', 'Decision', 'Payment'] },
    updates: { res: 'updates', title: 'Profile update', one: 'request', icon: 'edit', sub: 'Changes members asked for. Approving writes them to 01 Members.',
      show: ['Request ID', 'Date', 'Member ID', 'Name (auto)', 'Field', 'Current Value', 'New Value', 'Status', 'Note'], facets: ['Field', 'Source'],
      quick: { col: 'Status', values: ['Pending', 'Approved', 'Rejected'] },
      drawerTop: v => /phone|email|whatsapp/i.test(v.Field) ? html`<div class="note warn" style="margin-bottom:14px">Contact detail: call the member to confirm before approving.</div>` : '',
      drawerActions: (v, ref) => can('updates', 'approve') && v.Status === 'Pending' ? [
        { label: 'Approve', tone: 'pri', run: b => run(b, 'tabSave', 'updates', ref, { Status: 'Approved' }) },
        { label: 'Reject', tone: 'danger', run: (b, f) => run(b, 'tabSave', 'updates', ref, Object.assign({}, f, { Status: 'Rejected' })) }] : [] },
    'blood-requests': { res: 'requests', title: 'Blood request', one: 'request', icon: 'siren', sub: 'Every request and how it ended',
      show: ['Request ID', 'Date', 'Patient / Purpose', 'Hospital', 'Blood Group', 'Units', 'Contact', 'Required By', 'Status', 'Handled By', 'Note'], facets: ['Blood Group'],
      quick: { col: 'Status', values: ['Open', 'Donor found', 'Fulfilled', 'Cancelled'] }, noCreate: true,
      drawerActions: (v) => can('blood', 'send') && ['Open', 'Donor found'].indexOf(v.Status) >= 0 ? [{ label: 'Email ready donors', icon: 'send', tone: 'gold', run: async b => {
        const p = await api('bloodSend', v['Request ID'], false);
        if (!p.needConfirm) { toast(p.msg); return false; }
        if (!await confirmBox('Email donors', p.msg, 'Send')) return false;
        await run(b, 'bloodSend', v['Request ID'], true); } }] : [],
      tools: () => can('blood', 'create') ? html`<button class="btn sm pri" data-tool="logBlood">${ic('plus')}Log a request</button>` : '' },
    donations: { res: 'donations', title: 'Donation', one: 'donation', icon: 'drop', sub: 'Blood donations by members', show: ['Donation ID', 'Member ID', 'Name (auto)', 'Donation Date', 'Hospital / Location', 'Note'],
      facets: [], create: ['Member ID', 'Donation Date', 'Hospital / Location', 'Note'], sort: { col: 'Donation Date', dir: -1 } },
    outbox: { res: 'outbox', title: 'Email', one: 'email', icon: 'inbox', sub: 'Every email waits here and goes out in priority order', select: true,
      show: ['Mail ID', 'Created', 'Priority', 'Type', 'To', 'Name', 'Subject', 'Status', 'Tries', 'Sent At', 'Error'], facets: ['Type', 'Priority'],
      quick: { col: 'Status', values: ['Queued', 'Waits', 'Sent', 'Failed', 'Cancelled'] },
      bulk: () => can('emails', 'send') ? [{ label: 'Cancel', act: 'cancel' }, { label: 'Queue again', act: 'retry' }] : [],
      tools: () => can('emails', 'send') ? html`<button class="btn sm" data-tool="sendNow">${ic('send')}Send waiting now</button>` : '' },
    certrecords: { res: 'certificates', title: 'Certificate', one: 'certificate record', icon: 'cert', sub: '',
      show: ['Cert ID', 'Member ID', 'Name on Certificate', 'Certificate Type', 'Program / Event', 'Role', 'Issue Date', 'Valid Until', 'Status', 'Version'], facets: ['Certificate Type', 'Status', 'Program / Event'],
      create: ['Member ID', 'Name on Certificate', 'Email', 'Certificate Type', 'Program / Event', 'Activity ID', 'Role', 'Issue Date', 'Valid Until', 'Signatories', 'Issued By', 'Note'],
      drawerTop: v => html`<div class="note ${v.Status === 'Revoked' ? 'bad' : 'good'}" style="margin-bottom:14px"><b class="code">${v['Cert ID']}</b> · ${v.Status || 'Valid'}${v['Revoke Reason'] ? ' · ' + v['Revoke Reason'] : ''}</div>`,
      drawerActions: v => [
        can('certificates', 'revoke') && v.Status !== 'Revoked' ? { label: 'Revoke', tone: 'danger', run: async b => { const r = await askText('Revoke ' + v['Cert ID'], 'Reason (shown on the public verify page — short and polite)', 'Issued by mistake', 'Revoke'); if (!r) return false; await run(b, 'certRevoke', v['Cert ID'], r); } } : null,
        can('certificates', 'edit') && v.Status !== 'Revoked' ? { label: 'Reissue (new version)', run: async b => { const r = await askText('Reissue ' + v['Cert ID'], 'What changed? (the Cert ID stays the same)', 'Name spelling fixed', 'Reissue'); if (r === null) return false; await run(b, 'certReissue', v['Cert ID'], r); } } : null
      ].filter(Boolean) }
  };
  async function tablePage(key, mount, extra) {
    const cfg = TBL[key];
    put(mount, html`<div class="card"><div class="skel" style="height:22px;width:40%;margin-bottom:14px"></div><div class="skel" style="height:360px"></div></div>`);
    let data;
    try { data = await api('tabList', cfg.res); } catch (e) { put(mount, errorBox(e)); return; }
    const box = document.createElement('div'); box.className = 'card';
    put(mount, html`${extra || ''}`); mount.appendChild(box);
    const reload = () => tablePage(key, mount, extra);
    const bulkDefs = typeof cfg.bulk === 'function' ? cfg.bulk() : [];
    const tools = html`${cfg.tools ? cfg.tools() : ''}${data.canCreate && !cfg.noCreate ? html`<button class="btn sm pri" data-tool="create">${ic('plus')}New ${cfg.one}</button>` : ''}`;
    const tbl = Table(box, { data: data, show: cfg.show, facets: cfg.facets, quick: cfg.quick, sort: cfg.sort, csvName: key, tools: tools, select: !!cfg.select,
      bulk: bulkDefs.map(b => ({ label: b.label, run: async ids => { try { await run(null, 'outboxAction', b.act, ids); reload(); } catch (e) {} } })),
      onRow: r => rowDrawer(cfg, data, r, reload) });
    box.addEventListener('click', async e => {
      const t = e.target.closest('[data-tool]'); if (!t) return;
      const w = t.dataset.tool;
      if (w === 'create') createDrawer(cfg, data, reload);
      if (w === 'gmAgreements') { if (await confirmBox('Send agreements', 'Email the agreement form now to everyone still "Applied"? (It also goes out by itself every Monday and Thursday.)', 'Send')) { await run(t, 'gmAgreements').catch(() => {}); reload(); } }
      if (w === 'sendNow') { await run(t, 'outboxAction', 'sendNow', []).catch(() => {}); reload(); }
      if (w === 'logBlood') logBlood(reload);
    });
    if (AFTER[key]) AFTER[key](mount, box);
    return { data: data, tbl: tbl, reload: reload };
  }
  /** Other files add something above a table page: AFTER.gm = (page, table) => … It also runs after every reload. */
  const AFTER = {};
  const errorBox = e => html`<div class="card"><div class="empty">${ic('alert')}<b>${e.code === 'FORBIDDEN' ? 'Not available for your role' : 'Could not load this page'}</b>${e.message}</div></div>`;

  /* ================================================================ pages */
  const PAGES = {};
  const NAV = [
    ['Overview', [['dashboard', 'Dashboard', 'grid', 'dashboard', 'Everything that matters this week, in one place']]],
    ['People', [['members', 'Members', 'users', 'members', 'The member register with filters, bulk changes and export'], ['leaderboard', 'Leaderboard', 'trophy', 'leaderboard', 'Rankings and certificate eligibility from the attendance log'],
      ['alerts', 'HR alerts', 'alert', 'alerts', 'Who needs a call this week'], ['wings', 'Wings & cohorts', 'layers', 'reports', 'Wing, cohort and stage summary']]],
    ['Activities', [['activities', 'Activities', 'calendar', 'activities', ''], ['attendance', 'Mark attendance', 'check', 'attendance', 'Tick who came, then save'], ['leave', 'Leave', 'calendar', 'attendance', 'Who is away, and when'],
      ['attendance-log', 'Attendance log', 'list', 'attendance', ''], ['checkins', 'Check-ins & QR', 'qr', 'attendance', '']]],
    ['Recognition', [['recognition', 'Recognitions', 'award', 'recognition', ''], ['certificates', 'Certificates', 'cert', 'certificates', 'Credential records with verifiable Cert IDs'], ['contributions', 'Contributions', 'hand', 'contributions', '']]],
    ['Recruitment', [['gm', 'GM applications', 'inbox', 'gm', ''], ['ca', 'CA recruitment', 'star', 'ca', ''], ['promotions', 'CM / EM', 'up', 'promotions', ''], ['updates', 'Profile updates', 'edit', 'updates', '']]],
    ['Blood bank', [['blood', 'Find a donor', 'drop', 'blood', 'Compatible donors who can give now'], ['blood-requests', 'Blood requests', 'siren', 'blood', ''], ['donations', 'Donations', 'drop', 'blood', '']]],
    ['Reports', [['impact', 'Impact report', 'chart', 'reports', 'Numbers for sponsors, donors and annual reports'], ['health', 'Data health', 'pulse', 'health', 'Records that need fixing']]],
    ['Email', [['templates', 'Templates', 'mail', 'emails', 'Every email the system sends, with a live preview'], ['send-email', 'Send email', 'send', 'emails', 'One template to a group, safely'], ['outbox', 'Outbox', 'inbox', 'emails', '']]],
    ['Admin', [['settings', 'Settings & lists', 'sliders', 'settings', 'Every changing value and dropdown list of Aura OS'], ['access', 'Access control', 'shield', 'access', 'Who can sign in, and what each role can see and do'],
      ['handover', 'Handovers', 'up', 'members', 'When somebody passes a post to the next person'], ['audit', 'Audit log', 'list', 'audit', 'Every sign-in and change made in the portal'], ['system', 'System', 'server', 'system', 'Jobs, backups and health of the sheet']]]
  ];
  const NAVMAP = {}; NAV.forEach(g => g[1].forEach(x => { NAVMAP[x[0]] = { label: x[1], icon: x[2], mod: x[3], sub: x[4], act: x[5] }; }));
  /** Lets finance.js, tasks.js and cohort.js add their own menu groups. Items: [route, label, icon, module, subtitle, needed action]. */
  function addNav(group, items, before) {
    const at = before ? NAV.findIndex(g => g[0] === before) : -1, g = [group, items];
    const have = NAV.find(g => g[0] === group); if (have) have[1].push(...items); else if (at >= 0) NAV.splice(at, 0, g); else NAV.push(g);
    items.forEach(x => { NAVMAP[x[0]] = { label: x[1], icon: x[2], mod: x[3], sub: x[4], act: x[5] }; });
  }
  /** A page that is not in the menu (for example one project). */
  function addRoute(name, label, icon, mod, act) { NAVMAP[name] = { label: label, icon: icon, mod: mod, act: act, hidden: true }; }
  const navOk = info => !!info && (typeof info.act === 'function' ? info.act() : S.boot.visible.indexOf(info.mod) >= 0 && (!info.act || can(info.mod, info.act)));

  /* ---------- dashboard */
  PAGES.dashboard = async (m) => {
    const L = S.boot.lists, f = S.dashF, locked = S.boot.me.scope === 'wing' && !S.boot.me.owner;
    const hour = new Date().getHours(), hello = (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + ', ' + String(S.boot.me.name || '').split(' ')[0];
    const A = window.AuraApp, parts = { sys: () => html`<div id="d-sys" class="sysrow"></div>`, filters: () => html`<aside class="card filters"><h3>${ic('sliders')}Filters</h3><div class="fgrid-f">
        <div class="fld"><label class="f" for="df-period">Period</label><select class="input" id="df-period" data-df="period">${[['month', 'This month'], ['3m', 'Last 3 months'], ['6m', 'Last 6 months'], ['12m', 'Last 12 months'], ['all', 'All time']].map(o => html`<option value="${o[0]}" ${f.period === o[0] ? raw('selected') : ''}>${o[1]}</option>`)}</select></div>
        <div class="fld"><label class="f" for="df-wing">Wing</label><select class="input" id="df-wing" data-df="wing" ${locked ? raw('disabled') : ''}><option value="">All wings</option>${L.wings.map(w => html`<option ${f.wing === w || (locked && S.boot.me.wing === w) ? raw('selected') : ''}>${w}</option>`)}</select></div>
        <div class="fld"><label class="f" for="df-stage">Stage</label><select class="input" id="df-stage" data-df="stage"><option value="">All stages</option>${L.stages.map(w => html`<option ${f.stage === w ? raw('selected') : ''}>${w}</option>`)}</select></div>
        <div class="fld"><label class="f" for="df-gender">Gender</label><select class="input" id="df-gender" data-df="gender"><option value="">All</option>${['Female', 'Male', 'Other'].map(w => html`<option ${f.gender === w ? raw('selected') : ''}>${w}</option>`)}</select></div>
      </div><button class="btn sm" data-clearf>${ic('refresh')}Clear filters</button>
      <div class="live"><i></i><span id="d-upd">Loading live data…</span></div></aside>`, kpis: () => html`<div id="d-kpis">${dashSkeleton(0)}</div>`, cards: () => html`<div id="d-cards" class="dg">${dashSkeleton(1)}</div>`, mail: () => html`<div id="d-mail"></div>` };
    put(m, html`<div class="dash" id="d-main"><header class="ov-hi ov-hr"><div><h2>${hello}</h2><p>${nice(today())}. This is The Aura today.</p></div>${A.menuNow && S.boot.look ? html`<a class="btn sm" href="#/look/dashboard" data-noprint>${ic('sliders')}Arrange</a>` : ''}</header>${dashNow(DASH.parts).map(p => parts[p[0]]())}</div>`);
    if (A.dashPack) A.dashPack();
    if (m.querySelector('.filters')) m.querySelector('.filters').addEventListener('change', e => { const k = e.target.dataset.df; if (k) { S.dashF[k] = e.target.value; loadDash(); } });
    if (m.querySelector('[data-clearf]')) m.querySelector('[data-clearf]').onclick = () => { S.dashF = { period: ((A.look ? A.look().dash : 0) || {}).period || '3m' }; route(); };
    loadDash();
    const sys = dashNow((A.systems || []).filter(x => x.show()).map(x => ['sys:' + x.href, x])).map(x => x[1]);
    if (sys.length && $('#d-sys')) { $('#d-sys').style.setProperty('--n', [4, 3, 5].find(c => sys.length % c === 0) || (sys.length % 4 === 3 ? 4 : sys.length < 4 ? sys.length : 3)); put($('#d-sys'), html`${sys.map((x, i) => html`<a class="card sys" href="#/${x.href}" id="sys-${i}"><div class="sys-h">${ic(x.icon)}<b>${x.label}</b><span class="sp"></span>${ic('arrow')}</div><div class="sys-b"><div class="skel" style="height:38px"></div></div></a>`)}`);
      sys.forEach((x, i) => x.load().then(h => put($('#sys-' + i + ' .sys-b'), h)).catch(e => put($('#sys-' + i + ' .sys-b'), html`<span class="small muted">${e.message}</span>`))); }
  };
  const dashSkeleton = n => n ? html`${[1, 2, 3].map(() => html`<div class="card" data-size="m"><div class="skel" style="height:230px"></div></div>`)}` : html`<div class="kpis">${[1, 2, 3, 4, 5].map(() => html`<div class="card kpi"><div class="skel" style="height:14px;width:60%"></div><div class="skel" style="height:30px;width:45%;margin-top:10px"></div></div>`)}</div>`;
  /** What the dashboard is made of. A person hides, orders and sizes it on the page "Look and layout" (v3-look.js). */
  const DASH = { parts: [['sys', 'Systems'], ['filters', 'Filters'], ['kpis', 'Key numbers'], ['cards', 'Charts and lists'], ['mail', 'Email today']],
    kpis: [['kpi:active', 'Active members'], ['kpi:hours', 'Volunteer hours'], ['kpi:held', 'Activities held'], ['kpi:rate', 'Attendance rate'], ['kpi:donors', 'Donors ready now']],
    cards: [['c:rate', 'Attendance rate by month', 'm'], ['c:stage', 'Active members by stage', 'm'], ['c:join', 'Joins vs exits', 'm'], ['c:hrs', 'Volunteer hours by month', 'm'], ['c:type', 'Activities by type', 'm'], ['c:wing', 'Wing performance', 'm'], ['c:att', 'Needs attention', 's'], ['c:up', 'Coming up', 's'], ['c:top', 'Top volunteers', 's'], ['c:recent', 'Recent changes', 's']] };
  const dashNow = list => window.AuraApp.dashNow ? window.AuraApp.dashNow(list, x => x[0]) : list;
  async function loadDash() {
    const box = $('#d-main'); if (!box) return; const parts = () => ['#d-kpis', '#d-cards', '#d-mail'].map(x => $(x)).filter(Boolean), dim = v => parts().forEach(x => { x.style.opacity = v; });
    dim('.55');
    let d;
    try { d = await api('dashboard', S.dashF); } catch (e) { const p = parts(); dim(''); p.forEach((x, i) => put(x, i ? '' : errorBox(e))); return; }
    if (!$('#d-main')) return;
    dim('');
    const k = d.kpi, per = { month: 'this month', '3m': 'last 3 months', '6m': 'last 6 months', '12m': 'last 12 months', all: 'all time' }[d.filters.period];
    const tr = d.trend, labs = tr.map(t => monLab(t.m)), full = tr.map(t => nice(t.m + '-01').replace(/^1 /, ''));
    const rates = tr.map(t => t.rate), avgRate = rates.filter(v => v !== null);
    if ($('#d-upd')) put($('#d-upd'), html`Updated ${d.updated}`);
    const kpi = (lab, val, sub, icn, tn, cls) => html`<div class="card kpi"><div class="lab">${lab}</div><div class="ic tone-${tn}">${ic(icn)}</div><div class="val">${val}</div><div class="trend ${cls || ''}">${sub}</div></div>`;
    const size = k => { const c = DASH.cards.find(x => x[0] === k); return window.AuraApp.dashSize ? window.AuraApp.dashSize(k, c[2]) : c[2]; };
    const KPI = {
      'kpi:active': () => kpi('Active members', num(k.active, 0), html`${k.joins ? '+' + k.joins : 'No'} joined · ${k.exits} left · ${per}`, 'users', 1, k.joins >= k.exits ? 'up' : 'down'),
      'kpi:hours': () => kpi('Volunteer hours', num(k.hours), html`${num(k.eventHours)} at activities · ${num(k.contribHours)} other work`, 'clock', 2),
      'kpi:held': () => kpi('Activities held', num(k.activities, 0), html`${num(k.people, 0)} members took part`, 'calendar', 3),
      'kpi:rate': () => kpi('Attendance rate', k.rate === null ? '—' : raw(esc(num(k.rate)) + '<small>%</small>'), html`Present or late, ${per}`, 'check', 5),
      'kpi:donors': () => kpi('Donors ready now', num(k.donorsReady, 0), html`${k.birthdays} birthdays this month`, 'drop', 4)
    }, CARD = {
      'c:rate': () => html`<div class="card" data-size="${size('c:rate')}"><div class="card-h"><div><h3>${ic('pulse')}Attendance rate by month</h3><div class="sub">Share of expected people who came</div></div><span class="tag">Avg ${avgRate.length ? num(avgRate.reduce((a, b) => a + b, 0) / avgRate.length) + '%' : '—'}</span></div><div class="chart" id="c-rate"></div></div>`,
      'c:stage': () => html`<div class="card" data-size="${size('c:stage')}"><div class="card-h"><div><h3>${ic('users')}Active members by stage</h3><div class="sub">Who is active right now</div></div><span class="tag">${num(k.active, 0)} active</span></div><div id="c-stage"></div></div>`,
      'c:join': () => html`<div class="card" data-size="${size('c:join')}"><div class="card-h"><div><h3>${ic('up')}Joins vs exits</h3><div class="sub">New members and members who left, by month</div></div><span class="tag">${num(tr.reduce((a, t) => a + t.joins - t.exits, 0), 0) > 0 ? '+' : ''}${num(tr.reduce((a, t) => a + t.joins - t.exits, 0), 0)} net</span></div><div class="chart" id="c-join"></div>
          <div class="legend"><span><i style="background:var(--s1)"></i>Joined</span><span><i style="background:var(--s4)"></i>Left</span></div></div>`,
      'c:hrs': () => html`<div class="card" data-size="${size('c:hrs')}"><div class="card-h"><div><h3>${ic('clock')}Volunteer hours by month</h3><div class="sub">Activities plus approved contributions</div></div><span class="tag">${num(tr.reduce((a, t) => a + t.hrs, 0))} hrs</span></div><div class="chart" id="c-hrs"></div></div>`,
      'c:type': () => html`<div class="card" data-size="${size('c:type')}"><div class="card-h"><div><h3>${ic('calendar')}Activities by type</h3><div class="sub">${per[0].toUpperCase() + per.slice(1)}</div></div><span class="tag">${num(k.activities, 0)} held</span></div><div id="c-type"></div></div>`,
      'c:wing': () => html`<div class="card" data-size="${size('c:wing')}"><div class="card-h"><div><h3>${ic('layers')}Wing performance</h3><div class="sub">Average points per active member, ${per}</div></div><span class="tag">Best: ${d.wingPerf.slice().sort((a, b) => b.avg - a.avg)[0] ? d.wingPerf.slice().sort((a, b) => b.avg - a.avg)[0].wing.split(' ')[0] : '—'}</span></div><div id="c-wing"></div>
          <div class="sub" style="margin-top:12px">${d.wingPerf.map(w => w.wing.split(' ')[0] + ': ' + num(w.hrs) + ' hrs').join(' · ')}</div></div>`,
      'c:att': () => html`<div class="card" data-size="${size('c:att')}"><div class="card-h"><div><h3>${ic('alert')}Needs attention</h3><div class="sub">Click to open the list</div></div></div><ul class="att">${d.attention.map(a => html`<li><a href="#/${a.route}">${a.label}<span class="cnt ${a.count ? '' : 'z'}">${a.count}</span></a></li>`)}</ul></div>`,
      'c:up': () => html`<div class="card" data-size="${size('c:up')}"><div class="card-h"><div><h3>${ic('calendar')}Coming up</h3><div class="sub">Next 30 days</div></div></div>${d.upcoming.length ? d.upcoming.map(a => html`<div class="list-i"><div class="when"><b>${+a.day.slice(8, 10)}</b><small>${monLab(a.day)}</small></div><div class="t"><b title="${a.name}">${a.name}</b><small class="one">${[a.type, a.wing, a.audience].filter(Boolean).join(' · ')}</small>${a.required === 'Mandatory' ? html`<small class="one" style="color:var(--good);font-weight:700">Mandatory</small>` : ''}</div></div>`) : html`<div class="empty">Nothing scheduled. Add activities to see them here.</div>`}</div>`,
      'c:top': () => html`<div class="card" data-size="${size('c:top')}"><div class="card-h"><div><h3>${ic('trophy')}Top volunteers</h3><div class="sub">Most hours, ${per}</div></div></div><div id="c-top"></div></div>`,
      'c:recent': () => html`<div class="card" data-size="${size('c:recent')}"><div class="card-h"><div><h3>${ic('list')}Recent changes</h3><div class="sub">Joins, promotions and exits</div></div></div>${d.recent.length ? d.recent.map(r => html`<div class="list-i"><span class="avatar">${initials(r.name)}</span><div class="t"><b>${r.name || r.id}</b><small class="one">${r.event}${r.to ? ' → ' + r.to : ''}</small><small class="one">${nice(r.day)}</small></div></div>`) : html`<div class="empty">No recent changes.</div>`}</div>`
    }, ks = dashNow(DASH.kpis).map(x => x[0]);
    if ($('#d-kpis')) put($('#d-kpis'), html`<div class="kpis" style="--k:${Math.max(ks.length, 1)}">${ks.map(k => KPI[k]())}</div>`);
    if ($('#d-cards')) { put($('#d-cards'), html`${dashNow(DASH.cards).map(x => CARD[x[0]]())}`); if (window.AuraApp.dashPack) window.AuraApp.dashPack(); }
    if ($('#d-mail')) put($('#d-mail'), html`<div class="card row sb small"><span>${ic('mail')} Email today: <b>${d.email.today}</b> sent · <b>${d.email.waiting}</b> waiting · <b class="${d.email.failed ? '' : ''}">${d.email.failed}</b> failed</span><span>Recruitment mode: <b>${d.recruitmentMode || '—'}</b></span><span class="muted">Period: ${nice(d.filters.from)} – ${nice(d.filters.to)}</span></div>`);
    lineChart($('#c-rate'), labs, [{ name: 'Attendance rate', values: rates }], { fmt: v => num(v, 0) + '%', max: 100, full: full, label: 'Attendance rate by month' });
    if ($('#c-stage')) donut($('#c-stage'), d.byStage, { center: 'active', label: 'Active members by stage' });
    barChart($('#c-join'), labs, [{ name: 'Joined', values: tr.map(t => t.joins), color: 'var(--s1)' }, { name: 'Left', values: tr.map(t => t.exits), color: 'var(--s4)' }], { full: full, label: 'Joins vs exits' });
    barChart($('#c-hrs'), labs, [{ name: 'Hours', values: tr.map(t => t.hrs), color: 'var(--s2)' }], { full: full, label: 'Volunteer hours by month' });
    if ($('#c-type')) donut($('#c-type'), d.byType, { center: 'activities', label: 'Activities by type' });
    if ($('#c-wing')) hbars($('#c-wing'), d.wingPerf.map(w => ({ k: w.wing, v: w.avg })), { color: 'var(--s1)' });
    if ($('#c-top')) put($('#c-top'), d.top.length ? html`${d.top.map((t, i) => html`<div class="list-i"><span class="rank ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</span><div class="t">${can('members', 'view') ? html`<a href="#/member/${encodeURIComponent(t.id)}"><b>${t.name}</b></a>` : html`<b>${t.name}</b>`}<small>${t.id}</small></div><b>${num(t.hrs)} h</b></div>`)}` : html`<div class="empty">No hours recorded in this period.</div>`);
  }

  /* ---------- members */
  PAGES.members = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:420px"></div></div>`);
    let d;
    try { await membersLite(true); d = S.membersFull; } catch (e) { put(m, errorBox(e)); return; }
    const L = S.boot.lists, box = document.createElement('div'); box.className = 'card';
    d.key = 'Member ID';
    const ci = n => d.cols.indexOf(n);
    const statusCounts = {}; d.rows.forEach(r => { const s = r[ci('Status')] || 'Not set'; statusCounts[s] = (statusCounts[s] || 0) + 1; });
    put(m, ''); m.appendChild(box);
    const tools = html`${ci('Phone') >= 0 || ci('WhatsApp') >= 0 ? html`<button class="btn sm" data-tool="phones" title="Copy every phone number of the filtered list, ready for a WhatsApp group">${ic('phone')}Copy numbers</button>` : ''}
      ${can('members', 'create') ? html`<button class="btn sm" data-tool="import">${ic('upload')}Import</button><button class="btn sm pri" data-tool="add">${ic('plus')}Add member</button>` : ''}`;
    const bulk = [];
    if (can('members', 'bulk')) bulk.push({ label: 'Change a field…', run: ids => bulkChange(ids) });
    const T = Table(box, { data: d, csvName: 'members', select: can('members', 'bulk'), bulk: bulk, tools: tools, sort: { col: 'Full Name', dir: 1 },
      show: ['Member ID', 'Full Name', 'Current Stage', 'Cohort', 'Wing', 'Status', 'Phone', 'Points', 'Hours', 'Participation %', 'Last Seen'],
      facets: ['Status', 'Current Stage', 'Cohort', 'Wing', 'Area', 'Gender', 'Blood Group'], filterDefault: { Status: 'Active' }, saveAs: 'members', views: memberViews(),
      render: { 'Full Name': (v, r) => html`<span class="row" style="gap:8px;flex-wrap:nowrap"><span class="avatar">${initials(v)}</span><b>${v}</b></span>`, 'Status': v => pill(v), 'Former': v => v ? html`<span class="pill warn">${formerLabel(v)}</span>` : '', 'Missing': v => v ? html`<span class="pill bad">${v}</span>` : '', 'Joining Date': v => v ? nice(v) : '', 'CM Term End': v => v ? nice(v) : '', 'Last Seen': v => v ? nice(v) : html`<span class="muted">never</span>`, 'Participation %': v => v === null || v === '' ? '—' : num(v, 0) + '%' },
      onRow: r => { location.hash = '#/member/' + encodeURIComponent(r['Member ID']); } });
    box.addEventListener('click', e => {
      const t = e.target.closest('[data-tool]'); if (!t) return;
      if (t.dataset.tool === 'add') addMember();
      if (t.dataset.tool === 'import') importMembers();
      if (t.dataset.tool === 'phones') {
        const list = api.last || [], ph = [];
        list.forEach(r => { const p = String(r['WhatsApp'] || r['Phone'] || '').replace(/\D/g, '').replace(/^880/, '0'); if (/^0\d{10}$/.test(p) && ph.indexOf(p) < 0) ph.push(p); });
        if (!ph.length) toast('No phone numbers in this list.', 'bad'); else copy(ph.join(', '), ph.length + ' phone numbers');
      }
    });
    function bulkChange(ids) {
      const fields = ['Status', 'Current Stage', 'Wing', 'Cohort', 'Area'].filter(f => ci(f) >= 0);
      const opt = { 'Status': L.statuses, 'Current Stage': L.stages, 'Wing': L.wings, 'Cohort': L.cohorts, 'Area': L.areas };
      const el = modal('Change ' + ids.length + ' member(s)', 'Stage, status and wing changes are logged in 02 Journey with today\'s date.',
        html`<div class="fgrid"><div><label class="f">Field</label><select class="input" id="bf">${fields.map(f => html`<option>${f}</option>`)}</select></div><div><label class="f">New value</label><select class="input" id="bv"></select></div></div>`,
        html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Apply to ${ids.length}</button>`);
      const fill = () => put($('#bv'), html`${(opt[$('#bf').value] || []).map(v => html`<option>${v}</option>`)}`);
      $('#bf').onchange = fill; fill();
      el.querySelector('[data-c]').onclick = closeLayer;
      el.querySelector('[data-ok]').onclick = async e => { try { await run(e.currentTarget, 'membersBulk', ids, $('#bf').value, $('#bv').value); closeLayer(); PAGES.members(m); } catch (x) {} };
    }
  };
  /** Ready lists above the member table: the questions HR asks every week. */
  function memberViews() {
    const plus = n => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, now = today(), day = v => String(v || '').slice(0, 10);
    const on = r => r['Status'] === 'Active';
    return [
      { name: 'Missed 3 in a row', hint: 'Absent at the last three or more activities recorded for them', test: r => on(r) && r['Missed in a Row'] >= 3, cols: ['Missed in a Row'], sort: { col: 'Missed in a Row', dir: -1 } },
      { name: 'CM term ends in 30 days', hint: 'Core Members to renew or thank', test: r => on(r) && r['Current Stage'] === 'Core Member' && day(r['CM Term End']) >= now && day(r['CM Term End']) <= plus(30), cols: ['CM Term End'], sort: { col: 'CM Term End', dir: 1 } },
      { name: 'Former Core Members', hint: 'They were Core Members before, also those who left', test: r => r['Former'] === 'Core Member', f: { Status: '' }, cols: ['Former', 'CM Term End'] },
      { name: 'Phone or email missing', hint: 'Emails and WhatsApp messages do not reach them', test: r => on(r) && !!r['Missing'], cols: ['Missing'] },
      { name: 'Joined in the last 30 days', test: r => on(r) && day(r['Joining Date']) > plus(-30) && day(r['Joining Date']) <= now, cols: ['Joining Date'], sort: { col: 'Joining Date', dir: -1 } },
      { name: 'Never came', hint: 'Active, but no activity on record', test: r => on(r) && !r['Last Seen'], cols: ['Joining Date'], sort: { col: 'Joining Date', dir: 1 } }];
  }
  function memberFormFields() {
    const L = S.boot.lists, hide = S.boot.me.hide || [];
    return [['Full Name', 'text'], ['Phone', 'text', null, '01XXXXXXXXX'], ['WhatsApp', 'text', null, '01XXXXXXXXX'], ['Personal Email', 'text'], ['Gender', 'text', ['Male', 'Female', 'Other', 'Prefer not to say']],
      ['Date of Birth', 'date'], ['Current Stage', 'text', L.stages], ['Cohort', 'text', L.cohorts], ['Wing', 'text', L.wings], ['Area', 'text', L.areas], ['Institution', 'text'], ['Education Level', 'text'], ['Department', 'text'],
      ['Blood Group', 'text', L.blood], ['Willing to Donate', 'text', ['Yes', 'No']], ['T-Shirt Size', 'text', L.tshirt]].filter(f => hide.indexOf(f[0].toLowerCase()) < 0);
  }
  function addMember() {
    const el = drawer('Add a member', 'A Member ID is given automatically. The join is logged in 02 Journey.',
      html`<div class="fgrid">${memberFormFields().map(f => field(f[0], f[0] === 'Current Stage' ? 'General Member' : '', { type: f[1], options: f[2], ph: f[3] }))}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Add member</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => {
      const v = readForm(el); Object.keys(v).forEach(k => { if (!v[k]) delete v[k]; });
      try { const r = await run(e.currentTarget, 'memberCreate', v); closeLayer(); S.members = null; location.hash = '#/member/' + encodeURIComponent(r.id); } catch (x) {}
    };
  }
  function importMembers() {
    const el = modal('Import members', 'Paste rows from a sheet: the first row must be the headers (e.g. Full Name, Phone, Personal Email, Current Stage, Cohort, Wing, Area, Blood Group, Institution).',
      html`<textarea class="input code" id="imp" style="min-height:220px" placeholder="Full Name&#9;Phone&#9;Current Stage&#10;Nadia Islam&#9;01712345678&#9;General Member"></textarea><div class="sub" style="margin-top:8px">The same phone number twice is skipped. At most 500 rows at a time.</div><div id="impv" class="small" style="margin-top:8px"></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Import</button>`, true);
    const parse = () => { const lines = $('#imp').value.split(/\r?\n/).filter(l => l.trim()); if (lines.length < 2) return []; const sep = lines[0].indexOf('\t') >= 0 ? '\t' : ','; const H = lines[0].split(sep).map(x => x.trim());
      return lines.slice(1).map(l => { const c = l.split(sep), o = {}; H.forEach((h, i) => { if (h && c[i] !== undefined && c[i].trim()) o[h] = c[i].trim(); }); return o; }).filter(o => o['Full Name']); };
    $('#imp').oninput = debounce(() => { const r = parse(); put($('#impv'), r.length ? html`<span class="pill good">${r.length} row(s) ready</span>` : html`<span class="muted">Need a header row with "Full Name".</span>`); }, 200);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => { const rows = parse(); if (!rows.length) { toast('Nothing to import.', 'bad'); return; } try { const r = await run(e.currentTarget, 'membersImport', rows); if (r.skipped.length) toast('Skipped: ' + r.skipped.slice(0, 5).join('; '), 'bad'); closeLayer(); S.members = null; PAGES.members($('#content')); } catch (x) {} };
  }

  /* ---------- member profile */
  PAGES.member = async (m, id) => {
    put(m, html`<div class="card"><div class="skel" style="height:120px"></div></div><div class="card" style="margin-top:16px"><div class="skel" style="height:300px"></div></div>`);
    let d;
    try { d = await api('memberGet', id); } catch (e) { put(m, errorBox(e)); return; }
    const p = d.profile, s = d.stats;
    setTitle(d.name, d.id + (p['Current Stage'] ? ' · ' + p['Current Stage'] : ''), 'user');
    const tabs = [['history', 'Activity (' + d.history.length + ')'], ['profile', 'Details'], ['journey', 'Journey'], ['recog', 'Recognition (' + (d.recognitions.length + d.certificates.length) + ')'], ['contrib', 'Contributions (' + d.contributions.length + ')'], ['blood', 'Blood']];
    put(m, html`<div class="stack">
      <div class="card"><div class="prof"><div class="big">${initials(d.name)}</div><div style="flex:1;min-width:220px"><h2>${d.name}</h2>
        <div class="row" style="margin-top:6px">${[p['Current Stage'], p['Cohort'], p['Wing']].filter(Boolean).map(x => html`<span class="pill brand">${x}</span>`)}${pill(p['Status'])}${d.former && !/^former/i.test(p['Status']) ? html`<span class="pill warn">${formerLabel(d.former)}</span>` : ''}${d.missed >= 3 && p['Status'] === 'Active' ? html`<span class="pill bad">Missed ${d.missed} in a row</span>` : ''}<span class="muted small">${d.id}${s.days !== null ? ' · ' + num(s.days, 0) + ' days with The Aura' : ''}${s.lastSeen ? ' · last seen ' + nice(s.lastSeen) : ''}</span></div>
        ${d.alerts.length ? html`<div class="row" style="margin-top:8px">${d.alerts.map(a => html`<span class="pill ${tone(a.type)}">${a.type}: ${a.detail}</span>`)}</div>` : ''}</div>
        <div class="row">${p['WhatsApp'] || p['Phone'] ? html`<a class="btn sm" target="_blank" rel="noopener" href="${waLink(p['WhatsApp'] || p['Phone']) || '#'}">${ic('phone')}WhatsApp</a>` : ''}
          ${d.editable ? html`<button class="btn sm" data-a="move">${ic('up')}Promotion / exit</button>` : ''}
          ${d.link ? html`<button class="btn sm" data-a="link">${ic('link')}Personal link</button>` : ''}</div></div>
        <div class="mini" style="margin-top:16px"><div><small>Points</small><b>${num(s.pts)}</b></div><div><small>Volunteer hours</small><b>${num(s.hrs)}</b></div><div><small>Participation</small><b>${s.part === null ? '—' : s.part + '%'}</b></div>
          <div><small>Duties done</small><b>${s.duty === null ? '—' : s.duty + '%'}</b></div><div><small>Times led</small><b>${num(s.led, 0)}</b></div><div><small>Violations</small><b style="color:${raw(s.viol ? 'var(--bad)' : 'inherit')}">${num(s.viol, 0)}</b></div></div></div>
      <div class="grid g2"><div class="card"><div class="card-h"><div><h3>${ic('chart')}Points by month</h3><div class="sub">Last 12 months</div></div><span class="tag">${num(d.trend.reduce((a, t) => a + t.pts, 0))} pts</span></div><div class="chart" id="mp-pts"></div></div>
        <div class="card"><div class="card-h"><div><h3>${ic('clock')}Hours by month</h3><div class="sub">At activities</div></div><span class="tag">${num(d.trend.reduce((a, t) => a + t.hrs, 0))} hrs</span></div><div class="chart" id="mp-hrs"></div></div></div>
      <div class="card"><div class="tabs">${tabs.map((t, i) => html`<button data-tab="${t[0]}" class="${i ? '' : 'on'}">${t[1]}</button>`)}</div><div id="mtab"></div></div></div>`);
    barChart($('#mp-pts'), d.trend.map(t => monLab(t.m)), [{ name: 'Points', values: d.trend.map(t => t.pts), color: 'var(--s1)' }], { h: 180, labels: true });
    lineChart($('#mp-hrs'), d.trend.map(t => monLab(t.m)), [{ name: 'Hours', values: d.trend.map(t => t.hrs), color: 'var(--s2)' }], { h: 180 });
    const T = {
      history: () => d.history.length ? html`<div class="twrap"><table class="t"><thead><tr><th class="nos">Activity</th><th class="nos">Date</th><th class="nos">Type</th><th class="nos">Status</th><th class="nos">Role</th><th class="nos num">Points</th><th class="nos num">Hours</th></tr></thead><tbody>${d.history.map(h => html`<tr><td>${h.name}</td><td>${nice(h.day)}</td><td>${h.type}</td><td>${pill(h.status)}</td><td>${h.role}</td><td class="num">${num(h.pts)}</td><td class="num">${num(h.hrs)}</td></tr>`)}</tbody></table></div>` : html`<div class="empty">No activity recorded yet.</div>`,
      profile: () => {
        const keys = Object.keys(p);
        if (!d.editable) return html`<dl class="kv">${keys.map(k => html`<dt>${k}</dt><dd>${p[k] === '' ? '—' : p[k]}</dd>`)}</dl>`;
        const L = S.boot.lists, opt = { 'Current Stage': L.stages, 'Joined As': L.stages, 'Cohort': L.cohorts, 'Wing': L.wings, 'Status': L.statuses, 'Area': L.areas, 'Blood Group': L.blood, 'Willing to Donate': ['Yes', 'No'], 'Gender': ['Male', 'Female', 'Other', 'Prefer not to say'], 'T-Shirt Size': L.tshirt, 'Data Consent': ['Yes', 'No'] };
        return html`<div class="fgrid" id="pform">${keys.map(k => field(k, p[k], { ro: k === 'Member ID', options: opt[k], type: /date|term (start|end)/i.test(k) ? 'date' : 'text' }))}</div><div class="row" style="justify-content:flex-end;margin-top:14px"><span class="muted small">Stage, status and wing changes are logged in 02 Journey.</span><button class="btn pri" data-a="saveprof">Save details</button></div>`;
      },
      journey: () => d.journey.length || (d.held || []).length ? html`${(d.held || []).length ? html`<h4 class="held-h">Roles held</h4><div class="held">${d.held.map(h => html`<div class="${h.to ? '' : 'on'}"><b>${h.stage}</b><small>${h.from ? nice(h.from) : 'Start not recorded'} to ${h.to ? nice(h.to) : 'now'}</small></div>`)}</div><h4 class="held-h">Everything recorded</h4>` : ''}<div class="tl">${d.journey.map(j => html`<div><b>${j.event}</b>${j.from || j.to ? html` · ${j.from || '—'} → ${j.to || '—'}` : ''}<div class="muted small">${nice(j.day)}${j.note ? ' · ' + j.note : ''}</div></div>`)}</div>` : html`<div class="empty">No journey events.</div>`,
      recog: () => html`<h3 style="margin:0 0 8px">Recognitions</h3>${d.recognitions.length ? d.recognitions.map(r => html`<div class="list-i"><span class="avatar">${ic('award')}</span><div class="t"><b>${r.title}</b><small>${[r.item, r.itemNo, nice(r.day)].filter(Boolean).join(' · ')}</small></div>${pill(r.status)}</div>`) : html`<p class="muted">None yet.</p>`}
        <h3 style="margin:16px 0 8px">Certificates</h3>${d.certificates.length ? d.certificates.map(c => html`<div class="list-i"><span class="avatar">${ic('cert')}</span><div class="t"><b>${c.type} · ${c.program}</b><small class="code">${c.id} · ${nice(c.day)}</small></div>${pill(c.status)}</div>`) : html`<p class="muted">None yet.</p>`}`,
      contrib: () => d.contributions.length ? d.contributions.map(c => html`<div class="list-i"><div class="t"><b>${c.task}</b><small>${nice(c.day)} · ${num(c.hrs)} hrs${c.pts !== '' ? ' · ' + c.pts + ' pts' : ''}</small></div>${pill(c.status)}</div>`) : html`<div class="empty">No contributions shared yet.</div>`,
      blood: () => html`<dl class="kv"><dt>Blood group</dt><dd><b>${d.blood.group || 'Not on record'}</b></dd><dt>Donations</dt><dd>${d.donations.length}</dd><dt>Last donated</dt><dd>${d.blood.last ? nice(d.blood.last) : 'Never'}</dd><dt>Can donate</dt><dd>${d.blood.canDonate ? pill('Yes') : 'From ' + nice(d.blood.next)}</dd></dl>
        ${d.donations.length ? html`<div style="margin-top:14px">${d.donations.map(x => html`<div class="list-i"><span class="avatar">${ic('drop')}</span><div class="t"><b>${nice(x.day)}</b><small>${x.place || ''} ${x.note ? '· ' + x.note : ''}</small></div></div>`)}</div>` : ''}`
    };
    const show = k => { $$('[data-tab]', m).forEach(b => b.classList.toggle('on', b.dataset.tab === k)); put($('#mtab'), T[k]()); };
    show('history');
    m.addEventListener('click', async e => {
      const t = e.target.closest('[data-tab],[data-a]'); if (!t) return;
      if (t.dataset.tab) show(t.dataset.tab);
      if (t.dataset.a === 'saveprof') { const ch = readForm($('#pform'), p); if (!Object.keys(ch).length) return toast('Nothing changed.'); try { await run(t, 'memberUpdate', d.id, ch); S.members = null; route(); } catch (x) {} }
      if (t.dataset.a === 'move') moveMember(d, () => route());
      if (t.dataset.a === 'link') linkBox(d);
    });
  };
  function moveMember(d, after) {
    const L = S.boot.lists, opts = L.stages.concat(L.statuses.filter(x => L.stages.indexOf(x) < 0));
    const el = modal('Promotion or exit · ' + d.name, 'Nothing is deleted. The change and today\'s date go to 02 Journey.',
      html`<div class="fgrid"><div><label class="f">New stage or status</label><select class="input" id="mv-to">${opts.map(o => html`<option>${o}</option>`)}</select></div>
        <div><label class="f">Wing (needed for Core / Executive Members)</label><select class="input" id="mv-w"><option value="">Keep ${d.profile.Wing || 'none'}</option>${L.wings.map(w => html`<option>${w}</option>`)}</select></div>
        <div class="full"><label class="f">Note</label><input class="input" id="mv-n" placeholder="e.g. CM recruitment Dec–May"></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Record</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => { try { await run(e.currentTarget, 'memberMove', d.id, $('#mv-to').value, $('#mv-w').value, $('#mv-n').value); closeLayer(); S.members = null; after(); } catch (x) {} };
  }
  async function linkBox(d) {
    const info = d.link.none ? 'No personal link yet. Making one is safe.' : 'Link since ' + nice(d.link.since) + (d.link.last ? ' · last opened ' + d.link.last : ' · not opened yet');
    const el = modal('Personal member page link', info, html`<div id="lk" class="field-ro code">Press "Show link" to see it.</div><p class="sub">Send it only to ${d.name}. "Reset" stops the old link at once and emails the new one.</p>`,
      html`<button class="btn danger" data-r>Reset link</button><button class="btn" data-s>Show link</button><button class="btn pri" data-cp>Copy link</button>`);
    let url = '';
    const get = async b => { if (!url) { const r = await run(b, 'memberLink', d.id); url = r.url; put($('#lk'), url); } return url; };
    el.querySelector('[data-s]').onclick = e => get(e.currentTarget).catch(() => {});
    el.querySelector('[data-cp]').onclick = async e => { try { copy(await get(e.currentTarget), 'Link'); } catch (x) {} };
    el.querySelector('[data-r]').onclick = async e => { if (!await confirmBox('Reset link', 'The current link of ' + d.name + ' stops working now. A new one is emailed.', 'Reset', true)) return; try { const r = await run(null, 'memberLinkReset', d.id); url = r.url; linkBox(Object.assign({}, d, { link: { since: today() } })); setTimeout(() => put($('#lk'), url), 50); } catch (x) {} };
  }

  /* ---------- leaderboard */
  PAGES.leaderboard = async (m) => {
    const st = S.lb || (S.lb = { group: 'Everyone', rankBy: 'Points', from: '', to: '', minPts: '', minHrs: '', minPart: '', minDuty: '', onlyActive: 'No' });
    put(m, html`<div class="card" style="margin-bottom:16px"><div class="fgrid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
      <div><label class="f">Group</label><select class="input" data-lb="group"></select></div>
      <div><label class="f">From</label><input class="input" type="date" data-lb="from" value="${st.from}"></div><div><label class="f">To</label><input class="input" type="date" data-lb="to" value="${st.to}"></div>
      <div><label class="f">Rank by</label><select class="input" data-lb="rankBy">${['Points', 'Fair score', 'Volunteer Hours', 'Participation', 'Duty %', 'Attended'].map(x => html`<option ${st.rankBy === x ? raw('selected') : ''}>${x}</option>`)}</select></div>
      <div><label class="f">Certificate: min points</label><input class="input" type="number" data-lb="minPts" value="${st.minPts}"></div><div><label class="f">Min hours</label><input class="input" type="number" data-lb="minHrs" value="${st.minHrs}"></div>
      <div><label class="f">Min participation %</label><input class="input" type="number" data-lb="minPart" value="${st.minPart}"></div><div><label class="f">Min duty %</label><input class="input" type="number" data-lb="minDuty" value="${st.minDuty}"></div>
      <div><label class="f">Must be Active</label><select class="input" data-lb="onlyActive">${['No', 'Yes'].map(x => html`<option ${st.onlyActive === x ? raw('selected') : ''}>${x}</option>`)}</select></div>
      </div><p class="sub" style="margin:10px 0 0">Empty dates = all time. Empty certificate boxes = no eligibility check. Fair score = duties done (as a share of duties given) + optional and contribution points.</p></div><div id="lbt"></div>`);
    const load = async () => {
      put($('#lbt'), html`<div class="card"><div class="skel" style="height:360px"></div></div>`);
      let d; try { d = await api('leaderboard', st); } catch (e) { put($('#lbt'), errorBox(e)); return; }
      const g = $('[data-lb=group]'); if (!g.options.length) { put(g, html`${d.groups.map(x => html`<option ${d.group === x ? raw('selected') : ''}>${x}</option>`)}`); g.disabled = d.lockedWing; }
      const box = document.createElement('div'); box.className = 'card';
      put($('#lbt'), html`<div class="note" style="margin-bottom:12px">${num(d.summary.hours, 0)} volunteer hours in this view · ${d.summary.ranked} members ranked · ${d.summary.silent} of ${d.summary.groupSize} active members have no recorded activity in this period.</div>`);
      $('#lbt').appendChild(box);
      const cols = ['Rank', 'Member ID', 'Name', 'Stage', 'Wing', 'Points', 'Volunteer Hours', 'Attended', 'Chances', 'Participation %', 'Duty %', 'Bonus', 'Fair score', 'Times Led', 'Violations'].concat(d.useCert ? ['Certificate', 'What is missing'] : []);
      const rows = d.rows.map(r => [r.rank, r.rank, r.id, r.name, r.stage, r.wing, r.pts, r.hrs, r.came, r.chances, r.part, r.duty === null ? '' : r.duty, r.bonus, r.fair, r.led, r.viol].concat(d.useCert ? [r.cert, r.why] : []));
      const elig = d.rows.filter(r => r.cert === 'Eligible').length;
      Table(box, { data: { cols: cols, rows: rows, types: { Points: 'number', 'Volunteer Hours': 'number', 'Fair score': 'number', 'Participation %': 'number', 'Duty %': 'number', Attended: 'number', Chances: 'number', Bonus: 'number', 'Times Led': 'number', Violations: 'number', Rank: 'number' } },
        show: cols, facets: ['Stage', 'Wing'].concat(d.useCert ? ['Certificate'] : []), csvName: 'leaderboard', pageSize: 100,
        tools: d.useCert && can('leaderboard', 'recommend') ? html`<button class="btn sm gold" data-rec ${elig ? '' : raw('disabled')}>${ic('award')}Send ${elig} eligible to Recognition</button>` : '',
        render: { Rank: v => html`<span class="rank ${v <= 3 ? 'r' + v : ''}">${v}</span>`, Certificate: v => v === 'Eligible' ? pill('Eligible') : v ? html`<span class="pill bad">No</span>` : '—', Violations: v => v ? html`<b style="color:var(--bad)">${v}</b>` : '0', 'Participation %': v => num(v) + '%', 'Duty %': v => v === '' ? '—' : num(v) + '%' },
        onRow: r => { if (can('members', 'view')) location.hash = '#/member/' + encodeURIComponent(r['Member ID']); } });
      const rb = box.querySelector('[data-rec]');
      if (rb) rb.onclick = () => {
        const el = modal('Send ' + elig + ' eligible to Recognition', 'They are added as "Recommended". HR approves them in Recognitions.',
          html`<div class="fgrid"><div class="full"><label class="f">Award title</label><input class="input" id="rt" placeholder="Volunteer of the Month – December 2026"></div><div><label class="f">They will get</label><select class="input" id="ri">${S.boot.lists.recItems.map(x => html`<option>${x}</option>`)}</select></div></div>`,
          html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Add recommendations</button>`);
        el.querySelector('[data-c]').onclick = closeLayer;
        el.querySelector('[data-ok]').onclick = async e => { try { await run(e.currentTarget, 'lbRecommend', st, $('#rt').value, $('#ri').value); closeLayer(); } catch (x) {} };
      };
    };
    m.addEventListener('change', e => { const k = e.target.dataset.lb; if (k) { st[k] = e.target.value; load(); } });
    load();
  };

  /* ---------- alerts */
  PAGES.alerts = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:360px"></div></div>`);
    let d; try { d = await api('alerts'); } catch (e) { put(m, errorBox(e)); return; }
    const box = document.createElement('div'); box.className = 'card'; put(m, ''); m.appendChild(box);
    Table(box, { data: { cols: ['Alert', 'Member ID', 'Name', 'Stage', 'Wing', 'Detail'], rows: d.rows.map((r, i) => [i, r.type, r.id, r.name, r.stage, r.wing, r.detail]) },
      quick: { col: 'Alert', values: d.types }, facets: ['Stage', 'Wing'], csvName: 'hr-alerts', render: { Alert: v => pill(v) },
      onRow: r => { if (can('members', 'view')) location.hash = '#/member/' + encodeURIComponent(r['Member ID']); } });
  };

  /* ---------- wings */
  PAGES.wings = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:360px"></div></div>`);
    let d; try { d = await api('wings'); } catch (e) { put(m, errorBox(e)); return; }
    const tbl = (title, rows, extra) => html`<div class="card"><h3 style="margin-bottom:12px">${title}</h3><div class="twrap"><table class="t"><thead><tr><th class="nos">${title.split(' ')[0]}</th><th class="nos num">Active</th><th class="nos num">Total ever</th><th class="nos num">Points</th><th class="nos num">Avg / active</th>${extra ? raw('<th class="nos num">Activities run</th><th class="nos num">Hours delivered</th><th class="nos num">Contribution hours</th>') : ''}</tr></thead>
      <tbody>${rows.map(r => html`<tr><td><b>${r.k}</b></td><td class="num">${r.active}</td><td class="num">${r.total}</td><td class="num">${num(r.pts, 0)}</td><td class="num">${num(r.avg)}</td>${extra ? html`<td class="num">${r.run}</td><td class="num">${num(r.delivered)}</td><td class="num">${num(r.contrib)}</td>` : ''}</tr>`)}</tbody></table></div></div>`;
    put(m, html`<div class="stack"><div class="grid g2"><div class="card"><h3 style="margin-bottom:12px">${ic('layers')}Active members per wing</h3><div class="chart" id="w1"></div></div><div class="card"><h3 style="margin-bottom:12px">${ic('clock')}Hours delivered per wing</h3><div id="w2"></div></div></div>
      ${tbl('Wings', d.wings, true)}<div class="grid g2">${tbl('Cohorts', d.cohorts.filter(c => c.total))}${tbl('Stages', d.stages)}</div></div>`);
    barChart($('#w1'), d.wings.map(w => w.k.split(' ')[0]), [{ name: 'Active', values: d.wings.map(w => w.active) }], { labels: true, full: d.wings.map(w => w.k) });
    hbars($('#w2'), d.wings.map(w => ({ k: w.k, v: w.delivered + w.contrib })), { color: 'var(--s2)', fmt: v => num(v) + ' h' });
  };

  /* ---------- simple table pages */
  ['activities', 'attendance-log', 'checkins', 'recognition', 'contributions', 'leave', 'gm', 'promotions', 'updates', 'blood-requests', 'donations', 'outbox'].forEach(k => { PAGES[k] = (m) => tablePage(k, m); });

  PAGES.checkins = async (m) => {
    const head = can('attendance', 'checkin') ? html`<div class="card row sb" style="margin-bottom:16px"><div><h3>${ic('qr')}Check-in QR for an activity</h3><div class="sub">Offline: works on the day and the day after. Online: paste the link in the meeting chat at the start and near the end.</div></div><div class="row"><select class="input" id="qr-a" style="min-width:260px"></select><button class="btn pri" id="qr-go">${ic('qr')}Show QR</button></div></div>` : '';
    await tablePage('checkins', m, head);
    if (head) { const a = await activitiesLite(); put($('#qr-a'), html`${a.map(x => html`<option value="${x.id}">${x.id} · ${x.name} · ${nice(x.day)}</option>`)}`); $('#qr-go').onclick = () => showQr($('#qr-a').value); }
  };
  async function activitiesLite() {
    if (!S.acts) { try { const d = await api('tabList', 'activities'); const ci = n => d.cols.indexOf(n) + 1; S.acts = d.rows.map(r => ({ id: r[ci('Activity ID')], name: r[ci('Activity Name')], day: r[ci('Date')], type: r[ci('Type')], audience: r[ci('Audience')] })).filter(x => x.id).sort((a, b) => String(b.day).localeCompare(String(a.day))); } catch (e) { S.acts = []; } }
    return S.acts;
  }
  async function showQr(aid) {
    if (!aid) return;
    let d; try { d = await run(null, 'attQr', aid); } catch (e) { return; }
    const el = modal('Check-in · ' + d.name, (d.day ? nice(d.day) : '') + (d.online ? ' · online: check in at the start, check out at the end' : ' · works on the day and the day after'),
      html`<div style="text-align:center">${raw(window.AuraQR.svg(d.link, 300))}</div><div class="field-ro code" style="margin-top:12px">${d.link}</div>`,
      html`<a class="btn" href="${'data:image/svg+xml;utf8,' + encodeURIComponent(window.AuraQR.svg(d.link, 900))}" download="${'check-in-' + aid + '.svg'}">${ic('down')}Save QR image</a><button class="btn pri" data-cp>${ic('copy')}Copy link</button>`);
    el.querySelector('[data-cp]').onclick = () => copy(d.link, 'Check-in link');
  }

  /* ---------- mark attendance */
  const SHORT = { 'Core Member': 'CM', 'Executive Member': 'EM', 'Campus Ambassador': 'CA', 'Voices Ambassador': 'VA', 'General Member': 'GM' };
  const formerLabel = x => 'Former ' + (SHORT[x] || x);
  PAGES.attendance = async (m, aidArg) => {
    const acts = await activitiesLite(), gp = S.gatePick && Date.now() - S.gatePick.at < 15 * 60000 ? S.gatePick : null;       // people who came through the Meet Gate, sent here from that page
    if (gp && !aidArg) { const same = acts.filter(a => a.day === gp.day); if (same.length === 1) aidArg = same[0].id; }
    const L = S.boot.lists, locked = S.boot.me.scope === 'wing' && !S.boot.me.owner;
    put(m, html`<div class="card at-pick"><div class="at-grid">
      <div><label class="f" for="at-a">Activity</label><select class="input" id="at-a"><option value="">Choose an activity</option>${acts.map(a => html`<option value="${a.id}" ${a.id === aidArg ? raw('selected') : ''}>${a.name} · ${nice(a.day)} · ${a.id}</option>`)}</select></div>
      <div><label class="f" for="at-s">People</label><select class="input" id="at-s"><option value="Activity audience">Who it was meant for</option><option value="All Active">All active members</option><option>Former Core Members</option>${L.stages.concat(L.cohorts.filter(c => c !== 'N/A')).map(x => html`<option>${x}</option>`)}</select></div>
      <div><label class="f" for="at-w">Wing</label><select class="input" id="at-w" ${locked ? raw('disabled') : ''}><option value="">All wings</option>${L.wings.map(w => html`<option ${locked && S.boot.me.wing === w ? raw('selected') : ''}>${w}</option>`)}</select></div></div></div><div id="at-list"><div class="empty">${ic('check')}<b>Choose an activity</b>${gp ? gp.people.length + ' members from "' + gp.title + '" are ready. Choose the activity, then press Mark from the Meet Gate. If it is not in the list, add it on the Activities page first.' : 'The people it was meant for open here, ready to mark.'}</div></div>`);
    const dk = aid => 'aura_att_' + aid;

    const go = async () => {
      const aid = $('#at-a').value; if (!aid) return;
      S.hold = true;
      put($('#at-list'), html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
      let d; try { d = await api('attLoad', aid, $('#at-s').value, $('#at-w').value); } catch (e) { put($('#at-list'), errorBox(e)); return; }
      const a = d.activity, ck = d.checkins || {}, nCk = Object.keys(ck).length, sv = d.saved || {}, st = {}, P = d.people;
      let guests = d.guests || [], view = '', old = null;
      const lv = d.leave || {}, first = p => { const o = sv[p.id]; return { s: o ? o.status : lv[p.id] ? 'Leave' : 'Absent', role: (o && o.role) || 'Participant' }; };
      P.forEach(p => { st[p.id] = first(p); });
      const came = x => x.s === 'Present' || x.s === 'Late';
      const note = p => [p.id, p.then ? p.then + ' on that day, now ' + p.stage : p.stage, p.wing].filter(Boolean).join(' · ') + (ck[p.id] ? ' · checked ' + Object.keys(ck[p.id]).join(' and ').toLowerCase() : '');
      const tags = p => html`${p.former ? html`<span class="pill warn">${formerLabel(p.former)}</span>` : ''}${p.status && !(p.former && /^former/i.test(p.status)) ? pill(p.status) : ''}${lv[p.id] ? html`<span class="pill info" title="${lv[p.id]}">On leave</span>` : ''}${p.extra ? html`<span class="pill" title="This activity was not meant for them. They get points when they came, and nothing is recorded when they did not.">Extra</span>` : ''}${p.twice ? html`<span class="pill bad">Recorded twice</span>` : ''}`;
      const row = p => html`<div class="mark-row" data-id="${p.id}" data-n="${(p.name + ' ' + p.id).toLowerCase()}"><div class="nm"><b>${p.name} ${tags(p)}</b><small>${note(p)}</small>${p.twin ? html`<small class="at-twin">${p.twin}</small>` : ''}</div>
          <div class="at-st" role="group" aria-label="${'Attendance of ' + p.name}">${[['Present', 'Present'], ['Late', 'Late'], ['Leave', 'Leave'], ['Absent', p.extra ? 'Not here' : 'Absent']].map(x => html`<button type="button" data-s="${x[0]}">${x[1]}</button>`)}</div>
          <select class="input" data-role aria-label="${'Role of ' + p.name}">${d.roles.map(r => html`<option>${r}</option>`)}</select></div>`;
      put($('#at-list'), html`<div class="card at-card">
        <div class="at-head"><div><h3>${a.name}</h3><div class="sub">${[nice(a.day), a.type, a.wing, 'For: ' + a.audience, a.required, a.mode, a.base + ' points', a.hrs + ' hours'].filter(Boolean).join(' · ')}</div></div>
          <div class="row"><button class="btn" id="at-add">${ic('plus')}Add a person</button><button class="btn" id="at-guest">${ic('user')}Add a guest</button></div></div>
        <div id="at-note"></div>
        <div class="at-bar"><input class="input" id="at-q" type="search" placeholder="Find a name" aria-label="Find a name"><button class="btn sm" id="at-all">Mark all present</button>${nCk ? html`<button class="btn sm" id="at-ck">${ic('qr')}Mark ${nCk} checked in</button>` : ''}${gp ? html`<button class="btn sm pri" id="at-gp">${ic('shield')}Mark ${gp.people.length} from the Meet Gate</button>` : ''}<div class="row" id="at-chips" style="gap:8px"></div></div>
        <div id="at-rows">${P.map(row)}</div><div id="at-none" class="empty hide">Nobody matches. Press “Add a person” to look in the whole member list.</div><div id="at-guests"></div>
        <div class="sticky-foot"><span id="at-sum" class="small"></span><span class="sp" style="flex:1"></span><button class="btn pri" id="at-save">${ic('check')}Save attendance</button></div></div>`);
      const rowsEl = $('#at-rows'), el = id => $$('.mark-row', rowsEl).find(r => r.dataset.id === id);
      const GROUPS = [['', 'Everyone', () => true], ['came', 'Came', p => came(st[p.id])], ['not', 'Did not come', p => !came(st[p.id])], ['former', 'Former members', p => !!p.former], ['extra', 'Extra', p => !!p.extra], ['check', 'To check', p => !!(p.twin || p.twice)]];
      function shown() {
        const q = $('#at-q').value.trim().toLowerCase(), g = GROUPS.find(x => x[0] === view)[2]; let n = 0;
        P.forEach(p => { const r = el(p.id), on = r.dataset.n.indexOf(q) >= 0 && g(p); r.classList.toggle('hide', !on); if (on) n++; });
        $('#at-none').classList.toggle('hide', n > 0);
      }
      function sum() {
        const c = { Present: 0, Late: 0, Leave: 0, Absent: 0 }; let out = 0;
        P.forEach(p => { const x = st[p.id]; if (p.extra && x.s === 'Absent' && !sv[p.id]) out++; else c[x.s] = (c[x.s] || 0) + 1; });
        put($('#at-sum'), html`<b>${c.Present}</b> present · <b>${c.Late}</b> late · <b>${c.Leave}</b> on leave · <b>${c.Absent}</b> absent${out ? html` · ${out} extra, not recorded` : ''}${guests.length ? html` · <b>${guests.length}</b> ${guests.length === 1 ? 'guest' : 'guests'}` : ''}`);
        put($('#at-chips'), html`${GROUPS.map(g => [g, P.filter(g[2]).length]).filter(x => !x[0][0] || x[1] || x[0][0] === view).map(x => html`<button type="button" class="chip ${view === x[0][0] ? 'on' : ''}" data-g="${x[0][0]}">${x[0][1]} <b>${x[1]}</b></button>`)}`);
      }
      function paint(r) { const x = st[r.dataset.id]; r.className = 'mark-row ' + ({ Present: 'on', Late: 'late', Leave: 'leave' }[x.s] || '') + (r.classList.contains('hide') ? ' hide' : ''); $$('[data-s]', r).forEach(b => { const on = b.dataset.s === x.s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const s = r.querySelector('[data-role]'); s.value = x.role; s.disabled = !came(x); }
      /** Marks stay on this device until they are saved, so a closed page or a lost connection costs nothing. */
      function changed() { sum(); try { localStorage.setItem(dk(aid), JSON.stringify({ at: Date.now(), st: st, add: P.filter(p => p.added) })); } catch (e) {} }
      function addPerson(p) {
        if (!P.some(x => x.id === p.id)) { p.added = true; P.push(p); st[p.id] = first(p); const t = document.createElement('div'); put(t, row(p)); rowsEl.prepend(t.firstElementChild); }
        st[p.id].s = came(st[p.id]) ? st[p.id].s : 'Present'; view = ''; $('#at-q').value = ''; paint(el(p.id)); changed(); shown(); el(p.id).scrollIntoView({ block: 'center' }); toast(p.name + ' is marked present.', 'good');
      }
      function drawGuests() {
        put($('#at-guests'), guests.length ? html`<div class="at-gl"><b>Guests</b>${guests.map(g => html`<span class="chip">${g.name}${g.from ? ' · ' + g.from : ''}<button type="button" data-gdel="${g.id}" aria-label="${'Remove ' + g.name}">${ic('x')}</button></span>`)}<small class="sub">Guests are saved at once. They get no points.</small></div>` : ''); sum();
      }
      function notes() {
        put($('#at-note'), html`${old ? html`<div class="note em-old"><span>You marked people here on ${new Date(old.at).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true })} but did not save.</span><button class="btn sm pri" data-cont>Continue with it</button><button class="btn sm" data-drop>Throw it away</button></div>` : ''}
          ${d.already ? html`<div class="note">This activity is already recorded. You see the saved marks; saving changes them.</div>` : ''}${d.later ? html`<div class="note">${d.later === 1 ? '1 member' : d.later + ' members'} joined after this day and ${d.later === 1 ? 'is' : 'are'} not on the list. If one of them came, press “Add a person”.</div>` : ''}`);
      }
      try { old = JSON.parse(localStorage.getItem(dk(aid)) || 'null'); if (old && Date.now() - old.at > 7 * 86400000) old = null; } catch (e) {}
      $$('.mark-row', rowsEl).forEach(paint); notes(); drawGuests();
      const box = $('.at-card');
      box.addEventListener('click', async e => {
        const q = x => e.target.closest(x); let x;
        if ((x = q('[data-s]'))) { const r = x.closest('.mark-row'); st[r.dataset.id].s = x.dataset.s; paint(r); return changed(); }
        if ((x = q('[data-g]'))) { view = x.dataset.g; sum(); return shown(); }
        if (q('[data-drop]')) { old = null; try { localStorage.removeItem(dk(aid)); } catch (z) {} return notes(); }
        if (q('[data-cont]')) {
          (old.add || []).forEach(p => { if (!P.some(y => y.id === p.id)) { P.push(p); st[p.id] = first(p); const t = document.createElement('div'); put(t, row(p)); rowsEl.prepend(t.firstElementChild); } });
          P.forEach(p => { const o = old.st[p.id]; if (o) st[p.id] = o; }); old = null; $$('.mark-row', rowsEl).forEach(paint); notes(); return changed();
        }
        if ((x = q('[data-gdel]'))) { const g = guests.find(y => y.id === x.dataset.gdel); if (!await confirmBox('Remove guest', 'Take ' + g.name + ' off the guest list?', 'Remove', true)) return; try { guests = (await run(null, 'attGuest', aid, { remove: g.id })).guests; drawGuests(); } catch (z) {} }
      });
      rowsEl.addEventListener('change', e => { if (!e.target.matches('[data-role]')) return; st[e.target.closest('.mark-row').dataset.id].role = e.target.value; changed(); });
      $('#at-q').oninput = shown;
      $('#at-all').onclick = async () => { const list = P.filter(p => !el(p.id).classList.contains('hide') && st[p.id].s === 'Absent'); if (!list.length) return toast('Everyone here is already marked.'); if (list.length > 12 && !await confirmBox('Mark all present', 'Mark ' + list.length + ' people as present? Then change the few who were late or not here.', 'Mark present')) return; list.forEach(p => { st[p.id].s = 'Present'; paint(el(p.id)); }); changed(); };
      if ($('#at-ck')) $('#at-ck').onclick = () => { let n = 0; P.forEach(p => { const g = ck[p.id]; if (!g) return; if (a.mode !== 'Online' || (g.In && g.Out)) st[p.id].s = 'Present'; else if (g.Out) st[p.id].s = 'Late'; else return; n++; paint(el(p.id)); }); changed(); toast(n + ' marked from check-ins' + (a.mode === 'Online' ? '. Checked in only: not marked. Checked out only: late.' : '.'), 'good'); };
      if ($('#at-gp')) $('#at-gp').onclick = () => {
        let n = 0; const miss = [];
        gp.people.forEach(g => { if (!P.some(p => p.id === g.id)) { miss.push(g.name); return; } if (!came(st[g.id])) { st[g.id].s = 'Present'; paint(el(g.id)); } n++; });
        changed(); toast(n + ' marked present. Check the list, then save.' + (miss.length ? ' Not on this list: ' + miss.slice(0, 6).join(', ') + (miss.length > 6 ? ' and ' + (miss.length - 6) + ' more' : '') + '. Use "Add a person" for them.' : ''), miss.length ? 'bad' : 'good');
      };
      $('#at-add').onclick = () => {
        const w = modal('Add a person', 'Anyone in the member list, also former members', html`<input class="input" id="af-q" type="search" placeholder="Name, member ID or phone number" autocomplete="off" aria-label="Name, member ID or phone number"><div id="af-l" style="margin-top:12px;min-height:120px"></div>`);
        let n = 0, hits = []; const box2 = w.querySelector('#af-l'), inp = w.querySelector('#af-q'); inp.focus();
        const look = debounce(async () => {
          const q = inp.value.trim(), my = ++n; if (q.length < 2) { put(box2, ''); return; }
          put(box2, html`<div class="skel" style="height:120px"></div>`);
          try { const r = await api('attFind', aid, q); if (my !== n) return; hits = r; put(box2, r.length ? html`${r.map((p, i) => html`<div class="list-i"><div class="t"><b>${p.name} ${tags(p)}</b><small>${note(p)}</small></div><button class="btn sm pri" data-i="${i}">${P.some(y => y.id === p.id) ? 'Mark present' : 'Add'}</button></div>`)}` : html`<div class="empty">Nobody in the member list matches. If they are not a member, close this and press “Add a guest”.</div>`); } catch (e) { if (my === n) put(box2, errorBox(e)); }
        }, 450);
        inp.oninput = look; box2.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { closeLayer(); addPerson(hits[+b.dataset.i]); } };
      };
      $('#at-guest').onclick = () => {
        const w = modal('Add a guest', 'Someone who came but is not a member', html`<div class="fgrid">${field('Name', '', {})}${field('Phone', '', { ph: 'Optional, 01XXXXXXXXX' })}${field('From', '', { full: true, ph: 'Optional: institution or organisation' })}</div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Add guest</button>`);
        w.querySelector('input').focus(); w.querySelector('[data-no]').onclick = closeLayer;
        w.querySelector('[data-ok]').onclick = async e => {
          const v = readForm(w), o = { name: v.Name, phone: v.Phone, from: v.From };
          try {
            let r = await run(e.currentTarget, 'attGuest', aid, o);
            if (r.needConfirm) { if (!await confirmBox('Same name', r.msg, 'Add')) return; o.force = true; r = await run(null, 'attGuest', aid, o); }
            closeLayer(); if (r.member) { toast('This number belongs to a member.'); addPerson(r.member); } else { guests = r.guests; drawGuests(); }
          } catch (x) {}
        };
      };
      $('#at-save').onclick = async () => {
        const list = P.filter(p => !(p.extra && st[p.id].s === 'Absent' && !sv[p.id])).map(p => ({ id: p.id, role: st[p.id].role, status: st[p.id].s, extra: p.extra ? true : undefined }));
        if (!list.length) return toast('Mark at least one person first.', 'bad');
        if (!P.some(p => came(st[p.id])) && !await confirmBox('Nobody is marked present', 'Saving now records everyone as absent or on leave. Save anyway?', 'Save anyway', true)) return;
        const btn = $('#at-save'); if (btn.disabled) return; btn.disabled = true; btn.classList.add('busy');      // one click, one save
        try {
          const r = await api('attSave', a.id, list, !!d.already, 'update');
          if (r.needConfirm) { if (!await confirmBox('Already recorded', r.msg, 'Save changes')) return; toast((await api('attSave', a.id, list, true, 'update')).msg, 'good'); } else toast(r.msg, 'good');
          try { localStorage.removeItem(dk(aid)); } catch (z) {}
          if ($('#at-a') && $('#at-a').value === aid) go();
        } catch (x) { toast(x.message + ' Your marks are kept on this device.', 'bad'); } finally { btn.disabled = false; btn.classList.remove('busy'); }
      };
    };
    ['at-a', 'at-s', 'at-w'].forEach(id => { $('#' + id).onchange = go; });      // unsaved marks stay on this device and are offered again
    if (aidArg) go();
  };

  /* ---------- certificates */
  PAGES.certificates = async (m) => {
    const tabs = [['records', 'Records'], can('certificates', 'issue') ? ['issue', 'Issue certificates'] : null, ['verify', 'Verify a Cert ID']].filter(Boolean);
    put(m, html`<div class="tabs">${tabs.map((t, i) => html`<button data-ct="${t[0]}" class="${i ? '' : 'on'}">${t[1]}</button>`)}</div><div id="ct"></div>`);
    const show = async k => {
      $$('[data-ct]', m).forEach(b => b.classList.toggle('on', b.dataset.ct === k));
      const box = $('#ct');
      if (k === 'records') return tablePage('certrecords', box);
      if (k === 'verify') {
        put(box, html`<div class="card" style="max-width:640px"><h3>${ic('shield')}Check a certificate</h3><p class="sub">Type or paste a Cert ID (e.g. TA-26-7KX9-QP4M). Spaces, lower case or a whole link are fine.</p><div class="row"><input class="input code" id="cv" style="flex:1" placeholder="TA-26-XXXX-XXXX"><button class="btn pri" id="cvb">Check</button></div><div id="cvr" style="margin-top:14px"></div></div>`);
        $('#cvb').onclick = async e => { try { const p = await run(e.currentTarget, 'certCheck', $('#cv').value); const head = { VALID: ['good', 'Valid'], REVOKED: ['bad', 'Revoked'], EXPIRED: ['warn', 'Expired'], NOT_FOUND: ['warn', 'Not issued by The Aura'], INVALID: ['bad', 'Not a valid Aura Cert ID — check for a typo'] }[p.result];
          put($('#cvr'), html`<div class="note ${head[0]}"><b>${head[1]}</b>${p.id ? ' · ' + p.id : ''}</div>${p.name ? html`<dl class="kv" style="margin-top:12px"><dt>Name</dt><dd>${p.name}</dd><dt>Certificate</dt><dd>${p.type} · ${p.program}</dd>${p.role ? html`<dt>Role</dt><dd>${p.role}</dd>` : ''}<dt>Issued</dt><dd>${p.issueDate} by ${p.issuer}</dd>${p.validUntil ? html`<dt>Valid until</dt><dd>${p.validUntil}</dd>` : ''}${p.signatories ? html`<dt>Signed by</dt><dd>${p.signatories}</dd>` : ''}<dt>Version</dt><dd>${p.version}</dd>${p.revokeReason ? html`<dt>Revoked</dt><dd>${p.revokeReason}</dd>` : ''}</dl>` : ''}`); } catch (x) {} };
        return;
      }
      const L = S.boot.lists, acts = await activitiesLite(); let types = [];
      try { types = await api('certTypes'); } catch (e) {}
      put(box, html`<div class="card"><h3>${ic('cert')}Issue certificates</h3><p class="sub">1. Pick an activity (loads everyone Present / Late) or a cohort. 2. Load people. 3. Untick anyone who should not get one, add guests. 4. Issue. Each gets a unique, checkable Cert ID.</p>
        <div class="fgrid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-top:12px">
          <div><label class="f">Activity</label><select class="input" id="ci-a"><option value="">—</option>${acts.map(a => html`<option value="${a.id}">${a.id} · ${a.name}</option>`)}</select></div>
          <div><label class="f">or Cohort</label><select class="input" id="ci-c"><option value="">—</option>${L.cohorts.filter(c => c !== 'N/A').map(c => html`<option>${c}</option>`)}</select></div>
          <div><label class="f">Certificate type</label><select class="input" id="ci-t">${types.map(t => html`<option>${t}</option>`)}</select></div>
          <div><label class="f">Program / Event (printed)</label><input class="input" id="ci-p" placeholder="Blank = activity name"></div>
          <div><label class="f">Default role</label><input class="input" id="ci-r" placeholder="e.g. Campus Ambassador"></div>
          <div><label class="f">Issue date</label><input class="input" type="date" id="ci-d" value="${today()}"></div>
          <div><label class="f">Valid until</label><input class="input" type="date" id="ci-v"></div>
          <div><label class="f">Signatories</label><input class="input" id="ci-s" placeholder="Name, Title; Name, Title"></div>
          <div><label class="f">Issued by</label><input class="input" id="ci-b" value="HR Wing"></div></div>
        <div class="row" style="margin-top:14px"><button class="btn pri" id="ci-load">${ic('users')}Load people</button></div><div id="ci-list" style="margin-top:14px"></div></div>`);
      const P = () => ({ activityId: $('#ci-a').value, cohort: $('#ci-c').value, type: $('#ci-t').value, program: $('#ci-p').value, role: $('#ci-r').value, issueDate: $('#ci-d').value, validUntil: $('#ci-v').value, signatories: $('#ci-s').value, issuedBy: $('#ci-b').value });
      $('#ci-load').onclick = async e => {
        let d; try { d = await run(e.currentTarget, 'certLoad', P()); } catch (x) { return; }
        if (!$('#ci-p').value) $('#ci-p').value = d.program;
        { const o = $('#ci-list'), n = o.cloneNode(false); o.replaceWith(n); }
        const people = d.people;
        const draw = () => put($('#ci-list'), html`<div class="twrap"><table class="t"><thead><tr><th class="cb nos"></th><th class="nos">Member ID</th><th class="nos">Name on certificate</th><th class="nos">Email</th><th class="nos">Role</th><th class="nos">Note</th></tr></thead><tbody>${people.map((p, i) => html`<tr><td class="cb"><input type="checkbox" data-i="${i}" data-k="tick" ${p.tick ? raw('checked') : ''}></td><td>${p.id || 'Guest'}</td><td><input class="input" data-i="${i}" data-k="name" value="${p.name}"></td><td><input class="input" data-i="${i}" data-k="email" value="${p.email}"></td><td><input class="input" data-i="${i}" data-k="role" value="${p.role}"></td><td class="small">${p.note ? pill(p.note) : ''}</td></tr>`)}</tbody></table></div>
          <div class="row sb" style="margin-top:12px"><button class="btn sm" id="ci-guest">${ic('plus')}Add a guest</button><span class="small"><b>${people.filter(p => p.tick).length}</b> of ${people.length} ticked</span><button class="btn pri" id="ci-issue">${ic('cert')}Issue ticked certificates</button></div>`);
        draw();
        $('#ci-list').addEventListener('change', ev => { const i = ev.target.dataset.i; if (i === undefined) return; const k = ev.target.dataset.k; people[+i][k] = k === 'tick' ? ev.target.checked : ev.target.value; if (k === 'tick') draw(); });
        $('#ci-list').addEventListener('click', async ev => {
          if (ev.target.closest('#ci-guest')) { people.push({ tick: true, id: '', name: '', email: '', role: $('#ci-r').value, note: 'Guest' }); draw(); }
          if (ev.target.closest('#ci-issue')) { const n = people.filter(p => p.tick).length; if (!n) return toast('Nobody is ticked.', 'bad');
            if (!await confirmBox('Issue certificates', 'Issue ' + n + ' "' + $('#ci-t').value + '" certificate(s) for "' + ($('#ci-p').value || d.program) + '"?', 'Issue')) return;
            try { const r = await run(ev.target.closest('#ci-issue'), 'certIssue', P(), people); if (r.skipped.length) toast('Skipped: ' + r.skipped.slice(0, 4).join('; '), 'bad'); show('records'); } catch (x) {} }
        });
      };
    };
    m.addEventListener('click', e => { const t = e.target.closest('[data-ct]'); if (t) show(t.dataset.ct); });
    show('records');
  };

  /* ---------- CA recruitment */
  PAGES.ca = async (m) => {
    const acts = [['screening', 'Send screening results', 'One email per rejected applicant, with the reason'], ['interviews', 'Send interview invitations', 'To every ticked "Shortlisted"'], ['results', 'Send results', 'Selected needs "BOD Endorsed" ticked'],
      ['nextWaitlisted', 'Offer seat to next waitlisted', 'Highest interview score first'], ['orientation', 'Send orientation confirmation', 'To every ticked "Orientation Confirmed"'], ['announcement', 'Announcement draft (BCC)', 'Gmail drafts to every active General Member']];
    const head = can('ca', 'send') ? html`<div class="card" style="margin-bottom:16px"><div class="card-h"><div><h3>${ic('send')}Recruitment steps · Cohort ${S.boot.org.caCohort || '—'}</h3><div class="sub">Each step emails only the people it applies to, once. Cohort details (dates, venues, fees) are in Settings → Recruitment.</div></div></div>
      <div class="row">${acts.map(a => html`<button class="btn sm" data-ca="${a[0]}" title="${a[2]}">${a[1]}</button>`)}</div></div>` : '';
    const r = await tablePage('ca', m, head);
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-ca]'); if (!b) return;
      const a = acts.find(x => x[0] === b.dataset.ca);
      if (b.dataset.ca !== 'nextWaitlisted' && !await confirmBox(a[1], a[2] + '. Continue?', 'Go')) return;
      try { let x = await api('caAction', b.dataset.ca, false); if (x.needConfirm) { if (!await confirmBox(a[1], x.msg, 'Offer seat')) return; x = await api('caAction', b.dataset.ca, true); } toast(x.msg, 'good'); r && r.reload(); } catch (x) { toast(x.message, 'bad'); }
    });
  };
  PAGES.promotions = async (m) => {
    const acts = [['emInterviews', 'Send EM interview invitations'], ['results', 'Send CM / EM results'], ['syncCm', 'Sync CM form answers']];
    const head = can('promotions', 'send') ? html`<div class="card row sb" style="margin-bottom:16px"><div><h3>${ic('send')}Promotion steps</h3><div class="sub">A selected promotion needs a Wing. Sync brings in form answers that are missing (no email is sent).</div></div><div class="row">${acts.map(a => html`<button class="btn sm" data-pr="${a[0]}">${a[1]}</button>`)}</div></div>` : '';
    const r = await tablePage('promotions', m, head);
    m.addEventListener('click', async e => { const b = e.target.closest('[data-pr]'); if (!b) return; if (!await confirmBox(b.textContent, 'Continue?', 'Go')) return; try { await run(b, 'promoAction', b.dataset.pr); r && r.reload(); } catch (x) {} });
  };

  /* ---------- blood */
  PAGES.blood = async (m) => {
    const L = S.boot.lists, st = S.bq || (S.bq = { group: 'O+', exact: false, area: '', gender: '', hideRecent: true });
    put(m, html`<div class="card" style="margin-bottom:16px"><div class="fgrid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));align-items:end">
      <div><label class="f">Blood group needed</label><select class="input" data-bq="group">${L.blood.map(g => html`<option ${st.group === g ? raw('selected') : ''}>${g}</option>`)}</select></div>
      <div><label class="f">Match</label><select class="input" data-bq="exact"><option value="">Compatible donors</option><option value="1" ${st.exact ? raw('selected') : ''}>Exact group only</option></select></div>
      <div><label class="f">Area</label><select class="input" data-bq="area"><option value="">Any area</option>${L.areas.map(a => html`<option ${st.area === a ? raw('selected') : ''}>${a}</option>`)}</select></div>
      <div><label class="f">Gender</label><select class="input" data-bq="gender"><option value="">Any</option><option>Male</option><option>Female</option></select></div>
      <label class="check"><input type="checkbox" data-bq="hideRecent" ${st.hideRecent ? raw('checked') : ''}> Hide recent donors</label>
      ${can('blood', 'create') ? html`<button class="btn pri" id="bl-log">${ic('plus')}Log this request</button>` : ''}</div></div><div id="bl"></div>`);
    const load = async () => {
      put($('#bl'), html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
      let d; try { d = await api('bloodSearch', st); } catch (e) { put($('#bl'), errorBox(e)); return; }
      const ready = d.rows.filter(r => r.ready).length;
      put($('#bl'), html`<div class="note" style="margin-bottom:12px">Looking for <b>${d.allowed.join(', ')}</b> · ${ready} ready now · ${d.rows.length} matching · ${d.poolSize} people have agreed to donate. Donors who gave in the last ${d.gap} days are not ready.</div><div class="card" id="blt"></div>`);
      Table($('#blt'), { data: { cols: ['Member ID', 'Name', 'Group', 'Area', 'Gender', 'Phone', 'Donations', 'Last donated', 'Ready'], rows: d.rows.map((r, i) => [i, r.id, r.name, r.group, r.area, r.gender, r.phone, r.count, r.last, r.ready ? 'Ready now' : 'From ' + r.readyOn]) },
        csvName: 'donors', render: { Ready: v => v === 'Ready now' ? html`<span class="pill good">Ready now</span>` : html`<span class="pill bad">${v}</span>`, Group: v => html`<b>${v}</b>`,
          Phone: v => v ? html`<span class="row" style="gap:6px;flex-wrap:nowrap"><a href="tel:${v}" data-stop>${v}</a>${waLink(v) ? html`<a href="${waLink(v)}" target="_blank" rel="noopener" data-stop title="WhatsApp">${ic('phone')}</a>` : ''}</span>` : html`<span class="muted">hidden</span>` },
        onRow: r => { if (can('members', 'view')) location.hash = /^D-/.test(r['Member ID']) ? '#/donors' : '#/member/' + encodeURIComponent(r['Member ID']); } });
    };
    m.addEventListener('change', e => { const k = e.target.dataset.bq; if (!k) return; st[k] = e.target.type === 'checkbox' ? e.target.checked : (k === 'exact' ? !!e.target.value : e.target.value); load(); });
    if ($('#bl-log')) $('#bl-log').onclick = () => logBlood(() => { location.hash = '#/blood-requests'; }, st.group);
    load();
  };
  function logBlood(after, group) {
    const L = S.boot.lists;
    const el = drawer('Log a blood request', 'It is added to Blood requests as "Open". From there you can email ready donors.',
      html`<div class="fgrid"><div><label class="f">Blood group</label><select class="input" id="lb-g">${L.blood.map(g => html`<option ${group === g ? raw('selected') : ''}>${g}</option>`)}</select></div><div><label class="f">Units</label><input class="input" type="number" id="lb-u" value="1" min="1"></div>
        <div class="full"><label class="f">Patient / purpose</label><input class="input" id="lb-p" placeholder="e.g. Thalassemia child"></div><div class="full"><label class="f">Hospital</label><input class="input" id="lb-h" placeholder="e.g. CMCH"></div>
        <div><label class="f">Contact number</label><input class="input" id="lb-c" placeholder="01XXXXXXXXX"></div><div><label class="f">Required by</label><input class="input" type="date" id="lb-r"></div><div class="full"><label class="f">Note</label><textarea class="input" id="lb-n"></textarea></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Log request</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => { try { await run(e.currentTarget, 'bloodLog', { group: $('#lb-g').value, units: $('#lb-u').value, patient: $('#lb-p').value, hospital: $('#lb-h').value, contact: $('#lb-c').value, requiredBy: $('#lb-r').value, note: $('#lb-n').value }); closeLayer(); after && after(); } catch (x) {} };
  }

  /* ---------- impact */
  PAGES.impact = async (m) => {
    const st = S.imp || (S.imp = { from: '', to: '', by: 'Month' });
    put(m, html`<div class="card no-print" style="margin-bottom:16px"><div class="row"><div><label class="f">From</label><input class="input" type="date" data-im="from" value="${st.from}"></div><div><label class="f">To</label><input class="input" type="date" data-im="to" value="${st.to}"></div>
      <div><label class="f">Group by</label><select class="input" data-im="by">${['Month', 'Project', 'Wing', 'Type', 'Activity'].map(x => html`<option ${st.by === x ? raw('selected') : ''}>${x}</option>`)}</select></div><span class="sp" style="flex:1"></span><button class="btn" onclick="window.print()">${ic('down')}Print / save as PDF</button></div></div><div id="im"></div>`);
    const load = async () => {
      put($('#im'), html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
      let d; try { d = await api('impact', st.from, st.to, st.by); } catch (e) { put($('#im'), errorBox(e)); return; }
      const t = d.totals;
      put($('#im'), html`<div class="stack"><div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
        <div class="card kpi"><div class="lab">Activities</div><div class="ic tone-3">${ic('calendar')}</div><div class="val">${num(t.acts, 0)}</div><div class="trend">${d.from || 'Start'} – ${d.to || 'today'}</div></div>
        <div class="card kpi"><div class="lab">Volunteers</div><div class="ic tone-1">${ic('users')}</div><div class="val">${num(t.vols, 0)}</div><div class="trend">Unique people who took part</div></div>
        <div class="card kpi"><div class="lab">Volunteer hours</div><div class="ic tone-2">${ic('clock')}</div><div class="val">${num(t.hrs, 0)}</div><div class="trend">Activities + approved contributions</div></div>
        <div class="card kpi"><div class="lab">People reached</div><div class="ic tone-5">${ic('star')}</div><div class="val">${t.reach ? num(t.reach, 0) : '—'}</div><div class="trend">From activity records</div></div></div>
        <div class="grid g2"><div class="card"><h3 style="margin-bottom:12px">${ic('chart')}Total hours by ${d.by.toLowerCase()}</h3><div class="chart" id="im-c"></div></div>
          <div class="card"><h3 style="margin-bottom:12px">${ic('trophy')}Top 10 volunteers by hours</h3><div id="im-top"></div></div></div>
        <div class="card" id="im-t"></div></div>`);
      const rows = d.rows.slice(-24);
      if (d.by === 'Month') barChart($('#im-c'), rows.map(r => monLab(r.k)), [{ name: 'Hours', values: rows.map(r => r.total), color: 'var(--s2)' }], { full: rows.map(r => r.k), labels: rows.length <= 12 });
      else hbars($('#im-c'), d.rows.slice().sort((a, b) => b.total - a.total).slice(0, 10).map(r => ({ k: r.k, v: r.total })), { color: 'var(--s2)', fmt: v => num(v) + ' h' });
      hbars($('#im-top'), d.top.map(x => ({ k: x.name || x.id, v: x.hrs })), { fmt: v => num(v) + ' h' });
      Table($('#im-t'), { data: { cols: [d.by, 'Activities', 'Volunteers', 'Hours at activities', 'Contribution hours', 'Total hours', 'People reached'], rows: d.rows.map((r, i) => [i, r.k, r.acts, r.vols, r.hrs, r.conHrs, r.total, r.reach || '']),
        types: { Activities: 'number', Volunteers: 'number', 'Hours at activities': 'number', 'Contribution hours': 'number', 'Total hours': 'number', 'People reached': 'number' } }, csvName: 'impact-report', pageSize: 100 });
    };
    m.addEventListener('change', e => { const k = e.target.dataset.im; if (k) { st[k] = e.target.value; load(); } });
    load();
  };

  /* ---------- data health */
  PAGES.health = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('health'); } catch (e) { put(m, errorBox(e)); return; }
    if (!d.rows.length) { put(m, html`<div class="card"><div class="empty">${ic('check')}<b>No problems found</b>Every record looks right.</div></div>`); return; }
    const kinds = {}; d.rows.forEach(r => { const k = r.issue.replace(/^Activity missing .*/, 'Activity missing details'); kinds[k] = (kinds[k] || 0) + 1; });
    const box = document.createElement('div'); box.className = 'card';
    put(m, html`<div class="note bad" style="margin-bottom:12px"><b>${d.rows.length} issue(s)</b> found. Fixing them keeps rankings, emails and reports right.</div>`); m.appendChild(box);
    Table(box, { data: { cols: ['Issue', 'Where', 'Detail', 'Kind'], rows: d.rows.map((r, i) => [i, r.issue, r.where, r.detail, r.issue.replace(/^Activity missing .*/, 'Activity missing details')]) }, show: ['Issue', 'Where', 'Detail'],
      quick: { col: 'Kind', values: Object.keys(kinds).sort((a, b) => kinds[b] - kinds[a]).slice(0, 8) }, csvName: 'data-health',
      onRow: r => { const id = String(r.Where).match(/AURA-\d+/); if (id && can('members', 'view')) location.hash = '#/member/' + id[0]; else if (/activity/i.test(r.Issue)) location.hash = '#/activities'; } });
  };

  /* ---------- email templates */
// in mail-editor.js

  // Send email, Approvals and the Control center: in control.js

  /* ---------- settings */
  PAGES.settings = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:420px"></div></div>`);
    let d; try { d = await api('settingsGet'); } catch (e) { put(m, errorBox(e)); return; }
    const canEdit = can('settings', 'edit');
    put(m, html`<div class="tabs">${d.groups.map((g, i) => html`<button data-sg="${i}" class="${i ? '' : 'on'}">${g.title}</button>`)}<button data-sg="lists">Dropdown lists</button></div><div id="sg"></div>`);
    const showG = i => {
      $$('[data-sg]', m).forEach(b => b.classList.toggle('on', b.dataset.sg === String(i)));
      if (i === 'lists') {
        put($('#sg'), html`<div class="grid g3">${d.lists.map(l => html`<div class="card" data-list="${l.col}"><h3>${l.name}</h3><p class="sub">06 Config, column ${String.fromCharCode(64 + l.col)}</p><div class="tokens" style="margin:10px 0">${l.values.map(v => html`<span class="chip" data-v="${v}">${v}${canEdit ? html` <span data-rm aria-label="Remove" style="cursor:pointer">×</span>` : ''}</span>`)}</div>
          ${canEdit ? html`<div class="row"><input class="input" data-add placeholder="Add an item" style="flex:1"><button class="btn sm" data-save>Save list</button></div>` : ''}</div>`)}</div><p class="note warn" style="margin-top:14px">Renaming or removing an item does not change existing rows that use it. After saving, run "Refresh dropdowns" in System.</p>`);
        return;
      }
      const g = d.groups[i];
      put($('#sg'), html`<div class="card"><div class="twrap" style="max-height:none"><table class="t"><thead><tr><th class="nos" style="width:32%">Setting</th><th class="nos">Value</th><th class="nos" style="width:90px"></th></tr></thead><tbody>${g.items.map(it => html`<tr data-key="${it.key}" style="cursor:default"><td style="white-space:normal"><b>${it.key}</b>${it.note ? html`<div class="sub">${it.note}</div>` : ''}</td>
        <td style="white-space:normal;max-width:none"><input class="input" data-val value="${it.value}" placeholder="${it.def ? 'Default: ' + it.def : ''}" ${canEdit ? '' : raw('disabled')}></td><td>${canEdit ? html`<button class="btn sm" data-set disabled>Save</button>` : ''}</td></tr>`)}</tbody></table></div></div>`);
    };
    m.addEventListener('input', e => { const tr = e.target.closest('tr[data-key]'); if (tr) tr.querySelector('[data-set]').disabled = false; });
    m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-add]')) { e.preventDefault(); addItem(e.target); } });
    const addItem = inp => { const v = inp.value.trim(); if (!v) return; const box = inp.closest('[data-list]').querySelector('.tokens'); const s = document.createElement('span'); s.className = 'chip'; s.dataset.v = v; put(s, html`${v} <span data-rm style="cursor:pointer">×</span>`); box.appendChild(s); inp.value = ''; };
    m.addEventListener('click', async e => {
      const t = e.target;
      if (t.closest('[data-sg]')) return showG(t.closest('[data-sg]').dataset.sg === 'lists' ? 'lists' : +t.closest('[data-sg]').dataset.sg);
      if (t.closest('[data-set]')) { const tr = t.closest('tr'); try { await run(t.closest('[data-set]'), 'settingSet', tr.dataset.key, tr.querySelector('[data-val]').value); t.closest('[data-set]').disabled = true; } catch (x) {} }
      if (t.matches('[data-rm]')) t.closest('.chip').remove();
      if (t.closest('[data-list] [data-save]')) { const c = t.closest('[data-list]'); const add = c.querySelector('[data-add]'); if (add.value.trim()) addItem(add);
        const vals = $$('.chip', c).map(x => x.dataset.v); try { await run(t.closest('[data-save]'), 'listSet', +c.dataset.list, vals); } catch (x) {} }
    });
    showG(0);
  };

  /* ---------- access control */
  PAGES.access = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:420px"></div></div>`);
    let d; try { d = await api('accList'); } catch (e) { put(m, errorBox(e)); return; }
    const used = r => d.users.filter(u => u.role === r).length;
    const LO = d.limitOptions || { projects: [], boards: [], teams: [], units: [] };
    const LIM = [['projects', 'Finance projects'], ['boards', 'Finance boards'], ['teams', 'CA teams'], ['units', 'Wings / units (connected sheets)']];
    const limitsBox = (p, L) => html`<div class="fgrid">${LIM.map(k => html`<div><label class="f">${k[1]}</label><div class="tokens" data-lim="${p}-${k[0]}">${(LO[k[0]] || []).length ? (LO[k[0]] || []).map(v => html`<button type="button" class="chip ${(L[k[0]] || []).indexOf(v) >= 0 ? 'on' : ''}" data-lv="${v}">${v}</button>`) : html`<span class="small muted">Nothing to pick yet</span>`}</div></div>`)}</div>`;
    const readLimits = (p, el) => { const o = {}; LIM.forEach(k => { const v = $$('[data-lim="' + p + '-' + k[0] + '"] .chip.on', el).map(x => x.dataset.lv); if (v.length) o[k[0]] = v; }); return o; };
    const limText = L => LIM.filter(k => L && L[k[0]] && L[k[0]].length).map(k => k[1].split(' ')[1] + ': ' + L[k[0]].join(', ')).join(' · ');
    if (!window.__limT) { window.__limT = 1; document.addEventListener('click', e => { const c = e.target.closest('[data-lim] .chip'); if (c) c.classList.toggle('on'); }); }
    put(m, html`<div class="tabs"><button data-at="users" class="on">People (${d.users.length})</button><button data-at="roles">Roles (${d.roles.length})</button></div><div id="acc"></div>`);
    const showUsers = () => {
      put($('#acc'), html`<div class="card"><div class="row sb" style="margin-bottom:12px"><div><h3>${ic('users')}Who can sign in</h3><div class="sub">They sign in with "Sign in with Google" using exactly this email. Changes apply at their next click.</div></div><div class="row"><button class="btn" data-out>${ic('logout')}Sign out everyone</button><button class="btn pri" data-add>${ic('plus')}Add a person</button></div></div>
        <div class="twrap"><table class="t"><thead><tr><th class="nos">Email</th><th class="nos">Name</th><th class="nos">Role</th><th class="nos">Wing</th><th class="nos">Status</th><th class="nos">Last sign-in</th><th class="nos">Added by</th></tr></thead><tbody>${d.users.map(u => html`<tr data-u="${u.email}"><td><b>${u.email}</b>${u.email === d.me ? html` <span class="pill brand">you</span>` : ''}</td><td>${u.name}</td><td>${u.role === 'Owner' ? html`<span class="pill warn">Owner</span>` : u.role}</td><td>${u.wing || '—'}</td><td>${pill(u.status)}</td><td>${u.lastLogin || 'never'}</td><td class="muted">${u.addedBy}</td></tr>`)}</tbody></table></div></div>`);
    };
    const userForm = u => {
      u = u || { email: '', name: '', role: 'Viewer', wing: '', status: 'Active', memberId: '', note: '' };
      const el = modal(u.email ? 'Edit ' + u.email : 'Add a person', 'Use the Google account they will sign in with.',
        html`<div class="fgrid"><div class="full"><label class="f">Google email</label><input class="input" id="u-e" value="${u.email}" ${u.email ? raw('disabled') : ''} placeholder="name@gmail.com"></div>
          <div><label class="f">Name</label><input class="input" id="u-n" value="${u.name}"></div><div><label class="f">Member ID (optional)</label><input class="input" id="u-m" value="${u.memberId}" placeholder="AURA-0001"></div>
          <div><label class="f">Role</label><select class="input" id="u-r">${d.roles.filter(r => r.name !== 'Owner' || d.owner).map(r => html`<option ${u.role === r.name ? raw('selected') : ''}>${r.name}</option>`)}</select></div>
          <div><label class="f">Wing (for wing-only roles)</label><select class="input" id="u-w"><option value=""></option>${d.wings.map(w => html`<option ${u.wing === w ? raw('selected') : ''}>${w}</option>`)}</select></div>
          <div><label class="f">Status</label><select class="input" id="u-s"><option ${u.status === 'Active' ? raw('selected') : ''}>Active</option><option ${u.status === 'Disabled' ? raw('selected') : ''}>Disabled</option></select></div>
          <div><label class="f">Note</label><input class="input" id="u-o" value="${u.note}"></div><div class="full sub" id="u-desc"></div>
          <div class="full"><h3 style="margin:8px 0 4px">${ic('flag')}Limits (optional)</h3><p class="sub" style="margin:0 0 8px">Only for this person. Leave empty to use the role's limits. For example a project lead sees only their project's money, a facilitator only their team.</p>${limitsBox('u', u.limits || {})}</div></div>`,
        html`${u.email && u.email !== d.me ? html`<button class="btn danger" data-del>${ic('trash')}Remove</button>` : ''}<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
      const desc = () => { const r = d.roles.find(x => x.name === $('#u-r').value); put($('#u-desc'), r ? html`<b>${r.name}:</b> ${r.description} ${r.scope === 'wing' ? '· Sees one wing only.' : ''} ${r.hide.length ? '· Hidden: ' + r.hide.join(', ') : ''}` : ''); };
      $('#u-r').onchange = desc; desc();
      el.querySelector('[data-c]').onclick = closeLayer;
      el.querySelector('[data-ok]').onclick = async e => { try { await run(e.currentTarget, 'userSave', { email: $('#u-e').value, name: $('#u-n').value, memberId: $('#u-m').value, role: $('#u-r').value, wing: $('#u-w').value, status: $('#u-s').value, note: $('#u-o').value, limits: readLimits('u', el) }); closeLayer(); PAGES.access(m); } catch (x) {} };
      const del = el.querySelector('[data-del]'); if (del) del.onclick = async () => { if (!await confirmBox('Remove access', 'Remove ' + u.email + ' from the portal?', 'Remove', true)) return; try { await run(null, 'userRemove', u.email); PAGES.access(m); } catch (x) {} };
    };
    const showRoles = () => {
      put($('#acc'), html`<div class="row sb" style="margin-bottom:12px"><p class="sub" style="margin:0">A role decides which pages someone sees, what they can do there, whether they see everyone or only their wing, and which columns are hidden from them.</p><button class="btn pri" data-newrole>${ic('plus')}New role</button></div>
        <div class="grid g3">${d.roles.map(r => html`<div class="card"><div class="row sb"><h3>${ic('shield')}${r.name}</h3>${r.name === 'Owner' ? html`<span class="pill warn">Fixed</span>` : html`<button class="btn sm" data-role="${r.name}">${ic('edit')}Edit</button>`}</div><p class="sub" style="min-height:36px">${r.description}</p>
          ${limText(r.limits) ? html`<p class="small" style="margin:0 0 8px">${ic('flag')} ${limText(r.limits)}</p>` : ''}<div class="row small"><span class="pill brand">${used(r.name)} people</span><span class="pill ${r.scope === 'wing' ? 'info' : ''}">${r.scope === 'wing' ? 'Own wing only' : 'Everyone'}</span><span class="pill">${Object.keys(r.perms).length} modules</span>${r.hide.length ? html`<span class="pill warn">${r.hide.length} hidden fields</span>` : ''}</div></div>`)}</div>`);
    };
    const roleForm = r => {
      r = r ? JSON.parse(JSON.stringify(r)) : { name: '', description: '', perms: { dashboard: ['view'] }, scope: 'all', hide: [] };
      const old = r.name;
      const el = modal(old ? 'Edit role · ' + old : 'New role', 'Tick what this role can do. "view" is needed for a page to appear in the menu.',
        html`<div class="fgrid"><div><label class="f">Role name</label><input class="input" id="r-n" value="${r.name}"></div><div><label class="f">Sees</label><select class="input" id="r-s"><option value="all" ${r.scope !== 'wing' ? raw('selected') : ''}>Everyone</option><option value="wing" ${r.scope === 'wing' ? raw('selected') : ''}>Own wing only (set the wing per person)</option></select></div>
          <div class="full"><label class="f">Description</label><input class="input" id="r-d" value="${r.description}"></div></div>
          <h3 style="margin:16px 0 6px">Permissions</h3><table class="matrix"><tbody>${d.modules.map(md => html`<tr><td style="width:32%"><label class="check"><input type="checkbox" data-mall="${md[0]}" ${(r.perms[md[0]] || []).length === md[2].length ? raw('checked') : ''}><b>${md[1]}</b></label></td><td><div class="acts">${md[2].map(a => html`<label class="check" title="${(d.actionHelp || {})[md[0] + '.' + a] || ''}"><input type="checkbox" data-p="${md[0]}" value="${a}" ${(r.perms[md[0]] || []).indexOf(a) >= 0 ? raw('checked') : ''}>${a}</label>`)}</div></td></tr>`)}</tbody></table>
          <h3 style="margin:16px 0 6px">${ic('flag')}Limits for everyone in this role (optional)</h3><p class="sub">A person's own limits replace these.</p>${limitsBox('r', r.limits || {})}
          <h3 style="margin:16px 0 6px">Hidden fields</h3><p class="sub">These columns are removed on the server before anything is sent, everywhere in the portal (member lists, profiles, applications, donor search).</p>
          <div class="tokens" id="r-h">${d.fields.map(f => html`<button type="button" class="chip ${r.hide.indexOf(f) >= 0 ? 'on' : ''}" data-h="${f}">${f}${d.sensitive.indexOf(f) >= 0 ? ' •' : ''}</button>`)}</div><p class="sub">• contact or private detail</p>`,
        html`${old ? html`<button class="btn danger" data-del>${ic('trash')}Delete role</button>` : ''}<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save role</button>`, true);
      el.addEventListener('change', e => { if (e.target.dataset.mall) $$('[data-p="' + e.target.dataset.mall + '"]', el).forEach(x => { x.checked = e.target.checked; }); });
      el.addEventListener('click', e => { const h = e.target.closest('[data-h]'); if (h) h.classList.toggle('on'); });
      el.querySelector('[data-c]').onclick = closeLayer;
      el.querySelector('[data-ok]').onclick = async e => {
        const perms = {}; $$('[data-p]:checked', el).forEach(x => { (perms[x.dataset.p] = perms[x.dataset.p] || []).push(x.value); });
        try { await run(e.currentTarget, 'roleSave', { oldName: old, name: $('#r-n').value, description: $('#r-d').value, scope: $('#r-s').value, perms: perms, hide: $$('#r-h .chip.on').map(x => x.dataset.h), limits: readLimits('r', el) }); closeLayer(); PAGES.access(m).then(() => showTab('roles')); } catch (x) {}
      };
      const del = el.querySelector('[data-del]'); if (del) del.onclick = async () => { if (!await confirmBox('Delete role', 'Delete the role ' + old + '?', 'Delete', true)) return; try { await run(null, 'roleDelete', old); PAGES.access(m).then(() => showTab('roles')); } catch (x) {} };
    };
    const showTab = k => { $$('[data-at]', m).forEach(b => b.classList.toggle('on', b.dataset.at === k)); k === 'users' ? showUsers() : showRoles(); };
    m.onclick = async e => {
      const t = e.target;
      if (t.closest('[data-at]')) showTab(t.closest('[data-at]').dataset.at);
      if (t.closest('[data-add]')) userForm();
      if (t.closest('tr[data-u]')) userForm(d.users.find(u => u.email === t.closest('tr[data-u]').dataset.u));
      if (t.closest('[data-newrole]')) roleForm();
      if (t.closest('[data-role]')) roleForm(d.roles.find(r => r.name === t.closest('[data-role]').dataset.role));
      if (t.closest('[data-out]') && await confirmBox('Sign out everyone', 'Everyone (including you) must sign in again. Use this if a device was lost.', 'Sign out everyone', true)) { await run(null, 'signOutAll').catch(() => {}); signOut('Everyone was signed out.'); }
    };
    showTab('users');
  };

  PAGES.handover = handoverPage;
  /* ---------- audit */
  PAGES.audit = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:360px"></div></div>`);
    let d; try { d = await api('audit', 3000); } catch (e) { put(m, errorBox(e)); return; }
    const box = document.createElement('div'); box.className = 'card'; put(m, ''); m.appendChild(box);
    Table(box, { data: { cols: d.cols || ['Time', 'User', 'Action', 'Target', 'Detail', 'Result'], rows: d.rows.map((r, i) => [i].concat(r)) }, facets: ['User', 'Action', 'Result'], csvName: 'portal-audit', pageSize: 100,
      render: { Result: v => pill(v), Detail: v => html`<span class="code small">${v}</span>` } });
  };

  /* ---------- system */
  PAGES.system = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('sysStatus'); } catch (e) { put(m, errorBox(e)); return; }
    const jobs = [['refresh', 'Refresh every view tab', 'Rebuilds Home, Directory, Leaderboard and the other view tabs in the sheet.'], ['fill', 'Fill new queue rows', 'Gives new rows their IDs, dates and statuses, and queues approval emails.'],
      ['dropdowns', 'Refresh dropdowns', 'Applies the dropdown lists from Settings to the data tabs.'], ['backup', 'Back up now', 'Saves a full copy of the sheet to "The Aura — Backups" in Drive.'], ['repair', 'Start REPAIR', 'Fixes and rebuilds everything in steps, in the background.']];
    const tile = (lab, val, sub, t) => html`<div class="card kpi"><div class="lab">${lab}</div><div class="val" style="font-size:20px">${val}</div><div class="trend ${t || ''}">${sub}</div></div>`;
    put(m, html`<div class="stack"><div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
      ${tile('Portal API', 'v' + d.version, d.clientId ? 'Google sign-in is set up' : 'Client ID missing', d.clientId ? 'up' : 'down')}
      ${tile('Runs as', d.runsAs || '—', d.sendsMail ? 'Sends emails directly' : 'Emails go out via the 15-minute outbox job from ' + d.mailAccount)}
      ${tile('Email today', d.outbox.today + ' sent', d.outbox.waiting + ' waiting · ' + d.outbox.failed + ' failed' + (d.quota !== null ? ' · ' + d.quota + ' sends left' : ''), d.outbox.failed ? 'down' : '')}
      ${tile('Last backup', d.lastBackup || 'never', 'Daily at 2 AM when automation is on')}</div>
      <div class="grid g2"><div class="card"><h3 style="margin-bottom:10px">${ic('server')}Jobs</h3>${jobs.map(j => html`<div class="list-i"><div class="t"><b>${j[1]}</b><small style="white-space:normal">${j[2]}</small></div>${can('system', 'run') ? html`<button class="btn sm" data-job="${j[0]}">Run</button>` : ''}</div>`)}</div>
      <div class="card"><h3 style="margin-bottom:10px">${ic('list')}Status</h3><dl class="kv"><dt>REPAIR</dt><dd>${d.repair ? 'Running: step ' + (d.repair.next + 1) : d.lastRepair ? 'Last finished ' + d.lastRepair.at : 'Not run with this version'}</dd>
        <dt>Recruitment mode</dt><dd>${d.recruitmentMode}</dd><dt>Member page</dt><dd>${d.memberSite || d.webApp || 'Not published'}</dd><dt>Time zone</dt><dd>${d.timeZone}</dd>
        <dt>Automation triggers</dt><dd>${d.triggers.length ? Array.from(new Set(d.triggers)).join(', ') : html`<span class="pill bad">None — run Aura › Admin › Turn on automation from ${d.mailAccount}</span>`}</dd></dl>
        ${S.boot.org.sheetUrl ? html`<a class="btn" style="margin-top:14px" href="${S.boot.org.sheetUrl}" target="_blank" rel="noopener">${ic('sheet')}Open the Google Sheet</a>` : ''}</div></div></div>`);
    const cbox = document.createElement('div'); cbox.className = 'card'; m.querySelector('.stack').appendChild(cbox);
    const loadConn = async () => {
      let c; try { c = await api('connGet'); } catch (e) { put(cbox, errorBox(e)); return; }
      const tests = { FIN_ID: 'finance', EM_ID: 'em', TASKS_URL: 'tasks', COHORT_FOLDER: 'cohort', GATE_ID: 'gate' };
      put(cbox, html`<h3 style="margin-bottom:4px">${ic('plug')}Connections</h3><p class="sub">The other Aura systems this portal works with. Only an Owner can change them.</p>
        ${c.map(x => html`<div class="conn"><div class="t"><b>${x.label}</b><small>${x.help}</small></div><div class="v">${x.canEdit ? html`<input class="input" data-conn="${x.key}" value="${x.secret ? '' : x.value}" placeholder="${x.secret ? (x.value || 'Not set') : ''}">` : html`<span class="code small">${x.value || 'Not set'}</span>`}
          ${x.canEdit ? html`<button class="btn sm" data-csave="${x.key}">Save</button>` : ''}${tests[x.key] ? html`<button class="btn sm" data-ctest="${tests[x.key]}">Test</button>` : ''}</div></div>`)}`);
    };
    loadConn();
    m.onclick = async e => {
      const sv = e.target.closest('[data-csave]'); if (sv) { const k = sv.dataset.csave; try { await run(sv, 'connSet', k, $('[data-conn="' + k + '"]', m).value); loadConn(); } catch (x) {} return; }
      const ts = e.target.closest('[data-ctest]'); if (ts) { ts.disabled = true; try { const r = await api('connTest', ts.dataset.ctest); toast(r.msg, r.ok ? 'good' : 'bad'); } catch (x) { toast(x.message, 'bad'); } ts.disabled = false; return; }
      const b = e.target.closest('[data-job]'); if (!b) return; const j = jobs.find(x => x[0] === b.dataset.job); if (!await confirmBox(j[1], j[2] + ' It can take a minute.', 'Run')) return; await run(b, 'sysRun', j[0]).catch(() => {}); };
  };

  /* ================================================================ shell & router */
  function setTitle(t, sub, icon) { const h = $('#ptitle'); if (h) put(h, html`<div class="ic">${ic(icon || 'grid')}</div><div><h1>${t}</h1>${sub ? html`<p>${sub}</p>` : ''}</div>`); document.title = t + ' · The Aura'; }
  function shell() {
    const b = S.boot, me = b.me, vis = b.visible, A = window.AuraApp; if (A.onShell) A.onShell(); const lk = (b.look || {}).org || {};
    const navOf = () => (A.menuNow ? A.menuNow(NAV) : NAV).map(g => { const items = g[1].filter(x => navOk(NAVMAP[x[0]])); return items.length ? html`<div class="nav-g"><span>${A.groupName ? A.groupName(g[0]) : g[0]}</span><nav class="nav">${items.map(x => html`<a href="#/${x[0]}" data-r="${x[0]}">${ic(x[2])}${NAVMAP[x[0]].label}</a>`)}</nav></div>` : ''; });
    put($('#root'), html`<div class="app"><aside class="side" id="side"><a class="brand" href="#/dashboard" aria-label="The Aura, home"><img class="logo-wide" src="logo-wide.png" alt="The Aura"><small>${lk.sub || 'Operations portal'}</small></a><div id="navs">${navOf()}</div>
        <div class="side-foot">${lk.motto || 'Protecting Today, Sustaining Tomorrow'}<br><span class="muted">Portal v${b.version}${DEMO ? ' · demo data' : ''}</span></div></aside>
      <div class="main"><header class="top" id="top"><button class="icon-btn burger" id="burger" aria-label="Menu">${ic('menu')}</button><div class="title" id="ptitle"></div><span class="sp"></span>
        ${true ? html`<div class="search">${ic('search')}<input id="gsearch" placeholder="${vis.indexOf('members') >= 0 ? 'Search members or pages' : 'Search pages'}" autocomplete="off" aria-label="Search"><kbd>Ctrl K</kbd><div class="results hide" id="gres"></div></div>` : ''}
        ${b.org.sheetUrl ? html`<a class="icon-btn" href="${b.org.sheetUrl}" target="_blank" rel="noopener" title="Open the Google Sheet" aria-label="Open the Google Sheet">${ic('sheet')}</a>` : ''}
        <button class="live" id="live" title="Get the newest data now"><i></i><span>Up to date</span></button>
        <button class="icon-btn" id="pprint" title="Print this page or save it as a PDF" aria-label="Print or save as PDF">${ic('print')}</button>
        <button class="icon-btn" id="theme" title="Dark / light" aria-label="Switch dark or light mode">${ic(document.documentElement.dataset.aura === 'dark' ? 'sun' : 'moon')}</button>
        <div class="me" id="mebtn" tabindex="0" role="button" aria-label="Account">${me.picture ? html`<img src="${me.picture}" alt="" referrerpolicy="no-referrer">` : html`<span class="avatar">${initials(me.name || me.email)}</span>`}<div><b>${me.name || me.email.split('@')[0]}</b><small>${me.role}${me.scope === 'wing' && me.wing ? ' · ' + me.wing : ''}</small></div></div>
        <div class="menu hide" id="menu"><div class="small muted" style="padding:6px 10px">${me.email}</div>${me.memberId && can('members', 'view') ? html`<a href="#/member/${encodeURIComponent(me.memberId)}">${ic('user')}My member profile</a>` : ''}${b.org.sheetUrl ? html`<a class="only-s" href="${b.org.sheetUrl}" target="_blank" rel="noopener">${ic('sheet')}Open the Google Sheet</a>` : ''}<button class="only-s" data-press="pprint">${ic('print')}Print this page</button><button class="only-s" data-press="theme">${ic('moon')}Dark or light</button>${b.look ? html`<a href="#/look">${ic('sliders')}Look and layout</a>` : ''}<button id="signout">${ic('logout')}Sign out</button></div></header>
        <main class="content" id="content" tabindex="-1"></main></div></div>`);
    A.redrawMenu = () => { put($('#navs'), html`${navOf()}`); $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === S.route)); };
    $('#theme').onclick = () => { const d = document.documentElement.dataset.aura === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.aura = d; try { localStorage.setItem('aura_theme', d); } catch (e) {} put($('#theme'), ic(d === 'dark' ? 'sun' : 'moon')); };
    $('#pprint').onclick = () => { const c = $('#content').cloneNode(true); $$('button,input,select,textarea,.tbar,.pager,.filters,[data-noprint]', c).forEach(x => x.remove());
      printDoc(document.title.split(' · ')[0], raw(c.innerHTML), { sub: ($('#ptitle p') || {}).textContent || '' }); };
    $('#live').onclick = () => { used.forEach(k => kept.delete(k)); S.members = S.acts = S.finB = S.coB = null; route(true); };
    $('#side').addEventListener('pointerover', e => { const l = e.target.closest('.nav a'); if (l && S.hover !== l.dataset.r) { S.hover = l.dataset.r; setTimeout(() => { if (S.hover === l.dataset.r) aheadOf(l.dataset.r); }, 120); } });
    $('#mebtn').onclick = () => $('#menu').classList.toggle('hide');
    $('#menu').addEventListener('click', e => { const p = e.target.closest('[data-press]'); if (p) { $('#' + p.dataset.press).click(); $('#menu').classList.add('hide'); } });
    $('#signout').onclick = async () => { try { await api('logout'); } catch (e) {} signOut(); };
    $('#burger').onclick = () => $('#side').classList.toggle('open');
    document.addEventListener('click', e => { if (!e.target.closest('#mebtn,#menu')) $('#menu') && $('#menu').classList.add('hide'); if (!e.target.closest('.search')) $('#gres') && $('#gres').classList.add('hide'); if (e.target.closest('.nav a')) $('#side').classList.remove('open'); });
    window.addEventListener('scroll', () => $('#top') && $('#top').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
    const gs = $('#gsearch');
    if (gs) {
      let sel = 0;
      const find = debounce(async () => {
        const q = gs.value.trim().toLowerCase(), box = $('#gres');
        if (!q) { box.classList.add('hide'); return; }
        const pages = Object.keys(NAVMAP).filter(k => !NAVMAP[k].hidden && navOk(NAVMAP[k]) && NAVMAP[k].label.toLowerCase().indexOf(q) >= 0).slice(0, 5);
        const mem = (vis.indexOf('members') < 0 ? [] : await membersLite().catch(() => [])).filter(x => (x.name + ' ' + x.id).toLowerCase().indexOf(q) >= 0).slice(0, 8);
        sel = 0;
        put(box, pages.length || mem.length ? html`${pages.map(k => html`<a href="#/${k}">${ic(NAVMAP[k].icon)}${NAVMAP[k].label}<small>Page</small></a>`)}${mem.map(x => html`<a href="#/member/${encodeURIComponent(x.id)}"><span class="avatar">${initials(x.name)}</span>${x.name}<small>${x.id} · ${x.stage || ''}</small></a>`)}` : html`<div class="empty" style="padding:14px">No match</div>`);
        box.classList.remove('hide'); const f = box.querySelector('a'); if (f) f.classList.add('on');
      }, 120);
      gs.addEventListener('input', find);
      gs.addEventListener('keydown', e => { const items = $$('#gres a'); if (!items.length) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[sel].classList.remove('on'); sel = (sel + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; items[sel].classList.add('on'); }
        if (e.key === 'Enter') { location.hash = items[sel].getAttribute('href'); gs.value = ''; $('#gres').classList.add('hide'); gs.blur(); } });
      $('#gres').addEventListener('click', () => { gs.value = ''; $('#gres').classList.add('hide'); });
    }
  }
  /** again = the same page with newer data: the scroll position stays. */
  function route(again) {
    if (!S.boot) return;
    again = again === true; used = new Set(); touched = false; S.hold = false; $$('.em-menu').forEach(x => x.remove()); if ($('#newer')) $('#newer').remove();
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'dashboard', parts = h.split('/'), name = parts[0], arg = parts.slice(1).join('/');
    const info = NAVMAP[name];
    const allowed = name === 'member' ? can('members', 'view') : navOk(info);
    const first = Object.keys(NAVMAP).find(k => !NAVMAP[k].hidden && navOk(NAVMAP[k]));
    if (!allowed) { if (first && name !== first) { location.hash = '#/' + first; return; } }
    S.route = name; if (!again) closeLayer();
    const parent = (info && info.parent) || (name === 'member' ? 'members' : name);
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === name || a.dataset.r === parent));
    const c = $('#content'); c.onclick = null; const fresh = c.cloneNode(false); c.replaceWith(fresh);
    if (!allowed) { put(fresh, html`<div class="card"><div class="empty">${ic('shield')}<b>No pages for your role yet</b>Ask an Aura admin to give your role some permissions.</div></div>`); setTitle('Welcome', '', 'shield'); return; }
    if (info) setTitle(info.label, info.sub || (TBL[name] && TBL[name].sub) || '', info.icon);
    const y = window.scrollY; if (!again) window.scrollTo(0, 0); else { fresh.style.minHeight = c.offsetHeight + 'px'; setTimeout(() => { window.scrollTo(0, y); fresh.style.minHeight = ''; }, 60); }
    (PAGES[name] || PAGES.dashboard)(fresh, arg);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', debounce(() => $$('.chart').forEach(c => { if (c.__redraw) c.__redraw(); }), 200));

  /* ================================================================ sign-in */
  function signOut(msg) {
    S.token = ''; S.boot = null; S.members = null; S.acts = null; S.finB = null; S.coB = null; S.ver = ''; forget();
    try { sessionStorage.removeItem('aura_t'); } catch (e) {}
    loginView(msg);
  }
  function loginView(msg) {
    const ready = DEMO || (CFG.API_URL && CFG.GOOGLE_CLIENT_ID);
    put($('#root'), html`<div class="login"><div class="art"><div class="logo-card"><img src="logo-mark.png" alt="The Aura"></div>
      <div><h2>Run The Aura from one calm place.</h2><p>Members, tasks, finance, the CA cohort, recruitment, certificates, blood requests and emails. The Google Sheets stay the database; this portal makes them simple and safe to use.</p></div>
      <div class="motto">Protecting Today, Sustaining Tomorrow</div></div>
      <div class="box"><div><img class="logo-login" src="logo-wide.png" alt="The Aura"><h1>Sign in to the Aura portal</h1><p class="muted">Use the Google account an Aura admin added for you.</p>
        ${ready ? html`<div class="gsi" id="gsi">${DEMO ? html`<button class="btn pri" id="demo-in" style="width:100%;justify-content:center;padding:12px">Open the demo as an Owner</button>` : html`<div class="skel" style="height:44px"></div>`}</div>`
        : html`<div class="note warn" style="margin:20px 0">The portal is not connected yet. Put the API URL and Google Client ID in <b>config.js</b> (see the setup guide).</div>`}
        <div id="lmsg">${msg ? html`<div class="note ${/signed out|ended/i.test(msg) ? '' : 'bad'}">${msg}</div>` : ''}</div>
        <p class="sub" style="margin-top:18px">Your password is never seen by The Aura: Google confirms who you are. Every sign-in and change is logged.</p></div></div></div>`);
    if (DEMO) { $('#demo-in').onclick = () => start('demo-token'); return; }
    if (!ready) return;
    const init = () => {
      if (!window.google || !google.accounts || !google.accounts.id) return setTimeout(init, 150);
      google.accounts.id.initialize({ client_id: CFG.GOOGLE_CLIENT_ID, callback: onCredential, auto_select: false, cancel_on_tap_outside: true, ux_mode: 'popup', itp_support: true });
      const g = $('#gsi'); if (!g) return; put(g, '');
      google.accounts.id.renderButton(g, { locale: 'en', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: Math.min(380, g.clientWidth || 360) });
    };
    init();
  }
  async function onCredential(resp) {
    put($('#lmsg'), html`<div class="note">Checking your access…</div>`);
    // the start data and the first page come back with the sign-in itself
    try { const first = firstReads(), r = await api('login', resp.credential, [['boot', []]].concat(first)); start(r.token, r.more, first); }
    catch (e) { put($('#lmsg'), html`<div class="note bad">${e.message}</div>`); }
  }
  async function start(token, more, first) {
    S.token = token;
    try { sessionStorage.setItem('aura_t', token); } catch (e) {}
    put($('#root'), html`<div style="display:grid;place-items:center;min-height:100vh"><div class="muted">${ic('refresh')} Opening the Aura portal…</div></div>`);
    const saved = DEMO ? null : loadKept(token), newBoot = () => { const want = location.hash; setTimeout(() => api('boot').then(b => { if (JSON.stringify(b) === JSON.stringify(S.boot)) return; S.boot = b; if (!touched && !$('.drawer,.modal')) { shell(); if (want && want !== location.hash && NAVMAP[decodeURIComponent(want.replace(/^#\/?/, '')).split('/')[0]]) location.hash = want; else route(true); } }).catch(() => {}), 50); };
    if (more && more[0] && more[0].ok) { S.boot = more[0].data; first.forEach((x, i) => { const r = more[i + 1]; if (r && r.ok) { keep(keyOf(x[0], x[1]), r.data); if (r.stale || (r.data && r.data.stale)) kept.get(keyOf(x[0], x[1])).at = 0; } }); if (more[0].stale) newBoot(); }
    else if (saved) {
      const want = location.hash; S.boot = saved; shell(); route(); const got = location.hash;          // a page that is new for this person is opened once the fresh rights are here
      api('boot').then(b => { if (JSON.stringify(b) !== JSON.stringify(S.boot)) { S.boot = b; if (!touched && !$('.drawer,.modal')) { shell(); if (want && want !== got && location.hash === got) location.hash = want; else route(true); } } }).catch(() => {});
      warm(); return;
    } else {
      try { const box = { q: true }, b = net('boot', [], box); firstReads().forEach(x => fetchRead(x[0], x[1]).catch(() => {})); S.boot = await b; if (box.stale) newBoot(); } catch (e) { if (e.code !== 'AUTH') loginView(e.message); return; }
    }
    shell(); route(); warm();
  }
  /** What the page in the address bar is going to ask for. */
  function firstReads() { const n = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/')[0] || 'dashboard'; return DEMO || !NEXT[n] ? [] : NEXT[n]().map(x => [x[0], x.slice(1)]); }
  /* When the first page is up, the other pages this person may open are fetched in the background, the most used first. One entry is one
     request to Google, so a click never has to wait for a long one. One runs at a time, and none starts while the person waits for a page:
     Google works slower the more is asked at once (measured on 23 Dec 2026: the same answer took 7 seconds alone and 48 in a crowd). */
  const WARM = [['members', 'attendance'], ['inbox', 'control'], ['mailroom', 'autopilot', 'social'], ['tasks'], ['fin'], ['money', 'fees'], ['projects', 'brief'], ['setup', 'ahead'], ['attendance-log', 'contributions'], ['gm', 'ca'], ['tasks-org'], ['cohort', 'gate'], ['wings', 'alerts'], ['tasks-team'],
    ['promotions', 'updates', 'recognition'], ['fin-requests', 'fin-ledger'], ['checkins', 'certificates'], ['templates', 'send-email'], ['tasks-structure'], ['blood-requests', 'donations', 'outbox'],
    ['fin-donations', 'fin-accounts'], ['health'], ['settings', 'access'], ['sheets']];
  let warming = 0;
  function warm() {
    if (DEMO || (navigator.connection && navigator.connection.saveData)) return;
    const turn = ++warming, token = S.token, list = WARM.slice();
    const lane = async () => {
      while (list.length && turn === warming && S.boot && S.token === token) {
        const reads = [];
        list.shift().filter(n => navOk(NAVMAP[n])).forEach(n => (NEXT[n] ? NEXT[n]() : TBL[n] ? [['tabList', TBL[n].res]] : []).forEach(x => { if (!kept.has(keyOf(x[0], x.slice(1)))) reads.push(x); }));
        if (document.hidden) await new Promise(ok => document.addEventListener('visibilitychange', ok, { once: true }));
        while (busyN > 0) await new Promise(ok => setTimeout(ok, 300));
        if (turn !== warming || S.token !== token) return;
        await Promise.all(reads.map(x => fetchRead(x[0], x.slice(1), true).catch(() => {})));
      }
    };
    setTimeout(lane, 1500);
  }

  /* ================================================================ shared with finance.js, tasks.js, cohort.js */
  window.AuraApp = { S, html, raw, esc, put, $, $$, num, nice, today, can, copy, csv, tsv, takaWords, tk, printDoc, printTable, ptable, popMenu, waLink, ic, toast,
    drawer, modal, closeLayer, confirmBox, askText, tone, pill, lineChart, barChart, donut, hbars, Table, field, readForm, errorBox, PAGES, AFTER, addNav, addRoute, addReads, membersLite,
    showQr, setTitle, mayOpen: n => navOk(NAVMAP[n]), menu: () => NAV, navGroupAfter: g => { const i = NAV.findIndex(x => x[0] === g); return NAV[i + 1] ? NAV[i + 1][0] : ''; }, route: () => route(), api, run, debounce, initials, monLab, MO, Safe, systems: [], pages: NAVMAP, dash: DASH, redraw: again => { shell(); route(again); } };

  /* ================================================================ init */
  // Aura's look is white + green. Dark mode only when the person picks it with the moon button.
  try { if (localStorage.getItem('aura_theme') === 'dark') document.documentElement.dataset.aura = 'dark'; } catch (e) {}
  if (!DEMO && window.top !== window.self) { document.body.textContent = 'Open the Aura portal in its own tab.'; return; }
  // The portal's own files stay on this device (sw.js): opening it again needs no download. No data is kept there.
  if (!DEMO && location.protocol === 'https:' && navigator.serviceWorker) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
  let saved = ''; try { saved = sessionStorage.getItem('aura_t') || ''; } catch (e) {}
  // finance.js, tasks.js, cohort.js and control.js add their pages to the menu first
  const begin = () => { if (DEMO) start('demo-token'); else if (saved) start(saved); else loginView(); };
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', begin); else begin(); // the files come with defer: the start waits until the last one has run
})();
