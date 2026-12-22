/* Aura portal, version 3: rules. When something happens, Aura does the next step by itself. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, raw, put, $, $$, num, nice, can, ic, toast, modal, closeLayer, confirmBox, errorBox, PAGES, api, run } = A;
  A.addNav('Rules', [['rules', 'Rules', 'pulse', 'rules', 'When this happens, Aura does that. Every new rule is off until you switch it on']], 'Admin');

  const skel = h => html`<div class="card"><div class="skel" style="height:${h}px"></div></div>`;
  const when = t => t ? nice(t.slice(0, 10)) + ', ' + t.slice(11, 16) : '';
  const LAB = { subject: 'Subject', text: 'Text', role: 'Portal role', days: 'Days', name: 'Name of the signal', title: 'What has to be done', unit: 'Team in Aura Tasks', circle: 'Meeting of', system: 'Own system' };
  const sel = (on, v) => on === v ? raw('selected') : '';
  const words = (d, r) => r.then.map(a => { const x = d.actions.find(y => y.id === a.do); return (x ? x.label : a.do) + (a.role ? ': ' + a.role : a.circle ? ': ' + a.circle : a.system ? ': ' + ((d.systems.find(s => s.id === a.system) || {}).name || a.system) : a.do === 'later' ? ': ' + a.days + ' days, "' + a.name + '"' : a.title ? ': ' + a.title : a.subject ? ': ' + a.subject : a.name ? ': ' + a.name : ''); });
  const STATE = { New: ['info', 'Waiting'], Later: ['info', 'Later'], Running: ['warn', 'Cut off'], Done: ['good', 'A rule ran'], Seen: ['', 'No rule'], 'Too old': ['', 'Too old'], Stopped: ['', 'Stopped'] };

  PAGES.rules = async m => {
    put(m, html`${skel(70)}<div style="height:16px"></div>${skel(260)}`);
    let d, line; try { [d, line] = await Promise.all([api('vaBoot'), api('vaLine', {})]); } catch (e) { put(m, errorBox(e)); return; }
    const again = () => { if (S.route === 'rules') PAGES.rules(m); };
    const row = r => html`<section class="card ru ${r.on ? '' : 'off'}">
      ${r.id ? html`<button class="sw" type="button" role="switch" aria-checked="${r.on ? 'true' : 'false'}" aria-label="${r.name}" data-sw="${r.id}" ${d.canChange ? '' : raw('disabled')}><i></i></button>` : ''}
      <div class="ru-t"><h3>${r.name}</h3><p><b>When</b> ${r.whenLabel.charAt(0).toLowerCase() + r.whenLabel.slice(1)}${r.cond ? html`, <b>if</b> ${r.cond}` : ''}</p><p><b>Then</b> ${words(d, r).join('. Then ')}</p>
        ${r.id ? html`<small>${r.runs ? 'Ran ' + r.runs + (r.runs === 1 ? ' time' : ' times') + ', last ' + when(r.last) : 'Has not run yet'}</small>` : ''}${r.err ? html`<p class="small bad-t">${r.err}</p>` : ''}</div>
      ${d.canChange ? (r.id ? html`<button class="btn sm" data-edit="${r.id}">Change</button>` : html`<button class="btn sm" data-use="${r.name}">Use this</button>`) : ''}</section>`;
    put(m, html`<div class="stack">
      <div class="gt-bar"><p>${d.running ? 'Aura looks every 15 minutes' + (d.last && d.last.at ? '.' : '. It has not looked yet.') : html`<b class="bad-t">All rules stand still.</b> Nothing is done until you switch them on.`}</p>
        ${d.canSwitch ? html`<button class="btn" data-all="${d.running ? '' : '1'}">${d.running ? 'Stop all rules' : 'Let rules run'}</button>` : ''}${d.canChange ? html`<button class="btn" data-run>${ic('refresh')}Look now</button><button class="btn pri" data-new>${ic('plus')}New rule</button>` : ''}</div>
      ${d.rules.length ? d.rules.map(row) : html`<div class="card"><div class="empty">${ic('pulse')}<b>No rules yet</b>Take a ready one below, or make your own.</div></div>`}
      ${d.ready.length ? html`<h2 class="gt-h">Ready to use</h2>${d.ready.map(row)}` : ''}
      <h2 class="gt-h">What happened</h2>
      <section class="card">${line.rows.length ? html`<ul class="pj-tm" id="ru-l"></ul>` : html`<p class="muted">Nothing yet. A new member, saved attendance or a late project step shows up here.</p>`}${(line.old || []).length ? html`<p class="small muted" style="margin:12px 0 0">This year and last year are here. Older ones are in the archive: ${line.old.map((o, i) => html`${i ? ', ' : ''}<a href="${o.url}" target="_blank" rel="noopener">${o.year}</a> (${num(o.n)})`)}.</p>` : ''}</section></div>`);
    let n = 15; const show = () => { const box = $('#ru-l'); if (!box) return; put(box, html`${line.rows.slice(0, n).map(e => html`<li><div><b>${e.label}${e.what ? ': ' + e.what : ''}</b><small>${when(e.at)}, ${e.by}${e.result ? '. ' + e.result : ''}${e.state === 'Later' ? '. Comes on ' + nice(e.due) : ''}</small></div><span class="pill ${(STATE[e.state] || [''])[0]}">${(STATE[e.state] || ['', e.state])[1]}</span></li>`)}${line.rows.length > n ? html`<li><button class="btn sm" data-more>Show more</button></li>` : ''}`); }; show();
    m.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
      if ('more' in D) { n += 30; return show(); }
      if (D.sw) { const on = b.getAttribute('aria-checked') !== 'true', r = d.rules.find(x => x.id === D.sw); if (on && !(await confirmBox('Switch on: ' + r.name, words(d, r).join('. Then ') + '. At most ' + r.limit + ' times a day. It counts from now on.', 'Switch on'))) return; try { await run(null, 'vaRuleSwitch', D.sw, on); again(); } catch (x) {} return; }
      if (D.edit) return form(d, d.rules.find(x => x.id === D.edit), again); if (D.use) return form(d, d.ready.find(x => x.name === D.use), again); if ('new' in D) return form(d, null, again);
      if ('run' in D) { try { await run(b, 'vaRulesRun'); again(); } catch (x) {} }
      if ('all' in D) { if (!D.all && !(await confirmBox('Stop all rules', 'No rule does anything until you switch them on again. What happens for more than two days in between is not done later.', 'Stop all rules'))) return; try { await run(null, 'vaSwitchAll', !!D.all); again(); } catch (x) {} }
    };
  };

  /** The form of one rule: when, if, then. */
  async function form(d, r, after) {
    const v = { id: r && r.id, name: r ? r.name : '', when: r ? r.when : 'member.joined', then: r ? JSON.parse(JSON.stringify(r.then)) : [{ do: 'mail.member' }], limit: (r && r.limit) || 50, conds: [] };
    if (r && r.cond) v.conds = r.cond.split(/\s+and\s+/i).map(p => { const x = p.match(/^\s*([a-z_]+)\s*(>=|<=|!=|=|>|<|\scontains\s)\s*(.+?)\s*$/i); return x ? [x[1], x[2].trim(), x[3]] : ['', '=', '']; });
    let units = null; const groups = {}; d.types.forEach(t => { (groups[t.group] = groups[t.group] || []).push(t); });
    const el = modal(r && r.id ? 'Change the rule' : 'New rule', 'It is saved switched off. Try it first; nothing is sent while you try.', html`<div id="ru-f"></div>`, html`<button class="btn" data-no>Cancel</button><button class="btn" data-try>Try it</button><button class="btn pri" data-ok>Save</button>`, true);
    const type = () => d.types.find(t => t.id === v.when) || d.types[0];
    const inp = (a, i, k) => { const id = 'ru-' + i + k, val = a[k] === undefined ? '' : a[k];
      const f = k === 'text' ? html`<textarea class="input" id="${id}" data-a="${i}" data-k="${k}" rows="5">${val}</textarea>`
        : k === 'role' ? html`<select class="input" id="${id}" data-a="${i}" data-k="${k}"><option value=""></option>${d.roles.map(x => html`<option ${sel(x, val)}>${x}</option>`)}</select>`
        : k === 'unit' ? html`<select class="input" id="${id}" data-a="${i}" data-k="${k}"><option value="">${units ? '' : 'Aura Tasks is not connected'}</option>${(units || []).map(x => html`<option value="${x.id}" ${sel(x.id, val)}>${x.name}</option>`)}</select>`
        : k === 'circle' ? html`<select class="input" id="${id}" data-a="${i}" data-k="${k}"><option value=""></option>${d.circles.map(x => html`<option ${sel(x, val)}>${x}</option>`)}</select>`
        : k === 'system' ? html`<select class="input" id="${id}" data-a="${i}" data-k="${k}"><option value="">${d.systems.length ? '' : 'You have no published system'}</option>${d.systems.map(x => html`<option value="${x.id}" ${sel(x.id, val)}>${x.name}</option>`)}</select>`
        : html`<input class="input" id="${id}" data-a="${i}" data-k="${k}" ${k === 'days' ? raw('type="number" min="1" max="90"') : ''} value="${val}">`;
      return html`<div class="${['days', 'role', 'unit', 'name', 'circle', 'system'].indexOf(k) >= 0 ? '' : 'full'}"><label class="f" for="${id}">${LAB[k] || k}</label>${f}</div>`; };
    const draw = () => { const t = type(), facts = t.f.concat(['by', 'date']);
      put($('#ru-f'), html`<label class="f" for="ru-n">Name</label><input class="input" id="ru-n" value="${v.name}" placeholder="For example: Tell HR when a member is quiet">
        <h3 class="ru-h">When</h3><select class="input" id="ru-w" aria-label="When">${Object.keys(groups).map(g => html`<optgroup label="${g}">${groups[g].map(x => html`<option value="${x.id}" ${sel(x.id, v.when)}>${x.label}</option>`)}</optgroup>`)}</select>
        <h3 class="ru-h">If</h3>${v.conds.map((c, i) => html`<div class="ru-c"><select class="input" data-c="${i}" data-p="0" aria-label="What"><option value=""></option>${facts.map(f => html`<option ${sel(f, c[0])}>${f}</option>`)}</select><select class="input" data-c="${i}" data-p="1" aria-label="How">${d.ops.map(o => html`<option ${sel(o, c[1])}>${o}</option>`)}</select><input class="input" data-c="${i}" data-p="2" aria-label="Value" value="${c[2]}"><button class="icon-btn" type="button" data-cdel="${i}" aria-label="Take away">${ic('x')}</button></div>`)}
        <button class="btn sm" type="button" data-cadd>${ic('plus')}${v.conds.length ? 'And' : 'Only if…'}</button>${v.conds.length ? '' : html` <span class="small muted">Without a condition it counts every time.</span>`}
        <h3 class="ru-h">Then</h3>${v.then.map((a, i) => { const x = d.actions.find(y => y.id === a.do) || d.actions[0]; return html`<div class="ru-a"><div class="ru-c one"><select class="input" data-do="${i}" aria-label="Action">${d.actions.map(y => html`<option value="${y.id}" ${sel(y.id, a.do)}>${y.label}</option>`)}</select>${v.then.length > 1 ? html`<button class="icon-btn" type="button" data-adel="${i}" aria-label="Take away">${ic('x')}</button>` : ''}</div><div class="fgrid">${x.fields.map(k => inp(a, i, k))}</div></div>`; })}
        ${v.then.length < 5 ? html`<button class="btn sm" type="button" data-aadd>${ic('plus')}And then</button>` : ''}
        <p class="small muted" style="margin:12px 0 0">In a text you can use: ${facts.map(f => '{' + f + '}').join(' ')}</p>
        <div class="ru-lim"><label class="f" for="ru-m">At most, times a day</label><input class="input" id="ru-m" type="number" min="1" max="500" value="${v.limit}"></div><div id="ru-try" aria-live="polite"></div>`); };
    draw();
    if (can('tasks', 'lead')) api('tkLeader').then(x => { units = x.units; if (document.body.contains(el) && v.then.some(a => a.do === 'task')) draw(); }).catch(() => {});
    el.addEventListener('input', e => { const D = e.target.dataset; if (e.target.id === 'ru-n') v.name = e.target.value; if (e.target.id === 'ru-m') v.limit = e.target.value; if (D.k) v.then[+D.a][D.k] = e.target.value; if (D.p) v.conds[+D.c][+D.p] = e.target.value; });
    el.addEventListener('change', e => { const D = e.target.dataset; if (e.target.id === 'ru-w') { v.when = e.target.value; const f = type().f.concat(['by', 'date']); v.conds = v.conds.filter(c => f.indexOf(c[0]) >= 0); draw(); } if (D.do) { v.then[+D.do].do = e.target.value; draw(); } });
    const out = () => ({ id: v.id, name: v.name, when: v.when, cond: v.conds.filter(c => c[0] && String(c[2]).trim()).map(c => c[0] + ' ' + c[1] + ' ' + String(c[2]).trim()).join(' and '), then: v.then, limit: v.limit });
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
      if ('no' in D) return closeLayer(); if ('cadd' in D) { v.conds.push([type().f[0] || 'by', '=', '']); return draw(); } if ('aadd' in D) { v.then.push({ do: 'note.role' }); return draw(); }
      if (D.cdel) { v.conds.splice(+D.cdel, 1); return draw(); } if (D.adel) { v.then.splice(+D.adel, 1); return draw(); }
      if ('try' in D) { try { const t = await run(b, 'vaRuleTry', out()); put($('#ru-try'), html`<div class="note" style="margin-top:14px"><b>In the last 30 days it would have run ${t.hits} ${t.hits === 1 ? 'time' : 'times'}</b> (it happened ${t.seen} ${t.seen === 1 ? 'time' : 'times'}). Nothing was sent.${t.examples.length ? html`<br>${t.examples.join('. ')}.` : ''}</div>${t.texts.map(x => html`<div class="ru-p"><small>${x.label}</small>${x.subject ? html`<b>${x.subject}</b>` : ''}${x.text ? html`<p>${x.text}</p>` : ''}</div>`)}`); $('#ru-try').scrollIntoView({ block: 'nearest' }); } catch (x) {} return; }
      if ('ok' in D) { try { await run(b, 'vaRuleSave', out()); closeLayer(); after(); } catch (x) {} }
    });
  }
})();
