/* Aura portal: Approvals, Control center (automatic work), and Send email with planning for later. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, num, nice, today, can, ic, toast, modal, closeLayer, confirmBox, askText, errorBox, PAGES, api, run } = A;
  const RIGHTS = [['gm', 'verify'], ['ca', 'verify'], ['promotions', 'verify'], ['contributions', 'approve'], ['recognition', 'approve'], ['updates', 'approve']];
  const mayDecide = () => RIGHTS.some(r => can(r[0], r[1]));

  A.addNav('Control', [
    ['inbox', 'Approvals', 'check', 'dashboard', 'Everything that waits for a yes or no, in one place', mayDecide],
    ['control', 'Control center', 'sliders', 'system', 'Switch every automatic email and job on or off', 'view']
  ], A.navGroupAfter('Overview'));

  const clock = t => { const m = String(t || '').match(/(\d{2}):(\d{2})$/); if (!m) return ''; const h = +m[1]; return (h % 12 || 12) + ':' + m[2] + (h < 12 ? ' AM' : ' PM'); };
  const day = t => { const d = String(t || '').slice(0, 10); return d === today() ? 'today' : nice(d); };
  const when = t => t ? day(t) + ', ' + clock(t) : '';
  const tplName = k => window.AuraMail ? window.AuraMail.title({ key: k, system: true }) : k;
  const mailName = t => window.AuraMail ? (t.system ? window.AuraMail.groupOf(t) + ': ' : '★ ') + window.AuraMail.title(t) : t.key;
  const skel = h => html`<div class="card"><div class="skel" style="height:${h}px"></div></div>`;

  /* ================================================================ approvals */
  const PICK = {};                                                   // which list is open, kept while the portal is open
  PAGES.inbox = async m => {
    put(m, skel(320));
    let d; try { d = await api('inbox'); } catch (e) { put(m, errorBox(e)); return; }
    const total = d.groups.reduce((n, g) => n + g.total, 0);
    if (!d.groups.some(g => g.res === PICK.res && g.total)) PICK.res = (d.groups.find(g => g.total) || {}).res || '';
    put(m, html`<div class="stack"><div id="ib-more" class="ib-more"></div>
      ${total ? html`<div class="ib-tabs" role="group" aria-label="Kind">${d.groups.filter(g => g.total).map(g => html`<button class="chip ${g.res === PICK.res ? 'on' : ''}" data-ib="${g.res}" aria-pressed="${g.res === PICK.res}">${g.title} <b>${g.total}</b></button>`)}</div><div class="card ib" id="ib"></div>`
        : html`<div class="card"><div class="empty">${ic('check')}<b>Nothing is waiting</b>New requests show up here by themselves.</div></div>`}</div>`);
    const G = () => d.groups.find(g => g.res === PICK.res);
    const draw = () => {
      const g = G(), box = $('#ib'); if (!g || !box) return;
      $$('[data-ib]', m).forEach(b => { const on = b.dataset.ib === g.res; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      put(box, html`<div class="ib-head"><label class="ib-all"><input type="checkbox" id="ib-all"> <span id="ib-n">Pick all</span></label><span class="sp"></span>
          <button class="btn sm danger" data-do="no" disabled>${g.pay ? 'Payment problem' : 'Reject'}</button><button class="btn sm pri" data-do="yes" disabled>${g.pay ? 'Payment verified' : 'Approve'}</button></div>
        ${g.pay ? html`<p class="note" style="margin:0 0 4px">Find each TrxID in bKash or Nagad first. Verified adds the person as a member.</p>` : ''}
        ${g.items.map(x => html`<div class="ib-row" data-k="${x.key}"><input type="checkbox" data-pick aria-label="Pick ${x.name || x.key}"><div class="ib-t">
          <div class="ib-nm"><b>${x.name || x.member || x.key}</b><small>${x.key}${x.at ? ' · ' + nice(x.at) : ''}</small></div>
          <dl>${x.lines.map(l => html`<div><dt>${l[0]}</dt><dd>${/^https?:\/\//.test(l[1]) ? html`<a href="${l[1]}" target="_blank" rel="noopener noreferrer">Open link</a>` : /date/i.test(l[0]) ? nice(l[1]) : l[1]}</dd></div>`)}</dl>
          ${x.warn ? html`<p class="ib-w">${ic('alert')}${x.warn}</p>` : ''}</div>
          <div class="ib-a">${g.ask ? html`<label>${g.ask}<input class="input" type="number" min="0" max="1000" step="1" inputmode="numeric" data-ask value="${x.ask}"></label>` : ''}
            <button class="btn sm" data-one="no">${g.pay ? 'Problem' : 'Reject'}</button><button class="btn sm pri" data-one="yes">${g.pay ? 'Verified' : 'Approve'}</button></div></div>`)}
        ${g.total > g.items.length ? html`<p class="small muted" style="margin:12px 0 0">Showing the first ${g.items.length} of ${g.total}. The rest come up when these are done.</p>` : ''}
        <p class="small" style="margin:12px 0 0"><a href="#/${g.page}">Open the full list</a></p>`);
    };
    const picked = () => $$('.ib-row', m).filter(r => r.querySelector('[data-pick]').checked);
    const count = () => { const n = picked().length, all = $$('.ib-row', m).length; $$('[data-do]', m).forEach(b => { b.disabled = !n; }); $('#ib-n').textContent = n ? n + ' picked' : 'Pick all'; $('#ib-all').checked = n === all && n > 0; $('#ib-all').indeterminate = n > 0 && n < all; };
    const decide = async (btn, rows, yes) => {
      const g = G(), max = g.pay ? 10 : 40;
      if (rows.length > max) { toast('Pick up to ' + max + ' at a time.', 'bad'); return; }
      const items = rows.map(r => ({ key: r.dataset.k, ask: r.querySelector('[data-ask]') ? r.querySelector('[data-ask]').value.trim() : '' }));
      const empty = yes && g.ask && rows.find((r, i) => items[i].ask === '');
      if (empty) { toast('Write the ' + g.ask.toLowerCase() + ' first.', 'bad'); empty.querySelector('[data-ask]').focus(); return; }
      let note = '';
      const who = rows.length === 1 ? (rows[0].querySelector('.ib-nm b').textContent) : rows.length + ' people';
      if (g.pay && yes) {
        const odd = rows.filter(r => r.querySelector('.ib-w')).length;
        if (!await confirmBox('Payment verified', 'This adds ' + who + ' as ' + (rows.length === 1 ? 'a member' : 'members') + ' and sends the welcome email if it is switched on.' + (odd ? ' Careful: ' + (rows.length === 1 ? 'this payment has' : odd + ' of these have') + ' a warning.' : ''), 'Verify', odd > 0)) return;
      } else if (!yes && g.canNote) {
        note = await askText('Reject', 'Reason, for ' + who + ' (you can leave it empty)', '', 'Reject', '');
        if (note === null && !await confirmBox('Reject', 'Reject ' + who + ' without a reason?', 'Reject', true)) return;
      } else if (!yes || rows.length > 1) {
        if (!await confirmBox(yes ? 'Approve' : g.pay ? 'Payment problem' : 'Reject', (yes ? 'Approve ' : g.pay ? 'Mark a payment problem for ' : 'Reject ') + who + '?', yes ? 'Approve' : g.pay ? 'Mark as a problem' : 'Reject', !yes)) return;
      }
      let r; try { r = await run(btn, 'inboxDo', g.res, items, yes, note || ''); } catch (e) { return; }
      const gone = {}; (r.done || []).forEach(k => { gone[k] = true; });
      g.items = g.items.filter(x => !gone[x.key]); g.total -= (r.done || []).length;
      if (!S.route || S.route === 'inbox') PAGES.inbox(m);
    };
    m.onchange = e => {
      if (e.target.id === 'ib-all') $$('[data-pick]', m).forEach(c => { c.checked = e.target.checked; });
      if (e.target.id === 'ib-all' || e.target.matches('[data-pick]')) count();
    };
    m.onclick = e => {
      const t = e.target.closest('[data-ib]'); if (t) { PICK.res = t.dataset.ib; draw(); return; }
      const one = e.target.closest('[data-one]'); if (one) { decide(one, [one.closest('.ib-row')], one.dataset.one === 'yes'); return; }
      const many = e.target.closest('[data-do]'); if (many) decide(many, picked(), many.dataset.do === 'yes');
    };
    if (total) draw();
    // money and tasks have their own rules and pages, so here only the way there
    const more = [];
    const show = () => { if ($('#ib-more')) put($('#ib-more'), html`${more.map(x => html`<a class="card ib-link" href="#/${x[0]}">${ic(x[1])}<span><b>${x[2]}</b><small>${x[3]}</small></span>${ic('arrow')}</a>`)}`); };
    if (can('finance', 'view')) api('finMini').then(f => { if (f.waiting) { more.push(['fin', 'wallet', 'Finance', f.waiting + ' waiting for your signature']); show(); } }).catch(() => {});
    if (can('gate', 'approve')) api('gtBoot').then(g => { if (g.waiting) { const x = g.meetings.find(y => y.state === 'open' && y.n.ask); more.push(['gate-live/' + x.code, 'shield', 'Meet Gate', g.waiting + ' at the door of an open meeting']); show(); } }).catch(() => {});
    if (can('tasks', 'dashboard')) api('tkMini').then(t => { if (t.attention) { more.push(['tasks-org', 'task', 'Aura Tasks', t.attention + ' need attention']); show(); } }).catch(() => {});
  };

  /* ================================================================ control center */
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const sw = (key, on, off, label) => html`<button class="sw" type="button" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${label}" data-sw="${key}" ${off ? raw('disabled') : ''}><i></i></button>`;
  PAGES.control = async m => {
    put(m, html`${skel(120)}<div style="height:16px"></div>${skel(420)}`);
    let d; try { d = await api('controlGet'); } catch (e) { put(m, errorBox(e)); return; }
    let plans = null;
    const ro = () => !d.canChange;
    const lastLine = i => !i.job ? '' : !i.last ? 'Has not run yet' : i.last.err ? html`<span class="bad-t">Stopped ${when(i.last.at)}: ${i.last.err}</span>` : 'Last run ' + when(i.last.at) + (i.last.n ? ', ' + i.last.n + (i.job === 'cmEnd' ? ' changed' : i.last.n === 1 ? ' email' : ' emails') : ', nothing to do');
    const health = () => {
      const t = d.timers, missing = t ? [!t.line && 'sending', !t.morning && 'morning jobs', !t.edit && 'sheet changes', !t.forms && 'form answers', !t.backup && 'backup'].filter(Boolean) : [];
      if (d.lineErr) return ['bad', 'The last send stopped', d.lineErr];
      if (missing.length) return ['bad', 'Some timers are off', 'Missing: ' + missing.join(', ') + '.'];
      if (d.alive === 'no') return ['bad', 'Automatic work has stopped', 'The email line was last checked ' + when(d.lineAt) + '.'];
      if (d.alive === 'unknown') return ['warn', 'Not checked yet', 'This fills in within 15 minutes after the timers start.'];
      return ['good', 'Automatic work is running', 'Email line checked ' + when(d.lineAt) + '.'];
    };
    const draw = () => {
      const h = health(), q = d.stats;
      put(m, html`<div class="stack">
        ${ro() ? html`<p class="note">You can look here. Changing needs the right "System: run", which an Owner can give.</p>` : ''}
        <div class="ct-top">
          <section class="card ct-main ${d.sending ? '' : 'off'}"><div class="ct-l"><div><h3>All emails</h3><p>${d.sending ? 'Emails go out by themselves from ' + d.mailAccount + '.' : 'Paused. Every email waits until you turn this on.'}</p></div>${sw('Email sending', d.sending, ro(), 'Send emails')}</div>
            <p class="ct-n"><b>${num(q.today, 0)}</b> sent today, <a href="#/outbox"><b>${num(q.waiting, 0)}</b> waiting</a>${q.failed ? html`, <a href="#/outbox" class="bad-t">${num(q.failed, 0)} failed</a>` : ''}${d.quota !== null ? html`, ${num(d.quota, 0)} more possible today` : ''}</p></section>
          <section class="card"><h3>Timers</h3><p class="ct-h ${h[0]}"><i></i><b>${h[1]}</b></p><p class="small muted">${h[2]}</p>
            ${ro() ? '' : d.here ? html`<button class="btn sm" id="ct-timers">${ic('refresh')}Set the timers again</button>` : html`<p class="small muted">To set them again: in the sheet, signed in as ${d.mailAccount}, use Aura, Admin, Turn on automation.</p>`}</section>
          <section class="card"><h3>Open for applications</h3><div class="ct-seg" role="group" aria-label="Recruitment">${[['GM', 'General Member'], ['CA', 'Campus Ambassador'], ['Off', 'Closed']].map(o => html`<button type="button" data-mode="${o[0]}" aria-pressed="${d.mode === o[0]}" class="${d.mode === o[0] ? 'on' : ''}" ${ro() ? raw('disabled') : ''}>${o[1]}</button>`)}</div>
            <label class="ct-hr">Morning jobs start at <select class="input" data-set="Morning jobs hour" ${ro() || !d.here ? raw('disabled') : ''}>${Array.from({ length: 24 }, (_, i) => html`<option value="${i}" ${i === d.hour ? raw('selected') : ''}>${clock(('0' + i).slice(-2) + ':00')}</option>`)}</select></label></section>
        </div>
        ${d.groups.map(g => html`<section class="card ct-g"><h3>${g.title}</h3>${g.items.map(i => html`<div class="ct-i ${i.on ? '' : 'off'}"><div class="ct-t"><b>${i.label}</b>${i.help ? html`<p>${i.help}</p>` : ''}
            ${i.more.length ? html`<div class="ct-x">${i.more.map(x => x.kind === 'days' ? html`<span class="ct-days" role="group" aria-label="${x.label}">${DAYS.map(w => html`<button type="button" data-day="${w}" data-days="${x.key}" aria-pressed="${x.value.indexOf(w) >= 0}" class="${x.value.indexOf(w) >= 0 ? 'on' : ''}" ${ro() ? raw('disabled') : ''}>${w}</button>`)}</span>`
              : html`<label>${x.label}<input class="input" type="number" min="1" max="365" data-set="${x.key}" value="${x.value}" ${ro() ? raw('disabled') : ''}></label>`)}</div>` : ''}
            <p class="ct-f">${i.job ? html`<span>${lastLine(i)}</span>` : ''}${can('emails', 'view') ? i.templates.map(k => html`<a href="#/templates/${k}">${i.templates.length > 1 ? tplName(k) : 'See the email'}</a>`) : ''}${i.job && i.on && !ro() ? html`<button type="button" class="lnk" data-run="${i.job}" data-label="${i.label}">Run now</button>` : ''}</p></div>
          ${sw(i.key, i.on, ro(), i.label)}</div>`)}</section>`)}
        ${can('emails', 'view') ? html`<section class="card" id="ct-plans"><div class="card-h"><h3>Planned emails</h3>${can('emails', 'send') ? html`<a class="btn sm pri" href="#/send-email">${ic('plus')}Plan an email</a>` : ''}</div><div id="plans">${plans === null ? html`<div class="skel" style="height:60px"></div>` : planRows(plans)}</div></section>` : ''}
        <section class="card"><h3>More to control</h3><div class="ct-links">${[['settings', 'settings', 'Settings and lists', 'Fees, dates, forms and dropdowns'], ['templates', 'emails', 'Emails', 'Words, pictures and design'], ['access', 'access', 'Access', 'Who sees and does what'], ['fin-settings', 'finance', 'Finance', 'Signers, heads and limits'], ['tasks-system', 'tasks', 'Aura Tasks', 'Health, queue and links'], ['system', 'system', 'System', 'Backup, repair and connections'], ['audit', 'audit', 'Audit log', 'Who changed what']]
          .filter(x => A.mayOpen(x[0])).map(x => html`<a href="#/${x[0]}"><b>${x[2]}</b><small>${x[3]}</small></a>`)}</div></section></div>`);
    };
    const change = async (el, key, value) => {
      S.hold = true; let r;
      try { r = await run(el, 'controlSet', key, value); if (r.control) d = r.control; } catch (e) {} finally { S.hold = false; }
      const y = window.scrollY, f = el && el.dataset; if (S.route !== 'control') return;
      draw(); window.scrollTo(0, y);
      const back = f && (f.sw ? $$('[data-sw]', m).find(x => x.dataset.sw === f.sw) : f.mode ? $('[data-mode="' + f.mode + '"]', m) : f.day ? $('[data-day="' + f.day + '"]', m) : $$('[data-set]', m).find(x => x.dataset.set === f.set)); if (back) back.focus({ preventScroll: true });
    };
    m.onclick = async e => {
      const s = e.target.closest('[data-sw]');
      if (s) {
        const key = s.dataset.sw, on = s.getAttribute('aria-checked') === 'true', main = key === 'Email sending';
        if (main && on && !await confirmBox('Pause all emails', 'Every email will wait, also welcome emails, personal links and blood requests. Nothing is lost: they go out when you turn it on again.', 'Pause emails', true)) return;
        s.setAttribute('aria-checked', on ? 'false' : 'true');
        change(s, key, on ? main ? 'Paused' : 'Off' : 'On'); return;
      }
      const md = e.target.closest('[data-mode]');
      if (md && !md.classList.contains('on')) { if (await confirmBox('Open for applications', md.dataset.mode === 'Off' ? 'Close both application forms?' : 'Open ' + md.textContent + ' applications? The other form closes.', 'Change')) change(md, 'Recruitment mode', md.dataset.mode); return; }
      const dy = e.target.closest('[data-day]');
      if (dy) { const bar = dy.closest('.ct-days'), list = $$('[data-day]', bar).filter(b => b === dy ? !b.classList.contains('on') : b.classList.contains('on')).map(b => b.dataset.day); if (!list.length) { toast('Pick at least one day, or switch this email off.', 'bad'); return; } change(dy, dy.dataset.days, list.join(', ')); return; }
      const r = e.target.closest('[data-run]');
      if (r) { if (!await confirmBox('Run now: ' + r.dataset.label, r.dataset.run === 'cmEnd' ? 'Core Members whose term has ended become General Members now.' : r.dataset.run === 'monthly' ? 'Every active member with an email gets last month\'s summary, unless they already got it.' : 'This does what the morning job does. Nobody gets the same email twice.', 'Run now')) return;
        try { const x = await run(r, 'controlRun', r.dataset.run); if (x.control) { d = x.control; const y = window.scrollY; draw(); window.scrollTo(0, y); } } catch (x) {} return; }
      const tm = e.target.closest('#ct-timers');
      if (tm) { if (!await confirmBox('Set the timers again', 'Use this when automatic work has stopped. It changes no data and sends nothing by itself.', 'Set again')) return; try { const x = await run(tm, 'controlTimers'); if (x.control) { d = x.control; draw(); } } catch (x) {} return; }
      planClick(e, async () => { plans = await api('planList'); if ($('#plans')) put($('#plans'), planRows(plans)); });
    };
    m.onchange = e => { const x = e.target.closest('[data-set]'); if (x) change(x, x.dataset.set, x.value); };
    draw();
    if (can('emails', 'view')) api('planList').then(x => { plans = x; if ($('#plans')) put($('#plans'), planRows(plans)); }).catch(e => { if ($('#plans')) put($('#plans'), html`<p class="small muted">${e.message}</p>`); });
  };

  /* ================================================================ planned emails */
  const PT = { Planned: 'info', Sent: 'good', Stopped: '', Missed: 'bad', Problem: 'bad' };
  function planRows(list) {
    if (!list.length) return html`<p class="small muted" style="margin:0">Nothing is planned. An event invitation or an Eid greeting can wait here until its day.</p>`;
    const open = list.filter(p => p.status === 'Planned').sort((a, b) => a.next < b.next ? -1 : 1), rest = list.filter(p => p.status !== 'Planned').slice(0, 12);
    return html`${open.concat(rest).map(p => html`<div class="list-i pl"><div class="t"><b>${p.gone ? p.template + ' (deleted)' : p.name || tplName(p.template)}</b><small>${p.audience === 'One email address' ? p.address : p.audience}${p.repeat !== 'Once' ? ', ' + p.repeat.toLowerCase() : ''}${p.campaign ? ', ' + p.campaign : ''}</small>
      ${p.result ? html`<small class="${/^Not sent/.test(p.result) ? 'bad-t' : ''}">${p.last ? 'Last time ' + when(p.last) + ': ' : ''}${p.result}</small>` : ''}</div>
      <span class="pl-w">${p.status === 'Planned' ? html`<b>${day(p.next).replace(/^today$/, 'Today')}</b><small>${clock(p.next)}</small>` : html`<span class="pill ${PT[p.status] || ''}">${p.status}</span>`}</span>
      ${can('emails', 'send') && (p.status === 'Planned' || p.status === 'Stopped') ? html`<button class="btn sm" data-plan="${p.id}" data-what="${p.status === 'Planned' ? 'stop' : 'start'}">${p.status === 'Planned' ? 'Stop' : 'Start again'}</button>` : ''}</div>`)}`;
  }
  async function planClick(e, after) {
    const b = e.target.closest('[data-plan]'); if (!b) return;
    if (b.dataset.what === 'stop' && !await confirmBox('Stop this plan', 'It will not go out. You can start it again later.', 'Stop it', true)) return;
    try { await run(b, 'planAction', b.dataset.plan, b.dataset.what); await after(); } catch (x) {}
  }

  /* ================================================================ send email, now or later */
  PAGES['send-email'] = async (m, pre) => {
    put(m, skel(300));
    let I; try { I = await api('mailInfo'); } catch (e) { put(m, errorBox(e)); return; }
    const t0 = new Date(Date.now() + 24 * 3600e3), p2 = n => ('0' + n).slice(-2), tomorrow = t0.getFullYear() + '-' + p2(t0.getMonth() + 1) + '-' + p2(t0.getDate());
    put(m, html`<div class="stack"><div class="ed" style="grid-template-columns:340px minmax(0,1fr)"><div class="card">
      <label class="f" for="ms-k">Email</label><select class="input" id="ms-k">${I.templates.map(t => html`<option value="${t.key}" ${t.key === pre ? raw('selected') : ''}>${mailName(t)}</option>`)}</select>
      <label class="f" for="ms-a" style="margin-top:10px">Send to</label><select class="input" id="ms-a">${I.audiences.map(a => html`<option>${a}</option>`)}</select>
      <div id="ms-eb" class="hide"><label class="f" for="ms-e" style="margin-top:10px">Email address</label><input class="input" id="ms-e" type="email"></div>
      <label class="f" for="ms-c" style="margin-top:10px">Campaign name</label><input class="input" id="ms-c" placeholder="e.g. Eid greeting 2026"><p class="sub">Nobody gets the same email twice in one campaign, so sending again is safe.</p>
      <label class="f" for="ms-p">Priority</label><select class="input" id="ms-p"><option>Bulk</option><option>Normal</option><option>Urgent</option></select><p class="sub">Bulk keeps room for urgent mail. Whatever misses today's limit goes first tomorrow.</p>
      <span class="f">When</span><div class="ct-seg" role="group" aria-label="When"><button type="button" data-when="now" class="on" aria-pressed="true">Now</button><button type="button" data-when="later" aria-pressed="false">Later</button></div>
      <div id="ms-later" class="hide"><div class="ms-dt"><div><label class="f" for="ms-d">Day</label><input class="input" type="date" id="ms-d" min="${today()}" value="${tomorrow}"></div><div><label class="f" for="ms-t">Time (Dhaka)</label><input class="input" type="time" id="ms-t" value="10:00"></div></div>
        <label class="f" for="ms-r">Repeat</label><select class="input" id="ms-r"><option>Once</option><option>Every week</option><option>Every month</option></select><p class="sub">The list of people is made when it goes out, so new members are included.</p></div>
      <div class="row" style="margin-top:12px"><button class="btn" id="ms-pv">Preview</button><button class="btn pri" id="ms-go" disabled>${ic('send')}<span>Send</span></button></div>
      <div id="ms-info" class="small" style="margin-top:12px"></div>
      <div class="note" style="margin-top:12px">Emails go out from <b>${I.mailAccount}</b>${I.sendsNow ? ' right away' : ' with the next outbox run (every 15 minutes)'}. ${I.left !== null ? 'Sends left today: ' + I.left + '.' : ''} Waiting now: ${I.stats.waiting}.</div></div>
      <div class="card"><div class="small" id="ms-top">Press Preview to see one real email.</div><iframe class="preview" id="ms-f" sandbox="" title="Email preview" style="margin-top:8px"></iframe></div></div>
      <section class="card"><h3 style="margin-bottom:8px">Planned emails</h3><div id="plans"><div class="skel" style="height:60px"></div></div></section></div>`);
    let later = false;
    const o = () => ({ key: $('#ms-k').value, audience: $('#ms-a').value, email: $('#ms-e').value, campaign: $('#ms-c').value, priority: $('#ms-p').value });
    const loadPlans = async () => { try { const x = await api('planList'); if ($('#plans')) put($('#plans'), planRows(x)); } catch (e) { if ($('#plans')) put($('#plans'), html`<p class="small muted">${e.message}</p>`); } };
    const again = () => { $('#ms-go').disabled = true; };
    m.oninput = e => { if (['ms-e', 'ms-c'].indexOf(e.target.id) >= 0) again(); };
    m.onchange = e => { if (e.target.id === 'ms-a') $('#ms-eb').classList.toggle('hide', e.target.value !== 'One email address'); if (['ms-d', 'ms-t', 'ms-r'].indexOf(e.target.id) < 0) again(); };
    m.onclick = async e => {
      const w = e.target.closest('[data-when]');
      if (w) { later = w.dataset.when === 'later'; $$('[data-when]', m).forEach(b => { const on = b === w; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('#ms-later').classList.toggle('hide', !later); $('#ms-go span').textContent = later ? 'Plan it' : 'Send'; return; }
      if (e.target.closest('#ms-pv')) {
        let r; try { r = await run(e.target.closest('#ms-pv'), 'mailPreview', o()); } catch (x) { return; }
        const c = r.counts;
        put($('#ms-info'), html`<div class="note good"><b>${c.ok}</b> will get it, of ${r.total} in this group<br>No valid email: ${c.noMail}. Already got it in this campaign: ${c.already}.${c.blocked ? html`<br>Missing details: ${c.blocked} (${Object.keys(r.why).map(k => '{' + k + '}: ' + r.why[k]).join(', ')})` : ''}<br>Campaign: ${r.campaign}</div>`);
        if (r.sample) { put($('#ms-top'), html`<b>To:</b> ${r.sample.to} &nbsp; <b>Subject:</b> ${r.sample.subject}`); $('#ms-f').srcdoc = r.sample.html; }
        $('#ms-go').disabled = !c.ok; return;
      }
      const go = e.target.closest('#ms-go');
      if (go) {
        const x = o();
        if (later) {
          if (!$('#ms-d').value || !$('#ms-t').value) { toast('Pick a day and a time.', 'bad'); return; }
          x.when = $('#ms-d').value + 'T' + $('#ms-t').value; x.repeat = $('#ms-r').value;
          if (!await confirmBox('Plan this email', 'It goes out ' + (x.repeat === 'Once' ? 'on ' : x.repeat.toLowerCase() + ', starting ') + nice($('#ms-d').value) + ' at ' + clock($('#ms-t').value) + ' to: ' + (x.audience === 'One email address' ? x.email : x.audience) + '. You can stop it any time before.', 'Plan it')) return;
          try { await run(go, 'planSave', x); again(); loadPlans(); } catch (z) {}
        } else {
          if (!await confirmBox('Send email', 'Put these emails in the Outbox now?', 'Send')) return;
          try { await run(go, 'mailSend', x); again(); } catch (z) {}
        }
        return;
      }
      planClick(e, loadPlans);
    };
    loadPlans();
  };
})();
