/* Aura portal, version 3: Mail accounts. Which Gmail account sends what, how many went today, and the switch of the mail engine. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, can, ic, toast, modal, closeLayer, confirmBox, errorBox, PAGES, api, run } = A;
  A.addReads(['mailAccounts'], 'mail');
  A.addNav('Email', [['mail-accounts', 'Mail accounts', 'mail', 'mail', 'Which account sends which emails, and how many are left today']]);

  PAGES['mail-accounts'] = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:260px"></div></div>`);
    let d; try { d = await api('mailAccounts'); } catch (e) { put(m, errorBox(e)); return; }
    const state = !d.on ? ['', 'Off'] : d.connected ? ['good', 'On'] : ['bad', 'No answer'], again = () => PAGES['mail-accounts'](m);
    put(m, html`<div class="stack"><div class="card"><div class="card-h"><div><h3>${ic('server')}Mail engine <span class="pill ${state[0]}">${state[1]}</span></h3>
        <p class="sub">${d.on ? 'Emails go through Gmail itself, from the account that fits.' : 'Off: only the HR account sends, up to 100 emails a day. Emails of the other accounts wait.'}</p></div>
        ${d.manage ? html`<button class="btn ${d.on ? '' : 'pri'}" data-switch ${!d.on && !d.connected ? 'disabled' : ''}>${d.on ? 'Switch off' : 'Switch on'}</button>` : ''}</div>
        ${!d.setUp ? html`<p class="note">The mail server is not connected yet. An Owner writes its link and key on the System page, under Connections.</p>` : ''}${d.err ? html`<p class="note warn">${d.err}</p>` : ''}${!d.sending ? html`<p class="note warn">All emails are paused in the Control center.</p>` : ''}</div>
      <div class="grid g2">${d.accounts.map(a => { const n = a.day === null ? a.today : a.day, wrong = a.gmail && a.gmail !== a.email; return html`<section class="card"><div class="card-h"><div><h3>${a.name} <span class="pill ${!a.on ? '' : a.allowed ? 'good' : 'warn'}">${!a.on ? 'Off' : a.allowed ? 'Ready' : a.allowed === null ? 'Not checked' : 'Sign-in needed'}</span></h3><p class="sub">${a.email || 'No address yet'}</p></div>
          ${d.manage ? html`<button class="btn sm" data-edit="${a.key}">Change</button>` : ''}</div>
        <div class="sys-n"><div><small>Sent in 24 hours</small><b>${n} of ${a.limit}</b></div><div><small>Waiting</small><b>${a.waiting}</b></div>${a.failed ? html`<div><small>Failed</small><b class="bad-t">${a.failed}</b></div>` : ''}</div>
        <div class="meter"><i style="width:${Math.min(100, Math.round(n / Math.max(a.limit, 1) * 100))}%"></i></div>
        <p class="small muted" style="margin:10px 0 0">${a.use}</p>${wrong ? html`<p class="small bad-t">The server is signed in as ${a.gmail}.</p>` : ''}
        ${d.manage && d.connected && a.allowed ? html`<button class="btn sm" style="margin-top:10px" data-test="${a.key}">Send me a test</button>` : ''}</section>`; })}</div></div>`);
    m.onclick = async e => {
      let b; if ((b = e.target.closest('[data-switch]'))) { if (d.on && !await confirmBox('Switch the mail engine off', 'The HR account then sends as before, up to 100 emails a day. Emails of other accounts wait.', 'Switch off')) return; try { await run(b, 'mailSwitch', !d.on); again(); } catch (x) {} return; }
      if ((b = e.target.closest('[data-test]'))) { run(b, 'mailTest', b.dataset.test).catch(() => {}); return; }
      if ((b = e.target.closest('[data-edit]'))) form(d.accounts.find(a => a.key === b.dataset.edit), again);
    };
  };
  function form(a, done) {
    const f = (id, label, v, hint, type) => html`<label class="f" for="ma-${id}" style="margin-top:12px">${label}</label><input class="input" id="ma-${id}" type="${type || 'text'}" value="${v}">${hint ? html`<small class="muted">${hint}</small>` : ''}`;
    const box = modal('Change the account', a.name, html`${f('name', 'Name people see', a.name)}${f('email', 'Gmail address', a.email, '', 'email')}${f('use', 'Used for', a.use)}${f('kinds', 'Kinds of email', a.kinds, 'With commas. These go from this account by themselves.')}${f('limit', 'Emails a day', a.limit, 'At most 490. Gmail stops at 500.', 'number')}
      <label style="display:flex;gap:8px;align-items:center;margin-top:14px"><input type="checkbox" id="ma-on" ${a.on ? 'checked' : ''}> This account may send</label>`, html`<button class="btn" data-no>Close</button><button class="btn pri" data-ok>Save</button>`);
    box.querySelector('[data-no]').onclick = closeLayer;
    box.querySelector('[data-ok]').onclick = async e => { const v = k => $('#ma-' + k).value; try { await run(e.currentTarget, 'mailAccountSave', a.key, { name: v('name'), email: v('email'), use: v('use'), kinds: v('kinds'), limit: v('limit'), on: $('#ma-on').checked }); closeLayer(); done(); } catch (x) {} };
  }
})();
