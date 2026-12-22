/* Aura portal, version 3: the money of one project. Drawn inside the project page, under Money. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, nice, today, can, ic, tk, toast, modal, closeLayer, errorBox, field, readForm, printDoc, api, run } = A;
  const span = c => c.start || c.end ? [c.start, c.end].filter((x, i, a) => x && a.indexOf(x) === i).map(nice).join(' to ') : '';
  const REC = { Receipt: ['good', 'Receipt'], 'Number only': ['', 'Number only'], Missing: ['bad', 'No receipt'] };

  A.projectMoney = async (box, id, after) => {
    put(box, html`<div class="card"><div class="skel" style="height:220px"></div></div>`);
    let c; try { c = await api('projCash', id); } catch (e) { put(box, errorBox(e)); return; } if (!document.body.contains(box)) return;
    const again = () => { after(); }, has = !!c.rows, most = has ? Math.max(1, ...c.lines.map(l => Math.max(l.budget, l.spent + l.waiting))) : 1, asked = c.ask.reduce((n, a) => n + a.amount, 0);
    const askCard = c.ask.length ? html`<section class="card"><div class="card-h"><div><h3>Proposed budget, ${tk(asked)}</h3><p class="sub">${nice(c.ask[0].at.slice(0, 10))}, ${c.ask[0].by}</p></div>${c.can.put && c.fin && has ? html`<button class="btn sm pri" data-put>Put it into Finance</button>` : html`<span class="pill warn">Waits for Finance</span>`}</div><ul class="pj-tm">${c.ask.map(a => html`<li><div><b>${a.head}</b>${a.note ? html`<small>${a.note}</small>` : ''}</div><span>${tk(a.amount)}</span></li>`)}</ul></section>` : '';
    const bar = html`<div class="gt-bar"><p>${has ? (c.fund + ' fund, ' + c.board) : c.missing ? 'Finance has no project "' + c.fin + '" any more.' : c.connected ? 'This project has no fund in Finance yet.' : 'The Finance sheet is not connected.'}</p>
      ${c.can.make ? html`<button class="btn pri" data-make>${ic('plus')}Make it in Finance</button>` : ''}${c.can.budget ? html`<button class="btn" data-budget>${ic('edit')}${c.ask.length ? 'Change the proposal' : 'Propose a budget'}</button>` : ''}${has ? html`<button class="btn" data-public>${ic('ext')}Public account</button><button class="btn" data-report>${ic('print')}Financial report</button>` : ''}${c.can.bill ? html`<button class="btn pri" data-bill>${ic('receipt')}Send a bill</button>` : ''}</div>`;
    const tile = (l, v, s, bad) => html`<div class="card kpi pj-k"><div class="lab">${l}</div><div class="val">${v}</div><div class="small ${bad ? 'bad-t' : 'muted'}">${s}</div></div>`;
    put(box, html`<div class="stack">${bar}${has ? html`<div class="grid g4 pj-ks">${tile('Budget', c.budget ? tk(c.budget) : '-', c.budget ? 'in Finance' : 'None in Finance yet')}${tile('Spent', tk(c.spent), c.budget ? Math.round(c.spent / c.budget * 100) + ' percent' : 'so far', c.budget && c.spent > c.budget)}${tile('In the fund', tk(c.left), c.waiting ? tk(c.waiting) + ' waits for signatures' : c.left < 0 ? 'More went out than came in' : 'Nothing waits', c.left < 0)}${tile('Without a receipt', c.missingReceipts, c.missingReceipts ? 'add the photo in Finance' : 'Every expense has one', c.missingReceipts)}</div>` : ''}
      ${askCard}
      ${has ? html`<section class="card"><div class="card-h"><h3>Budget and spending</h3><span class="small muted">Pale: budget. Full: spent</span></div>${c.lines.length ? html`<div class="cs-l">${c.lines.map(l => html`<div><b>${l.head}</b><span class="cs-b"><i class="bud" style="width:${raw(String(l.budget / most * 100))}%"></i><i class="${l.budget && l.spent > l.budget ? 'over' : ''}" style="width:${raw(String(l.spent / most * 100))}%"></i></span><span class="cs-n">${tk(l.spent)}${l.budget ? html` <small>of ${tk(l.budget)}</small>` : html` <small>no budget</small>`}${l.waiting ? html` <small>+ ${tk(l.waiting)} waiting</small>` : ''}</span></div>`)}</div>` : html`<p class="muted">Nothing is planned or spent yet.</p>`}</section>
      ${c.requests.length ? html`<section class="card"><div class="card-h"><h3>Sent to Finance</h3><span class="small muted">Not in the ledger yet</span></div><ul class="pj-tm">${c.requests.map(r => html`<li><div><b>${r.what}</b><small>${r.id}, ${r.type}, ${r.by}, ${nice(r.date)}</small></div><span>${tk(r.amount)}</span></li>`)}</ul></section>` : ''}
      <section class="card"><div class="card-h"><h3>Cash flow</h3><span class="small muted">${c.rows.length} entries</span></div>${c.rows.length ? html`<ul class="pj-tm" id="cs-r"></ul>` : html`<p class="muted">No money has moved yet.</p>`}</section>` : ''}</div>`);
    let n = 25; const rows = () => { if ($('#cs-r')) put($('#cs-r'), html`${c.rows.slice(0, n).map(r => html`<li><div><b>${r.what}</b><small>${nice(r.date)}, ${r.id}${r.head ? ', ' + r.head : ''}${r.party ? ', ' + r.party : ''}</small></div>${r.receipt ? (r.proof ? html`<a class="pill good" href="${r.proof}" target="_blank" rel="noopener">Receipt</a>` : html`<span class="pill ${REC[r.receipt][0]}">${REC[r.receipt][1]}</span>`) : ''}<span class="cs-a ${r.amount > 0 ? 'in' : ''}"><b>${r.amount > 0 ? '+' : ''}${tk(r.amount)}</b><small>${r.bal === null ? r.status : tk(r.bal) + ' left'}</small></span></li>`)}${c.rows.length > n ? html`<li><button class="btn sm" data-more>Show more</button></li>` : ''}`); }; rows();
    box.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
      if ('more' in D) { n += 50; return rows(); } if ('bill' in D) return bill(c, again); if ('budget' in D) return budget(c, again); if ('report' in D) return report(c); if ('public' in D) return A.publicAccount(c.id);
      if ('put' in D) { if (!(await A.confirmBox('Put it into Finance', 'The budget of ' + c.name + ' in the Finance sheet becomes ' + tk(asked) + ' in ' + c.ask.length + ' lines. Budget lines that are there now are replaced.', 'Put it into Finance'))) return; try { await run(null, 'projBudgetPut', c.id); again(); } catch (x) {} }
      if ('make' in D) { const el = modal('Make it in Finance', c.name + ' gets its own fund.', html`<div class="fgrid">${field('Fund type', 'General', { options: c.funds })}${field('Board', c.boards[0], { options: c.boards })}</div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Make the fund</button>`); el.querySelector('[data-no]').onclick = closeLayer; el.querySelector('[data-ok]').onclick = async v => { const g = readForm(el); try { await run(v.currentTarget, 'projFinMake', c.id, { fund: g['Fund type'], board: g.Board }); closeLayer(); again(); } catch (x) {} }; }
    };
  };

  function bill(c, after) {
    const el = modal('Send a bill', 'Finance enters it and the usual people sign. You write it once.', html`<div data-photo></div><div class="fgrid">${field('What is it', 'Bill', { options: c.types })}${field('Amount', '', { type: 'number' })}${field('What for', '', { full: true, ph: 'For example: banner, 2 pieces' })}${field('Head', '', { options: Array.from(new Set(c.lines.filter(l => l.budget && c.heads.indexOf(l.head) >= 0).map(l => l.head).concat(c.heads))) })}${field('Date', today(), { type: 'date' })}${field('Paid to', '')}${field('TrxID or receipt number', '')}${field('Link to the receipt photo', '', { full: true, ph: 'https://drive.google.com/…' })}</div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Send to Finance</button>`);
    const T = A.billPhoto ? A.billPhoto(el, c.id) : {}; el.querySelector('[data-no]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async e => {
      const g = readForm(el), b = e.currentTarget, f = { type: g['What is it'], amount: g.Amount, desc: g['What for'], head: g.Head, date: g.Date, party: g['Paid to'], trx: g['TrxID or receipt number'] };
      try {
        if (!T.img) await run(b, 'projBill', c.id, Object.assign(f, { proof: g['Link to the receipt photo'] }));
        else { const k = JSON.stringify(f) + T.img.length, r = await run(b, 'rcptSend', c.id, Object.assign(f, { img: T.img, from: T.from, sure: T.sure === k })); if (r.twin) { T.sure = k; T.say('This looks like a receipt that was sent before. ' + r.twin + '.'); b.textContent = 'Send it anyway'; return; } }
        closeLayer(); after();
      } catch (x) {}
    };
  }
  function budget(c, after) {
    let L = (c.ask.length ? c.ask : (c.lines || []).filter(l => l.budget).map(l => ({ head: l.head, amount: l.budget, note: '' }))).map(l => ({ head: l.head, amount: l.amount, note: l.note })); if (!L.length) L = [{ head: '', amount: '', note: '' }, { head: '', amount: '', note: '' }];
    const el = modal('Propose a budget', 'One line for each head. Finance sees it and puts it into the Finance sheet. What exactly you buy goes into the note.', html`<div id="cs-f"></div>`, html`<button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>Propose</button>`, true);
    const sum = () => { const s = $('#cs-s'); if (s) s.textContent = tk(L.reduce((n, l) => n + (Number(l.amount) || 0), 0)); };
    const draw = () => { put($('#cs-f'), html`${L.map((l, i) => html`<div class="cs-e">${c.heads.length ? html`<select class="input" aria-label="Head" data-i="${i}" data-k="head"><option value="">Pick a head</option>${Array.from(new Set(c.heads.concat(l.head || []))).map(h => html`<option ${h === l.head ? raw('selected') : ''}>${h}</option>`)}</select>` : html`<input class="input" aria-label="Head" placeholder="For example: Printing" data-i="${i}" data-k="head" value="${l.head}">`}<input class="input" type="number" min="0" placeholder="Amount" aria-label="Amount" data-i="${i}" data-k="amount" value="${l.amount}"><input class="input" placeholder="Note" aria-label="Note" data-i="${i}" data-k="note" value="${l.note || ''}"><button class="icon-btn" type="button" data-del="${i}" aria-label="Take away">${ic('x')}</button></div>`)}<div class="row sb"><button class="btn sm" type="button" data-add>${ic('plus')}Line</button><b>Total <span id="cs-s"></span></b></div>`); sum(); }; draw();
    el.addEventListener('input', e => { const D = e.target.dataset; if (D.k) { L[+D.i][D.k] = e.target.value; sum(); } });
    el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset; if ('no' in D) return closeLayer(); if ('add' in D) { L.push({ head: '', amount: '', note: '' }); return draw(); } if (D.del) { L.splice(+D.del, 1); return draw(); } if ('ok' in D) { try { await run(b, 'projBudget', c.id, L); closeLayer(); after(); } catch (x) {} } });
  }
  function report(c) {
    const posted = c.rows.filter(r => r.bal !== null).slice().reverse(), t = n => tk(n);
    printDoc('Financial report', html`<p class="plead">${c.name}, ${c.id}${span(c) ? '. ' + span(c) : ''}</p>
      <div class="pvhead"><div><small>Opening</small><b>${t(c.opening)}</b></div><div><small>Came in</small><b>${t(c.income)}</b></div><div><small>Spent</small><b>${t(c.spent)}</b></div><div><small>Left</small><b>${t(c.left)}</b></div></div>
      <h2>Budget and spending</h2><table class="ptable"><thead><tr><th>Line</th><th>Budget</th><th>Spent</th><th>Left</th></tr></thead><tbody>${c.lines.map(l => html`<tr><td>${l.head}</td><td>${l.budget ? t(l.budget) : '-'}</td><td>${t(l.spent)}</td><td>${l.budget ? t(l.budget - l.spent) : '-'}</td></tr>`)}</tbody></table>
      <h2>Entries</h2><table class="ptable"><thead><tr><th>Date</th><th>No.</th><th>What</th><th>Amount</th><th>Balance</th><th>Receipt</th></tr></thead><tbody>${posted.map(r => html`<tr><td>${nice(r.date)}</td><td>${r.id}</td><td>${r.what}</td><td>${t(r.amount)}</td><td>${t(r.bal)}</td><td>${r.receipt || '-'}</td></tr>`)}</tbody></table>
      ${c.waiting ? html`<p>${t(c.waiting)} is not in this report, because it still waits for signatures.</p>` : ''}${c.missingReceipts ? html`<p>${c.missingReceipts} without a receipt.</p>` : ''}`,
      { ref: c.id, file: 'Financial report ' + c.name, signs: [['Project lead', c.lead], ['Finance Executive', ''], ['General Secretary', '']] });
  }
})();
