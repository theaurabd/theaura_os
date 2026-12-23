/* The Aura portal, version 3: the short way for reading emails. Aura OS gives a pass for ten minutes that names the accounts this person may read;
   with it the page asks the mail server itself, in half a second instead of four. Writing, sending and all marks still go through Aura OS.
   When the short way does not answer, everything goes the old way by itself. The pass stays in the memory of this page only. */
(() => {
  const A = window.AuraApp; if (!A) return;
  const { S, api } = A, BOX = { Inbox: 'INBOX', Starred: 'STARRED', Sent: 'SENT', 'All mail': 'ALL', Spam: 'SPAM' }, N = window.AuraNear = { notes: {} };
  A.addReads([], 'mail', ['roomPass', 'roomNote']);
  let P = null, asking = null, off = 0;
  async function pass() {
    if (P && P.who === S.token && P.until - Date.now() > 60000) { if (P.until - Date.now() < 240000) ask().catch(() => {}); return P; } if (Date.now() < off) return null; try { return await ask(); } catch (e) { off = Date.now() + 120000; return null; }
  }
  function ask() { return asking || (asking = api('roomPass').then(r => { if (r.notes) N.notes = r.notes; P = r.pass ? { url: r.url, pass: r.pass, own: r.own, right: r.right, until: Date.now() + r.minutes * 60000, who: S.token } : null; if (!P) off = Date.now() + 600000; return P; }).finally(() => { asking = null; })); }
  /** null: the short way is closed, use the old one. An error with words of the server is a real answer. */
  async function near(op, args) {
    const p = await pass(); if (!p) return null; const own = args.account; if (own && !p.right[own]) return null; let r;
    try { const x = await fetch(p.url + '/read', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'no-referrer', body: JSON.stringify({ pass: p.pass, op, args }), signal: AbortSignal.timeout(25000) }); r = await x.json(); } catch (e) { off = Date.now() + 60000; P = null; return null; }
    if (r && r.ok) return { data: r.data, p }; if (r && r.pass === false) { P = null; return null; } throw new Error((r && r.error) || 'The mail server did not answer. Try again in a minute.');
  }
  const mail = s => { const m = String(s || '').match(/<([^<>\s]+@[^<>\s]+)>/) || String(s || '').match(/([^\s<>,;"]+@[^\s<>,;"]+)/); return m ? m[1].toLowerCase() : ''; }, name = s => String(s || '').replace(/<[^>]*>/g, '').replace(/"/g, '').trim() || mail(s), first = s => { const x = name(s); return x.indexOf('@') > 0 ? x.split('@')[0] : x.split(' ')[0]; };
  const time = ms => ms ? new Date(ms + 216e5).toISOString().slice(0, 16).replace('T', ' ') : '', note = (a, id) => N.notes[a + ':' + id] || {}; // Dhaka is six hours ahead all year
  N.list = async (a, box, q, page) => {
    const r = await near('inbox', { account: a, in: BOX[box] || box, q, page: page || '' }); if (!r) return api('roomList', a, box, q, page); const sent = box === 'Sent';
    return { next: r.data.next, list: r.data.list.map(t => { const n = note(a, t.id), done = Number(n.last) >= t.at, W = t.who || [], who = sent ? t.to : t.from; return { id: t.id, n: t.n, unread: t.unread, star: !!t.star, clip: !!t.clip, labels: t.labels || [], inbox: t.inbox !== false, addr: mail(who), from: name(who), who: sent ? [] : W.map(w => [w.n ? (W.length > 1 ? first(w.n) : name(w.n)) : 'me', w.u ? 1 : 0]), subject: t.subject || 'No subject', snip: t.snip, at: time(t.at), auto: t.auto, state: t.mine ? 'Answered' : done && n.state === 'Auto replied' ? 'Auto replied' : t.auto ? '' : 'Needs reply', flag: done ? n.flag || '' : '', held: n.held || '', draft: !!n.draft }; }) };
  };
  N.thread = async (a, id, peek) => {
    const r = await near('thread', { account: a, id }); if (!r) { const t = await api('roomThread', a, id, !!peek); t.noted = !peek; return t; } const d = r.data, L = d.list, z = L[L.length - 1] || {}, who = L.filter(m => !m.mine).pop() || z, n = note(a, id), own = r.p.own[a] || '';
    return { id, account: a, star: !!d.star, inbox: d.inbox !== false, spam: !!d.spam, labels: d.labels || [], pic: d.pic || '', own, right: r.p.right[a], subject: L[0] ? L[0].subject : '', to: who.mine ? mail(who.to) : mail(who.reply || who.from), member: null, held: n.held || '', mine: false, draft: '', draftBy: '', flag: n.flag || '', hasDraft: !!n.draft, gmail: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(own) + '#all/' + id,
      list: L.map(x => ({ id: x.id, from: name(x.from), addr: mail(x.from), to: x.to, cc: x.cc, reply: mail(x.reply), at: time(x.at), mine: x.mine, unread: !!x.unread, text: x.text, html: x.html || '', pics: x.pics || {}, big: !!x.big, files: x.files })) };
  };
  /** What Aura OS knows about a conversation: who holds it, the draft, the member. read: the emails are marked as read. */
  N.note = async (t, read) => { const r = await api('roomNote', t.account, t.id, t.to, !!read); Object.assign(t, r, { noted: true, hasDraft: !!r.draft }); N.notes[t.account + ':' + t.id] = Object.assign({}, note(t.account, t.id), { held: r.held, flag: r.flag, draft: r.draft ? 1 : 0 }); return t; };
  N.boxes = async labels => { const p = await pass(), r = p && await near('boxes', { accounts: Object.keys(p.right), labels: !!labels }); return r ? r.data : api('roomBoxes', !!labels); };
  N.file = async (a, msg, file) => { const r = await near('file', { account: a, msg, file }); return r ? r.data : api('roomFile', a, msg, file); };
  N.fast = () => !!P; N.warm = () => { pass(); };
})();
