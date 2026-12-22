/* Aura portal, version 3: Setup list. What is connected, what is still to do, which switches are Off. It only reads. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, ic, errorBox, PAGES, api } = A;
  A.addReads(['setupGet'], 'os');
  A.addNav('Control', [['setup', 'Setup list', 'check', 'watch', 'What is connected, what is still to do, and which switches are Off']]);
  const P = { ok: ['good', 'Done'], todo: ['warn', 'To do'], off: ['', 'Off'], you: ['', 'Look yourself'] };
  PAGES.setup = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('setupGet'); } catch (e) { put(m, errorBox(e)); return; }
    const G = []; d.rows.forEach(r => { if (G.indexOf(r.group) < 0) G.push(r.group); }); const first = d.rows.find(r => r.state === 'todo'), door = {}; A.menu().forEach(g => g[1].forEach(x => { door[x[0]] = A.can(x[3], 'view'); })); const sees = r => door[r.go];
    put(m, html`<div class="stack"><div class="card"><h3>${ic(first ? 'arrow' : 'check')}${first ? 'Next: ' + first.name : 'Nothing is left to do'}</h3><p class="sub">${first ? first.say + '.' : 'Switches that are Off can stay Off.'}</p>
        <p class="small muted" style="margin:10px 0 0">${d.ok} done, ${d.todo} to do, ${d.off} switches Off.</p></div>
      ${G.map(g => html`<div class="card"><h3 style="margin-bottom:8px">${g}</h3>${d.rows.filter(r => r.group === g).map(r => html`<div class="list-i"><div class="t"><b>${sees(r) ? html`<a href="#/${r.go}">${r.name}</a>` : r.name}</b><small style="white-space:normal">${r.say}</small></div><span class="pill ${P[r.state][0]}">${P[r.state][1]}</span></div>`)}</div>`)}</div>`);
  };
})();
