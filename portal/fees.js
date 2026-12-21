/* Aura portal: Fees. GM, CA and CM payments come from Aura OS when HR verifies them; EM payments live in the EM Fee Tracker. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, today, nice, copy, tk, ic, toast, modal, closeLayer, confirmBox, askText, errorBox, PAGES, api, run } = A;
  const v = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
  const mon = ym => A.MO[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4), add = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const TABS = [['em', 'Executive', 'EM'], ['gm', 'General', 'GM'], ['ca', 'Campus', 'CA'], ['cm', 'Core', 'CM']];
  const WHO = { GM: 'gm', CA: 'ca', CM: 'promotions' }, NAMES = { GM: 'General Member', CA: 'Campus Ambassador', CM: 'Core Member', EM: 'Executive Member' };

  PAGES.fees = async (m) => {
    put(m, html`<div class="stack"><div class="card"><div class="skel" style="height:70px"></div></div><div class="card"><div class="skel" style="height:380px"></div></div></div>`);
    let d; try { d = await api('feeBoard'); } catch (e) { put(m, errorBox(e)); return; }
    const st = S.feeUi = S.feeUi || { tab: 'em', q: '', due: true, open: {} }, again = () => PAGES.fees(m);
    const waits = Object.keys(d.wait).filter(k => d.wait[k]), got = Object.keys(d.month).reduce((a, k) => a + d.month[k].total, 0);
    put(m, html`<div class="stack">
      <div class="row sb"><p class="fe-sum">${got ? html`<b>${tk(got)}</b> in member fees in ${d.monthName}` : html`No member fees yet in ${d.monthName}`}${d.em ? html`. Executive Members owe <b>${tk(d.em.owed)}</b>` : ''}</p>
        <div class="row">${d.can.amounts ? html`<button class="btn" data-amounts>Fee amounts</button>` : ''}${d.can.pay && d.em ? html`<button class="btn pri" data-pay="">Record an EM payment</button>` : ''}</div></div>
      ${waits.length ? html`<div class="note">${waits.map((k, i) => html`${i ? ', ' : ''}${A.mayOpen('inbox') ? html`<a href="#/inbox">${d.wait[k]} ${NAMES[k]}</a>` : d.wait[k] + ' ' + NAMES[k]}`)} ${waits.reduce((a, k) => a + d.wait[k], 0) === 1 ? 'payment waits' : 'payments wait'} for HR to verify. After that the money comes here by itself.</div>` : ''}
      ${d.check.length ? html`<section class="card fe-check"><h3>Please check ${d.check.length}</h3><p class="sub">These were paid but are not clear in Finance. Nothing is added until you decide.</p>
        <div class="list">${(st.all ? d.check : d.check.slice(0, 6)).map((c, i) => html`<div class="list-i"><div class="t"><b>${c.name || c.id}</b><small>${NAMES[c.kind]}${c.months ? ', ' + c.months : ''}, ${c.id}. ${c.why}</small></div><b class="amt">${tk(c.amount)}</b>
          <div class="fe-b">${c.voucher ? html`<button class="btn sm" data-v="${c.voucher}">Open ${c.voucher}</button>` : ''}${c.ask && d.can.decide ? html`<button class="btn sm" data-dec="done" data-i="${i}">Already there</button><button class="btn sm pri" data-dec="add" data-i="${i}">Add ${tk(c.amount)}</button>` : ''}</div></div>`)}</div>
        ${d.check.length > 6 && !st.all ? html`<button class="btn sm" data-all>Show all ${d.check.length}</button>` : ''}</section>` : ''}
      <section class="card"><div class="seg fe-tabs" role="tablist">${TABS.map(t => html`<button type="button" role="tab" data-tab="${t[0]}" class="${st.tab === t[0] ? 'on' : ''}" aria-selected="${st.tab === t[0]}">${t[1]}</button>`)}</div><div id="fe-body"></div></section></div>`);
    const body = $('#fe-body');

    const drawEm = () => {
      const E = d.em;
      if (!E) { put(body, html`<div class="note warn">${d.emError || 'The EM Fee Tracker could not be opened.'}</div>`); return; }
      const list = () => { const q = st.q.toLowerCase(); return E.people.filter(p => (!st.due || p.total > 0) && (!q || (p.name + ' ' + p.id).toLowerCase().indexOf(q) >= 0)); };
      const nDue = E.people.length - E.clear;
      put(body, html`${E.write === false && d.can.pay ? html`<div class="note warn" style="margin-bottom:12px">The portal can read the EM Fee Tracker but cannot write in it. Share the tracker with <b>${E.account}</b> as Editor. Until then, write payments in the tracker itself.</div>` : ''}<div class="row sb fe-top"><div class="seg sm"><button type="button" data-due="1" class="${st.due ? 'on' : ''}">Due ${nDue}</button><button type="button" data-due="" class="${st.due ? '' : 'on'}">Everyone ${E.people.length}</button></div>
          <div class="row"><input class="input" id="fe-q" placeholder="Find a name" aria-label="Find a name" value="${st.q}">${d.emUrl ? html`<a class="btn" href="${d.emUrl}" target="_blank" rel="noopener">Open the tracker</a>` : ''}</div></div>
        <div class="fe-key small muted"><i class="p"></i>Paid <i class="d"></i>Due <i class="n"></i>Not yet</div>
        <div id="fe-list"></div>
        ${E.missing && E.missing.length ? html`<details class="fn-opt"><summary>${E.missing.length} Executive ${E.missing.length === 1 ? 'Member is' : 'Members are'} not in the tracker</summary><p class="small">${E.missing.map(x => x.name + ' (' + x.id + ')').join(', ')}</p><p class="small muted">Add them on the Members tab of the tracker. Then they show here.</p></details>` : ''}
        ${E.recent.length ? html`<details class="fn-opt"><summary>Last payments</summary><div class="list">${E.recent.map(p => html`<div class="list-i"><div class="t"><b>${p.name}</b><small>${nice(p.day)}, ${p.months || p.applies}, ${p.method}</small></div><b class="amt in">${tk(p.amount)}</b></div>`)}</div></details>` : ''}`);
      const paint = () => { const l = list(); put($('#fe-list'), l.length ? html`<div class="list">${l.map(p => html`<div class="list-i fe-p"><div class="t"><b>${p.name}</b><small>${p.total ? html`<span class="warn-t">Owes ${tk(p.total)}</span>${p.prev ? ' (' + tk(p.prev) + ' from last term)' : ''}` : 'All paid'}, ${p.ch && p.ch.from > E.now ? tk(feeIn(p, E.now)) + ' a month, ' + tk(p.fee) + ' from ' + mon(p.ch.from) : tk(p.fee) + ' a month'}</small></div>
          <div class="fe-m" role="img" aria-label="${p.m.replace(/[^p]/g, '').length} months paid, ${p.m.replace(/[^d]/g, '').length} due">${p.m.split('').map((c, i) => html`<i class="${c === '-' ? 'x' : c}" title="${mon(E.months[i]) + (c === 'p' ? ': paid' : c === 'd' ? ': due' : c === '-' ? ': before joining' : ': not yet')}">${A.MO[+E.months[i].slice(5, 7) - 1][0]}</i>`)}</div>
          <div class="fe-b">${p.total ? html`<button class="btn sm" data-remind="${p.id}">Copy reminder</button>` : ''}${d.can.pay ? html`<button class="btn sm ${p.total ? 'pri' : ''}" data-pay="${p.id}">Add payment</button>` : ''}${!st.due && d.can.amounts && E.write ? html`<button class="btn sm" data-one="${p.id}">Change fee</button>` : ''}</div></div>`)}</div>` : html`<div class="empty"><b>${st.q ? 'No one with that name' : 'Everyone has paid'}</b></div>`); };
      paint();
      $('#fe-q').oninput = A.debounce(() => { st.q = v('fe-q'); paint(); }, 120);
    };
    const drawGroups = (g, kind) => put(body, g.length ? html`${g.map((x, i) => html`<details class="fe-g" data-g="${kind + x.at}" ${(st.open[kind + x.at] === undefined ? i === 0 : st.open[kind + x.at]) ? raw('open') : ''}><summary><b>${x.name}</b><span>${x.n} ${x.n === 1 ? 'payment' : 'payments'}</span><b class="amt in">${tk(x.total)}</b></summary>
        <div class="list">${x.rows.map(r => html`<div class="list-i"><button class="t fe-t" data-v="${r.id}"><b>${r.name || r.desc}</b><small>${nice(r.date)}, ${r.id}${r.trx ? '' : ', no TrxID'}</small></button><b class="amt">${tk(r.amount)}</b>${r.fix && d.can.fix ? html`<button class="btn sm" data-fix="${r.id}" data-a="${r.amount}" data-n="${r.name}">Change amount</button>` : ''}</div>`)}</div></details>`)}`
      : html`<div class="empty"><b>No payments yet</b>They show here after HR verifies them.</div>`);
    const draw = () => st.tab === 'em' ? drawEm() : drawGroups(d[st.tab], st.tab);
    draw();
    body.addEventListener('toggle', e => { const g = e.target.dataset && e.target.dataset.g; if (g) st.open[g] = e.target.open; }, true);

    m.onclick = async e => {
      const t = e.target, x = s => t.closest(s); let b;
      if ((b = x('[data-tab]'))) { st.tab = b.dataset.tab; $$('[data-tab]', m).forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-selected', y === b); }); return draw(); }
      if ((b = x('[data-due]'))) { st.due = !!b.dataset.due; return draw(); }
      if (x('[data-all]')) { st.all = true; return again(); }
      if ((b = x('[data-pay]'))) return payForm(d.em, b.dataset.pay, again);
      if (x('[data-amounts]')) return amounts(d, again);
      if ((b = x('[data-one]'))) return emFee(d.em, d.em.people.filter(y => y.id === b.dataset.one), again);
      if ((b = x('[data-v]'))) return A.finVoucher(b.dataset.v, again);
      if ((b = x('[data-remind]'))) { const p = d.em.people.find(y => y.id === b.dataset.remind); return copy(reminder(p, d.em), 'Reminder'); }
      if ((b = x('[data-fix]'))) { const a = await askText('Change the amount', 'What did ' + (b.dataset.n || 'this person') + ' pay? Now it says ' + tk(b.dataset.a) + '.', 'e.g. 200'); if (!a) return; try { await run(null, 'feeAmount', b.dataset.fix, a); again(); } catch (y) {} return; }
      if ((b = x('[data-dec]'))) {
        const c = d.check[+b.dataset.i], yes = b.dataset.dec === 'add';
        if (yes && !await confirmBox('Add to Finance', tk(c.amount) + ' from ' + c.name + ' becomes a posted entry. Look in All entries first, so it is not counted twice.', 'Add')) return;
        try { await run(b, 'feeDecide', c.key, yes ? 'add' : 'done'); again(); } catch (y) {}
      }
    };
  };

  /** The words for WhatsApp. Nothing is sent from here. */
  function reminder(p, E) {
    const due = p.m.split('').map((c, i) => c === 'd' ? mon(E.months[i]) : '').filter(Boolean);
    return 'Assalamu Alaikum ' + p.name + ',\n\nThis is a friendly reminder about your Executive Member fee at The Aura.\n\n' + (due.length ? 'Months due: ' + (due.length > 2 ? due[0] + ' to ' + due[due.length - 1] : due.join(', ')) + '\n' : '') + (p.prev ? 'From last term: ' + tk(p.prev) + '\n' : '') + 'Total due: ' + tk(p.total) + '\n\nPlease share the TrxID after you pay. If you have already paid, kindly let us know.\n\nThank you.';
  }

  function payForm(E, id, after) {
    const el = modal('Record an EM payment', 'It is saved in the EM Fee Tracker and in Finance.', html`<div class="fgrid">
      <div class="full"><label class="f" for="p-id">Member</label><select class="input" id="p-id"><option value="">Choose…</option>${E.people.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => html`<option value="${p.id}" ${p.id === id ? raw('selected') : ''}>${p.name}</option>`)}</select></div>
      <div class="full" id="p-for"></div>
      <div><label class="f" for="p-amt">Amount (৳)</label><input class="input" id="p-amt" type="number" min="0" inputmode="numeric"></div>
      <div><label class="f" for="p-date">Date</label><input class="input" id="p-date" type="date" value="${today()}" max="${today()}"></div>
      <div><label class="f" for="p-how">Paid by</label><select class="input" id="p-how">${E.methods.map(x => html`<option>${x}</option>`)}</select></div>
      <div id="p-wtrx"><label class="f" for="p-trx">TrxID</label><input class="input" id="p-trx" autocomplete="off" autocapitalize="characters"></div>
      <div class="full"><label class="f" for="p-recv">Received by</label><input class="input" id="p-recv" list="p-recvs" value="${E.receivers[0] || ''}"><datalist id="p-recvs">${E.receivers.map(x => html`<option value="${x}">`)}</datalist></div>
      <label class="full fe-chk" id="p-wtog"><input type="checkbox" id="p-tog"> Paid together with someone (same TrxID)</label></div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save payment</button>`);
    let n = 1, old = false;
    const me = () => E.people.find(p => p.id === v('p-id'));
    const draw = () => {
      const p = me(), box = $('#p-for'); if (!p) { put(box, ''); return; }
      const dueN = p.m.replace(/[^d]/g, '').length, next = p.next || E.now, opts = Array.from(new Set([1, 2, 3, dueN].filter(x => x > 0))).sort((a, b) => a - b);
      put(box, html`<label class="f">What for</label><div class="seg">${opts.map(x => html`<button type="button" data-n="${x}" class="${!old && n === x ? 'on' : ''}">${x === 1 ? mon(next) : x + ' months'}</button>`)}${p.prev ? html`<button type="button" data-old class="${old ? 'on' : ''}">Last term's dues</button>` : ''}</div>
        <div class="small muted" style="margin-top:6px">${old ? tk(p.prev) + ' is left from last term.' : n > 1 ? mon(next) + ' to ' + mon(add(next, n - 1)) : 'Next unpaid month: ' + mon(next)}</div>`);
      $('#p-amt').value = old ? p.prev : sum(p, next, n);
    };
    const start = () => { const p = me(); n = p ? Math.max(1, p.m.replace(/[^d]/g, '').length) : 1; old = !!p && !p.m.replace(/[^d]/g, '').length && p.prev > 0; draw(); };
    const how = () => { const c = v('p-how') === 'Cash'; $('#p-wtrx').style.display = c ? 'none' : ''; $('#p-wtog').style.display = c ? 'none' : ''; };
    start(); how(); $('#p-id').onchange = start; $('#p-how').onchange = how;
    el.addEventListener('click', e => { const b = e.target.closest('[data-n]'), o = e.target.closest('[data-old]'); if (b) { n = +b.dataset.n; old = false; draw(); } if (o) { old = true; draw(); } });
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => {
      const f = { id: v('p-id'), amount: v('p-amt'), date: v('p-date'), method: v('p-how'), trx: v('p-trx'), receiver: v('p-recv'), old: old, together: $('#p-tog').checked };
      if (!f.id) return toast('Choose the member.', 'bad');
      try { await run(ev.currentTarget, 'feeEmPay', f); closeLayer(); after(); } catch (x) {}
    };
  }

  /** The fee of one month: before a change the old one counts. */
  const feeIn = (p, ym) => { if (!p.ch || ym >= p.ch.from) return p.fee; const gap = (+p.ch.from.slice(0, 4) - +ym.slice(0, 4)) * 12 + +p.ch.from.slice(5, 7) - +ym.slice(5, 7); return p.ch.fees[Math.max(0, p.ch.n - gap)]; };
  const sum = (p, from, n) => { let a = 0; for (let k = 0; k < n; k++) a += feeIn(p, add(from, k)); return a; };

  function amounts(d, after) {
    const L = { 'GM fee': 'General Member', 'CM fee': 'Core Member', 'CA fee': 'Campus Ambassador, new', 'CA fee (GM to CA)': 'Campus Ambassador, was a GM' }, E = d.em, by = {};
    if (E) E.people.forEach(p => { (by[p.fee] = by[p.fee] || []).push(p); });
    const el = modal('Fee amounts', 'Change them any time. What is already in Finance stays as it is.', html`<div class="fgrid">${d.fees.map((f, i) => html`<div><label class="f" for="a-${i}">${L[f.key] || f.key} (৳)</label><input class="input" id="a-${i}" type="number" min="1" inputmode="numeric" value="${f.value}">
        ${f.next ? html`<p class="small fe-nx">৳${f.next.v} from ${nice(f.next.from)} <button type="button" class="lnk" data-cancel="${f.key}">Cancel</button></p>` : f.before ? html`<p class="small muted fe-nx">Before ${nice(f.before.from)}: ৳${f.before.old}</p>` : ''}</div>`)}
      <div><label class="f" for="a-from">New amounts count from</label><input class="input" id="a-from" type="date" value="${today()}"></div>
      <div><label class="f" for="a-acc">EM fees go to</label><select class="input" id="a-acc">${d.accounts.map(x => html`<option ${x === d.emAccount ? raw('selected') : ''}>${x}</option>`)}</select></div>
      <p class="full small muted">A payment counts with the fee of the day it was made. For a later day the change waits until then.</p></div>
      ${E ? html`<h3 style="margin:18px 0 4px">Executive Members, every month</h3><div class="list">${Object.keys(by).sort((a, b) => by[b].length - by[a].length).map(k => html`<div class="list-i"><div class="t"><b>${tk(k)} a month</b><small>${by[k].length > 2 ? by[k].length + ' people' : by[k].map(p => p.name).join(', ')}</small></div>${E.write ? html`<button type="button" class="btn sm" data-emfee="${k}">Change</button>` : ''}</div>`)}</div>${E.write ? html`<p class="small muted">To change it for one person: Fees, Executive, Everyone.</p>` : ''}` : ''}`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.addEventListener('click', async e => {
      const c = e.target.closest('[data-cancel]'), b = e.target.closest('[data-emfee]');
      if (c) { try { await run(c, 'feeSettings', { cancel: c.dataset.cancel }); closeLayer(); after(); } catch (x) {} }
      if (b) emFee(E, by[b.dataset.emfee], after);
    });
    el.querySelector('[data-ok]').onclick = async ev => { const s = { emAccount: v('a-acc'), from: v('a-from') }; d.fees.forEach((f, i) => { s[f.key] = v('a-' + i); }); try { await run(ev.currentTarget, 'feeSettings', s); closeLayer(); after(); } catch (x) {} };
  }

  function emFee(E, list, after) {
    const one = list.length === 1, el = modal(one ? 'Monthly fee of ' + list[0].name : 'Monthly fee of ' + list.length + ' people', 'Months before the change keep the old fee, so nobody owes more for the past.', html`<div class="fgrid">
      <div><label class="f" for="m-fee">New monthly fee (৳)</label><input class="input" id="m-fee" type="number" min="1" inputmode="numeric" placeholder="Now ${list[0].fee}"></div>
      <div><label class="f" for="m-from">From</label><select class="input" id="m-from">${E.months.map(x => html`<option value="${x}" ${x === E.now ? raw('selected') : ''}>${mon(x)}</option>`)}</select></div>
      ${one ? '' : html`<p class="full small">${list.map(p => p.name).join(', ')}</p>`}</div>`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save fee</button>`);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { if (!(Number(v('m-fee')) > 0)) return toast('Write the new monthly fee.', 'bad'); try { await run(ev.currentTarget, 'feeEmFee', { ids: list.map(p => p.id), fee: v('m-fee'), from: v('m-from') }); closeLayer(); after(); } catch (x) {} };
  }
})();
