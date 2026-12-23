/* Aura portal, version 3: the AI desk. One switch, one budget, every request in a list. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, ic, errorBox, PAGES, api, run, askText, confirmBox, csv } = A;
  A.addReads(['aiPage'], 'co', ['aiTry']);
  A.addNav('Control', [['ai-desk', 'AI desk', 'sliders', 'workers', 'Switch, budget and every request']]);
  PAGES['ai-desk'] = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`); let d; try { d = await api('aiPage'); } catch (e) { put(m, errorBox(e)); return; } const again = () => PAGES['ai-desk'](m), pc = d.top ? Math.min(100, Math.round(100 * d.spent / d.top)) : 0, usd = n => '$' + (n < 1 ? n.toFixed(3) : n.toFixed(2));
    put(m, html`<div class="stack"><div class="grid g3"><div class="card"><small class="muted">The desk</small><h3>${d.on ? d.connected ? 'On' : 'On, not connected' : 'Off'}</h3>${d.manage ? html`<button class="btn sm ${d.on ? '' : 'pri'}" data-on>${d.on ? 'Switch the whole desk off' : 'Switch on'}</button>` : ''}</div>
      <div class="card"><small class="muted">Spent this month</small><h3>${usd(d.spent)} of $${d.top}</h3><div class="meter"><i style="width:${pc}%"></i></div>${d.manage ? html`<button class="btn sm" data-top style="margin-top:8px">Change the budget</button>` : ''}</div>
      <div class="card"><small class="muted">Requests</small><h3>${d.n}</h3><small class="muted">Small work: ${d.models[0]}<br>Writing: ${d.models[1]}</small></div></div>
      ${d.by.length ? html`<div class="card"><h3>By worker</h3><p class="sub">One worker may use ${d.share}% of the budget.</p>${d.by.map(w => html`<div class="sc-b"><span>${w.label}</span><div class="meter"><i style="width:${d.top ? Math.min(100, 100 * w.cost / (d.top * d.share / 100)) : 0}%"></i></div><b>${usd(w.cost)}</b></div>`)}</div>` : ''}
      <div class="card"><h3>What leaves the house?</h3><p class="sub">Paste a text. You see what the AI would get. Nothing is sent.</p><textarea class="input" id="ai-t" rows="3" placeholder="A name, a phone number, an email"></textarea><div class="row" style="margin-top:8px"><button class="btn" data-try>Show it</button></div><div id="ai-o"></div></div>
      <div class="card"><div class="row sb"><h3>Every request</h3><button class="btn sm" data-csv>${ic('down')}CSV</button></div>${d.log.length ? html`<div class="twrap"><table class="t"><thead><tr><th class="nos">When</th><th class="nos">Worker</th><th class="nos">About</th><th class="num nos">Tokens</th><th class="num nos">Cost</th><th class="nos">Result</th></tr></thead><tbody>${d.log.map(r => html`<tr><td>${r.at}</td><td>${r.worker}</td><td>${r.about}</td><td class="num">${r.tokens || ''}</td><td class="num">${r.cost ? usd(r.cost) : ''}</td><td>${r.result}</td></tr>`)}</tbody></table></div>` : html`<p>No request yet. Whether a worker shows its words to people is decided on the page AI workers.</p>`}</div></div>`);
    m.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; try {
      if ('on' in x) { if (!d.on && !await confirmBox('Switch the AI desk on?', 'Workers that are On show their texts to the people at work. What the others suggest stands only on the page AI workers. The budget is $' + d.top + ' a month.', 'Switch on')) return; await run(b, 'aiSet', { on: !d.on }); return again(); }
      if ('top' in x) { const v = await askText('Budget a month', 'US dollars, 0 to 200', '', 'Save', String(d.top)); if (v) { await run(b, 'aiSet', { top: v }); again(); } return; }
      if ('try' in x) { const r = await run(b, 'aiTry', $('#ai-t').value); return put($('#ai-o'), html`<p class="gcase-t" style="margin-top:10px">${r.text}</p><p class="sub">${r.stop ? 'This text speaks of a complaint. It would not be sent at all.' : r.n + ' names became codes.'}</p>`); }
      if ('csv' in x) csv('AI desk', ['When', 'Worker', 'About', 'Tokens', 'Cost', 'Result'], d.log.map(r => [r.at, r.worker, r.about, r.tokens, r.cost, r.result])); } catch (y) {} };
  };
})();
