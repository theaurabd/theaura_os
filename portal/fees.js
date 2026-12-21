/* Aura portal: Fees. GM, CA and CM payments come from Aura OS when HR verifies them. Monthly fees (Executive Members, board, directors, alumni)
   are worked out by the server from dated steps per person, so people, fees and months change by themselves. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, today, nice, copy, tk, ic, toast, modal, drawer, closeLayer, confirmBox, askText, errorBox, PAGES, api, run } = A;
  const v = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
  const mon = ym => A.MO[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4), add = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const TABS = [['em', 'Monthly fees', 'EM'], ['gm', 'General', 'GM'], ['ca', 'Campus', 'CA'], ['cm', 'Core', 'CM']];
  const NAMES = { GM: 'General Member', CA: 'Campus Ambassador', CM: 'Core Member', EM: 'Executive Member' };
  const say = p => p.every === 'Month' ? tk(p.fee) + ' a month' : p.every === 'Year' ? tk(p.fee) + ' a year' : p.every === 'Stopped' ? 'no fee' : 'any amount';
  const WORD = { p: 'paid', h: 'part paid', d: 'due', n: 'not yet', s: 'no fee', '-': 'before joining', '.': 'part of the yearly fee', v: 'any amount' };

  PAGES.fees = async (m) => {
    put(m, html`<div class="stack"><div class="card"><div class="skel" style="height:70px"></div></div><div class="card"><div class="skel" style="height:380px"></div></div></div>`);
    let d; try { d = await api('feeBoard'); } catch (e) { put(m, errorBox(e)); return; }
    const st = S.feeUi = S.feeUi || { tab: 'em', q: '', show: 'due', group: '', open: {} }, again = () => PAGES.fees(m), E = d.em;
    const waits = Object.keys(d.wait).filter(k => d.wait[k]), got = Object.keys(d.month).reduce((a, k) => a + d.month[k].total, 0);
    put(m, html`<div class="stack">
      <div class="row sb"><p class="fe-sum">${got ? html`<b>${tk(got)}</b> in member fees in ${d.monthName}` : html`No member fees yet in ${d.monthName}`}${E ? html`. <b>${tk(E.owed)}</b> of monthly fees is still open` : ''}</p>
        <div class="row">${d.can.amounts ? html`<button class="btn" data-amounts>Fee amounts</button>` : ''}${d.can.pay && E ? html`<button class="btn pri" data-pay="">Record a monthly fee</button>` : ''}</div></div>
      ${waits.length ? html`<div class="note">${waits.map((k, i) => html`${i ? ', ' : ''}${A.mayOpen('inbox') ? html`<a href="#/inbox">${d.wait[k]} ${NAMES[k]}</a>` : d.wait[k] + ' ' + NAMES[k]}`)} ${waits.reduce((a, k) => a + d.wait[k], 0) === 1 ? 'payment waits' : 'payments wait'} for HR to verify. After that the money comes here by itself.</div>` : ''}
      ${d.check.length ? html`<section class="card fe-check"><h3>Please check ${d.check.length}</h3><p class="sub">These were paid but are not clear in Finance. Nothing is added until you decide.</p>
        <div class="list">${(st.all ? d.check : d.check.slice(0, 6)).map((c, i) => html`<div class="list-i"><div class="t"><b>${c.name || c.id}</b><small>${NAMES[c.kind]}${c.months ? ', ' + c.months : ''}, ${c.id}. ${c.why}</small></div><b class="amt">${tk(c.amount)}</b>
          <div class="fe-b">${c.voucher ? html`<button class="btn sm" data-v="${c.voucher}">Open ${c.voucher}</button>` : ''}${c.ask && d.can.decide ? html`<button class="btn sm" data-dec="done" data-i="${i}">Already there</button><button class="btn sm pri" data-dec="add" data-i="${i}">Add ${tk(c.amount)}</button>` : ''}</div></div>`)}</div>
        ${d.check.length > 6 && !st.all ? html`<button class="btn sm" data-all>Show all ${d.check.length}</button>` : ''}</section>` : ''}
      ${E && (E.team || []).length && d.can.pay ? teamCard(E, st) : ''}
      <section class="card"><div class="seg fe-tabs" role="tablist">${TABS.map(t => html`<button type="button" role="tab" data-tab="${t[0]}" class="${st.tab === t[0] ? 'on' : ''}" aria-selected="${st.tab === t[0]}">${t[1]}</button>`)}</div><div id="fe-body"></div></section></div>`);
    const body = $('#fe-body');

    const row = p => html`<div class="list-i fe-p"><button type="button" class="t fe-t" data-one="${p.id}"><b>${p.name}</b><small>${p.total ? html`<span class="warn-t">Owes ${tk(p.total)}</span>${p.prev ? ' (' + tk(p.prev) + ' from last term)' : ''}` : p.ahead ? 'Paid ahead ' + tk(p.ahead) : p.every === 'Any amount' ? 'Gave ' + tk(p.paid) : 'All paid'}, ${say(p)}${p.group === 'Executive Member' ? '' : ', ' + p.group}</small></button>
        ${squares(p, E.months)}
        <div class="fe-b">${d.can.pay ? html`<button class="btn sm ${p.total ? 'pri' : ''}" data-pay="${p.id}">Add payment</button>` : ''}<button class="btn sm" data-one="${p.id}">Open</button></div></div>`;
    const drawEm = () => {
      if (!E) { put(body, html`<div class="note warn">${d.emError || 'The EM Fee Tracker could not be opened.'}</div>`); return; }
      const nDue = E.people.length - E.clear, groups = Array.from(new Set(E.people.map(p => p.group)));
      const list = () => { const q = st.q.toLowerCase(); return (st.show === 'left' ? E.left : E.people).filter(p => (st.show !== 'due' || p.total > 0) && (!st.group || p.group === st.group) && (!q || (p.name + ' ' + p.id).toLowerCase().indexOf(q) >= 0)); };
      put(body, html`${E.write === false && d.can.pay ? html`<div class="note warn" style="margin-bottom:12px">The portal can read the EM Fee Tracker but cannot write in it. Share the tracker with <b>${E.account}</b> as Editor. Until then, write payments in the tracker itself.</div>` : ''}
        ${E.sheet && d.can.amounts ? html`<div class="note" style="margin-bottom:12px">The numbers here are right, but the Ledger tab inside the tracker could not be kept in step. ${E.sheet}</div>` : ''}
        <div class="row sb fe-top"><div class="seg sm">${[['due', 'Due ' + nDue], ['all', 'Everyone ' + E.people.length], ['left', 'No fee ' + E.left.length]].map(x => html`<button type="button" data-show="${x[0]}" class="${st.show === x[0] ? 'on' : ''}">${x[1]}</button>`)}</div>
          <div class="row">${groups.length > 1 && st.show !== 'left' ? html`<select class="input" id="fe-g" aria-label="Group"><option value="">Every group</option>${groups.map(g => html`<option ${st.group === g ? raw('selected') : ''}>${g}</option>`)}</select>` : ''}<input class="input" id="fe-q" placeholder="Find a name" aria-label="Find a name" value="${st.q}">${d.emUrl ? html`<a class="btn" href="${d.emUrl}" target="_blank" rel="noopener">Open the tracker</a>` : ''}</div></div>
        <div class="fe-key small muted"><i class="p"></i>Paid <i class="h"></i>Part paid <i class="d"></i>Due <i class="n"></i>Not yet <i class="s"></i>No fee</div>
        <div id="fe-list"></div>
        ${(E.did || []).length ? html`<details class="fn-opt"><summary>Changed by itself</summary><div class="list">${E.did.map(x => html`<div class="list-i"><div class="t"><b>${x.text}</b><small>${nice(x.at)}</small></div></div>`)}</div></details>` : ''}
        ${E.recent.length ? html`<details class="fn-opt"><summary>Last payments</summary><div class="list">${E.recent.map(p => html`<div class="list-i"><div class="t"><b>${p.name}</b><small>${nice(p.day)}, ${p.months || p.applies}, ${p.method}</small></div><b class="amt in">${tk(p.amount)}</b></div>`)}</div></details>` : ''}`);
      const paint = () => { const l = list(); put($('#fe-list'), l.length ? html`<div class="list">${l.map(row)}</div>` : html`<div class="empty"><b>${st.q || st.group ? 'Nobody found' : st.show === 'left' ? 'Nobody' : 'Everyone has paid'}</b></div>`); };
      paint();
      $('#fe-q').oninput = A.debounce(() => { st.q = v('fe-q'); paint(); }, 120);
      if ($('#fe-g')) $('#fe-g').onchange = () => { st.group = v('fe-g'); paint(); };
    };
    const drawGroups = (g, kind) => put(body, g.length ? html`${g.map((x, i) => html`<details class="fe-g" data-g="${kind + x.at}" ${(st.open[kind + x.at] === undefined ? i === 0 : st.open[kind + x.at]) ? raw('open') : ''}><summary><b>${x.name}</b><span>${x.n} ${x.n === 1 ? 'payment' : 'payments'}</span><b class="amt in">${tk(x.total)}</b></summary>
        <div class="list">${x.rows.map(r => html`<div class="list-i"><button type="button" class="t fe-t" data-v="${r.id}"><b>${r.name || r.desc}</b><small>${nice(r.date)}, ${r.id}${r.trx ? '' : ', no TrxID'}</small></button><b class="amt">${tk(r.amount)}</b>${r.fix && d.can.fix ? html`<button class="btn sm" data-fix="${r.id}" data-a="${r.amount}" data-n="${r.name}">Change amount</button>` : ''}</div>`)}</div></details>`)}`
      : html`<div class="empty"><b>No payments yet</b>They show here after HR verifies them.</div>`);
    const draw = () => st.tab === 'em' ? drawEm() : drawGroups(d[st.tab], st.tab);
    draw();
    body.addEventListener('toggle', e => { const g = e.target.dataset && e.target.dataset.g; if (g) st.open[g] = e.target.open; }, true);

    m.onclick = async e => {
      const t = e.target, x = s => t.closest(s); let b;
      if ((b = x('[data-tab]'))) { st.tab = b.dataset.tab; $$('[data-tab]', m).forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-selected', y === b); }); return draw(); }
      if ((b = x('[data-show]'))) { st.show = b.dataset.show; return draw(); }
      if (x('[data-all]')) { st.all = true; return again(); }
      if (x('[data-tall]')) { st.tall = true; return again(); }
      if ((b = x('[data-pay]'))) return payForm(E, b.dataset.pay, again);
      if (x('[data-amounts]')) return amounts(d, again);
      if ((b = x('[data-one]'))) return person(d, b.dataset.one, again);
      if ((b = x('[data-v]'))) return A.finVoucher(b.dataset.v, again);
      if ((b = x('[data-team]'))) { try { await run(b, 'dueTeam', b.dataset.team, b.dataset.yes === '1'); again(); } catch (y) {} return; }
      if (x('[data-teamall]')) { if (!await confirmBox('Add everybody', 'All ' + E.team.filter(z => z.what === 'add').length + ' new Executive Members get the usual fee from ' + mon(E.now) + '. You can change each one later.', 'Add them')) return; for (const z of E.team.filter(q => q.what === 'add')) { try { await api('dueTeam', z.key, true); } catch (y) { toast(z.name + ': ' + y.message, 'bad'); } } toast('Done.', 'good'); return again(); }
      if ((b = x('[data-fix]'))) { const a = await askText('Change the amount', 'What did ' + (b.dataset.n || 'this person') + ' pay? Now it says ' + tk(b.dataset.a) + '.', 'e.g. 200'); if (!a) return; try { await run(null, 'feeAmount', b.dataset.fix, a); again(); } catch (y) {} return; }
      if ((b = x('[data-dec]'))) {
        const c = d.check[+b.dataset.i], yes = b.dataset.dec === 'add';
        if (yes && !await confirmBox('Add to Finance', tk(c.amount) + ' from ' + c.name + ' becomes a posted entry. Look in the Ledger first, so it is not counted twice.', 'Add')) return;
        try { await run(b, 'feeDecide', c.key, yes ? 'add' : 'done'); again(); } catch (y) {}
      }
    };
  };

  const squares = (p, months) => p.every === 'Any amount' || (p.every === 'Year' && /^[-.pdhn]*$/.test(p.m) && p.m.indexOf('.') >= 0) ? html`<div class="fe-m fe-tx">${p.every === 'Year' ? (p.open.length && p.open[0][0] <= add(months[0], 11) ? tk(p.open[0][1]) + ' left for the year from ' + mon(p.open[0][0]) : 'This year is paid') : 'Gives what they like'}</div>`
    : html`<div class="fe-m" role="img" aria-label="${p.m.replace(/[^p]/g, '').length} months paid, ${p.m.replace(/[^dh]/g, '').length} due">${p.m.split('').map((c, i) => html`<i class="${c === '-' ? 'x' : c === '.' ? 's' : c}" title="${mon(months[i]) + ': ' + WORD[c]}">${A.MO[+months[i].slice(5, 7) - 1][0]}</i>`)}</div>`;

  const DO = { add: 'Add', stop: 'Stop next month', alumni: 'Make Alumni', back: 'Start again', year: 'Yes, for the year' };
  const teamCard = (E, st) => { const adds = E.team.filter(x => x.what === 'add').length; return html`<section class="card"><div class="row sb"><h3>The team changed</h3>${adds > 2 ? html`<button class="btn sm" data-teamall>Add all ${adds} new</button>` : ''}</div>
      <p class="sub">${E.auto ? 'New changes in Aura OS are done by themselves. These were there before, so they wait for you.' : 'Aura OS and the fee list differ. Nothing changes until you click.'}</p>
      <div class="list">${(st.tall ? E.team : E.team.slice(0, 3)).map(x => html`<div class="list-i fe-tm"><div class="t"><b>${x.name}</b><small>${x.text}</small></div><div class="fe-b"><button class="btn sm" data-team="${x.key}" data-yes="0">Not now</button><button class="btn sm pri" data-team="${x.key}" data-yes="1">${DO[x.what]}</button></div></div>`)}</div>
      ${E.team.length > 3 && !st.tall ? html`<button class="btn sm" data-tall>Show all ${E.team.length}</button>` : ''}</section>`; };

  /** The words for WhatsApp. Nothing is sent from here. */
  function reminder(p, E) {
    const due = p.open.filter(o => o[0] <= E.now).map(o => o[2] ? 'the year from ' + mon(o[0]) : mon(o[0]));
    return 'Assalamu Alaikum ' + p.name + ',\n\nThis is a friendly reminder about your ' + (p.group === 'Alumni' ? 'alumni' : 'monthly') + ' fee at The Aura.\n\n' + (due.length ? 'Open: ' + (due.length > 2 ? due[0] + ' to ' + due[due.length - 1] : due.join(', ')) + '\n' : '') + (p.prev ? 'From last term: ' + tk(p.prev) + '\n' : '') + 'Total: ' + tk(p.total) + '\n\nPlease share the TrxID after you pay. If you have already paid, kindly let us know.\n\nThank you.';
  }
  /** What an amount pays for, oldest first. */
  function covers(p, amount) {
    let left = amount; const t = []; let a = null, b = null; const end = () => { if (a) t.push(a === b ? mon(a) : mon(a) + ' to ' + mon(b)); a = null; };
    for (const o of p.open) { if (left <= 0.001) break; if (left + 0.001 >= o[1]) { left -= o[1]; if (o[2]) { end(); t.push('the year from ' + mon(o[0])); } else if (a && add(b, 1) === o[0]) b = o[0]; else { end(); a = b = o[0]; } } else { end(); t.push(tk(left) + ' of ' + tk(o[1]) + ' for ' + (o[2] ? 'the year from ' : '') + mon(o[0])); left = 0; } }
    end(); if (left > 0.001) t.push(p.open.length ? tk(left) + ' in advance' : 'a contribution of ' + tk(left)); return t.join(', ');
  }

  /* ---------- one person: everything about the fee in one place */
  function person(d, id, after) {
    const E = d.em, p = E.people.concat(E.left).find(x => x.id === id); if (!p) return;
    const can = d.can.amounts && E.write, el = drawer(p.name, p.group + ', ' + say(p), html`<div class="vhead"><div class="vamt ${p.total ? 'out' : 'in'}">${p.total ? tk(p.total) : p.ahead ? tk(p.ahead) : tk(0)}</div><div class="small muted">${p.total ? 'still open' + (p.prev ? ', ' + tk(p.prev) + ' of it from last term' : '') : p.ahead ? 'paid ahead' : 'nothing open'}</div></div>
      ${squares(p, E.months)}
      <dl class="kv" style="margin-top:14px"><dt>Paid this term</dt><dd>${tk(p.paid)}</dd>${p.last ? html`<dt>Last payment</dt><dd>${nice(p.last)}</dd>` : ''}${p.open.length ? html`<dt>Next to pay</dt><dd>${mon(p.open[0][0])}, ${tk(p.open[0][1])}</dd>` : ''}${p.go ? html`<dt>Let go</dt><dd>${tk(p.go)}${p.gone.map(g => html`<br><span class="small muted">${g.why}${g.by ? ', ' + g.by : ''}</span>`)}</dd>` : ''}</dl>
      <h3 style="margin:16px 0 6px">The fee over time</h3><ol class="chain">${p.segs.map(s => html`<li><b>From ${mon(s.from)}: ${say(s)}</b> ${s.group}<small>${s.why || ''}${s.plan && can ? html` <button type="button" class="lnk" data-off="${s.from}">Take back</button>` : ''}</small></li>`)}</ol>
      ${can ? html`<h3 style="margin:16px 0 8px">Change</h3><div class="row fe-act"><button class="btn" data-c="fee">New fee or group</button>${p.every === 'Stopped' ? '' : html`<button class="btn" data-c="pause">Pause some months</button><button class="btn" data-c="stop">Stop the fee</button>`}${p.due ? html`<button class="btn" data-c="go">Let go of dues</button>` : ''}</div>` : ''}`,
      html`${p.total ? html`<button class="btn" data-rem>Copy reminder</button>` : ''}${d.can.pay ? html`<button class="btn pri" data-p>Add payment</button>` : ''}`);
    const q = s => el.querySelector(s), on = (s, f) => { const b = q(s); if (b) b.onclick = f; };
    on('[data-rem]', () => copy(reminder(p, E), 'Reminder')); on('[data-p]', () => payForm(E, p.id, after));
    el.addEventListener('click', async e => {
      const o = e.target.closest('[data-off]'), c = e.target.closest('[data-c]');
      if (o) { try { await run(o, 'duePlanOff', p.id, o.dataset.off); closeLayer(); after(); } catch (x) {} return; }
      if (!c) return; const k = c.dataset.c;
      if (k === 'go') return letGo(p, after); planForm(E, [p], k, after);
    });
  }
  function letGo(p, after) {
    const el = modal('Let go of dues', p.name + ' owes ' + tk(p.due) + ' for this term.', html`<div class="fgrid"><div><label class="f" for="g-a">How much (৳)</label><input class="input" id="g-a" type="number" min="1" max="${p.due}" value="${p.due}"></div><div class="full"><label class="f" for="g-w">Why</label><input class="input" id="g-w" placeholder="e.g. Left in October, agreed by the board"></div></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Let it go</button>`);
    el.querySelector('[data-c]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'dueLetGo', p.id, v('g-a'), v('g-w')); closeLayer(); after(); } catch (x) {} };
  }
  /** kind: fee (new fee or group), pause, stop */
  function planForm(E, list, kind, after) {
    const one = list.length === 1, p = list[0], ms = []; for (let i = 0; i < 24; i++) ms.push(add(E.start, i)); const opt = (sel) => ms.map(x => html`<option value="${x}" ${x === sel ? raw('selected') : ''}>${mon(x)}</option>`);
    const el = modal(kind === 'fee' ? (one ? 'New fee for ' + p.name : 'New fee for ' + list.length + ' people') : kind === 'pause' ? 'Pause ' + p.name : 'Stop the fee of ' + p.name, kind === 'pause' ? 'No fee in these months. After them it goes on as before.' : kind === 'stop' ? 'What was open before stays open.' : 'The months before stay as they were.', html`<div class="fgrid">
      ${kind === 'fee' ? html`<div><label class="f" for="n-g">Group</label><select class="input" id="n-g">${E.groups.map(g => html`<option ${g.name === p.group ? raw('selected') : ''}>${g.name}</option>`)}</select></div><div><label class="f" for="n-e">Paid</label><select class="input" id="n-e">${[['Month', 'Every month'], ['Year', 'Once a year'], ['Any amount', 'Any amount, any time']].map(x => html`<option value="${x[0]}" ${x[0] === p.every ? raw('selected') : ''}>${x[1]}</option>`)}</select></div>
        <div id="n-wf"><label class="f" for="n-f">Fee (৳)</label><input class="input" id="n-f" type="number" min="1" inputmode="numeric" value="${p.fee || ''}"></div>` : ''}
      <div><label class="f" for="n-m">${kind === 'pause' ? 'First month without fee' : 'From'}</label><select class="input" id="n-m">${opt(kind === 'fee' ? E.now : add(E.now, 1))}</select></div>
      ${kind === 'pause' ? html`<div><label class="f" for="n-t">Last month without fee</label><select class="input" id="n-t">${opt(add(E.now, 1))}</select></div>` : ''}
      <div class="full"><label class="f" for="n-w">Why (optional)</label><input class="input" id="n-w" placeholder="${kind === 'pause' ? 'e.g. Exams' : kind === 'stop' ? 'e.g. Left the board' : 'e.g. Now Alumni'}"></div>${one ? '' : html`<p class="full small">${list.map(x => x.name).join(', ')}</p>`}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
    const sync = () => { if ($('#n-wf')) $('#n-wf').style.display = v('n-e') === 'Any amount' ? 'none' : ''; };
    if (kind === 'fee') { $('#n-g').onchange = () => { const g = E.groups.find(x => x.name === v('n-g')); if (g) { $('#n-e').value = g.every; $('#n-f').value = g.fee || ''; } sync(); }; $('#n-e').onchange = sync; sync(); }
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => {
      const f = { ids: list.map(x => x.id), from: v('n-m'), why: v('n-w') };
      if (kind === 'fee') { f.group = one || v('n-g') !== p.group ? v('n-g') : ''; f.every = v('n-e'); f.fee = v('n-f'); } else { f.every = 'Stopped'; if (kind === 'pause') f.to = v('n-t'); }
      try { await run(ev.currentTarget, 'duePlan', f); closeLayer(); after(); } catch (x) {}
    };
  }

  function payForm(E, id, after) {
    const all = E.people.concat(E.left).slice().sort((a, b) => a.name.localeCompare(b.name));
    const el = modal('Record a payment', 'It is saved in the EM Fee Tracker and in Finance.', html`<div class="fgrid">
      <div class="full"><label class="f" for="p-id">Who paid</label><select class="input" id="p-id"><option value="">Choose…</option>${all.map(p => html`<option value="${p.id}" ${p.id === id ? raw('selected') : ''}>${p.name}</option>`)}</select></div>
      <div class="full" id="p-for"></div>
      <div><label class="f" for="p-amt">Amount (৳)</label><input class="input" id="p-amt" type="number" min="0" inputmode="numeric"></div>
      <div><label class="f" for="p-date">Date</label><input class="input" id="p-date" type="date" value="${today()}" max="${today()}"></div>
      <div class="full fe-cov" id="p-cov" aria-live="polite"></div>
      <div><label class="f" for="p-how">Paid by</label><select class="input" id="p-how">${E.methods.map(x => html`<option>${x}</option>`)}</select></div>
      <div id="p-wtrx"><label class="f" for="p-trx">TrxID</label><input class="input" id="p-trx" autocomplete="off" autocapitalize="characters"></div>
      <div class="full"><label class="f" for="p-recv">Received by</label><input class="input" id="p-recv" list="p-recvs" value="${E.receivers[0] || ''}"><datalist id="p-recvs">${E.receivers.map(x => html`<option value="${x}">`)}</datalist></div>
      <label class="full fe-chk" id="p-wtog"><input type="checkbox" id="p-tog"> Paid together with someone (same TrxID)</label></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save payment</button>`);
    let n = 1, old = false;
    const me = () => all.find(p => p.id === v('p-id')), sum = (p, k) => p.open.slice(0, k).reduce((a, o) => a + o[1], 0);
    const say2 = () => { const p = me(), a = Number(v('p-amt')); put($('#p-cov'), !p ? '' : old ? 'Goes to the dues of last term. ' + tk(Math.max(0, p.prev - a)) + ' stays open.' : a > 0 ? html`Pays for <b>${covers(p, a)}</b>` : ''); };
    const draw = keep => {
      const p = me(), box = $('#p-for'); if (!p) { put(box, ''); say2(); return; }
      put(box, p.open.length ? html`<label class="f">How many ${p.every === 'Year' ? 'years' : 'months'}</label><div class="row"><div class="fe-step"><button type="button" class="btn sm" data-n="-1" aria-label="One less">−</button><b>${old ? '–' : n}</b><button type="button" class="btn sm" data-n="1" aria-label="One more">+</button></div>
        ${p.prev ? html`<div class="seg sm"><button type="button" data-old="" class="${old ? '' : 'on'}">This term</button><button type="button" data-old="1" class="${old ? 'on' : ''}">Last term, ${tk(p.prev)}</button></div>` : ''}<span class="small muted">or write any amount</span></div>` : html`<p class="small muted">No fixed fee. Write what was given.</p>`);
      if (!keep) $('#p-amt').value = old ? p.prev : sum(p, n) || ''; say2();
    };
    const start = () => { const p = me(); n = p ? Math.max(1, p.open.filter(o => o[0] <= E.now).length) : 1; old = !!p && !p.due && p.prev > 0; draw(); };
    const how = () => { const c = v('p-how') === 'Cash'; $('#p-wtrx').style.display = c ? 'none' : ''; $('#p-wtog').style.display = c ? 'none' : ''; };
    start(); how(); $('#p-id').onchange = start; $('#p-how').onchange = how;
    $('#p-amt').oninput = () => { const p = me(), a = Number(v('p-amt')); if (p && !old) { let k = 0; while (k < p.open.length && sum(p, k + 1) <= a + 0.001) k++; n = Math.max(1, k); const b = el.querySelector('.fe-step b'); if (b) b.textContent = k || '–'; } say2(); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-n]'), o = e.target.closest('[data-old]'), p = me(); if (b && p) { old = false; n = Math.min(p.open.length, Math.max(1, n + Number(b.dataset.n))); draw(); } if (o) { old = !!o.dataset.old; draw(); } });
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => {
      const f = { id: v('p-id'), amount: v('p-amt'), date: v('p-date'), method: v('p-how'), trx: v('p-trx'), receiver: v('p-recv'), old: old, together: $('#p-tog').checked };
      if (!f.id) return toast('Choose who paid.', 'bad');
      try { await run(ev.currentTarget, 'feeEmPay', f); closeLayer(); after(); } catch (x) {}
    };
  }

  function amounts(d, after) {
    const L = { 'GM fee': 'General Member', 'CM fee': 'Core Member', 'CA fee': 'Campus Ambassador, new', 'CA fee (GM to CA)': 'Campus Ambassador, was a GM' }, E = d.em, cnt = g => E.people.filter(p => p.group === g.name).length;
    const el = modal('Fee amounts', 'Change them any time. What is already in Finance stays as it is.', html`<h3 style="margin:0 0 8px">Paid once</h3><div class="fgrid">${d.fees.map((f, i) => html`<div><label class="f" for="a-${i}">${L[f.key] || f.key} (৳)</label><input class="input" id="a-${i}" type="number" min="1" inputmode="numeric" value="${f.value}">
        ${f.next ? html`<p class="small fe-nx">৳${f.next.v} from ${nice(f.next.from)} <button type="button" class="lnk" data-cancel="${f.key}">Cancel</button></p>` : f.before ? html`<p class="small muted fe-nx">Before ${nice(f.before.from)}: ৳${f.before.old}</p>` : ''}</div>`)}
      <div><label class="f" for="a-from">New amounts count from</label><input class="input" id="a-from" type="date" value="${today()}"></div>
      <div><label class="f" for="a-acc">Monthly fees go to</label><select class="input" id="a-acc">${d.accounts.map(x => html`<option ${x === d.emAccount ? raw('selected') : ''}>${x}</option>`)}</select></div>
      <p class="full small muted">A payment counts with the fee of the day it was made. For a later day the change waits until then.</p></div>
      ${E ? html`<h3 style="margin:18px 0 4px">Paid again and again</h3><div class="list">${E.groups.map((g, i) => html`<div class="list-i"><div class="t"><b>${g.name}</b><small>${say(g)}, ${cnt(g)} ${cnt(g) === 1 ? 'person' : 'people'}</small></div>${E.write ? html`<button type="button" class="btn sm" data-grp="${i}">Change</button>` : ''}</div>`)}</div>
        ${E.write ? html`<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-grp="-1">New group</button></div><label class="fe-chk" style="margin-top:12px"><input type="checkbox" id="a-auto" ${E.auto ? raw('checked') : ''}> New Executive Members, exits and alumni change the list by themselves</label>` : ''}` : ''}`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    const au = $('#a-auto'); if (au) au.onchange = () => run(null, 'dueAuto', au.checked).catch(() => { au.checked = !au.checked; });
    el.addEventListener('click', async e => {
      const c = e.target.closest('[data-cancel]'), b = e.target.closest('[data-grp]');
      if (c) { try { await run(c, 'feeSettings', { cancel: c.dataset.cancel }); closeLayer(); after(); } catch (x) {} }
      if (b) group(E, E.groups[+b.dataset.grp], after);
    });
    el.querySelector('[data-ok]').onclick = async ev => { const s = { emAccount: v('a-acc'), from: v('a-from') }; d.fees.forEach((f, i) => { s[f.key] = v('a-' + i); }); try { await run(ev.currentTarget, 'feeSettings', s); closeLayer(); after(); } catch (x) {} };
  }
  function group(E, g, after) {
    const same = g ? E.people.filter(p => p.group === g.name && p.fee === g.fee && p.every === g.every).length : 0;
    const el = modal(g ? g.name : 'New group', g ? 'The usual fee of this group. New people get it by themselves.' : 'For example Advisor or Honorary Member.', html`<div class="fgrid">
      ${g ? '' : html`<div class="full"><label class="f" for="r-n">Name</label><input class="input" id="r-n" maxlength="40"></div>`}
      <div><label class="f" for="r-e">Paid</label><select class="input" id="r-e">${[['Month', 'Every month'], ['Year', 'Once a year'], ['Any amount', 'Any amount, any time']].map(x => html`<option value="${x[0]}" ${g && x[0] === g.every ? raw('selected') : ''}>${x[1]}</option>`)}</select></div>
      <div id="r-wf"><label class="f" for="r-f">Fee (৳)</label><input class="input" id="r-f" type="number" min="1" inputmode="numeric" value="${g ? g.fee || '' : ''}"></div>
      ${same ? html`<label class="full fe-chk"><input type="checkbox" id="r-a" checked> Also change the ${same} ${same === 1 ? 'person who pays' : 'people who pay'} the usual fee now</label><div id="r-wm"><label class="f" for="r-m">From</label><select class="input" id="r-m">${Array.from({ length: 13 }, (_, i) => add(E.now, i)).map((x, i) => html`<option value="${x}" ${i === 1 ? raw('selected') : ''}>${mon(x)}</option>`)}</select></div>` : ''}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save group</button>`);
    const sync = () => { $('#r-wf').style.display = v('r-e') === 'Any amount' ? 'none' : ''; }; sync(); $('#r-e').onchange = sync;
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const o = { name: g ? g.name : v('r-n'), every: v('r-e'), fee: v('r-f') }; if (same) { o.apply = $('#r-a').checked; o.from = v('r-m'); } try { await run(ev.currentTarget, 'dueGroup', o); closeLayer(); after(); } catch (x) {} };
  }
})();
