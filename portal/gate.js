/* Aura portal: the Meet Gate. Plan an online meeting, watch who comes in, decide about strangers, find a person, and keep the lists of the gate. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, nice, today, can, copy, csv, ic, toast, modal, closeLayer, confirmBox, errorBox, PAGES, api, run } = A;

  A.addNav('Meet Gate', [
    ['gate', 'Online meetings', 'shield', 'gate', 'Only members and registered people get into our Google Meet'],
    ['gate-find', 'Find a person', 'search', 'gate', 'Look someone up by the name you see in Meet'],
    ['gate-lists', 'Lists and settings', 'list', 'gate', 'Other emails of members, the blocklist, and the rules of the gate', 'lists']
  ], A.navGroupAfter('Activities'));
  A.addRoute('gate-live', 'Who is at the gate', 'shield', 'gate');

  const clock = t => { const m = String(t || '').match(/(\d{2}):(\d{2})$/); if (!m) return ''; const h = +m[1]; return (h % 12 || 12) + ':' + m[2] + (h < 12 ? ' AM' : ' PM'); };
  const day = t => { const d = String(t || '').slice(0, 10); return d === today() ? 'Today' : nice(d); };
  const span = m => !m.opens && !m.closes ? 'No times set' : !m.closes ? 'From ' + day(m.opens) + ', ' + clock(m.opens) : (m.opens ? day(m.opens) + ', ' + clock(m.opens) : 'Until ' + day(m.closes)) + ' to ' + (m.opens && m.opens.slice(0, 10) !== m.closes.slice(0, 10) ? day(m.closes) + ', ' : '') + clock(m.closes);
  const STATE = { open: ['good', 'Open now'], soon: ['info', 'Planned'], closed: ['', 'Finished'], off: ['warn', 'Closed by hand'] };
  const WHO = { 'Members+Registered': 'Members and registered people', 'Members': 'Only members', 'Registered': 'Only registered people' };
  const skel = h => html`<div class="card"><div class="skel" style="height:${h}px"></div></div>`;
  const people = n => n === 1 ? '1 person' : n + ' people';
  const invite = m => '*' + m.title + '*\n' + (m.opens ? nice(m.opens.slice(0, 10)) + ', the gate opens at ' + clock(m.opens) + '\n' : '') + '\nOpen this link and sign in with your own Google account' + (m.allowed === 'Members' ? '' : '. If you registered, use the email you registered with') + ':\n' + m.link + '\n\nPlease open it in Chrome, not inside Messenger or Facebook.';

  A.systems.push({ show: () => can('gate', 'view'), label: 'Meet Gate', icon: 'shield', href: 'gate', load: async () => {
    const d = await api('gtBoot'), m = d.meetings.find(x => x.state === 'open') || d.meetings.find(x => x.state === 'soon');
    if (!m) return html`<span class="small muted">No online meeting is planned</span>`;
    return html`<div class="sys-n"><div><small>${m.state === 'open' ? 'Came in' : 'Opens'}</small><b>${m.state === 'open' ? m.n.in : clock(m.opens)}</b></div>${d.waiting ? html`<div><small>To decide</small><b>${d.waiting}</b></div>` : ''}</div><div class="small muted">${m.title}${m.state === 'open' ? ', open now' : ', ' + day(m.opens).toLowerCase()}</div>`; } });

  /* ================================================================ online meetings */
  PAGES.gate = async m => {
    put(m, html`${skel(90)}<div style="height:16px"></div>${skel(260)}`);
    let d; try { d = await api('gtBoot'); } catch (e) { put(m, errorBox(e)); return; }
    const past = x => x.state === 'closed' || x.state === 'off', now = d.meetings.filter(x => !past(x)), old = d.meetings.filter(past);
    const row = x => html`<section class="card gt-m ${x.state}"><div class="gt-mt">
        <div class="gt-mh"><h3>${x.title}</h3><span class="pill ${STATE[x.state][0]}">${STATE[x.state][1]}</span></div>
        <p>${span(x)}</p><p class="small muted">${WHO[x.allowed] || x.allowed}${x.filter && x.allowed !== 'Registered' ? ', from ' + x.filter : ''}. Code ${x.code}.</p>
        ${x.cleanErr ? html`<p class="small bad-t">After the meeting the guest list was not emptied. In the gate sheet: Aura Gate, Run cleanup now.</p>` : ''}
        ${x.check && /^problem/i.test(x.check.calendar) ? html`<p class="small bad-t">Calendar event: ${x.check.calendar}</p>` : ''}</div>
      ${x.state === 'soon' && !x.n.in ? '' : html`<a class="gt-n" href="#/gate-live/${x.code}"><b>${x.n.in}</b><small>came in</small></a>`}
      ${x.n.ask ? html`<a class="gt-n ask" href="#/gate-live/${x.code}"><b>${x.n.ask}</b><small>to decide</small></a>` : ''}
      <div class="gt-a">${past(x) ? '' : html`<button class="btn sm pri" data-share="${x.code}">${ic('link')}Share</button>`}<a class="btn sm" href="#/gate-live/${x.code}">${x.state === 'soon' ? 'Open' : 'See who came'}</a>
        ${can('gate', 'meetings') ? html`<button class="btn sm" data-edit="${x.code}">Change</button>` : ''}</div></section>`;
    put(m, html`<div class="stack">
      <div class="gt-bar"><p>Share only the gate link. The Meet link is never needed, and it lets no stranger in.</p>${d.sheet ? html`<a class="btn" href="${d.sheet}" target="_blank" rel="noopener">${ic('sheet')}Gate sheet</a>` : ''}${can('gate', 'meetings') ? html`<button class="btn pri" data-new>${ic('plus')}New online meeting</button>` : ''}</div>
      ${now.length ? now.map(row) : html`<div class="card"><div class="empty">${ic('calendar')}<b>No online meeting is planned</b>${can('gate', 'meetings') ? 'Make one before the next session.' : 'New meetings show up here.'}</div></div>`}
      ${old.length ? html`<h2 class="gt-h">Earlier meetings</h2>${old.slice(0, 30).map(row)}` : ''}</div>`);
    const get = c => d.meetings.find(x => x.code === c), again = () => { if (S.route === 'gate') A.route(); };
    m.onclick = e => {
      let b; if ((b = e.target.closest('[data-share]'))) return share(get(b.dataset.share));
      if ((b = e.target.closest('[data-edit]'))) return form(get(b.dataset.edit), d, again);
      if (e.target.closest('[data-new]')) form(null, d, again);
    };
  };

  function share(x, head, warn) {
    const box = modal(head || 'Share the gate link', x.title, html`
      ${(warn || []).map(w => html`<div class="note warn" style="margin-bottom:10px">${w}</div>`)}
      <label class="f" for="gt-l">Gate link</label><div class="gt-link"><input class="input" id="gt-l" readonly value="${x.link}"><button class="btn" data-copy="${x.link}" data-copy-what="Gate link">${ic('copy')}Copy</button></div>
      <label class="f" for="gt-msg" style="margin-top:14px">Ready message for WhatsApp and Messenger</label><textarea class="input" id="gt-msg" rows="9">${invite(x)}</textarea>`,
      html`<button class="btn" data-no>Close</button><button class="btn pri" data-cm>${ic('copy')}Copy the message</button>`);
    box.querySelector('[data-no]').onclick = closeLayer;
    box.querySelector('[data-cm]').onclick = () => copy($('#gt-msg').value, 'Message');
  }

  /* ---------------------------------------------------------------- new or changed meeting */
  const inp = v => String(v || '').replace(' ', 'T');
  function form(x, d, done) {
    const L = S.boot.lists, groups = (L.wings || []).concat(L.stages || []), picked = new Set(String((x && x.filter) || '').split(',').map(s => s.trim()).filter(Boolean));
    const extra = Array.from(picked).filter(p => groups.indexOf(p) < 0);
    let allowed = x ? x.allowed : 'Members+Registered';
    const box = modal(x ? 'Change the meeting' : 'New online meeting', x ? 'Code ' + x.code : '', html`<form id="gt-f" class="gt-f" novalidate>
      <fieldset><legend>The event in Google Calendar</legend>
        ${x ? '' : html`<ol class="gt-ol"><li>Open Google Calendar with the host account${d.host ? html` (<b>${d.host}</b>)` : ''} and make an event with Google Meet. Add no guests.</li><li>Open the Meet settings of the event. Choose <b>Restricted</b> as access type and switch off <b>Anyone can ask to join</b>.</li><li>Save, open the event again with the pencil, and copy the address at the top of the browser.</li></ol>`}
        <label class="f" for="gt-ev">Event link</label><input class="input" id="gt-ev" value="${x ? x.event : ''}" placeholder="https://calendar.google.com/calendar/u/0/r/eventedit/…" autocomplete="off"></fieldset>
      <fieldset><legend>The meeting</legend>
        <label class="f" for="gt-t">Name, as people see it</label><input class="input" id="gt-t" maxlength="150" value="${x ? x.title : ''}" placeholder="Session on Artificial Intelligence">
        <div class="gt-2"><div><label class="f" for="gt-o">Gate opens</label><input class="input" type="datetime-local" id="gt-o" value="${x ? inp(x.opens) : ''}"></div><div><label class="f" for="gt-c">Gate closes</label><input class="input" type="datetime-local" id="gt-c" value="${x ? inp(x.closes) : ''}"></div></div>
        <p class="sub">Dhaka time. Open it about 10 minutes before the start and close it when the meeting is surely over. Then everyone is taken off the guest list.</p></fieldset>
      <fieldset><legend>Who may come in</legend>
        <div class="ct-seg" role="group" aria-label="Who may come in">${Object.keys(WHO).map(k => html`<button type="button" data-al="${k}" aria-pressed="${k === allowed}" class="${k === allowed ? 'on' : ''}">${WHO[k]}</button>`)}</div>
        <div id="gt-reg"><label class="f" for="gt-r">Registration answers (Google Sheet link)</label><input class="input" id="gt-r" value="${x ? x.reg : ''}" placeholder="https://docs.google.com/spreadsheets/d/…" autocomplete="off">
          <label class="f" for="gt-rt" style="margin-top:10px">Tab in that sheet</label><input class="input" id="gt-rt" value="${x ? x.regTab : 'Form Responses 1'}"><p class="sub">Share that sheet with the host account as Viewer. It needs a column "Email Address".</p></div>
        <div id="gt-mem"><span class="f">Only some members <span class="muted">(pick none to let every member in)</span></span><div class="gt-chips">${groups.concat(extra).map(g => html`<button type="button" class="chip ${picked.has(g) ? 'on' : ''}" aria-pressed="${picked.has(g)}" data-grp="${g}">${g}</button>`)}</div></div></fieldset>
      <details ${x && (x.keep || x.notes || !x.clean) ? raw('open') : ''}><summary>More options</summary>
        ${x ? '' : html`<label class="f" for="gt-code">Code in the link</label><input class="input" id="gt-code" maxlength="20" placeholder="Made from the date, for example S1218">`}
        <label class="f" for="gt-k" style="margin-top:10px">Co-host emails</label><input class="input" id="gt-k" value="${x ? x.keep : ''}" placeholder="name@gmail.com, other@gmail.com"><p class="sub">They stay on the guest list after the meeting.</p>
        <label class="check"><input type="checkbox" id="gt-cl" ${!x || x.clean ? raw('checked') : ''}> Empty the guest list after the gate closes</label>
        <label class="f" for="gt-no" style="margin-top:10px">Notes</label><input class="input" id="gt-no" value="${x ? x.notes : ''}"></details></form>`,
      html`${x ? html`<button class="btn ${x.active ? 'danger' : ''}" data-off>${x.active ? 'Close the gate now' : 'Open the gate again'}</button><span style="flex:1"></span>` : ''}<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>${x ? 'Save' : 'Make the meeting'}</button>`, true);
    const seg = () => { $$('[data-al]', box).forEach(b => { const on = b.dataset.al === allowed; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('#gt-reg').classList.toggle('hide', allowed === 'Members'); $('#gt-mem').classList.toggle('hide', allowed === 'Registered'); };
    seg();
    $('#gt-o').onchange = () => { const o = $('#gt-o').value; if (o && !$('#gt-c').value) { const t = new Date(new Date(o + 'Z').getTime() + 3 * 3600e3); $('#gt-c').value = t.toISOString().slice(0, 16); } };
    $('#gt-f').onsubmit = e => { e.preventDefault(); box.querySelector('[data-ok]').click(); };
    box.addEventListener('click', async e => {
      let b;
      if ((b = e.target.closest('[data-al]'))) { allowed = b.dataset.al; return seg(); }
      if ((b = e.target.closest('[data-grp]'))) { const g = b.dataset.grp, on = !picked.has(g); if (on) picked.add(g); else picked.delete(g); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); return; }
      if (e.target.closest('[data-no]')) return closeLayer();
      if ((b = e.target.closest('[data-off]'))) { try { await run(b, 'gtActive', x.code, !x.active); closeLayer(); done(); } catch (z) {} return; }
      if ((b = e.target.closest('[data-ok]'))) {
        const v = { was: x ? x.code : '', code: x ? '' : $('#gt-code').value, title: $('#gt-t').value, event: $('#gt-ev').value, opens: $('#gt-o').value, closes: $('#gt-c').value, allowed: allowed,
          reg: allowed === 'Members' ? '' : $('#gt-r').value, regTab: allowed === 'Members' || !$('#gt-r').value.trim() ? '' : $('#gt-rt').value, filter: allowed === 'Registered' ? '' : Array.from(picked).join(', '),
          keep: $('#gt-k').value, clean: $('#gt-cl').checked, notes: $('#gt-no').value, active: x ? x.active : true };
        let r; try { r = await run(b, 'gtSave', v); } catch (z) { return; }
        closeLayer(); done();
        if (!x) share({ title: v.title, opens: v.opens.replace('T', ' '), allowed: allowed, link: r.link }, 'The meeting is ready', r.warn);
        else (r.warn || []).forEach(w => toast(w));
      }
    });
  }

  /* ================================================================ who is at the gate */
  const face = p => html`<span class="gt-pic">${p.pic ? html`<img src="${p.pic}" alt="" loading="lazy" referrerpolicy="no-referrer">` : A.initials(p.name || p.email)}</span>`;
  const how = p => p.how === 'Approved' ? 'let in by hand' : /alt email/.test(p.type) ? 'member, other email' : /guest/i.test(p.type) ? 'registered' : p.type ? 'member' : '';
  const PS = { in: ['good', 'In'], ask: ['warn', 'To decide'], denied: ['bad', 'Kept out'], kept: ['bad', 'Blocklist'], early: ['', 'Came too early or late'] };
  const who = p => html`<div class="gt-who">${face(p)}<div><b>${p.id && can('members', 'view') ? html`<a href="#/member/${p.id}">${p.name || p.email}</a>` : p.name || p.email}</b>
      <small>${[p.id, p.post, p.wing].filter(Boolean).join(', ')}${p.gname && p.gname !== p.name ? (p.id ? ', ' : '') + 'in Meet: ' + p.gname : ''}</small><small class="gt-em">${p.email}</small></div></div>`;
  const flags = p => p.flags.length ? html`<p class="gt-fl">${ic('flag')}${p.flags.join(', ')}</p>` : '';
  function details(p) {
    const r = p.more ? [['Google ID', p.more.gid], ['IP address', p.more.ip], ['Internet provider', p.more.isp], ['Place', p.more.place], ['Device', p.more.device], ['Browser', p.more.browser], ['Screen', p.more.screen], ['Time zone', p.more.tz]].filter(x => x[1]) : [];
    const b = modal(p.name || p.email, p.email, html`<div class="gt-dt">${p.pic ? html`<img class="gt-big" src="${p.pic}" alt="Google picture" referrerpolicy="no-referrer">` : ''}<dl class="kv">
      <dt>Now</dt><dd><span class="pill ${PS[p.state][0]}">${PS[p.state][1]}</span></dd>${p.title ? html`<dt>Meeting</dt><dd>${p.title}</dd>` : ''}${p.gname ? html`<dt>Name in Meet</dt><dd>${p.gname}</dd>` : ''}${p.id ? html`<dt>Member</dt><dd>${p.id}</dd>` : ''}${p.reason ? html`<dt>Reason</dt><dd>${p.reason}</dd>` : ''}
      <dt>First try</dt><dd>${day(p.first)}, ${clock(p.first)}</dd><dt>Last try</dt><dd>${day(p.last)}, ${clock(p.last)}</dd><dt>Tries</dt><dd>${p.tries}</dd>${p.by ? html`<dt>Decided by</dt><dd>${p.by}</dd>` : ''}
      ${r.map(x => html`<dt>${x[0]}</dt><dd>${x[1]}</dd>`)}</dl></div>${flags(p)}${p.more ? html`<p class="note" style="margin:12px 0 0">Use these details only for the safety of our meetings. The gate tells every visitor what it keeps.</p>` : ''}`,
      html`${r.length ? html`<button class="btn" data-cp>${ic('copy')}Copy the details</button>` : ''}<button class="btn pri" data-no>Close</button>`);
    b.querySelector('[data-no]').onclick = closeLayer;
    if (r.length) b.querySelector('[data-cp]').onclick = () => copy([['Name', p.name], ['Email', p.email], ['Meeting', p.code], ['First try', p.first + ' (Dhaka)'], ['Last try', p.last + ' (Dhaka)']].concat(r).map(x => x[0] + ': ' + x[1]).join('\n'), 'Details');
  }
  async function letIn(btn, code, p, after) {
    if (!await confirmBox('Let in ' + (p.name || p.email), 'Are you sure who this is? Call or message them first if you do not know them. They get an email and open the gate link again.', 'Let in')) return;
    try { const r = await run(btn, 'gtDecide', code, p.email, { yes: true }); (r.warn || []).forEach(w => toast(w, 'bad')); after(); } catch (e) {}
  }
  function keepOut(code, p, after) {
    const lists = can('gate', 'lists'), inside = p.state === 'in';
    const b = modal('Keep out ' + (p.name || p.email), p.email, html`${inside ? html`<p style="margin:0 0 12px">They are on the guest list now. If they are in the call, remove them in Google Meet too.</p>` : ''}
      ${lists ? html`<label class="check"><input type="checkbox" id="gt-bl" checked> Put them on the blocklist, so they cannot open the gate again</label><label class="f" for="gt-why" style="margin-top:12px">Reason</label><input class="input" id="gt-why" maxlength="200" placeholder="For the other hosts">`
        : html`<p class="note warn">${p.id ? 'This is a member, so the gate would let them in again. ' : ''}Ask someone who may change the blocklist to add ${p.email}.</p>`}`,
      html`<button class="btn" data-no>Cancel</button><button class="btn danger" data-ok>Keep out</button>`);
    b.querySelector('[data-no]').onclick = closeLayer;
    b.querySelector('[data-ok]').onclick = async e => {
      let r; try { r = await run(e.target.closest('button'), 'gtDecide', code, p.email, { yes: false, block: lists && $('#gt-bl').checked, why: lists ? $('#gt-why').value : '' }); } catch (x) { return; }
      closeLayer(); if (r.inside) toast(r.jobs ? 'Within a minute or two they are also taken off the guest list.' : 'They are still on the Calendar guest list. Remove them in Google Meet, and from the guests of the event.', r.jobs ? '' : 'bad'); after();
    };
  }

  PAGES['gate-live'] = async (m, code) => {
    put(m, html`${skel(120)}<div style="height:16px"></div>${skel(300)}`);
    let d, q = '', view = '', timer = 0, failed = false;
    const here = () => m.isConnected && S.route === 'gate-live';
    const load = async () => { clearTimeout(timer); try { d = await api('gtLive', code); failed = false; } catch (e) { if (!d) { if (here()) put(m, errorBox(e)); return false; } failed = true; } if (here() && d.meeting.state === 'open') timer = setTimeout(tick, 25000); return true; };
    async function tick() { if (!here()) return; if (document.hidden || $('.modal')) { timer = setTimeout(tick, 5000); return; } if (await load() && here() && !$('.modal')) draw(true); }
    const VIEWS = [['', 'Came in', p => p.state === 'in'], ['guest', 'Registered guests', p => p.state === 'in' && !p.id], ['flag', 'Look twice', p => p.state === 'in' && p.flags.length > 0], ['out', 'Kept out', p => p.state === 'denied' || p.state === 'kept'], ['early', 'Too early or late', p => p.state === 'early']];
    const list = () => d.people.filter(VIEWS.find(v => v[0] === view)[2]).filter(p => !q || [p.name, p.gname, p.email, p.id].join(' ').toLowerCase().indexOf(q) >= 0);
    function rows() {
      const l = list(), may = can('gate', 'approve');
      put($('#gt-rows'), l.length ? html`${l.map(p => html`<div class="gt-p" data-e="${p.email}">${who(p)}<div class="gt-w">${p.state === 'in' ? html`<b>${clock(p.first)}</b><small>${how(p)}${p.tries > 1 ? ', ' + p.tries + ' times' : ''}</small>` : html`<span class="pill ${PS[p.state][0]}">${PS[p.state][1]}</span><small>${p.leaving ? 'still on the guest list' : clock(p.last)}</small>`}</div>
        <div class="gt-b"><button class="btn sm" data-info>Details</button>${may && p.state === 'in' ? html`<button class="btn sm" data-no1>Keep out</button>` : may && p.state === 'denied' ? html`<button class="btn sm" data-yes1>Let in</button>` : ''}</div>${flags(p)}</div>`)}`
        : html`<div class="empty">${ic('users')}<b>${q ? 'Nobody with that name' : view ? 'Nobody here' : 'Nobody has come in yet'}</b></div>`);
    }
    function draw(quiet) {
      const x = d.meeting, ask = d.people.filter(p => p.state === 'ask'), may = can('gate', 'approve'), inn = d.people.filter(p => p.state === 'in'), y = window.scrollY, f = document.activeElement && document.activeElement.id === 'gt-q';
      put(m, html`<div class="stack">
        <section class="card gt-top"><div class="gt-mt"><div class="gt-mh"><h3>${x.title}</h3><span class="pill ${STATE[x.state][0]}">${STATE[x.state][1]}</span></div><p>${span(x)}</p><p class="small muted" id="gt-upd">${failed ? 'Could not refresh just now. Trying again.' : x.state === 'open' ? 'Refreshes by itself. Last look ' + clock(d.at) + '.' : 'Last look ' + clock(d.at) + '.'}</p></div>
          <div class="gt-n"><b>${inn.length}</b><small>came in</small></div><div class="gt-n ${ask.length ? 'ask' : ''}"><b>${ask.length}</b><small>to decide</small></div>
          <div class="gt-a"><button class="btn sm pri" data-share1>${ic('link')}Share</button><button class="btn sm" data-chk>${ic('check')}Check the setup</button><button class="btn sm" data-ref>${ic('refresh')}Refresh</button>
            ${inn.some(p => p.id) && A.mayOpen('attendance') && can('attendance', 'mark') ? html`<button class="btn sm" data-att>${ic('calendar')}Use for attendance</button>` : ''}${inn.length ? html`<button class="btn sm" data-csv>${ic('down')}CSV</button>` : ''}</div></section>
        ${ask.length ? html`<section class="card gt-ask"><h3>To decide</h3><p class="sub">The gate did not find these people. Let someone in only when you know who it is.</p>
          ${ask.map(p => html`<div class="gt-p" data-e="${p.email}">${who(p)}<div class="gt-w"><small>${p.reason}</small><small>${clock(p.last)}${p.tries > 1 ? ', ' + p.tries + ' times' : ''}</small></div>
            <div class="gt-b"><button class="btn sm" data-info>Details</button>${may ? html`<button class="btn sm danger" data-no1>Keep out</button><button class="btn sm pri" data-yes1>Let in</button>` : ''}</div>${flags(p)}</div>`)}</section>` : ''}
        <section class="card"><div class="tbar"><div class="search-t">${ic('search')}<input class="input" id="gt-q" type="search" placeholder="Name, email or Member ID" aria-label="Find in this meeting" value="${q}"></div>
          ${VIEWS.map(v => [v, d.people.filter(v[2]).length]).filter(v => v[1] || !v[0][0] || v[0][0] === view).map(v => html`<button class="chip ${v[0][0] === view ? 'on' : ''}" aria-pressed="${v[0][0] === view}" data-v="${v[0][0]}">${v[0][1]} <b>${v[1]}</b></button>`)}</div><div id="gt-rows"></div></section></div>`);
      rows(); if (quiet) { window.scrollTo(0, y); if (f) { const i = $('#gt-q'); i.focus(); i.setSelectionRange(q.length, q.length); } }
    }
    const redo = async () => { if (await load() && here()) draw(true); };
    m.oninput = e => { if (e.target.id === 'gt-q') { q = e.target.value.trim().toLowerCase(); rows(); } };
    m.onclick = async e => {
      const t = x => e.target.closest(x), r = t('[data-e]'), p = r && d.people.find(x => x.email === r.dataset.e); let b;
      if (p && t('[data-info]')) return details(Object.assign({ title: d.meeting.title }, p));
      if (p && (b = t('[data-yes1]'))) return letIn(b, d.meeting.code, p, redo);
      if (p && t('[data-no1]')) return keepOut(d.meeting.code, p, redo);
      if ((b = t('[data-v]'))) { view = b.dataset.v; return draw(true); }
      if (t('[data-share1]')) return share(d.meeting);
      if ((b = t('[data-ref]'))) { b.classList.add('busy'); b.disabled = true; return redo(); }
      if ((b = t('[data-chk]'))) return check(b, d.meeting);
      if (t('[data-csv]')) return csv('gate-' + d.meeting.code.toLowerCase(), ['Name', 'Member ID', 'Wing', 'Stage', 'Email', 'Came in', 'How'], d.people.filter(x => x.state === 'in').map(x => [x.name, x.id, x.wing, x.post, x.email, x.first, how(x)]));
      if (t('[data-att]')) { const l = d.people.filter(x => x.state === 'in' && x.id); S.gatePick = { at: Date.now(), title: d.meeting.title, day: (d.meeting.opens || '').slice(0, 10), people: l.map(x => ({ id: x.id, name: x.name })) }; location.hash = '#/attendance'; }
    };
    if (await load() && here()) draw();
  };
  async function check(btn, x) {
    btn.classList.add('busy'); btn.disabled = true; let r; try { r = await api('gtCheck', x.code); } catch (e) { toast(e.message, 'bad'); return; } finally { btn.classList.remove('busy'); btn.disabled = false; }
    const b = modal('Check the setup', x.title, html`${r.list.map(c => html`<div class="gt-ck ${c.ok === true ? 'good' : c.ok === false ? 'bad' : ''}">${ic(c.ok === true ? 'check' : c.ok === false ? 'alert' : 'eye')}<div><b>${c.what}</b><p>${c.text}</p></div></div>`)}`, html`<button class="btn pri" data-no>Close</button>`);
    b.querySelector('[data-no]').onclick = closeLayer;
  }

  /* ================================================================ find a person */
  PAGES['gate-find'] = async (m, pre) => {
    put(m, html`<div class="stack"><form class="card gt-find" id="gt-ff"><label class="f" for="gt-s">Name, email or Member ID</label><div class="gt-link"><input class="input" id="gt-s" type="search" value="${pre || ''}" placeholder="The name you see in Google Meet" autocomplete="off"><button class="btn pri">${ic('search')}Find</button></div></form><div id="gt-res"></div></div>`);
    let d = null;
    const go = async () => {
      const q = $('#gt-s').value.trim(); if (q.length < 2) return toast('Write at least two letters.', 'bad');
      put($('#gt-res'), skel(160)); try { d = await api('gtFind', q); } catch (e) { if ($('#gt-res')) put($('#gt-res'), errorBox(e)); return; }
      if (!$('#gt-res')) return;
      put($('#gt-res'), html`<section class="card">${d.people.length ? html`<p class="small muted" style="margin:0 0 4px">${d.total > d.people.length ? 'The newest ' + d.people.length + ' of ' + d.total : d.total === 1 ? '1 result' : d.total + ' results'}</p>${d.people.map((p, i) => html`<div class="gt-p" data-i="${i}">${who(p)}
          <div class="gt-w"><span class="pill ${PS[p.state][0]}">${PS[p.state][1]}</span><small><a href="#/gate-live/${p.code}">${p.title || p.code}</a>, ${day(p.last)}</small></div><div class="gt-b"><button class="btn sm" data-info>Details</button>${can('gate', 'approve') && p.state === 'in' ? html`<button class="btn sm danger" data-no1>Keep out</button>` : ''}</div>${flags(p)}</div>`)}`
        : html`<div class="empty">${ic('search')}<b>Nobody like that came to the gate</b>Try one part of the name. If someone is in the call but not here, remove them in Google Meet.</div>`}</section>`);
    };
    $('#gt-ff').onsubmit = e => { e.preventDefault(); go(); };
    m.onclick = e => { const r = e.target.closest('[data-i]'), p = r && d && d.people[+r.dataset.i]; if (!p) return; if (e.target.closest('[data-info]')) details(p); else if (e.target.closest('[data-no1]')) keepOut(p.code, p, go); };
    if (pre) go(); else $('#gt-s').focus();
  };

  /* ================================================================ lists and settings */
  PAGES['gate-lists'] = async m => {
    put(m, skel(360));
    let d, M = null; try { d = await api('gtLists'); } catch (e) { put(m, errorBox(e)); return; }
    const may = can('gate', 'settings'), ro = may ? '' : raw('disabled'), again = () => { if (S.route === 'gate-lists') A.route(); };
    put(m, html`<div class="stack"><div class="grid g2">
      <section class="card gt-li"><h3>Other emails of members</h3><p class="sub">For a member who signs in with an email that is not in the member list. Be sure it is really theirs.</p>
        <form class="gt-add" id="gt-af"><input class="input" id="gt-ae" type="email" placeholder="Other email" aria-label="Other email"><input class="input" id="gt-am" list="gt-dl" placeholder="Member, name or ID" aria-label="Member" autocomplete="off"><datalist id="gt-dl"></datalist><button class="btn pri">${ic('plus')}Add</button></form>
        ${d.alt.length ? d.alt.map(x => html`<div class="list-i"><div class="t"><b>${x.name || x.id}</b><small>${x.email}</small><small>${[x.id, x.at ? 'added ' + nice(x.at) : '', x.note].filter(Boolean).join(', ')}</small></div><button class="btn sm" data-ad="${x.email}">Remove</button></div>`) : html`<p class="small muted">No other emails yet.</p>`}</section>
      <section class="card gt-li"><h3>Blocklist</h3><p class="sub">The gate keeps these people out of every meeting, also when they are members or registered.</p>
        <form class="gt-add" id="gt-bf"><input class="input" id="gt-be" placeholder="Email or Google ID" aria-label="Email or Google ID" autocomplete="off"><input class="input" id="gt-br" maxlength="200" placeholder="Reason" aria-label="Reason"><button class="btn pri">${ic('plus')}Block</button></form>
        ${d.block.length ? d.block.map(x => html`<div class="list-i"><div class="t"><b>${x.who}</b><small>${[x.reason, x.at ? nice(x.at) : ''].filter(Boolean).join(', ')}</small></div><button class="btn sm" data-bd="${x.who}">Remove</button></div>`) : html`<p class="small muted">Nobody is blocked.</p>`}</section></div>
      <section class="card gt-set"><div class="card-h"><h3>Rules of the gate</h3>${d.url ? html`<a class="btn sm" href="${d.url}" target="_blank" rel="noopener">${ic('sheet')}Gate sheet</a>` : ''}</div>
        <div class="ct-i"><div class="ct-t"><b>Email the hosts when someone is kept out</b><p>At most one email in 30 minutes for the same person.</p></div><button class="sw" type="button" role="switch" aria-label="Email the hosts" aria-checked="${d.set.NOTIFY_ON_BLOCK === 'Yes'}" data-nb ${ro}><i></i></button></div>
        <div class="ct-i"><div class="ct-t"><b>Hosts who get that email</b><div class="gt-link"><input class="input" id="gt-h" value="${d.set.HOST_EMAILS}" ${ro}>${may ? html`<button class="btn" data-save="HOST_EMAILS" data-from="gt-h">Save</button>` : ''}</div></div></div>
        <div class="ct-i"><div class="ct-t"><b>Members who may come in</b><p>By their status in the member list. Terminated members never get in.</p><div class="gt-chips" id="gt-st">${d.statuses.map(s => html`<button type="button" class="chip ${d.set.AURA_ACTIVE_VALUES.indexOf(s) >= 0 || d.set.AURA_ACTIVE_VALUES.indexOf('*') >= 0 ? 'on' : ''}" aria-pressed="${d.set.AURA_ACTIVE_VALUES.indexOf(s) >= 0 || d.set.AURA_ACTIVE_VALUES.indexOf('*') >= 0}" data-st="${s}" ${ro}>${s}</button>`)}</div>${may ? html`<button class="btn sm" data-sts style="margin-top:10px">Save statuses</button>` : ''}</div></div>
        <div class="ct-i"><div class="ct-t"><b>Tries in 10 minutes</b><p>After this many tries a person has to wait.</p></div><div class="gt-num"><input class="input" type="number" min="3" max="50" id="gt-rl" value="${d.set.RATE_LIMIT_PER_10MIN}" aria-label="Tries in 10 minutes" ${ro}>${may ? html`<button class="btn" data-save="RATE_LIMIT_PER_10MIN" data-from="gt-rl">Save</button>` : ''}</div></div>
        <div class="ct-i"><div class="ct-t"><b>Days the log is kept</b><p>Our privacy page promises 180 days at most. People who were kept out stay in the log.</p></div><div class="gt-num"><input class="input" type="number" min="30" max="180" id="gt-rd" value="${d.set.RETENTION_DAYS}" aria-label="Days the log is kept" ${ro}>${may ? html`<button class="btn" data-save="RETENTION_DAYS" data-from="gt-rd">Save</button>` : ''}</div></div>
        <div class="ct-i"><div class="ct-t"><b>Portal helper in the gate</b><p>${d.jobs ? 'Running. People you keep out leave the guest list within a minute or two, and new meetings are checked.' : 'Not installed. Everything works, but someone you keep out during a call must also be removed in Google Meet and from the guests of the event.'}</p></div><span class="pill ${d.jobs ? 'good' : ''}">${d.jobs ? 'On' : 'Off'}</span></div></section></div>`);
    if (can('members', 'view')) api('membersList').then(r => { M = r; const c = n => r.cols.indexOf(n), dl = $('#gt-dl'); if (dl) put(dl, html`${r.rows.map(x => html`<option value="${x[c('Member ID')] + ' · ' + x[c('Full Name')]}"></option>`)}`); }).catch(() => {});
    const send = async (b, ...a) => { try { await run(b, ...a); again(); } catch (e) {} };
    $('#gt-af').onsubmit = e => { e.preventDefault(); send(e.submitter, 'gtAlt', { email: $('#gt-ae').value, id: $('#gt-am').value }); };
    $('#gt-bf').onsubmit = e => { e.preventDefault(); send(e.submitter, 'gtBlock', $('#gt-be').value, $('#gt-br').value); };
    m.onclick = async e => {
      let b; const t = x => (b = e.target.closest(x));
      if (t('[data-ad]')) { if (await confirmBox('Remove this email', b.dataset.ad + ' will no longer count as a member at the gate.', 'Remove', true)) send(b, 'gtAltDel', b.dataset.ad); }
      else if (t('[data-bd]')) { if (await confirmBox('Take off the blocklist', b.dataset.bd + ' can come in again when the gate finds them as a member or registered person.', 'Take off', true)) send(b, 'gtUnblock', b.dataset.bd); }
      else if (t('[data-st]')) { const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
      else if (t('[data-sts]')) send(b, 'gtSet', 'AURA_ACTIVE_VALUES', $$('#gt-st .on').map(x => x.dataset.st).join(', '));
      else if (t('[data-nb]')) send(b, 'gtSet', 'NOTIFY_ON_BLOCK', b.getAttribute('aria-checked') === 'true' ? 'No' : 'Yes');
      else if (t('[data-save]')) { const v = $('#' + b.dataset.from).value; if (b.dataset.save === 'RETENTION_DAYS' && +v < +d.set.RETENTION_DAYS && !await confirmBox('Keep the log ' + v + ' days', 'Tonight everything older than ' + v + ' days is deleted from the gate log, except the rows marked Keep.', 'Save', true)) return; send(b, 'gtSet', b.dataset.save, v); }
    };
  };
})();
