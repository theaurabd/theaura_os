/* Aura portal: Finance. Same rules as the Finance System sheet: entries wait for the Finance Executive, expenses are then verified. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, num, today, can, copy, csv, tsv, takaWords, tk, printDoc, ptable, popMenu, ic, toast, drawer, modal, closeLayer, confirmBox, askText, pill, barChart, donut, hbars, Table, errorBox, PAGES, api, run } = A;
  const FB = () => S.finB || (S.finB = api('finBoot').catch(e => { S.finB = null; throw e; }));
  const fresh = () => { S.finB = null; };
  const go = h => { location.hash = '#/' + h; };
  const projUrl = n => 'fin-project/' + encodeURIComponent(n);
  const sel = (id, list, val, blank) => html`<select class="input" id="${id}">${blank !== false ? html`<option value="">${blank || 'Choose…'}</option>` : ''}${list.map(x => { const v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return html`<option value="${v}" ${String(val) === String(v) ? raw('selected') : ''}>${l}</option>`; })}</select>`;
  const inp = (id, val, o) => { o = o || {}; return html`<input class="input" id="${id}" type="${o.type || 'text'}" ${o.type === 'number' ? raw('step="0.01" min="0" inputmode="decimal"') : ''} value="${val === undefined || val === null ? '' : val}" placeholder="${o.ph || ''}">`; };
  const lab = (t, inner, full, id) => html`<div class="${full ? 'full' : ''}" ${id ? raw('id="' + id + '"') : ''}><label class="f">${t}</label>${inner}</div>`;
  const v = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
  const TYPE_LABEL = { 'Income': 'Money in', 'Expense': 'Money out', 'Account Transfer': 'Move between accounts', 'Fund Transfer': 'Move between projects' };
  const REAL = t => t === 'Income' || t === 'Expense';          // money that really came or went; the rest only changes place
  const statusPill = s => pill(s);
  const tkS = v => { const n = Math.abs(Number(v) || 0), s = n >= 1e5 ? (n / 1e5).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '') + 'L' : n >= 1000 ? Math.round(n / 1000) + 'k' : String(Math.round(n)); return (Number(v) < 0 ? '-' : '') + '৳' + s; };
  const MON = (k) => { const m = String(k).match(/^(\d{4})-(\d{2})/); return m ? A.MO[+m[2] - 1] + ' ' + m[1].slice(2) : k; };

  A.addNav('Finance', [
    ['fin', 'Finance overview', 'wallet', 'finance', 'Where the money is, and what is waiting for you'],
    ['fees', 'Fees', 'hand', 'finance', 'Member fees: who paid, who is due', 'ledger'],
    ['fin-projects', 'Projects', 'coins', 'finance', 'Budget, income and spending for each project'],
    ['fin-requests', 'Bills & requests', 'receipt', 'finance', 'Bills, advances and money collected by project teams'],
    ['fin-ledger', 'Ledger', 'list', 'finance', 'Every entry, with who approved and verified it', 'ledger'],
    ['fin-donations', 'Donations', 'hand', 'finance', 'Donations and money receipts', 'ledger'],
    ['fin-accounts', 'Accounts', 'bank', 'finance', 'Accounts, cash held by people, dues and monthly checks', 'ledger'],
    ['fin-reports', 'Statements', 'chart', 'finance', 'Income and expenditure, receipts and payments, project summaries', 'reports'],
    ['fin-settings', 'Finance settings', 'sliders', 'finance', 'Signers, heads and the verification threshold', 'manage']
  ], 'Admin');
  A.addRoute('fin-project', 'Project', 'coins', 'finance');

  A.systems.push({ show: () => can('finance', 'view'), label: 'Finance', icon: 'wallet', href: 'fin', load: async () => {
    const d = await api('finMini');
    return html`<div class="sys-n">${d.seesAccounts ? html`<div><small>Cash in hand</small><b>${tk(d.cash)}</b></div>` : html`<div><small>Project balance</small><b>${tk(d.funds)}</b></div>`}<div><small>In this month</small><b>${tk(d.monthIncome)}</b></div><div><small>Out this month</small><b>${tk(d.monthExpense)}</b></div></div>
      <div class="small ${d.waiting ? 'warn-t' : 'muted'}">${d.waiting ? d.waiting + ' waiting for your signature' : 'Nothing waiting for you'}${d.openRequests ? ' · ' + d.openRequests + ' bills to enter' : ''}</div>`; } });

  const FEEN = { 'Membership Fee (GM)': 'General Members', 'Membership Fee (CM)': 'Core Members', 'Membership Fee (EM)': 'Executive Members', 'Registration Fee': 'Registration' };
  /* ================================================================ overview */
  PAGES.fin = async (m) => {
    put(m, html`<div class="kpis">${[1, 2, 3, 4, 5].map(() => html`<div class="card kpi"><div class="skel" style="height:44px"></div></div>`)}</div>`);
    let b, d; const board = S.finBoard || '';
    try { [b, d] = await Promise.all([FB(), api('finSummary', { board: board })]); } catch (e) { put(m, errorBox(e)); return; }
    const delta = (a, p) => p ? html`<div class="trend ${a >= p ? 'up' : 'down'}">${a >= p ? '▲' : '▼'} ${Math.abs(Math.round((a - p) / p * 100))}% vs last month</div>` : html`<div class="trend">Last month ${tk(p)}</div>`;
    put(m, html`<div class="stack">
      <div class="row sb fin-top"><div class="row">${b.boards.length > 1 ? html`<select class="input" id="fin-board" style="width:auto"><option value="">Both boards</option>${b.boards.map(x => html`<option ${board === x ? raw('selected') : ''}>${x}</option>`)}</select>` : ''}
        <span class="small muted">${d.title ? html`You sign as <b>${d.title}</b>` : html`No signing title for you in Finance settings`}${b.limited ? ' · You see only your projects' : ''}</span></div>
        <div class="row">${can('finance', 'submit') ? html`<button class="btn" data-req>${ic('receipt')}Send a bill</button>` : ''}${can('finance', 'entry') ? html`<button class="btn" data-don>${ic('hand')}Donation</button><button class="btn pri" data-new>${ic('plus')}New entry</button>` : ''}</div></div>
      ${!d.signersSet && can('finance', 'manage') ? html`<div class="note warn">${ic('alert')} Nobody has a signing title yet, so nothing can be approved. Add the Finance Executive, AGS, GS and President in <a href="#/fin-settings">Finance settings</a>.</div>` : ''}
      ${d.signersSet && d.noFE && can('finance', 'ledger') ? html`<div class="note warn">${ic('alert')} Nobody has the title Finance Executive, so new entries cannot be approved.${can('finance', 'manage') ? html` <a href="#/fin-settings">Choose one in Finance settings</a>.` : ''}</div>` : ''}
      ${d.feeCheck ? html`<div class="note">${d.feeCheck} member ${d.feeCheck === 1 ? 'fee was' : 'fees were'} paid but not found in the ledger. <a href="#/fees">Check them</a></div>` : ''}
      ${can('finance', 'entry') ? d.projects.filter(p => p.status !== 'Closed' && p.balance < -0.009 && p.name !== 'EB General Fund').slice(0, 3).map(p => html`<div class="note warn row sb"><span><b>${p.name}</b> spent ${tk(-p.balance)} more than it has.</span><button class="btn sm" data-cover="${p.name}" data-a="${-p.balance}">Cover it from the General Fund</button></div>`) : ''}
      <div class="kpis">
        <div class="card kpi"><div class="lab">${d.seesAccounts ? 'Cash in hand' : 'Balance of your projects'}</div><div class="val">${tk(d.seesAccounts ? d.cash : d.funds)}</div>${d.match === null ? html`<div class="trend">${board || 'Posted entries only'}</div>` : d.match ? html`<div class="trend up">${ic('check')} Accounts and funds match</div>` : html`<div class="trend down">${ic('alert')} Off by ${tk(d.diff)}</div>`}</div>
        <div class="card kpi"><div class="lab">In this month</div><div class="val">${tk(d.month.income)}</div>${delta(d.month.income, d.month.prevIncome)}</div>
        <div class="card kpi"><div class="lab">Out this month</div><div class="val">${tk(d.month.expense)}</div>${delta(d.month.expense, d.month.prevExpense)}</div>
        <div class="card kpi"><div class="lab">Waiting for you</div><div class="val">${d.waitingCount}</div><div class="trend">${d.pendingApproval} to approve · ${d.pendingVerify} to verify</div></div>
        <div class="card kpi"><div class="lab">Bills to enter</div><div class="val">${d.openRequests}</div><div class="trend">${d.myRequests ? d.myRequests + ' of yours waiting' : 'From project teams'}</div></div></div>
      <div class="grid g2">
        <div class="card"><div class="row sb"><h3>${ic('check')}Waiting for your signature</h3>${d.waiting.length > 1 ? html`<button class="btn sm" data-signall>Sign all ${d.waiting.length}</button>` : ''}</div>
          ${d.waiting.length ? html`<div class="list">${d.waiting.map(w => html`<div class="list-i" data-v="${w.id}"><div class="t"><b>${w.desc || w.head}</b><small>${w.id} · ${A.nice(w.date)} · ${w.project || w.from || ''} · ${w.status === 'Pending' ? 'approve' : 'verify'}</small></div><b class="amt">${tk(w.amount)}</b><button class="btn sm pri" data-sign="${w.id}" data-kind="${w.status === 'Pending' ? 'approve' : 'verify'}">${w.status === 'Pending' ? 'Approve' : 'Verify'}</button></div>`)}</div>`
            : html`<div class="empty">${ic('check')}<b>All signed</b>Nothing is waiting for you.</div>`}</div>
        <div class="card"><h3>${ic('chart')}Money in and out, last 12 months</h3><div class="chart" id="fin-flow"></div></div>
      </div>
      <div class="grid g2">
        ${d.seesAccounts ? html`<div class="card"><div class="row sb"><h3>${ic('bank')}Where the money is</h3><a class="small" href="#/fin-accounts">All accounts</a></div><div id="fin-acc"></div></div>` : ''}
        <div class="card"><h3>${ic('coins')}Whose money it is</h3><div id="fin-fund"></div><p class="sub" style="margin-top:8px">Restricted and Zakat money can only be spent on its own project.</p></div>
      </div>
      ${A.mayOpen('fees') && (d.feeMonth || []).length ? html`<div class="card"><div class="row sb"><h3>${ic('hand')}Member fees this month</h3><a class="small" href="#/fees">Open fees</a></div><div class="fe-row">${d.feeMonth.map(f => html`<div><small>${FEEN[f.head] || f.head}</small><b>${tk(f.amount)}</b><small>${f.n} ${f.n === 1 ? 'payment' : 'payments'}</small></div>`)}</div></div>` : ''}
      <div class="card"><div class="row sb"><h3>${ic('coins')}Projects</h3><a class="small" href="#/fin-projects">All projects</a></div><div class="pgrid">${d.projects.filter(p => p.status !== 'Closed').sort((x, y) => Math.abs(y.balance) - Math.abs(x.balance)).slice(0, 9).map(projCard)}</div></div>
      <div class="grid g2">
        <div class="card"><h3>${ic('list')}Latest posted entries</h3><div class="list">${d.recent.map(e => html`<div class="list-i" data-v="${e.id}"><div class="t"><b>${e.desc}</b><small>${e.id} · ${A.nice(e.date)} · ${e.project || e.from + ' → ' + e.to}</small></div><b class="amt ${e.type === 'Income' ? 'in' : e.type === 'Expense' ? 'out' : ''}">${e.type === 'Expense' ? '−' : e.type === 'Income' ? '+' : ''}${tk(e.amount)}</b></div>`)}</div></div>
        <div class="card"><h3>${ic('layers')}Boards</h3><table class="t small"><thead><tr><th>Board</th><th class="num">Funds</th>${d.seesAccounts ? html`<th class="num">In accounts</th>` : ''}</tr></thead><tbody>${d.boards.map(x => html`<tr><td>${x.board}</td><td class="num">${tk(x.funds)}</td>${d.seesAccounts ? html`<td class="num">${tk(x.cash)}</td>` : ''}</tr>`)}</tbody></table>
          ${d.receivable || d.payable ? html`<p class="small" style="margin-top:10px">Others owe The Aura <b>${tk(d.receivable)}</b> · The Aura owes <b>${tk(d.payable)}</b></p>` : ''}
          ${d.topHeads.length ? html`<h3 style="margin-top:14px">${ic('receipt')}Spending by head, last 3 months</h3><div id="fin-heads"></div>` : ''}</div>
      </div></div>`);
    barChart($('#fin-flow'), d.series.map(x => MON(x.m)), [{ name: 'In', values: d.series.map(x => x.income), color: 'var(--s1)' }, { name: 'Out', values: d.series.map(x => x.expense), color: 'var(--s3)' }], { fmt: tkS, label: 'Money in and out by month' });
    if ($('#fin-acc')) hbars($('#fin-acc'), d.accounts.filter(a => a.balance).sort((x, y) => y.balance - x.balance).map(a => ({ k: a.name + (a.custodian ? ' (' + a.custodian + ')' : ''), v: a.balance })), { fmt: v => tk(v) });
    hbars($('#fin-fund'), Object.keys(d.fundsBy).filter(k => d.fundsBy[k]).map(k => ({ k: k + ' fund', v: d.fundsBy[k] })), { fmt: v => tk(v) });
    if ($('#fin-heads')) hbars($('#fin-heads'), d.topHeads.map(h => ({ k: h.head, v: h.amount })), { fmt: v => tk(v) });
    const sb = $('#fin-board'); if (sb) sb.onchange = () => { S.finBoard = sb.value; PAGES.fin(m); };
    m.onclick = async e => {
      const t = e.target;
      if (t.closest('[data-new]')) return entryForm({}, () => PAGES.fin(m));
      const cv = t.closest('[data-cover]'); if (cv) return entryForm({ type: 'Fund Transfer', project: 'EB General Fund', toProject: cv.dataset.cover, amount: cv.dataset.a, desc: 'General Fund covers ' + cv.dataset.cover }, () => PAGES.fin(m));
      if (t.closest('[data-don]')) return donationForm(() => PAGES.fin(m));
      if (t.closest('[data-req]')) return requestForm({}, () => PAGES.fin(m));
      const sg = t.closest('[data-sign]'); if (sg) { await sign(sg, [sg.dataset.sign], sg.dataset.kind); return PAGES.fin(m); }
      if (t.closest('[data-signall]')) { const ap = d.waiting.filter(w => w.status === 'Pending').map(w => w.id), vf = d.waiting.filter(w => w.status !== 'Pending').map(w => w.id);
        if (!await confirmBox('Sign all', 'Approve ' + ap.length + ' and verify ' + vf.length + ' entries? Open them first if you have not checked the proof.', 'Sign all')) return;
        if (ap.length) await run(null, 'finApprove', ap).catch(() => {}); if (vf.length) await run(null, 'finVerify', vf).catch(() => {}); return PAGES.fin(m); }
      const pc = t.closest('[data-proj]'); if (pc) return go(projUrl(pc.dataset.proj));
      const vv = t.closest('[data-v]'); if (vv) return voucher(vv.dataset.v, () => PAGES.fin(m));
    };
  };
  const projCard = p => html`<button class="pcard" data-proj="${p.name}"><div class="row sb"><b>${p.name}</b>${pill(p.fund)}</div>
    <div class="pbal ${p.balance < 0 ? 'neg' : ''}">${tk(p.balance)}</div><div class="small muted">${tk(p.income)} in · ${tk(p.expense)} out${p.pending ? ' · ' + p.pending + ' waiting' : ''}</div>
    ${p.budget ? html`<div class="meter"><i style="width:${Math.min(100, p.used || 0)}%" class="${(p.used || 0) > 100 ? 'over' : (p.used || 0) > 80 ? 'near' : ''}"></i></div><div class="small muted">${p.used || 0}% of ${tk(p.budget)} budget used</div>` : html`<div class="small muted">No budget set</div>`}</button>`;

  A.finVoucher = (id, after) => voucher(id, after);
  async function sign(btn, ids, kind) { try { await run(btn, kind === 'approve' ? 'finApprove' : 'finVerify', ids); fresh(); } catch (e) {} }

  /* ================================================================ voucher drawer and PDF */
  async function voucher(id, after) {
    const d0 = drawer(id, 'Loading…', html`<div class="skel" style="height:320px"></div>`);
    let e; try { e = await api('finVoucher', id); } catch (x) { closeLayer(); toast(x.message, 'bad'); return; }
    if (!document.body.contains(d0)) return;
    if (e.kind === 'donation') return donationDrawer(e, after);
    const chain = [['Entered', e.enteredName, '']].concat(e.approvedName ? [['Approved', e.approvedName, String(e.approvedBy).split('·')[1] || '']] : []).concat(e.verifications.map(x => ['Verified (' + x.title + ')', x.name, x.when]));
    const el = drawer(e.id + ' · ' + (TYPE_LABEL[e.type] || e.type), e.next, html`<div class="vhead"><div class="vamt ${e.type === 'Income' ? 'in' : e.type === 'Expense' ? 'out' : ''}">${tk(e.amount)}</div><div class="small muted">${takaWords(e.amount)}</div><div style="margin-top:6px">${statusPill(e.status)}</div></div>
      <dl class="kv"><dt>Date</dt><dd>${A.nice(e.date)}</dd><dt>What for</dt><dd>${e.desc}</dd>${e.project ? html`<dt>Project</dt><dd><a href="#/${projUrl(e.project)}">${e.project}</a>${e.toProject ? html` → <a href="#/${projUrl(e.toProject)}">${e.toProject}</a>` : ''} <span class="muted small">${e.fund}</span></dd>` : ''}
        <dt>Head</dt><dd>${e.head}</dd>${e.from ? html`<dt>From account</dt><dd>${e.from}</dd>` : ''}${e.to ? html`<dt>To account</dt><dd>${e.to}</dd>` : ''}${e.party ? html`<dt>Party</dt><dd>${e.party}</dd>` : ''}
        ${e.trx ? html`<dt>TrxID / receipt</dt><dd><span class="code" data-copy="${e.trx}" title="Click to copy">${e.trx}</span></dd>` : ''}${e.proof ? html`<dt>Proof</dt><dd><a href="${e.proof}" target="_blank" rel="noopener">Open proof ${ic('ext')}</a></dd>` : html`<dt>Proof</dt><dd class="muted">No link added</dd>`}
        ${e.remarks ? html`<dt>Remarks</dt><dd style="white-space:pre-wrap">${e.remarks}</dd>` : ''}</dl>
      <h3 style="margin:14px 0 6px">${ic('shield')}Signatures</h3><ol class="chain">${chain.map(c => html`<li><b>${c[0]}</b> ${c[1]}<small>${c[2]}</small></li>`)}</ol>`,
      html`<button class="btn" data-cp>${ic('copy')}Copy</button><button class="btn" data-pdf>${ic('print')}Voucher PDF</button>
        ${e.actions.indexOf('void') >= 0 ? html`<button class="btn danger" data-void>Void</button>` : ''}${e.actions.indexOf('edit') >= 0 ? html`<button class="btn" data-edit>${ic('edit')}Edit</button>` : ''}
        ${e.actions.indexOf('approve') >= 0 ? html`<button class="btn pri" data-ap>Approve</button>` : ''}${e.actions.indexOf('verify') >= 0 ? html`<button class="btn pri" data-vf>Verify</button>` : ''}`);
    el.querySelector('[data-cp]').onclick = () => copy([e.id + ' · ' + e.type, A.nice(e.date), e.desc, 'Amount: ' + tk(e.amount), e.project ? 'Project: ' + e.project : '', 'Head: ' + e.head, e.from ? 'From: ' + e.from : '', e.to ? 'To: ' + e.to : '', e.trx ? 'TrxID: ' + e.trx : '', 'Status: ' + e.status].filter(Boolean).join('\n'), e.id);
    el.querySelector('[data-pdf]').onclick = () => voucherPdf(e, chain);
    const b = (q, f) => { const x = el.querySelector(q); if (x) x.onclick = f; };
    b('[data-ap]', async ev => { await sign(ev.currentTarget, [e.id], 'approve'); closeLayer(); after && after(); });
    b('[data-vf]', async ev => { await sign(ev.currentTarget, [e.id], 'verify'); closeLayer(); after && after(); });
    b('[data-void]', async () => { const why = await askText('Void ' + e.id, 'Why? (kept in the audit trail)', 'e.g. Entered twice'); if (!why) return; try { await run(null, 'finVoid', [e.id], why); fresh(); after && after(); } catch (x) {} });
    b('[data-edit]', () => entryForm(Object.assign({}, e, { editId: e.id }), after));
  }
  function voucherPdf(e, chain) {
    const kind = e.type === 'Income' ? 'Receipt voucher' : e.type === 'Expense' ? 'Payment voucher' : e.type === 'Account Transfer' ? 'Transfer voucher' : 'Fund transfer voucher';
    printDoc(kind, html`<div class="pvhead"><div><small>Voucher no.</small><b>${e.id}</b></div><div><small>Date</small><b>${A.nice(e.date)}</b></div><div><small>Status</small><b>${e.status}</b></div></div>
      <table class="ptable"><tbody><tr><th>Description</th><td>${e.desc}</td></tr>${e.project ? html`<tr><th>Project</th><td>${e.project}${e.toProject ? ' → ' + e.toProject : ''} (${e.fund} fund${e.board ? ', ' + e.board : ''})</td></tr>` : ''}
        <tr><th>Head</th><td>${e.head}</td></tr>${e.from ? html`<tr><th>Paid from</th><td>${e.from}</td></tr>` : ''}${e.to ? html`<tr><th>Received in</th><td>${e.to}</td></tr>` : ''}${e.party ? html`<tr><th>${e.type === 'Income' ? 'Received from' : 'Paid to'}</th><td>${e.party}</td></tr>` : ''}
        ${e.trx ? html`<tr><th>TrxID / receipt</th><td>${e.trx}</td></tr>` : ''}${e.proof ? html`<tr><th>Proof</th><td>${e.proof}</td></tr>` : ''}${e.remarks ? html`<tr><th>Remarks</th><td>${e.remarks}</td></tr>` : ''}</tbody></table>
      <div class="pamt"><span>Amount</span><b>${tk(e.amount)}</b><small>${takaWords(e.amount)}</small></div>`,
      { ref: e.id, file: 'The Aura ' + e.id, signs: chain.map(c => [c[0], c[1] + (c[2] ? ' · ' + c[2] : '')]).concat(e.status === 'Posted' ? [] : [['Next', e.next]]) });
  }
  function donationDrawer(d, after) {
    const el = drawer(d.id + ' · Donation', d.status === 'Pending' ? 'Waiting for the Finance Executive to approve' : d.status === 'Posted' ? 'Posted to the ledger as ' + d.voucher : d.status,
      html`<div class="vhead"><div class="vamt in">${tk(d.amount)}</div><div class="small muted">${takaWords(d.amount)}</div><div style="margin-top:6px">${pill(d.status)}</div></div>
      <dl class="kv"><dt>Date</dt><dd>${A.nice(d.date)}</dd><dt>Donor</dt><dd>${d.donor}${d.show === 'No' ? html` <span class="pill">Anonymous in reports</span>` : ''}</dd>${d.phone ? html`<dt>Phone</dt><dd>${d.phone}</dd>` : ''}
        <dt>Channel</dt><dd>${d.channel}</dd>${d.trx ? html`<dt>TrxID</dt><dd><span class="code" data-copy="${d.trx}">${d.trx}</span></dd>` : ''}<dt>Project</dt><dd>${d.project} · ${d.fund}</dd>
        ${d.account ? html`<dt>Received in</dt><dd>${d.account}</dd>` : ''}${d.collectedBy ? html`<dt>Collected by</dt><dd>${d.collectedBy}</dd>` : ''}<dt>Entered by</dt><dd>${d.enteredName}</dd>
        ${d.proof ? html`<dt>Proof</dt><dd><a href="${d.proof}" target="_blank" rel="noopener">Open ${ic('ext')}</a></dd>` : ''}${d.remarks ? html`<dt>Remarks</dt><dd style="white-space:pre-wrap">${d.remarks}</dd>` : ''}</dl>`,
      html`<button class="btn" data-rcpt>${ic('print')}Money receipt</button>${d.actions.indexOf('void') >= 0 ? html`<button class="btn danger" data-void>Reject</button>` : ''}${d.actions.indexOf('approve') >= 0 ? html`<button class="btn pri" data-ap>Approve</button>` : ''}`);
    el.querySelector('[data-rcpt]').onclick = () => printDoc('Money receipt', html`<div class="pvhead"><div><small>Receipt no.</small><b>${d.id}</b></div><div><small>Date</small><b>${A.nice(d.date)}</b></div><div><small>Channel</small><b>${d.channel}</b></div></div>
      <p class="plead">Received with thanks from <b>${d.donor}</b> the sum of <b>${tk(d.amount)}</b> (${takaWords(d.amount)}) as a donation to <b>${d.project}</b>.</p>
      <table class="ptable"><tbody>${d.trx ? html`<tr><th>TrxID / receipt</th><td>${d.trx}</td></tr>` : ''}<tr><th>Fund</th><td>${d.fund}</td></tr>${d.collectedBy ? html`<tr><th>Collected by</th><td>${d.collectedBy}</td></tr>` : ''}</tbody></table>
      <p class="pnote">Every taka of a project donation is spent on that project. The Aura publishes project reports after each project.</p>`, { ref: d.id, file: 'The Aura receipt ' + d.id, signs: [['Received by', d.enteredName], ['Finance Executive', '']] });
    const ap = el.querySelector('[data-ap]'); if (ap) ap.onclick = async ev => { await sign(ev.currentTarget, [d.id], 'approve'); closeLayer(); after && after(); };
    const vd = el.querySelector('[data-void]'); if (vd) vd.onclick = async () => { const why = await askText('Reject ' + d.id, 'Why?', ''); if (!why) return; try { await run(null, 'finVoid', [d.id], why); after && after(); } catch (x) {} };
  }

  /* ================================================================ forms */
  async function entryForm(pre, after) {
    let b; try { b = await FB(); } catch (e) { toast(e.message, 'bad'); return; }
    pre = pre || {}; let type = pre.type || 'Expense';
    const edit = !!pre.editId, act = b.projects.filter(p => p.status !== 'Closed');
    const el = modal(edit ? 'Change ' + pre.editId : 'New entry', 'It waits for the Finance Executive to approve. Expenses are then verified.', html`
      ${edit ? '' : html`<div class="seg" id="e-type">${[['Income', 'Money came in'], ['Expense', 'Money went out'], ['Account Transfer', 'Move money']].map(t => html`<button type="button" data-t="${t[0]}">${t[1]}</button>`)}</div>
        <div class="mv" id="e-move"><label><input type="radio" name="mv" value="Account Transfer"><span><b>The money changes hands</b><small>bKash to cash, or cash given to someone. No project gains or loses.</small></span></label>
          <label><input type="radio" name="mv" value="Fund Transfer"><span><b>One project pays for another</b><small>The money stays where it is. Only whose money it is changes.</small></span></label></div>`}
      <div class="fgrid" style="margin-top:12px">${lab('Date', inp('e-date', pre.date || today(), { type: 'date' }))}${lab('Amount (৳)', inp('e-amt', pre.amount, { type: 'number' }))}
        <div class="full small muted" id="e-words"></div>
        ${lab('Project', sel('e-proj', act.map(p => ({ v: p.name, l: p.name + ' · ' + p.fund })), pre.project), false, 'w-proj')}${lab('To project', sel('e-top', act.map(p => p.name), pre.toProject), false, 'w-top')}
        ${lab('Head', sel('e-head', [], pre.head), false, 'w-head')}${lab('What was it for', inp('e-desc', pre.desc, { ph: 'e.g. Banner printing for SKB event' }), true)}
        ${lab('From account', sel('e-from', b.allAccounts, pre.from), false, 'w-from')}${lab('To account', sel('e-to', b.allAccounts, pre.to), false, 'w-to')}
        ${lab('Party (paid to / received from)', inp('e-party', pre.party))}${lab('TrxID / receipt no.', inp('e-trx', pre.trx))}
        ${lab('Proof link (Drive)', inp('e-proof', pre.proof, { ph: 'https://drive.google.com/…' }), true)}
        ${lab('Who approved moving restricted money', inp('e-appr', '', { ph: 'e.g. Board meeting, 12 Dec 2026' }), true, 'w-appr')}
        ${lab('Remarks', inp('e-rem', pre.remarks), true)}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>${edit ? 'Save changes' : 'Save for approval'}</button>`, true);
    const show = (id, on) => { const x = document.getElementById(id); if (x) x.style.display = on ? '' : 'none'; };
    const layout = () => {
      const mv = !REAL(type); $$('#e-type [data-t]', el).forEach(x => x.classList.toggle('on', x.dataset.t === (mv ? 'Account Transfer' : type)));
      show('e-move', mv && !edit); $$('#e-move input', el).forEach(x => { x.checked = x.value === type; });
      show('w-proj', type !== 'Account Transfer'); show('w-top', type === 'Fund Transfer'); show('w-head', type === 'Income' || type === 'Expense');
      show('w-from', type === 'Expense' || type === 'Account Transfer'); show('w-to', type === 'Income' || type === 'Account Transfer');
      const heads = (type === 'Income' ? b.heads.income : b.heads.expense).filter(h => b.autoHeads.indexOf(h) < 0), hs = $('#e-head'), cur = hs.value || pre.head || '';
      put(hs, html`<option value="">Choose…</option>${heads.map(h => html`<option ${cur === h ? raw('selected') : ''}>${h}</option>`)}`);
      const p = b.projects.find(x => x.name === v('e-proj')); show('w-appr', type === 'Fund Transfer' && p && p.fund !== 'General');
    };
    const words = () => put($('#e-words'), v('e-amt') ? takaWords(v('e-amt')) : '');
    layout(); words();
    el.addEventListener('click', ev => { const t = ev.target.closest('[data-t]'); if (t) { type = t.dataset.t; layout(); } });
    $('#e-amt').oninput = words; $('#e-proj').onchange = layout; $$('#e-move input', el).forEach(x => { x.onchange = () => { type = x.value; layout(); }; });
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => {
      const f = { type: type, date: v('e-date'), amount: v('e-amt'), project: v('e-proj'), toProject: v('e-top'), head: v('e-head'), desc: v('e-desc'), from: v('e-from'), to: v('e-to'),
        party: v('e-party'), trx: v('e-trx'), proof: v('e-proof'), approval: v('e-appr'), remarks: v('e-rem') };
      try { if (pre.reqId) await run(ev.currentTarget, 'finReqAccept', pre.reqId, f); else if (edit) await run(ev.currentTarget, 'finEdit', pre.editId, f); else await run(ev.currentTarget, 'finEntry', f); fresh(); closeLayer(); after && after(); } catch (x) {}
    };
    if (pre.reqId) { const sf = $('#e-from'), st = $('#e-to'); [sf, st].forEach(s => { const o = document.createElement('option'); o.value = '__person__'; o.textContent = 'Cash – ' + pre.personName + ' (make this account)'; s.appendChild(o); }); if (pre.personAcc) (type === 'Expense' ? sf : st).value = '__person__'; }
  }

  async function donationForm(after) {
    let b; try { b = await FB(); } catch (e) { toast(e.message, 'bad'); return; }
    const el = modal('New donation', 'The Finance Executive approves it, then it is posted to the ledger automatically.', html`<div class="fgrid">
      ${lab('Date', inp('d-date', today(), { type: 'date' }))}${lab('Amount (৳)', inp('d-amt', '', { type: 'number' }))}<div class="full small muted" id="d-words"></div>
      ${lab('Donor name', inp('d-donor', '', { ph: 'Leave empty for Anonymous' }))}${lab('Show the name in public reports', sel('d-show', ['Yes', 'No'], 'Yes', false))}
      ${lab('Phone / sender number', inp('d-phone', '', { ph: '01XXXXXXXXX' }))}${lab('Channel', sel('d-ch', b.channels, 'bKash', false))}
      ${lab('TrxID / receipt no.', inp('d-trx'))}${lab('Project', sel('d-proj', b.projects.filter(p => p.status !== 'Closed').map(p => ({ v: p.name, l: p.name + ' · ' + p.fund })), ''))}
      ${lab('Fund type', sel('d-fund', b.funds, '', 'Same as the project'))}${lab('Received in account', sel('d-acc', b.allAccounts, ''), false, 'w-dacc')}
      ${lab('Collected by', inp('d-by', '', { ph: 'Volunteer or team lead' }))}${lab('Proof link', inp('d-proof', '', { ph: 'Screenshot or receipt in Drive' }))}${lab('Remarks', inp('d-rem'), true)}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save donation</button>`, true);
    $('#d-amt').oninput = () => put($('#d-words'), v('d-amt') ? takaWords(v('d-amt')) : '');
    $('#d-ch').onchange = () => { $('#w-dacc').style.display = v('d-ch') === 'In-kind' ? 'none' : ''; };
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => {
      const f = { date: v('d-date'), amount: v('d-amt'), donor: v('d-donor'), show: v('d-show'), phone: v('d-phone'), channel: v('d-ch'), trx: v('d-trx'), project: v('d-proj'), fund: v('d-fund'), account: v('d-acc'), collectedBy: v('d-by'), proof: v('d-proof'), remarks: v('d-rem') };
      try { await run(ev.currentTarget, 'finDonation', f); closeLayer(); after && after(); } catch (x) {}
    };
  }

  async function requestForm(pre, after) {
    let b; try { b = await FB(); } catch (e) { toast(e.message, 'bad'); return; }
    pre = pre || {};
    const el = modal('Send to the Finance team', 'A bill you paid, money you need in advance, or money you collected. The Finance team turns it into an entry.', html`
      <div class="seg" id="r-type">${b.reqTypes.map((t, i) => html`<button type="button" data-rt="${t}" class="${i === 0 ? 'on' : ''}">${t === 'Bill' ? 'A bill I paid' : t === 'Advance' ? 'Money I need first' : 'Money I collected'}</button>`)}</div>
      <div class="fgrid" style="margin-top:12px">${lab('Project', sel('q-proj', b.projects.filter(p => p.status !== 'Closed').map(p => p.name), pre.project || (b.projects.length === 1 ? b.projects[0].name : '')))}${lab('Amount (৳)', inp('q-amt', '', { type: 'number' }))}
        ${lab('Head', sel('q-head', [], ''), false, 'w-qhead')}${lab('Date', inp('q-date', today(), { type: 'date' }))}
        ${lab('What is it for', inp('q-desc', '', { ph: 'e.g. Snacks for the planning meeting' }), true)}${lab('Paid to / received from', inp('q-party'))}${lab('TrxID / receipt no.', inp('q-trx'))}
        ${lab('Bill or receipt photo (Drive link)', inp('q-proof', '', { ph: 'https://drive.google.com/…' }), true)}${lab('Note for the Finance team', inp('q-note', '', { ph: 'e.g. Needed by 20 Dec' }), true)}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Send</button>`, true);
    let type = b.reqTypes[0];
    const heads = () => { const list = (type === 'Money received' ? b.heads.income : b.heads.expense).filter(h => b.autoHeads.indexOf(h) < 0); put($('#q-head'), html`<option value="">Not sure</option>${list.map(h => html`<option>${h}</option>`)}`); };
    heads();
    el.addEventListener('click', ev => { const t = ev.target.closest('[data-rt]'); if (!t) return; type = t.dataset.rt; $$('[data-rt]', el).forEach(x => x.classList.toggle('on', x === t)); heads(); });
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'finReqSubmit', { type: type, project: v('q-proj'), amount: v('q-amt'), head: v('q-head'), date: v('q-date'), desc: v('q-desc'), party: v('q-party'), trx: v('q-trx'), proof: v('q-proof'), note: v('q-note') }); closeLayer(); after && after(); } catch (x) {} };
  }

  /* ================================================================ ledger and donations */
  PAGES['fin-ledger'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:420px"></div></div>`);
    let d; try { d = await api('finLedger'); } catch (e) { put(m, errorBox(e)); return; }
    put(m, html`<div class="row sb" style="margin-bottom:12px"><span class="small muted">Click an entry to see its signatures, proof and voucher PDF. Nothing is ever deleted: wrong entries are voided.</span>${can('finance', 'entry') ? html`<button class="btn pri" data-new>${ic('plus')}New entry</button>` : ''}</div><div class="card" id="led"></div>`);
    const ti = d.cols.indexOf('Type'), all = d.rows, nT = all.filter(r => !REAL(r[ti])).length, view = S.finLed || 'real', seg = document.createElement('div');
    seg.className = 'seg'; seg.style.marginBottom = '12px';
    put(seg, html`${[['real', 'Money in and out', all.length - nT], ['move', 'Only moved', nT], ['all', 'Everything', all.length]].map(x => html`<button type="button" data-lv="${x[0]}" class="${view === x[0] ? 'on' : ''}">${x[1]} (${x[2]})</button>`)}`);
    $('#led').before(seg);
    d = Object.assign({}, d, { rows: view === 'all' ? all : all.filter(r => REAL(r[ti]) === (view === 'real')) });
    const bulk = [];
    if (can('finance', 'approve')) bulk.push({ label: 'Approve selected', run: async ids => { await run(null, 'finApprove', ids).catch(() => {}); fresh(); PAGES['fin-ledger'](m); } });
    if (can('finance', 'verify')) bulk.push({ label: 'Verify selected', run: async ids => { await run(null, 'finVerify', ids).catch(() => {}); PAGES['fin-ledger'](m); } });
    Table($('#led'), { data: d, facets: ['Type', 'Project', 'Head'], quick: { col: 'Status', values: ['Pending', 'Approved', 'Posted', 'Void'] }, select: bulk.length > 0, bulk: bulk,
      show: ['Voucher', 'Date', 'Type', 'Project', 'Head', 'Description', 'Amount', 'Status', 'Next step'], csvName: 'aura-ledger', pdfTitle: 'Ledger',
      pdfValue: (c, val) => c === 'Amount' ? tk(val) : val,
      render: { Amount: (val, r) => html`<span class="amt ${r.Type === 'Income' ? 'in' : r.Type === 'Expense' ? 'out' : ''}">${tk(val)}</span>`, Status: val => pill(val), Date: val => A.nice(val), Voucher: val => html`<b>${val}</b>` },
      onRow: r => voucher(r.Voucher, () => PAGES['fin-ledger'](m)) });
    m.onclick = e => { const lv = e.target.closest('[data-lv]'); if (lv) { S.finLed = lv.dataset.lv; return PAGES['fin-ledger'](m); } if (e.target.closest('[data-new]')) entryForm({}, () => PAGES['fin-ledger'](m)); };
  };
  PAGES['fin-donations'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:420px"></div></div>`);
    let d; try { d = await api('finDonations'); } catch (e) { put(m, errorBox(e)); return; }
    const total = d.rows.filter(r => r[13] === 'Posted').reduce((a, r) => a + Number(r[10] || 0), 0);
    put(m, html`<div class="row sb" style="margin-bottom:12px"><span class="small muted">${d.rows.length} donations · ${tk(total)} posted. Open one to print its money receipt.</span>${can('finance', 'entry') ? html`<button class="btn pri" data-new>${ic('plus')}New donation</button>` : ''}</div><div class="card" id="don"></div>`);
    Table($('#don'), { data: d, facets: ['Project', 'Channel', 'Fund'], quick: { col: 'Status', values: ['Pending', 'Posted', 'Rejected'] }, show: ['Donation', 'Date', 'Donor', 'Channel', 'Project', 'Amount', 'Status', 'Voucher'],
      csvName: 'aura-donations', pdfTitle: 'Donations', pdfValue: (c, val) => c === 'Amount' ? tk(val) : val,
      render: { Amount: val => html`<span class="amt in">${tk(val)}</span>`, Status: val => pill(val), Date: val => A.nice(val) }, onRow: r => voucher(r.Donation, () => PAGES['fin-donations'](m)) });
    m.onclick = e => { if (e.target.closest('[data-new]')) donationForm(() => PAGES['fin-donations'](m)); };
  };

  /* ================================================================ projects */
  PAGES['fin-projects'] = async (m) => {
    put(m, html`<div class="pgrid">${[1, 2, 3, 4, 5, 6].map(() => html`<div class="card"><div class="skel" style="height:120px"></div></div>`)}</div>`);
    let d; try { d = await api('finSummary', {}); } catch (e) { put(m, errorBox(e)); return; } if (!document.body.contains(m)) return; // somebody went on to another page
    const f = S.finPF || { status: 'Active', q: '' };
    const draw = () => {
      const list = d.projects.filter(p => (!f.status || p.status === f.status) && (!f.fund || p.fund === f.fund) && (!f.board || p.board === f.board) && (!f.q || p.name.toLowerCase().indexOf(f.q.toLowerCase()) >= 0));
      put($('#plist'), list.length ? html`${list.map(projCard)}` : html`<div class="empty">${ic('search')}<b>No projects match</b></div>`);
    };
    put(m, html`<div class="row sb" style="margin-bottom:12px"><div class="row"><div class="search-t">${ic('search')}<input class="input" id="pq" placeholder="Search projects" value="${f.q}"></div>
      <select class="input" id="pst" style="width:auto">${[['', 'Any status'], ['Active', 'Active'], ['Closed', 'Closed']].map(o => html`<option value="${o[0]}" ${f.status === o[0] ? raw('selected') : ''}>${o[1]}</option>`)}</select>
      <select class="input" id="pfu" style="width:auto"><option value="">Any fund</option>${['General', 'Restricted', 'Zakat'].map(o => html`<option ${f.fund === o ? raw('selected') : ''}>${o}</option>`)}</select></div>
      <div class="row"><button class="btn" data-pdf>${ic('print')}PDF</button>${can('finance', 'manage') ? html`<button class="btn pri" data-newp>${ic('plus')}New project</button>` : ''}</div></div><div class="pgrid" id="plist"></div>`);
    draw();
    $('#pq').oninput = A.debounce(() => { f.q = v('pq'); S.finPF = f; draw(); }, 120);
    $('#pst').onchange = () => { f.status = v('pst'); S.finPF = f; draw(); }; $('#pfu').onchange = () => { f.fund = v('pfu'); S.finPF = f; draw(); };
    m.onclick = e => {
      const pc = e.target.closest('[data-proj]'); if (pc) return go(projUrl(pc.dataset.proj));
      if (e.target.closest('[data-newp]')) return projectForm(null, () => { fresh(); PAGES['fin-projects'](m); });
      if (e.target.closest('[data-pdf]')) A.printTable('Project balances', ['Project', 'Fund', 'Board', 'Status', 'Budget', 'In', 'Out', 'Balance'], d.projects.map(p => [p.name, p.fund, p.board, p.status, p.budget ? tk(p.budget) : '—', tk(p.income), tk(p.expense), tk(p.balance)]), { numCols: ['Budget', 'In', 'Out', 'Balance'] });
    };
  };
  function projectForm(p, after) {
    const isNew = !p; p = p || { fund: 'Restricted', board: 'Executive Board', status: 'Active' };
    const el = modal(isNew ? 'New project' : 'Edit ' + p.name, 'Donations for a project are Restricted: they can only be spent on that project.', html`<div class="fgrid">
      ${lab('Project name', isNew ? inp('p-name', '', { ph: 'e.g. Winter Relief 2026' }) : html`<div class="field-ro">${p.name}</div>`, true)}
      ${lab('Fund type', sel('p-fund', ['General', 'Restricted', 'Zakat'], p.fund, false))}${lab('Board', sel('p-board', ['Executive Board', 'Board of Directors'], p.board, false))}
      ${lab('Opening balance (৳)', inp('p-open', p.opening || 0, { type: 'number' }))}${lab('Total budget (৳)', inp('p-bud', p.budget || '', { type: 'number', ph: 'Or set it head by head later' }))}
      ${lab('Project lead', inp('p-lead', p.lead || ''))}${lab('Status', sel('p-st', ['Active', 'Closed'], p.status, false))}
      ${lab('Start date', inp('p-start', p.start || '', { type: 'date' }))}${lab('End date', inp('p-end', p.end || '', { type: 'date' }))}${lab('Notes', inp('p-notes', p.notes || ''), true)}</div>`,
      html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save project</button>`, true);
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'finProjectSave', { name: isNew ? v('p-name') : p.name, oldName: isNew ? '' : p.name, fund: v('p-fund'), board: v('p-board'), opening: v('p-open'), budget: v('p-bud'), lead: v('p-lead'), status: v('p-st'), start: v('p-start'), end: v('p-end'), notes: v('p-notes') }); fresh(); closeLayer(); after && after(); } catch (x) {} };
  }

  PAGES['fin-project'] = async (m, name) => {
    put(m, html`<div class="card"><div class="skel" style="height:420px"></div></div>`);
    let d; try { d = await api('finProject', name); } catch (e) { put(m, errorBox(e)); return; }
    const p = d.project; A.setTitle(p.name, p.fund + ' fund · ' + p.board + (p.lead ? ' · Lead: ' + p.lead : '') + (p.start ? ' · ' + A.nice(p.start) + (p.end ? ' to ' + A.nice(p.end) : '') : ''), 'coins');
    const spent = p.expense, used = p.budget ? Math.round(spent / p.budget * 100) : null;
    put(m, html`<div class="stack"><div class="row sb"><a href="#/fin-projects" class="small">← All projects</a><div class="row">
        ${can('finance', 'submit') ? html`<button class="btn" data-req>${ic('receipt')}Send a bill</button>` : ''}${can('finance', 'entry') && p.status !== 'Closed' ? html`<button class="btn" data-new>${ic('plus')}Entry</button>` : ''}
        <button class="btn" data-rep>${ic('print')}Project report</button>${can('finance', 'manage') ? html`<button class="btn" data-edit>${ic('edit')}Edit</button><button class="btn" data-close>${p.status === 'Closed' ? 'Reopen' : 'Close project'}</button>` : ''}</div></div>
      ${p.notes ? html`<div class="note">${p.notes}</div>` : ''}
      <div class="kpis"><div class="card kpi"><div class="lab">Balance</div><div class="val ${p.balance < 0 ? 'neg' : ''}">${tk(p.balance)}</div><div class="trend">${pill(p.status)}</div></div>
        <div class="card kpi"><div class="lab">Money in</div><div class="val">${tk(p.income)}</div><div class="trend">Opening ${tk(p.opening)}</div></div>
        <div class="card kpi"><div class="lab">Spent</div><div class="val">${tk(spent)}</div><div class="trend">${p.pending ? p.pending + ' entries waiting' : 'All signed'}</div></div>
        <div class="card kpi"><div class="lab">Budget</div><div class="val">${p.budget ? tk(p.budget) : '—'}</div><div class="trend ${used > 100 ? 'down' : ''}">${used === null ? 'Not set' : used + '% used'}</div></div>
        <div class="card kpi"><div class="lab">Donors</div><div class="val">${d.donors.length}</div><div class="trend">${tk(d.donors.reduce((a, x) => a + x.amount, 0))} donated</div></div></div>
      <div class="card"><div class="row sb"><h3>${ic('coins')}Budget against spending, by head</h3>${can('finance', 'manage') ? html`<button class="btn sm" data-bud>${ic('edit')}${d.hasBudgetLines ? 'Change budget' : 'Set budget by head'}</button>` : ''}</div>
        ${d.budget.length ? html`<div class="twrap"><table class="t"><thead><tr><th>Head</th><th class="num">Budget</th><th class="num">Spent</th><th class="num">Left</th><th style="width:30%">Used</th></tr></thead><tbody>${d.budget.map(h => html`<tr><td>${h.head}${h.note ? html`<div class="small muted">${h.note}</div>` : ''}</td><td class="num">${h.budget ? tk(h.budget) : html`<span class="muted">not planned</span>`}</td><td class="num">${tk(h.actual)}</td><td class="num ${h.left < 0 ? 'neg' : ''}">${h.budget ? tk(h.left) : '—'}</td><td>${h.budget ? html`<div class="meter"><i style="width:${Math.min(100, h.used)}%" class="${h.used > 100 ? 'over' : h.used > 80 ? 'near' : ''}"></i></div><small>${h.used}%</small>` : ''}</td></tr>`)}</tbody></table></div>`
          : html`<div class="empty">${ic('coins')}<b>No budget yet</b>Set a budget head by head to see what is left while the project runs.</div>`}</div>
      <div class="grid g2"><div class="card"><h3>${ic('up')}Money in, by head</h3><div id="pin"></div></div><div class="card"><h3>${ic('receipt')}Spending, by head</h3><div id="pout"></div></div></div>
      ${d.flow.length > 1 ? html`<div class="card"><h3>${ic('chart')}Month by month</h3><div class="chart" id="pflow"></div></div>` : ''}
      <div class="card"><h3>${ic('list')}Entries (${d.entries.length})</h3><div id="pent"></div></div>
      <div class="grid g2"><div class="card"><h3>${ic('hand')}Donors</h3>${d.donors.length ? html`<div class="list">${d.donors.slice(0, 30).map(x => html`<div class="list-i"><div class="t"><b>${x.name}</b></div><b class="amt in">${tk(x.amount)}</b></div>`)}</div>` : html`<div class="empty">No donations recorded through the Donations tab.</div>`}</div>
        <div class="card"><h3>${ic('receipt')}Bills and requests</h3>${d.requests.length ? html`<div class="list">${d.requests.map(q => html`<div class="list-i"><div class="t"><b>${q.desc}</b><small>${q.id} · ${q.type} · ${q.byName}</small></div><b class="amt">${tk(q.amount)}</b>${pill(q.status)}</div>`)}</div>` : html`<div class="empty">None yet.</div>`}</div></div></div>`);
    hbars($('#pin'), d.incomeByHead.map(h => ({ k: h.head, v: h.amount })), { fmt: v => tk(v) });
    hbars($('#pout'), d.expenseByHead.map(h => ({ k: h.head, v: h.amount })), { fmt: v => tk(v) });
    if ($('#pflow')) barChart($('#pflow'), d.flow.map(x => MON(x.m)), [{ name: 'In', values: d.flow.map(x => x.income), color: 'var(--s1)' }, { name: 'Out', values: d.flow.map(x => x.expense), color: 'var(--s3)' }], { fmt: tkS });
    Table($('#pent'), { data: { cols: ['_r', 'Voucher', 'Date', 'Type', 'Head', 'Description', 'Amount', 'Status'], rows: d.entries.map((e, i) => [i, e.id, e.date, TYPE_LABEL[e.type] || e.type, e.head, e.desc, e.amount, e.status]) },
      quick: { col: 'Status', values: ['Pending', 'Approved', 'Posted', 'Void'] }, pageSize: 25, csvName: 'project-' + p.name, pdfTitle: p.name + ' · entries', pdfValue: (c, val) => c === 'Amount' ? tk(val) : val,
      render: { Amount: val => tk(val), Status: val => pill(val), Date: val => A.nice(val) }, onRow: r => voucher(r.Voucher, () => PAGES['fin-project'](m, name)) });
    m.onclick = async e => {
      const t = e.target;
      if (t.closest('[data-new]')) return entryForm({ project: p.name }, () => PAGES['fin-project'](m, name));
      if (t.closest('[data-req]')) return requestForm({ project: p.name }, () => PAGES['fin-project'](m, name));
      if (t.closest('[data-edit]')) return projectForm(p, () => PAGES['fin-project'](m, name));
      if (t.closest('[data-bud]')) return budgetForm(p, d, () => PAGES['fin-project'](m, name));
      if (t.closest('[data-close]')) { const re = p.status === 'Closed'; if (!await confirmBox(re ? 'Reopen project' : 'Close project', re ? 'Entries can be made again.' : 'No more entries can be made. The balance must be zero first.', re ? 'Reopen' : 'Close')) return; try { await run(null, 'finProjectClose', p.name, re); fresh(); PAGES['fin-project'](m, name); } catch (x) {} return; }
      if (t.closest('[data-rep]')) return projectReport(d);
    };
  };
  function budgetForm(p, d, after) {
    const lines = d.budget.filter(h => h.budget > 0).map(h => ({ head: h.head, budget: h.budget, note: h.note }));
    if (!lines.length) lines.push({ head: '', budget: '', note: '' });
    const row = (l, i) => html`<tr data-bl="${i}"><td>${sel('bh' + i, d.heads.expense, l.head)}</td><td><input class="input" type="number" min="0" step="1" id="bb${i}" value="${l.budget}"></td><td><input class="input" id="bn${i}" value="${l.note || ''}"></td></tr>`;
    const el = modal('Budget · ' + p.name, 'One line per expense head. The project total becomes the sum.', html`<table class="t"><thead><tr><th>Head</th><th style="width:140px">Budget (৳)</th><th>Note</th></tr></thead><tbody id="blines">${lines.map(row)}</tbody></table>
      <button class="btn sm" data-add style="margin-top:8px">${ic('plus')}Add a line</button><p class="small" id="btot" style="margin-top:8px"></p>`, html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save budget</button>`, true);
    let n = lines.length;
    const tot = () => { let s = 0; for (let i = 0; i < n; i++) s += Number(v('bb' + i)) || 0; put($('#btot'), html`Total: <b>${tk(s)}</b>`); };
    tot(); el.addEventListener('input', tot);
    el.querySelector('[data-add]').onclick = () => { const tb = $('#blines'); tb.insertAdjacentHTML('beforeend', row({ head: '', budget: '', note: '' }, n).s); n++; };
    el.querySelector('[data-c]').onclick = closeLayer;
    el.querySelector('[data-ok]').onclick = async ev => { const out = []; for (let i = 0; i < n; i++) out.push({ head: v('bh' + i), budget: v('bb' + i), note: v('bn' + i) }); try { await run(ev.currentTarget, 'finBudgetSave', p.name, out); closeLayer(); after && after(); } catch (x) {} };
  }
  function projectReport(d) {
    const p = d.project, posted = d.entries.filter(e => e.status === 'Posted');
    const sg = t => (d.signers.find(s => s.title === t) || {}).name || '';
    printDoc('Project report · ' + p.name, html`<div class="pvhead"><div><small>Fund</small><b>${p.fund}</b></div><div><small>Board</small><b>${p.board}</b></div><div><small>Status</small><b>${p.status}</b></div>${p.lead ? html`<div><small>Lead</small><b>${p.lead}</b></div>` : ''}${p.start ? html`<div><small>Period</small><b>${A.nice(p.start)}${p.end ? ' – ' + A.nice(p.end) : ''}</b></div>` : ''}</div>
      <div class="pkpis"><div><small>Opening</small><b>${tk(p.opening)}</b></div><div><small>Money in</small><b>${tk(p.income)}</b></div><div><small>Spent</small><b>${tk(p.expense)}</b></div><div><small>Balance</small><b>${tk(p.balance)}</b></div>${p.budget ? html`<div><small>Budget</small><b>${tk(p.budget)}</b></div>` : ''}</div>
      ${d.budget.length ? html`<h2>Budget against spending</h2>${ptable(['Head', 'Budget', 'Spent', 'Left', 'Used'], d.budget.map(h => [h.head, h.budget ? tk(h.budget) : '—', tk(h.actual), h.budget ? tk(h.left) : '—', h.budget ? h.used + '%' : '']), ['Budget', 'Spent', 'Left', 'Used'])}` : ''}
      <div class="pcols"><div><h2>Money in</h2>${ptable(['Head', 'Amount'], d.incomeByHead.map(h => [h.head, tk(h.amount)]).concat([[raw('<b>Total</b>'), raw('<b>' + tk(p.income) + '</b>')]]), ['Amount'])}</div>
        <div><h2>Spending</h2>${ptable(['Head', 'Amount'], d.expenseByHead.map(h => [h.head, tk(h.amount)]).concat([[raw('<b>Total</b>'), raw('<b>' + tk(p.expense) + '</b>')]]), ['Amount'])}</div></div>
      <h2>All posted entries</h2>${ptable(['Voucher', 'Date', 'Type', 'Head', 'Description', 'Amount'], posted.slice().reverse().map(e => [e.id, A.nice(e.date), TYPE_LABEL[e.type] || e.type, e.head, e.desc, tk(e.amount)]), ['Amount'])}
      ${d.donors.length ? html`<h2>Donors</h2>${ptable(['Donor', 'Amount'], d.donors.map(x => [x.name, tk(x.amount)]), ['Amount'])}` : ''}`,
      { ref: p.name, file: 'The Aura project report - ' + p.name, signs: [['Finance Executive', sg('Finance Executive')], ['General Secretary', sg('GS')], ['President', sg('President')]] });
  }

  /* ================================================================ bills & requests */
  PAGES['fin-requests'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('finRequests'); } catch (e) { put(m, errorBox(e)); return; }
    const open = d.requests.filter(q => q.status === 'Submitted');
    put(m, html`<div class="stack"><div class="row sb"><span class="small muted">${d.handler ? 'Turn each bill into an entry with one click, or send it back with a reason.' : 'Send bills, advance requests and money you collected. You can follow each one here.'}</span>${can('finance', 'submit') ? html`<button class="btn pri" data-req>${ic('plus')}Send a bill or request</button>` : ''}</div>
      <div class="card"><h3>${ic('inbox')}Waiting (${open.length})</h3>${open.length ? html`<div class="list">${open.map(q => html`<div class="list-i req"><div class="t"><b>${q.desc}</b><small>${q.id} · ${q.type} · ${q.project} · ${q.byName} · ${A.nice(q.date)}${q.note ? ' · ' + q.note : ''}</small></div><b class="amt">${tk(q.amount)}</b>
          ${q.proof ? html`<a class="btn sm" href="${q.proof}" target="_blank" rel="noopener">${ic('eye')}Bill</a>` : ''}${d.handler ? html`<button class="btn sm" data-back="${q.id}">Send back</button><button class="btn sm pri" data-acc="${q.id}">Make entry</button>` : q.mine ? html`<button class="btn sm" data-wd="${q.id}">Withdraw</button>` : ''}</div>`)}</div>` : html`<div class="empty">${ic('check')}<b>Nothing waiting</b></div>`}</div>
      <div class="card" id="rq-all"></div></div>`);
    Table($('#rq-all'), { data: { cols: ['_r', 'Request', 'Date', 'Type', 'Project', 'Description', 'Amount', 'From', 'Status', 'Voucher'], rows: d.requests.map((q, i) => [i, q.id, q.date, q.type, q.project, q.desc, q.amount, q.byName, q.status, q.voucher]) },
      quick: { col: 'Status', values: ['Submitted', 'Accepted', 'Returned', 'Withdrawn'] }, facets: ['Project', 'Type'], pageSize: 25, csvName: 'aura-requests', pdfTitle: 'Bills and requests', pdfValue: (c, val) => c === 'Amount' ? tk(val) : val,
      render: { Amount: val => tk(val), Status: val => pill(val), Date: val => A.nice(val) }, onRow: r => { if (r.Voucher) voucher(r.Voucher, () => PAGES['fin-requests'](m)); } });
    m.onclick = async e => {
      const t = e.target;
      if (t.closest('[data-req]')) return requestForm({}, () => PAGES['fin-requests'](m));
      const a = t.closest('[data-acc]'); if (a) { const q = d.requests.find(x => x.id === a.dataset.acc);
        return entryForm({ reqId: q.id, type: q.type === 'Advance' ? 'Account Transfer' : q.type === 'Money received' ? 'Income' : 'Expense', project: q.project, head: q.head, amount: q.amount, desc: q.desc, party: q.party || q.byName, trx: q.trx, proof: q.proof, date: q.date, personName: q.byName, personAcc: q.type !== 'Bill' }, () => PAGES['fin-requests'](m)); }
      const bk = t.closest('[data-back]'); if (bk) { const why = await askText('Send back ' + bk.dataset.back, 'What should they fix?', 'e.g. The bill photo is missing'); if (!why) return; try { await run(null, 'finReqReject', bk.dataset.back, why); PAGES['fin-requests'](m); } catch (x) {} return; }
      const wd = t.closest('[data-wd]'); if (wd) { if (!await confirmBox('Withdraw', 'Take back this request?', 'Withdraw')) return; try { await run(null, 'finReqReject', wd.dataset.wd, ''); PAGES['fin-requests'](m); } catch (x) {} }
    };
  };

  /* ================================================================ accounts, dues, reconciliation */
  PAGES['fin-accounts'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('finAccounts'); } catch (e) { put(m, errorBox(e)); return; }
    const tab = S.finAT || 'acc';
    put(m, html`<div class="tabs"><button data-at="acc" class="${tab === 'acc' ? 'on' : ''}">Accounts (${d.accounts.length})</button><button data-at="due" class="${tab === 'due' ? 'on' : ''}">Dues & loans (${d.dues.length})</button><button data-at="rec" class="${tab === 'rec' ? 'on' : ''}">Monthly checks</button></div><div id="atab"></div>`);
    const showAcc = () => {
      const total = d.accounts.reduce((a, x) => a + x.balance, 0);
      put($('#atab'), html`<div class="row sb" style="margin-bottom:12px"><span class="small muted">Total ${tk(total)} in ${d.accounts.length} accounts. Cash held by a person is an account in their name, so advances are always visible.</span>${can('finance', 'manage') ? html`<button class="btn pri" data-newa>${ic('plus')}New account</button>` : ''}</div>
        <div class="pgrid">${d.accounts.map(a => html`<div class="card acard"><div class="row sb"><b>${a.name}</b>${pill(a.type)}</div><div class="pbal ${a.balance < 0 ? 'neg' : ''}">${tk(a.balance)}</div>
          <div class="small muted">${a.board}${a.custodian ? ' · held by ' + a.custodian : ''}${a.ref ? ' · ' + a.ref : ''}</div><div class="small muted">${tk(a.moneyIn)} in · ${tk(a.moneyOut)} out · opening ${tk(a.opening)}</div>
          <div class="small ${a.lastCheck ? '' : 'warn-t'}">${a.lastCheck ? 'Last checked ' + a.lastCheck.month + ' by ' + a.lastCheck.by : 'Never checked against the real balance'}</div>
          <div class="row" style="margin-top:8px">${can('finance', 'entry') || can('finance', 'manage') ? html`<button class="btn sm" data-rec="${a.name}">${ic('check')}Check balance</button>` : ''}${can('finance', 'manage') ? html`<button class="btn sm" data-ea="${a.name}">${ic('edit')}Edit</button>` : ''}</div></div>`)}</div>`);
    };
    const showDue = () => {
      put($('#atab'), html`<div class="row sb" style="margin-bottom:12px"><span class="small muted">Money others owe The Aura, money The Aura owes, and advances given.</span>${can('finance', 'entry') || can('finance', 'manage') ? html`<button class="btn pri" data-newd>${ic('plus')}Add</button>` : ''}</div><div class="card" id="dues"></div>`);
      Table($('#dues'), { data: { cols: ['_r', 'ID', 'Date', 'Type', 'Person', 'Purpose', 'Amount', 'Settled', 'Remaining', 'Due date', 'Status'], rows: d.dues.map((x, i) => [i, x.id, x.date, x.type, x.person, x.purpose, x.amount, x.settled, x.remaining, x.dueDate, x.status]) },
        quick: { col: 'Status', values: ['Open', 'Overdue', 'Settled'] }, csvName: 'aura-dues', pdfTitle: 'Dues and loans', render: { Amount: tk, Settled: tk, Remaining: val => html`<b>${tk(val)}</b>`, Status: pill, Date: A.nice, 'Due date': A.nice },
        onRow: r => (can('finance', 'entry') || can('finance', 'manage')) && dueForm(d.dues.find(x => x.id === r.ID)) });
    };
    const showRec = () => {
      put($('#atab'), html`<p class="small muted">Once a month, write the real balance you see in each bKash, bank or cash box. The portal compares it with the books.</p><div class="card" id="recs"></div>`);
      Table($('#recs'), { data: { cols: ['_r', 'Month', 'Account', 'Books', 'Real balance', 'Difference', 'Checked by', 'Remarks'], rows: d.recon.map((x, i) => [i, x.month, x.account, x.sheet, x.actual, x.diff, x.checkedBy, x.remarks]) }, facets: ['Account'], csvName: 'aura-reconciliation', pdfTitle: 'Monthly balance checks',
        render: { Books: tk, 'Real balance': tk, Difference: val => val === '' ? '' : Number(val) === 0 ? html`<span class="pill good">Matches</span>` : html`<span class="pill bad">${tk(val)}</span>` } });
    };
    const show = k => { S.finAT = k; $$('[data-at]', m).forEach(b => b.classList.toggle('on', b.dataset.at === k)); k === 'acc' ? showAcc() : k === 'due' ? showDue() : showRec(); };
    const reload = () => PAGES['fin-accounts'](m);
    const accountForm = a => { const isNew = !a; a = a || { type: 'Cash', board: 'Executive Board', opening: 0 };
      const el = modal(isNew ? 'New account' : 'Edit ' + a.name, 'For cash held by a person, name it "Cash – Name".', html`<div class="fgrid">${lab('Account name', isNew ? inp('a-n', '', { ph: 'e.g. Cash – Hafsa Akter' }) : html`<div class="field-ro">${a.name}</div>`, true)}
        ${lab('Type', sel('a-t', ['bKash', 'Nagad', 'Rocket', 'Bank', 'Cash'], a.type, false))}${lab('Board', sel('a-b', ['Executive Board', 'Board of Directors'], a.board, false))}${lab('Held by (custodian)', inp('a-c', a.custodian))}${lab('Number / reference', inp('a-r', a.ref))}${lab('Opening balance (৳)', inp('a-o', a.opening, { type: 'number' }))}</div>`,
        html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
      el.querySelector('[data-c]').onclick = closeLayer;
      el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'finAccountSave', { name: isNew ? v('a-n') : a.name, oldName: isNew ? '' : a.name, type: v('a-t'), board: v('a-b'), custodian: v('a-c'), ref: v('a-r'), opening: v('a-o') }); fresh(); closeLayer(); reload(); } catch (x) {} }; };
    const recForm = name => { const mo = today().slice(0, 7);
      const el = modal('Check ' + name, 'Write the balance you see right now in the real account or cash box.', html`<div class="fgrid">${lab('Month', inp('r-m', mo, { type: 'month' }))}${lab('Real balance (৳)', inp('r-a', '', { type: 'number' }))}${lab('Remarks', inp('r-r'), true)}</div>`,
        html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save check</button>`);
      el.querySelector('[data-c]').onclick = closeLayer;
      el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'finReconSave', { account: name, month: v('r-m'), actual: v('r-a'), remarks: v('r-r') }); closeLayer(); reload(); } catch (x) {} }; };
    const dueForm = x => { const isNew = !x; x = x || { type: 'Receivable', date: today(), settled: 0 };
      const el = modal(isNew ? 'Add due or loan' : x.id, '', html`<div class="fgrid">${lab('Type', sel('u-t', ['Receivable', 'Payable', 'Advance Given'], x.type, false))}${lab('Date', inp('u-d', x.date, { type: 'date' }))}${lab('Person or organisation', inp('u-p', x.person))}${lab('Purpose', inp('u-u', x.purpose))}
        ${lab('Amount (৳)', inp('u-a', x.amount, { type: 'number' }))}${lab('Settled so far (৳)', inp('u-s', x.settled, { type: 'number' }))}${lab('Due date', inp('u-dd', x.dueDate, { type: 'date' }))}${lab('Remarks', inp('u-r', x.remarks))}</div>`,
        html`<button class="btn" data-c>Cancel</button><button class="btn pri" data-ok>Save</button>`);
      el.querySelector('[data-c]').onclick = closeLayer;
      el.querySelector('[data-ok]').onclick = async ev => { try { await run(ev.currentTarget, 'finDueSave', { id: isNew ? '' : x.id, type: v('u-t'), date: v('u-d'), person: v('u-p'), purpose: v('u-u'), amount: v('u-a'), settled: v('u-s'), dueDate: v('u-dd'), remarks: v('u-r') }); closeLayer(); S.finAT = 'due'; reload(); } catch (y) {} }; };
    m.onclick = e => { const t = e.target;
      const at = t.closest('[data-at]'); if (at) return show(at.dataset.at);
      if (t.closest('[data-newa]')) return accountForm(null);
      const ea = t.closest('[data-ea]'); if (ea) return accountForm(d.accounts.find(a => a.name === ea.dataset.ea));
      const rc = t.closest('[data-rec]'); if (rc) return recForm(rc.dataset.rec);
      if (t.closest('[data-newd]')) return dueForm(null); };
    show(tab);
  };

  /* ================================================================ statements */
  PAGES['fin-reports'] = async (m) => {
    let b; try { b = await FB(); } catch (e) { put(m, errorBox(e)); return; }
    const y = today().slice(0, 4), mo = today().slice(0, 7);
    const lastDay = k => { const d = new Date(+k.slice(0, 4), +k.slice(5, 7), 0); return k + '-' + String(d.getDate()).padStart(2, '0'); };
    const pm = (() => { const d = new Date(+mo.slice(0, 4), +mo.slice(5, 7) - 2, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
    const PRE = [['This month', mo + '-01', lastDay(mo)], ['Last month', pm + '-01', lastDay(pm)], ['This year', y + '-01-01', y + '-12-31'], ['Last year', (y - 1) + '-01-01', (y - 1) + '-12-31'], ['All time', '', '']];
    const f = S.finRF || { from: y + '-01-01', to: y + '-12-31', board: '', project: '' };
    put(m, html`<div class="stack"><div class="card"><div class="row" style="align-items:flex-end;flex-wrap:wrap;gap:10px">
      ${lab('From', inp('rf-from', f.from, { type: 'date' }))}${lab('To', inp('rf-to', f.to, { type: 'date' }))}
      ${b.boards.length > 1 ? lab('Board', sel('rf-board', b.boards, f.board, 'Both boards')) : ''}${lab('Project', sel('rf-proj', b.projects.map(p => p.name), f.project, 'All projects'))}
      <button class="btn pri" data-run>Show</button><span class="sp"></span><div class="row">${PRE.map((p, i) => html`<button class="chip" data-pre="${i}">${p[0]}</button>`)}</div></div></div><div id="rep"></div></div>`);
    const load = async () => {
      Object.assign(f, { from: v('rf-from'), to: v('rf-to'), board: v('rf-board'), project: v('rf-proj') }); S.finRF = f;
      put($('#rep'), html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
      let d; try { d = await api('finReport', f); } catch (e) { put($('#rep'), errorBox(e)); return; }
      const period = (d.from === '2000-01-01' ? 'All time' : A.nice(d.from) + ' to ' + A.nice(d.to)) + (d.board ? ' · ' + d.board : '') + (d.project ? ' · ' + d.project : '');
      const body = html`<div class="pkpis"><div><small>Income</small><b>${tk(d.totalIncome)}</b></div><div><small>Expenditure</small><b>${tk(d.totalExpense)}</b></div><div><small>${d.surplus >= 0 ? 'Surplus' : 'Deficit'}</small><b>${tk(d.surplus)}</b></div></div>
        <div class="pcols"><div><h2>Income by head</h2>${ptable(['Head', 'Amount'], d.income.map(x => [x.head, tk(x.amount)]).concat([[raw('<b>Total income</b>'), raw('<b>' + tk(d.totalIncome) + '</b>')]]), ['Amount'])}</div>
          <div><h2>Expenditure by head</h2>${ptable(['Head', 'Amount'], d.expense.map(x => [x.head, tk(x.amount)]).concat([[raw('<b>Total expenditure</b>'), raw('<b>' + tk(d.totalExpense) + '</b>')]]), ['Amount'])}</div></div>
        ${d.accounts.length ? html`<h2>Receipts and payments, by account</h2>${ptable(['Account', 'Opening', 'Receipts', 'Payments', 'Closing'], d.accounts.filter(a => a.opening || a.receipts || a.payments || a.closing).map(a => [a.name, tk(a.opening), tk(a.receipts), tk(a.payments), tk(a.closing)]), ['Opening', 'Receipts', 'Payments', 'Closing'])}` : ''}
        <h2>Projects and funds</h2>${ptable(['Project', 'Fund', 'Opening', 'In', 'Out', 'Closing'], d.projects.map(p => [p.name, p.fund, tk(p.opening), tk(p.income), tk(p.expense), tk(p.closing)]), ['Opening', 'In', 'Out', 'Closing'])}`;
      put($('#rep'), html`<div class="card"><div class="row sb" style="margin-bottom:6px"><h3>${ic('chart')}Statement · ${period}</h3><div class="row"><button class="btn sm" data-cp>${ic('copy')}Copy</button><button class="btn sm" data-csv>${ic('down')}Entries CSV</button><button class="btn sm pri" data-pdf>${ic('print')}PDF</button></div></div>
        <div class="report">${body}</div><details style="margin-top:12px"><summary class="small">${d.entries.length} posted entries in this period</summary>${ptable(['Voucher', 'Date', 'Type', 'Project', 'Head', 'Description', 'Amount'], d.entries.map(e => [e.id, A.nice(e.date), TYPE_LABEL[e.type] || e.type, e.project + (e.toProject ? ' → ' + e.toProject : ''), e.head, e.desc, tk(e.amount)]), ['Amount'])}</details></div>`);
      $('#rep [data-pdf]').onclick = () => printDoc('Financial statement', html`<p class="plead">${period}</p>${body}`, { file: 'The Aura statement ' + period, signs: [['Finance Executive', (d.signers.find(s => s.title === 'Finance Executive') || {}).name || ''], ['General Secretary', (d.signers.find(s => s.title === 'GS') || {}).name || ''], ['President', (d.signers.find(s => s.title === 'President') || {}).name || '']] });
      $('#rep [data-cp]').onclick = () => copy(tsv(['Section', 'Head / account', 'Amount'], d.income.map(x => ['Income', x.head, x.amount]).concat(d.expense.map(x => ['Expenditure', x.head, x.amount])).concat([['Total', 'Income', d.totalIncome], ['Total', 'Expenditure', d.totalExpense], ['Total', d.surplus >= 0 ? 'Surplus' : 'Deficit', d.surplus]])), 'Statement');
      $('#rep [data-csv]').onclick = () => csv('aura-statement-entries', ['Voucher', 'Date', 'Type', 'Project', 'To project', 'Head', 'Description', 'Amount', 'From', 'To'], d.entries.map(e => [e.id, e.date, e.type, e.project, e.toProject, e.head, e.desc, e.amount, e.from, e.to]));
    };
    m.onclick = e => { if (e.target.closest('[data-run]')) load(); const p = e.target.closest('[data-pre]'); if (p) { const x = PRE[+p.dataset.pre]; $('#rf-from').value = x[1]; $('#rf-to').value = x[2]; load(); } };
    load();
  };

  /* ================================================================ settings */
  PAGES['fin-settings'] = async (m) => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('finSettingsGet'); } catch (e) { put(m, errorBox(e)); return; }
    const rows = d.signers.slice(); while (rows.length < 8) rows.push({ email: '', name: '', title: '' });
    put(m, html`<div class="stack"><div class="card"><div class="row sb"><h3>${ic('shield')}Who signs</h3><a class="btn sm" href="${d.sheetUrl}" target="_blank" rel="noopener">${ic('sheet')}Open the Finance sheet</a></div>
      <p class="sub">The title decides the signature: the Finance Executive approves, the AGS, GS and President verify expenses. Use the same Google email they sign in to the portal with.</p>
      <table class="t"><thead><tr><th>Email</th><th>Name</th><th>Title</th></tr></thead><tbody>${rows.map((r, i) => html`<tr><td><input class="input" id="s-e${i}" value="${r.email}" placeholder="name@gmail.com"></td><td><input class="input" id="s-n${i}" value="${r.name}"></td><td>${sel('s-t' + i, d.titles, r.title, '—')}</td></tr>`)}</tbody></table>
      <button class="btn pri" data-sig style="margin-top:10px">Save signers</button></div>
      <div class="grid g2"><div class="card"><h3>${ic('up')}Income heads</h3><p class="sub">One per line.</p><textarea class="input" id="s-inc" rows="12">${d.heads.income.join('\n')}</textarea></div>
        <div class="card"><h3>${ic('receipt')}Expense heads</h3><p class="sub">One per line. Budgets use these too.</p><textarea class="input" id="s-exp" rows="12">${d.heads.expense.join('\n')}</textarea></div></div>
      <div class="card"><div class="row" style="align-items:flex-end;gap:10px">${lab('Expenses at or above this need all three verifiers (৳)', inp('s-th', d.threshold, { type: 'number' }))}<button class="btn pri" data-heads>Save heads and threshold</button></div>
        <p class="sub" style="margin-top:8px">${d.autoHeads.join(', ')} are used by the system and are always kept.</p></div></div>`);
    m.onclick = async e => {
      const t = e.target;
      if (t.closest('[data-sig]')) { const list = rows.map((r, i) => ({ email: v('s-e' + i), name: v('s-n' + i), title: v('s-t' + i) })).filter(x => x.email || x.title); try { await run(t.closest('button'), 'finSettingsSave', { signers: list }); fresh(); } catch (x) {} }
      if (t.closest('[data-heads]')) { try { await run(t.closest('button'), 'finSettingsSave', { income: v('s-inc').split('\n'), expense: v('s-exp').split('\n'), threshold: v('s-th') }); fresh(); PAGES['fin-settings'](m); } catch (x) {} }
    };
  };
})();
