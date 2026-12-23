/* Aura portal, version 3: Telegram. Connect the own Telegram, choose what a group hears, and see what was asked and done there. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, $$, nice, num, errorBox, PAGES, api, run, modal, confirmBox, raw } = A;
  A.addReads(['tgPage'], 'os', []);
  A.addNav('Control', [['telegram', 'Telegram', 'send', 'dashboard', 'News in Telegram, and orders from there']]);
  const ticks = (news, on, id) => news.map(n => html`<label class="row small" style="gap:8px;margin:6px 0"><input type="checkbox" value="${n[0]}" data-news="${id}" ${on.includes(n[0]) ? raw('checked') : ''}> ${n[1]}</label>`), picked = (box, id) => $$('[data-news]', box).filter(x => x.dataset.news === id && x.checked).map(x => x.value);
  PAGES.telegram = async m => {
    if (!m.firstChild) put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`); let d; try { d = await api('tgPage'); } catch (e) { return put(m, errorBox(e)); }
    const again = () => PAGES.telegram(m), ready = d.on && d.bot.name;
    put(m, html`<div class="stack">
      ${ready ? '' : html`<div class="note ${d.on ? 'warn' : ''}">${d.on ? 'Telegram is on, but the bot does not answer: ' + d.bot.why : 'Telegram is off. ' + (d.bot.name ? 'The bot @' + d.bot.name + ' is ready. ' : d.bot.why + ' ') + (d.may ? 'Switch it on in Setup.' : 'The Owner can switch it on.')}</div>`}
      <div class="card"><h3>My Telegram</h3>${d.mine ? html`<p class="sub">Connected since ${nice(d.mine.at.slice(0, 10))}. The bot answers you with your own rights in the portal, never with more.</p><label class="row small" style="gap:8px;margin:8px 0"><input type="checkbox" data-notes ${d.mine.notes ? raw('checked') : ''}> Send my notes from the portal to Telegram too</label><button class="btn sm" data-leave>Disconnect</button>`
        : html`<p class="sub">Connect it once. Then you can ask, write posts and give tasks in Telegram, and your notes come there too.</p><button class="btn pri" data-connect ${ready ? '' : raw('disabled')}>Connect my Telegram</button>`}</div>
      ${d.may ? html`<div class="card"><div class="row sb"><h3>Groups</h3><button class="btn sm pri" data-group ${ready ? '' : raw('disabled')}>Add a group</button></div><p class="sub">A group hears only what you tick. Phones, email addresses, money of a person and complaints never go there.</p>
        ${d.groups.length ? d.groups.map(g => html`<div class="list-i" style="align-items:flex-start"><div class="t"><b>${g.name}</b><small>Added by ${g.by}, ${nice(g.at.slice(0, 10))}</small>${ticks(d.news, g.news, g.id)}</div><button class="btn sm" data-off="${g.id}" data-n="${g.name}">Take off</button></div>`) : html`<p>No group yet.</p>`}</div>
      <div class="card"><h3>Connected people</h3>${d.people.length ? d.people.map(p => html`<div class="list-i"><div class="t"><b>${p.name}</b><small>since ${nice(p.at.slice(0, 10))}</small></div><button class="btn sm" data-off="${p.id}" data-n="${p.name}">Take off</button></div>`) : html`<p class="sub">Nobody yet. Everybody connects the own Telegram on this page.</p>`}</div>` : ''}
      <div class="card"><h3>What the bot can do</h3><p style="white-space:pre-wrap">${d.help}</p><p class="sub">${d.ai ? 'The AI is on: normal sentences work too, not only commands.' : 'The AI helper for Telegram is not on. The commands work, and questions in normal words too. Switch it on under AI workers.'}</p></div>
      ${d.may ? html`<div class="card"><h3>What was asked and done</h3>${d.log.length ? html`<div class="twrap"><table class="t"><thead><tr><th>When</th><th>Where</th><th>Who</th><th>Wrote</th><th>What the bot did</th></tr></thead><tbody>${d.log.map(r => html`<tr><td>${r.at}</td><td>${r.where}</td><td>${r.who}</td><td>${r.wrote}</td><td>${r.did}</td></tr>`)}</tbody></table></div>` : html`<p class="sub">Nothing yet.</p>`}</div>` : ''}</div>`);
    const show = (r, t, s) => modal(t, s, html`<p><a class="btn pri" href="${r.link}" target="_blank" rel="noopener">Open Telegram</a></p><p class="small muted">The link works once and for ten minutes. Do not give it to anybody else.</p>`, html`<button class="btn" data-ok>Done</button>`).querySelector('[data-ok]').onclick = () => { A.closeLayer(); again(); };
    m.onchange = async e => { const n = e.target.closest('[data-notes]'), g = e.target.closest('[data-news]'); try { if (n) await run(null, 'tgSet', 'notes', { on: n.checked }); else if (g) await run(null, 'tgSet', 'news', { id: g.dataset.news, news: picked(m, g.dataset.news) }); } catch (x) { again(); } };
    m.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; try {
      if ('connect' in x) show(await run(b, 'tgSet', 'connect', {}), 'Connect my Telegram', 'Telegram opens. Press Start there.');
      if ('leave' in x && await confirmBox('Disconnect your Telegram?', 'The bot does not answer you any more, and no note comes there.', 'Disconnect')) { await run(b, 'tgSet', 'leave', {}); again(); }
      if ('off' in x && await confirmBox('Take off: ' + x.n, 'Nothing goes there any more. Remove the bot from the group in Telegram too.', 'Take off')) { await run(b, 'tgSet', 'remove', { id: x.off }); again(); }
      if ('group' in x) { const w = modal('Add a group', 'What should this group hear? You can change it later.', html`${ticks(d.news, ['posts', 'events'], 'new')}`, html`<button class="btn pri" data-ok>Make the link</button>`); w.querySelector('[data-ok]').onclick = async q => { try { const r = await run(q.currentTarget, 'tgSet', 'group', { news: picked(w, 'new') }); A.closeLayer(); show(r, 'Add a group', 'Telegram opens. Choose the group and press Add.'); } catch (y) {} }; } } catch (y) {} };
  };
})();
