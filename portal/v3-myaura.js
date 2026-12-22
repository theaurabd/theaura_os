/* Aura portal, version 3: what members asked HR on My Aura. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, nice, ic, askText, errorBox, PAGES, api, run } = A; let all = false;
  A.addReads(['askList'], 'os');
  A.addNav('People', [['requests', 'Requests to HR', 'inbox', 'updates', 'What members asked on My Aura']]);
  PAGES.requests = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:240px"></div></div>`); let d; try { d = await api('askList'); } catch (e) { put(m, errorBox(e)); return; }
    const open = d.rows.filter(r => r.state === 'Open'), done = d.rows.filter(r => r.state !== 'Open'), again = () => PAGES.requests(m);
    const row = r => html`<div class="list-i" style="align-items:flex-start;flex-wrap:wrap"><div class="t"><b>${r.name} <span class="small muted">${r.member}${r.wing ? ', ' + r.wing : ''}</span></b><small style="white-space:normal">${r.kind}, ${nice(r.day)}</small><div style="white-space:pre-wrap;margin-top:4px">${r.text}</div>${r.answer ? html`<div class="small muted" style="margin-top:4px">${r.by}: ${r.answer}</div>` : ''}</div>${r.state !== 'Open' ? html`<span class="pill ${r.state === 'Done' ? 'good' : ''}">${r.state}</span>` : d.manage ? html`<div class="row"><button class="btn sm" data-no="${r.id}">Not possible</button><button class="btn sm pri" data-ok="${r.id}">Done</button></div>` : ''}</div>`;
    put(m, html`<div class="stack"><div class="card"><h3>Open <span class="pill ${open.length ? 'warn' : 'good'}">${open.length}</span></h3><p class="sub">The answer goes to the member by email and stands on My Aura.</p>${open.length ? open.map(row) : html`<div class="empty">${ic('check')}<b>Nothing is waiting</b></div>`}</div>${done.length ? html`<div class="card"><h3>Answered</h3>${done.slice(0, all ? 200 : 10).map(row)}${done.length > 10 && !all ? html`<button class="btn sm" data-all>Show all ${done.length}</button>` : ''}</div>` : ''}</div>`);
    m.onclick = async e => { let b; if (e.target.closest('[data-all]')) { all = true; return again(); } b = e.target.closest('[data-ok],[data-no]'); if (!b) return; const ok = 'ok' in b.dataset, t = await askText(ok ? 'Done' : 'Not possible', ok ? 'A line for the member' : 'Why is it not possible?', '', 'Send', ok ? 'Thank you, it is done.' : ''); if (t === null || t === undefined || (!ok && !t)) return; try { await run(b, 'askDone', b.dataset.ok || b.dataset.no, ok ? 'Done' : 'Not possible', t); again(); } catch (x) {} };
  };
})();
