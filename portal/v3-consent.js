/* Aura portal, version 3: consent. How many answered, who is under 18 without the paper of a parent, the text, and what members are asked next. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, nice, ic, errorBox, PAGES, api, run } = A;
  A.addReads(['consentGet'], 'os');
  A.addNav('People', [['consent', 'Consent', 'shield', 'consent', 'What members agreed to, and one question at a time']]);
  PAGES.consent = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('consentGet'); } catch (e) { put(m, errorBox(e)); return; }
    const again = () => PAGES.consent(m), n = d.n, pc = x => n.all ? Math.round(100 * x / n.all) : 0;
    put(m, html`<div class="stack">
      <div class="card"><div class="card-h"><div><h3>${n.answered} of ${n.all} members answered (${pc(n.answered)}%)</h3><p class="sub">${d.on ? 'The member page asks everyone who has not answered. ' : 'The question is off. Turn it on after the Board approved the text. '}Goal: 95%.</p></div>${d.manage ? html`<button class="btn ${d.on ? '' : 'pri'}" data-on="${d.on ? '' : '1'}">${d.on ? 'Turn off' : 'Turn on'}</button>` : ''}</div>
        <div class="meter" style="margin:12px 0"><i style="width:${pc(n.answered)}%"></i></div>
        <div class="minikpis"><div><small>We may keep the record</small><b>${n.keep}</b></div><div><small>Photos may be published</small><b>${n.photos}</b></div><div><small>AI may help</small><b>${n.ai}</b></div><div><small>Said no to the record</small><b>${n.no}</b></div></div></div>
      <div class="card"><h3>Under 18, paper of a parent is missing <span class="pill ${d.wait.length ? 'warn' : 'good'}">${d.wait.length}</span></h3><p class="sub">Until HR has the signed paper, no photo is published and AI does not see the record. Keep the papers in the locked HR folder.</p>
        ${d.wait.length ? d.wait.map(w => html`<div class="list-i"><div class="t"><b>${w.name}</b><small>${w.id}${w.said ? '' : ', has not answered yet'}</small></div>${d.manage && w.said ? html`<button class="btn sm" data-paper="${w.id}">HR has the paper</button>` : ''}</div>`) : html`<div class="empty">${ic('check')}<b>Nobody is waiting</b></div>`}</div>
      <div class="card"><h3>Empty fields</h3><p class="sub">After consent, the member page asks for one of these per day, in its own order.</p>${d.empty.map(e => html`<div class="list-i"><div class="t"><b>${e.field}</b></div><span>${e.n} of ${n.all}</span></div>`)}</div>
      <div class="card"><details><summary><b>The text members read</b> <span class="small muted">version ${d.text.version}${d.text.day ? ', ' + nice(d.text.day) + ', ' + d.text.by : ''}</span></summary>
        <label class="f" for="cs-bn" style="margin-top:12px">Bangla</label><textarea class="input" id="cs-bn" rows="12" lang="bn" ${d.manage ? '' : 'readonly'}>${d.text.bn}</textarea>
        <label class="f" for="cs-en" style="margin-top:12px">English</label><textarea class="input" id="cs-en" rows="10" ${d.manage ? '' : 'readonly'}>${d.text.en}</textarea>
        ${d.manage ? html`<p class="small muted">A changed text is a new version: every member is asked again. Let a lawyer read it first.</p><button class="btn" data-text>Save as a new version</button>` : ''}</details></div></div>`);
    m.onclick = async e => {
      let b; if ((b = e.target.closest('[data-on]'))) { try { await run(b, 'consentSwitch', !!b.dataset.on); again(); } catch (x) {} }
      else if ((b = e.target.closest('[data-paper]'))) { try { await run(b, 'consentPaper', b.dataset.paper); again(); } catch (x) {} }
      else if ((b = e.target.closest('[data-text]'))) { try { await run(b, 'consentText', $('#cs-bn').value, $('#cs-en').value); again(); } catch (x) {} }
    };
  };
})();
