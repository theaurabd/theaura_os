/* Aura portal, version 3: the morning brief, one page that is read in a minute. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, can, nice, ic, errorBox, printDoc, PAGES, api, run } = A;
  A.addReads(['briefGet'], 'pr');
  A.addNav('Overview', [['brief', 'Morning brief', 'sun', 'briefs', 'What needs a decision, what waits, what is late, and the good news']]);
  const G = [['Decide', 'Needs a decision', 'bad'], ['Waiting', 'Waiting', 'warn'], ['Late', 'Late', 'warn'], ['Next', 'The next days', 'info'], ['Good', 'Good news', 'good']];
  A.systems.push({ show: () => can('briefs', 'view'), label: 'Morning brief', icon: 'sun', href: 'brief', load: async () => { const d = await api('briefGet'); if (!d.kinds.length) return html`<span class="small muted">No brief for your role</span>`; const n = g => d.lines.filter(x => x.g === g).length; return html`<div class="sys-n"><div><small>To decide</small><b>${n('Decide')}</b></div><div><small>Late</small><b>${n('Late')}</b></div></div><div class="small muted">${d.head}</div>`; } });
  PAGES.brief = async (m, kind) => {
    if (!m.firstChild) put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`); let d; try { d = await api('briefGet', kind ? decodeURIComponent(kind) : ''); } catch (e) { put(m, errorBox(e)); return; } const again = () => PAGES.brief(m, kind);
    if (!d.kinds.length) { put(m, html`<div class="empty">${ic('sun')}<b>No brief for your role</b>A brief belongs to the Board, to a wing, or to the CA desk.</div>`); return; }
    const part = g => { const L = d.lines.filter(x => x.g === g[0]); return L.length ? html`<section class="br-g ${g[2]}"><h3>${g[1]}</h3><ul>${L.map(x => html`<li>${x.link ? html`<a href="#/${x.link}">${x.t}</a>` : x.t}</li>`)}</ul></section>` : ''; };
    put(m, html`<div class="stack"><div class="gt-bar">${d.kinds.length > 1 ? html`<div class="tabs" style="flex:1;margin:0">${d.kinds.map(k => html`<a class="tab ${k === d.kind ? 'on' : ''}" href="#/brief/${encodeURIComponent(k)}">${k}</a>`)}</div>` : html`<p>${d.kind}</p>`}</div>
      <article class="card br"><header><p>${nice(d.day)}${d.at ? ', made at ' + d.at.slice(11) : ''}</p><h2>${d.head}</h2>${d.words ? html`<p class="br-w">${d.words}</p>` : ''}</header>${d.lines.length ? G.map(part) : html`<p class="muted">Nothing waits and nothing is late. A good morning to call somebody and say thank you.</p>`}</article>
      ${d.shadow ? html`<section class="card"><div class="card-h"><h3>In the shadow</h3></div><p>${d.shadow}</p><p class="small muted">The AI wrote this from the lines above. Only you see it. Is it right?</p><div class="row" style="gap:8px"><button class="btn sm" data-say="1">Right</button><button class="btn sm" data-say="">Not right</button></div></section>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ${d.mail ? '' : 'pri'}" data-mail="${d.mail ? '' : '1'}">${ic('mail')}${d.mail ? 'Stop the morning email' : 'Send it to me every morning'}</button><button class="btn" data-again>${ic('refresh')}Count again</button><button class="btn" data-print>${ic('print')}Print</button></div>${d.readers && d.readers.length ? html`<p class="small muted">By email to ${d.readers.join(', ')}.</p>` : ''}</div>`);
    m.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset; try { if ('mail' in D) await run(b, 'briefMail', d.kind, !!D.mail); else if ('say' in D) await run(b, 'briefSay', d.kind, !!D.say); else if ('again' in D) await run(b, 'briefAgain', d.kind); else if ('print' in D) return printDoc(d.kind + ' brief', html`<p><b>${nice(d.day)}. ${d.head}</b></p>${d.words ? html`<p>${d.words}</p>` : ''}${G.map(g => { const L = d.lines.filter(x => x.g === g[0]); return L.length ? html`<h3>${g[1]}</h3><ul>${L.map(x => html`<li>${x.t}</li>`)}</ul>` : ''; })}`, { file: d.kind + ' brief ' + d.day }); else return; again(); } catch (x) {} };
  };
})();
