/* Aura portal, version 3: Watchtower. Jobs that stopped, files open to anyone, the morning report, and how fast the portal is. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { html, put, $, $$, nice, ic, askText, errorBox, PAGES, api, run } = A;
  A.addReads(['watchGet'], 'os');
  A.addNav('Control', [['watch', 'Watchtower', 'shield', 'watch', 'Is every job running, and is any file open to strangers']]);
  const ago = n => n === null ? 'Not run yet' : n < 2 ? 'Just now' : n < 90 ? n + ' minutes ago' : n < 2880 ? Math.round(n / 60) + ' hours ago' : Math.round(n / 1440) + ' days ago', P = { ok: ['good', 'Runs'], silent: ['bad', 'Silent'], error: ['bad', 'Error'], new: ['', 'New'] };
  const sec = ms => (ms / 1000).toFixed(1) + ' s';

  PAGES.watch = async m => {
    put(m, html`<div class="card"><div class="skel" style="height:300px"></div></div>`);
    let d; try { d = await api('watchGet'); } catch (e) { put(m, errorBox(e)); return; }
    const again = () => PAGES.watch(m), open = d.files.filter(f => !f.fine), fine = d.files.filter(f => f.fine), all = { on: false };
    const row = f => html`<div class="list-i"><div class="t"><b><a href="${f.link}" target="_blank" rel="noopener">${f.name}</a></b><small style="white-space:normal">${f.kind}, ${f.owner || 'owner unknown'}. ${f.can ? 'Anyone with the link can ' + f.can.toLowerCase() + '.' : ''} ${f.fine ? 'Open on purpose: ' + f.note : 'Since ' + nice(f.since)}</small></div>${d.manage ? html`<button class="btn sm" data-file="${f.id}" data-fine="${f.fine ? '' : '1'}">${f.fine ? 'Put back' : 'Meant to be open'}</button>` : ''}</div>`;
    put(m, html`<div class="stack">
      <div class="card"><h3 style="margin-bottom:8px">${ic('server')}Jobs</h3>${d.jobs.map(j => html`<div class="list-i"><div class="t"><b>${j.name}</b><small style="white-space:normal">${ago(j.ago)}${j.err ? ': ' + j.err : ''}</small></div><span class="pill ${P[j.state][0]}">${P[j.state][1]}</span></div>`)}
        <p class="small muted" style="margin:10px 0 0">Emails today: ${d.mail.today} sent, ${d.mail.waiting} waiting, ${d.mail.failed} failed.</p></div>
      <div class="card"><div class="card-h"><div><h3>${ic('link')}Files open to anyone with the link <span class="pill ${d.open ? 'warn' : 'good'}">${d.open}</span></h3><p class="sub">A new list comes every Monday. The owner closes a file in Google: Share, General access, Restricted.</p></div>${d.manage ? html`<button class="btn sm" data-scan>${d.going ? 'Go on looking' : 'Look now'}</button>` : ''}</div>
        <div id="w-files">${open.slice(0, 20).map(row)}</div>${open.length > 20 ? html`<button class="btn sm" data-more>Show all ${open.length}</button>` : ''}${!open.length ? html`<div class="empty">${ic('check')}<b>${d.scanned ? 'Nothing is open' : 'Not looked yet'}</b></div>` : ''}
        ${fine.length ? html`<details style="margin-top:12px"><summary>${fine.length} open on purpose</summary>${fine.map(row)}</details>` : ''}</div>
      <div class="grid g2"><div class="card"><h3>${ic('mail')}Who hears about it</h3>
        <label class="f" for="w-a" style="margin-top:12px">Alarm goes to</label><input class="input" id="w-a" value="${d.alarmTo.join(', ')}" placeholder="Two email addresses" ${d.manage ? '' : 'readonly'}>
        <label class="f" for="w-r" style="margin-top:12px">Morning report goes to</label><input class="input" id="w-r" value="${d.report.to.join(', ')}" ${d.manage ? '' : 'readonly'}>
        <label style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" id="w-on" ${d.report.on ? 'checked' : ''} ${d.manage ? '' : 'disabled'}> Send the report every morning at 7</label>${d.manage ? html`<button class="btn pri" data-save>Save</button>` : ''}</div>
      <div class="card"><h3>${ic('sliders')}Slowest requests of the week</h3>${d.speed.length ? d.speed.map(s => html`<div class="list-i"><div class="t"><b>${s.fn}</b><small>${s.n} measured, slowest ${sec(s.max)}${s.err ? ', ' + s.err + ' errors' : ''}</small></div><b>${sec(s.avg)}</b></div>`) : html`<p class="small muted">The first numbers come after an hour of use.</p>`}</div></div></div>`);
    m.onclick = async e => {
      let b; if ((b = e.target.closest('[data-more]'))) { put($('#w-files'), html`${open.map(row)}`); b.remove(); return; }
      if ((b = e.target.closest('[data-scan]'))) { try { await run(b, 'watchScan'); again(); } catch (x) {} return; }
      if ((b = e.target.closest('[data-save]'))) { try { await run(b, 'watchSet', { alarm: $('#w-a').value, report: $('#w-r').value, on: $('#w-on').checked }); again(); } catch (x) {} return; }
      if ((b = e.target.closest('[data-file]'))) { let why = ''; if (b.dataset.fine) { why = await askText('Meant to be open', 'Why may anyone with the link open this file?', '', 'Save'); if (!why) return; } try { await run(b, 'watchFile', b.dataset.file, !!b.dataset.fine, why); again(); } catch (x) {} }
    };
  };
})();
