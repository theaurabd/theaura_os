/* Aura portal, version 3: emails that wait for a yes on Telegram, above the table of the outbox. The yes itself is given on Telegram (V3MailOk.gs). */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A || !A.AFTER) return;
  const { html, put, nice, ic, api, run, toast, confirmBox } = A; A.addReads(['mgPage'], 'mail');
  const when = t => nice(t.slice(0, 10)) + t.slice(10), many = n => n + (n === 1 ? ' person' : ' people');
  const line = (r, d) => html`<details class="mg-r"><summary><b>${r.subject || 'No subject'}</b> <span class="small muted">${r.no}, ${r.by}, to ${many(r.n)}, ${when(r.at)}</span></summary><p class="small"><b>From:</b> ${r.from}<br><b>To:</b> ${r.to}<br><b>Made on:</b> ${r.what}${r.result ? html`<br><b>Last try:</b> ${r.result}` : ''}</p><div class="mg-t">${r.text}</div>
    <div class="row" style="margin-top:10px">${d.owner && !d.on ? html`<button class="btn sm pri" data-mg="yes" data-no="${r.no}">Send</button>` : ''}<button class="btn sm" data-mg="no" data-no="${r.no}">${r.own && !d.owner ? 'Take it back' : 'Do not send'}</button></div></details>`;
  A.AFTER.outbox = async (mount, box) => {
    let d; try { d = await api('mgPage'); } catch (e) { return; } if (!d || !d.rows || !mount.isConnected || !(d.on || d.rows.length || d.last.length)) return;
    const c = document.createElement('div'); c.className = 'card mg'; c.style.marginBottom = '16px'; box.before(c);
    put(c, html`<div class="card-h"><div><h3>Waiting for a yes on Telegram</h3><p class="sub">${d.on ? (d.owner ? 'Answer in Telegram' + (d.group ? ', in the group of the leaders or in your own chat' : '') + ': /mails, /send 12 or /no 12.' : 'An Owner says yes or no in Telegram. You hear it as a note.') : 'The question on Telegram is off, or no Owner has connected Telegram.'} ${A.can('settings', 'view') ? html`<a href="#/choices">Change what waits</a>` : ''}</p></div>${d.rows.length ? html`<span class="pill warn">${d.rows.length}</span>` : ''}</div>
      ${d.rows.length ? d.rows.map(r => line(r, d)) : html`<p class="small muted">Nothing waits.</p>`}
      ${d.last.length ? html`<details><summary class="small">Decided before</summary>${d.last.map(r => html`<div class="list-i"><div class="t"><b>${r.subject || r.no}</b><small>${r.no}, ${r.by}, to ${many(r.n)}</small></div><span class="small">${r.state}${r.who ? ', ' + r.who : ''}${r.done ? ', ' + when(r.done) : ''}</span></div>`)}</details>` : ''}`);
    c.onclick = async e => { const b = e.target.closest('[data-mg]'); if (!b) return; const yes = b.dataset.mg === 'yes'; if (!yes && !await confirmBox('Do not send this email?', 'It is cancelled. It can be written again.', 'Do not send', true)) return; try { await run(b, 'mgDo', b.dataset.no, yes); location.hash = '#/outbox'; A.PAGES.outbox(mount); } catch (z) {} };
  };
})();
