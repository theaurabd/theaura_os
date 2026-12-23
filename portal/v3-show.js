/* Aura portal, version 3: see the AI work. One helper, one case, every step in plain sight. Nothing is saved or sent. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, errorBox, PAGES, api, run, can } = A;
  A.addReads(['showPage'], 'pr', ['workerShow']);
  A.addNav('Control', [['ai-show', 'See the AI work', 'eye', 'workers', 'Step by step: what it gets, what it answers, who decides']]);
  const WORD = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', want: 'It is a', who: 'For whom', what: 'What', day: 'Until', lines: 'Found', tool: 'Page that knows it', month: 'Month', message: 'Message', answer: 'Answer' }, MODE = { Off: 'Off', Shadow: 'In the shadow', On: 'On' };
  const step = (n, t, body) => html`<div class="card"><small class="muted">Step ${n}</small><h3>${t}</h3>${body}</div>`, box = t => html`<p style="white-space:pre-wrap;overflow-wrap:anywhere">${t}</p>`;
  PAGES['ai-show'] = async m => {
    if (!m.firstChild) put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`); let d; try { d = await api('showPage'); } catch (e) { return put(m, errorBox(e)); }
    let k = d.rows[0].key; const may = can('workers', 'manage'), one = () => d.rows.find(x => x.key === k);
    const draw = () => { const w = one(); put(m, html`<div class="stack"><p class="muted" style="max-width:72ch;margin:0">Choose a helper and press the button. You see each step of its work on a made-up case, and you can write your own. Nothing is saved, posted or sent.</p>
      ${d.on && d.ready ? '' : html`<div class="note warn">The AI desk is ${d.ready ? 'off. Switch it on under AI desk' : 'not connected yet'}. You can still see what each helper does and never does.</div>`}
      <div class="seg" role="group" aria-label="Helper">${d.rows.map(x => html`<button class="${x.key === k ? 'on' : ''}" aria-pressed="${x.key === k ? 'true' : 'false'}" data-k="${x.key}">${x.label}</button>`)}</div>
      <div class="card"><div class="row sb"><h3>${w.label}</h3><span class="pill">${MODE[w.mode]}</span></div><p class="sub">${w.about}</p><div class="grid g2"><div><b>It does</b><ul>${w.will.map(t => html`<li>${t}</li>`)}</ul></div><div><b>It never does</b><ul>${w.not.map(t => html`<li>${t}</li>`)}</ul></div></div><p><b>Who decides:</b> ${w.who}</p>
        <label class="f" for="sh-t">The case. Change it if you like</label><textarea class="input" id="sh-t" rows="3" maxlength="600">${w.text}</textarea>${may ? html`<div class="row" style="margin-top:8px"><button class="btn pri" data-go ${d.on && d.ready ? '' : html`disabled`}>Let it work</button></div>` : html`<p class="small muted">Only the person who looks after the AI workers can start it.</p>`}</div>
      <div id="sh-o" class="stack" aria-live="polite"></div></div>`); };
    draw();
    m.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { k = b.dataset.k; return draw(); } if (!('go' in b.dataset)) return; const o = $('#sh-o', m), was = k; put(o, html`<div class="card"><p>The helper is working. This takes about ten seconds.</p></div>`); let r; try { r = await run(b, 'workerShow', k, $('#sh-t', m).value); } catch (x) { return put(o, ''); } if (k !== was) return;
      put(o, html`${step(1, 'What comes in', box(r.text))}
        ${step(2, 'What the AI gets', html`${box(r.gets)}<p class="sub">${r.stop ? 'Nothing goes out here.' : (r.n ? r.n + (r.n === 1 ? ' name of a member became a code. ' : ' names of members became codes. ') : 'No name of a member was inside. ') + 'Phones, emails and links are always taken out.'}</p>`)}
        ${r.stop ? step(3, 'Stopped', html`<div class="note bad">${r.why}</div>`) : html`${step(3, 'What it is asked for', html`<dl class="kv">${r.asked.map(q => html`<dt>${WORD[q[0]] || q[0]}</dt><dd>${q[1]}</dd>`)}</dl><details><summary>The rules every helper gets</summary><p class="small">${r.rules}</p></details>`)}
        ${step(4, 'What it answers', r.answer ? html`<dl class="kv">${r.answer.map(q => html`<dt>${WORD[q[0]] || q[0]}</dt><dd style="white-space:pre-wrap">${q[1] || '(empty)'}</dd>`)}</dl><p class="sub">${r.kept ? 'The same case was asked before, so the kept answer came back and cost nothing.' : (r.ms / 1000).toFixed(1) + ' seconds, $' + r.cost.toFixed(4) + '. The names are back in their place.'}</p>` : html`<div class="note warn">No answer. ${r.why}</div>`)}
        ${step(5, 'Now a person decides', html`<p>${r.who}</p><p class="sub">Here it stops: this was only to look at.</p>`)}`}`); };
  };
})();
