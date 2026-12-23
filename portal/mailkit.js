/* Made by tests/build-mailkit.js from aura-os/Aura_08_Email_Design.gs. Do not edit: change that file and run the script again. */
window.AuraMailKit = function (settings) {
  'use strict';
  const setting_ = k => { const v = settings[k]; return v === undefined || v === null ? '' : v; };
  function escHtml_(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function idFromLink_(v) {
    const s = String(v || '').trim();
    const m = s.match(/\/d\/(?:e\/)?([a-zA-Z0-9_-]{20,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
    return m ? m[1] : (/^[a-zA-Z0-9_-]{20,}$/.test(s) ? s : '');
  }
  function emailImg_(u) {
    const v = String(u || '').trim(), id = idFromLink_(v);
    return id && /drive\.google|docs\.google/.test(v) ? 'https://lh3.googleusercontent.com/d/' + id : v;
  }
  function logoUrl_() {
    const v = String(setting_('Logo link') || '').trim();
    if (!v) return '';
    const id = idFromLink_(v);
    return id && /drive\.google|docs\.google/.test(v) ? 'https://lh3.googleusercontent.com/d/' + id : v;
  }
  function heroColours_(name) {
    const c = {
      Green: { a: '#0D6B4F', b: '#0A4F3B', fg: '#FFFFFF', sub: '#BFE3D4', pill: '#D3A129', pillFg: '#2B2000' },
      Gold: { a: '#D3A129', b: '#B07F12', fg: '#1E1600', sub: '#4A3800', pill: '#0D6B4F', pillFg: '#FFFFFF' },
      Red: { a: '#D6283F', b: '#9C1428', fg: '#FFFFFF', sub: '#FFD9DE', pill: '#FFFFFF', pillFg: '#9C1428' },
      Sky: { a: '#1488B8', b: '#0E5E7A', fg: '#FFFFFF', sub: '#CDEFFB', pill: '#D3A129', pillFg: '#2B2000' }
    };
    const p = mailPaint_(); if (p.own) { c.Green = { a: p.green, b: p.deep, fg: '#FFFFFF', sub: p.foot, pill: '#D3A129', pillFg: '#2B2000' }; c.Gold.pill = p.green; }
    return c[name] || c.Green;
  }
  const EMAIL_BANNERS = {
    gm_ack: 'received', gm_agreement: 'shortlisted', gm_reminder: 'reminder', gm_payment_problem: 'payment', gm_welcome: 'welcome',
    ca_announcement: 'now-open', ca_ack: 'received', ca_screening_rejected: 'update', ca_interview: 'interview', ca_selected: 'selected',
    ca_waitlist: 'waitlist', ca_not_selected: 'thank-you', ca_agreement_reminder: 'confirm', ca_payment_problem: 'payment',
    ca_welcome: 'welcome-ca', ca_orientation: 'orientation', ca_gm_invite: 'join-gm',
    cm_selected: 'core-member', cm_not_selected: 'result', cm_payment_problem: 'payment', cm_confirmed: 'confirmed',
    cm_renewal_notice: 'term-ending', cm_renewed: 'renewed',
    em_interview: 'interview', em_selected: 'selected', em_waitlist: 'waitlist', em_not_selected: 'result', em_welcome: 'welcome-em',
    link_launch: 'member-page', link_renewed: 'new-link', link_reset: 'new-link', link_resend: 'member-page', monthly_summary: 'month',
    contribution_approved: 'contribution-approved', contribution_rejected: 'contribution-update', recognition_approved: 'recognition',
    profile_update_approved: 'profile-updated', profile_update_rejected: 'profile-update', birthday: 'birthday', we_miss_you: 'miss-you',
    blood_request: 'blood', leave_decided: 'update', event_rsvp: 'event', fee_reminder: 'reminder', fee_receipt: 'thanks'
  };
  const CA_TAG = 'Campus Ambassador · Cohort {Cohort}';
  const HERO_DEFAULTS = {
    gm_ack: ['Application received', 'General Member', 'Green'], gm_agreement: ['You are shortlisted', 'General Member', 'Green'],
    gm_reminder: ['A gentle reminder', 'General Member', 'Gold'], gm_payment_problem: ['Payment check needed', 'General Member', 'Gold'],
    gm_welcome: ['Welcome to The Aura', 'General Member', 'Green'],
    ca_announcement: ['Campus Ambassador recruitment is open', 'Cohort {Cohort}', 'Green'], ca_ack: ['Application received', CA_TAG, 'Green'],
    ca_screening_rejected: ['Application update', CA_TAG, 'Green'], ca_interview: ['You are shortlisted for the interview', CA_TAG, 'Green'],
    ca_selected: ['You have been selected', CA_TAG, 'Gold'], ca_waitlist: ['You are on the waitlist', CA_TAG, 'Green'],
    ca_not_selected: ['Thank you for applying', CA_TAG, 'Green'], ca_agreement_reminder: ['Confirm your position', CA_TAG, 'Gold'],
    ca_payment_problem: ['Payment check needed', CA_TAG, 'Gold'], ca_welcome: ['Welcome, Campus Ambassador', CA_TAG, 'Green'],
    ca_orientation: ['See you at the orientation', CA_TAG, 'Green'], ca_gm_invite: ['Join us as a General Member', 'General Member', 'Green'],
    cm_selected: ['You are selected as a Core Member', 'Core Member', 'Gold'], cm_not_selected: ['Core Member recruitment result', 'Core Member', 'Green'],
    cm_payment_problem: ['Payment check needed', 'Core Member', 'Gold'], cm_confirmed: ['Your position is confirmed', 'Core Member', 'Green'],
    cm_renewal_notice: ['Your term is ending soon', 'Core Member', 'Gold'], cm_renewed: ['Membership renewed', 'Core Member', 'Green'],
    em_interview: ['Interview invitation', 'Executive Member', 'Green'], em_selected: ['You have been selected', 'Executive Member', 'Gold'],
    em_waitlist: ['You are on the waitlist', 'Executive Member', 'Green'], em_not_selected: ['Recruitment result', 'Executive Member', 'Green'],
    em_welcome: ['Welcome to the Executive Members', 'Executive Member', 'Green'],
    link_launch: ['Your personal member page', 'Member page', 'Sky'], link_renewed: ['Your link has been renewed', 'Member page', 'Sky'],
    link_reset: ['Your new link', 'Member page', 'Sky'], link_resend: ['Your member page link', 'Member page', 'Sky'],
    monthly_summary: ['Your month at The Aura', '{Month}', 'Green'],
    contribution_approved: ['Contribution approved', 'Contribution', 'Green'], contribution_rejected: ['Contribution update', 'Contribution', 'Green'],
    recognition_approved: ['Congratulations', 'Recognition', 'Gold'], profile_update_approved: ['Profile updated', 'Profile', 'Sky'],
    profile_update_rejected: ['Profile update', 'Profile', 'Sky'], birthday: ['Happy birthday', 'With love from The Aura', 'Gold'],
    we_miss_you: ['We miss you', 'The Aura', 'Green'], blood_request: ['Urgent blood request', '{Blood Group} needed', 'Red'],
    gate_approved: ['You can join now', 'Online meeting', 'Green'],
    leave_decided: ['Your leave request', 'Leave', 'Sky'], event_rsvp: ['You are invited', 'Will you join us?', 'Green'], fee_reminder: ['A gentle reminder', 'Your fee', 'Gold'], fee_receipt: ['Thank you', 'Payment received', 'Green']
  };
  const TPL_MODES = ['Normal', 'Body HTML', 'Full HTML'];
  function emailBanner_(t) {
    const own = String(t.hero || '').trim();
    if (/^https?:\/\/\S+$/.test(own)) return emailImg_(own);
    if (mailPaint_().own) return '';   // the ready pictures are green: with an own colour the headline is text
    const file = EMAIL_BANNERS[t.key], d = HERO_DEFAULTS[t.key] || [], base = String(setting_('Email banner link') || '').trim();
    if (!file || !/^https:/.test(base) || (own && own !== d[0]) || (t.colour && t.colour !== d[2])) return '';
    return base.replace(/\/*$/, '/') + file + '.jpeg';
  }
  function mailPaint_() {
    const h = String((typeof vaMailColour_ === 'function' ? vaMailColour_() : setting_('Email colour')) || '').toLowerCase(); if (mailPaint_.c && mailPaint_.h === h) return mailPaint_.c;
    const c = { own: false, ink: '#12332A', soft: '#4C675E', green: '#0D6B4F', deep: '#063D2F', gold: '#E8B23A', mint: '#E6F3ED', line: '#DCE8E2', page: '#DCEBE4', foot: '#A9CFC0', box: '#BFD3CA' };
    if (/^#[0-9a-f]{6}$/.test(h)) {
      const P = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), mix = (x, y, t) => '#' + P(x).map((v, i) => ('0' + Math.round(v + (P(y)[i] - v) * t).toString(16)).slice(-2)).join('').toUpperCase(), w = '#ffffff', k = '#000000';
      c.own = true; c.green = h.toUpperCase(); c.deep = mix(h, k, 0.45); c.ink = mix(mix(h, k, 0.6), '#222222', 0.5); c.soft = mix(h, '#555555', 0.75); c.mint = mix(h, w, 0.9); c.line = mix(h, w, 0.84); c.page = mix(h, w, 0.86); c.foot = mix(h, w, 0.72); c.box = mix(h, w, 0.7);
    }
    mailPaint_.h = h; mailPaint_.c = c; return c;
  }
  const MAIL_C = { get ink() { return mailPaint_().ink; }, get soft() { return mailPaint_().soft; }, get green() { return mailPaint_().green; }, get deep() { return mailPaint_().deep; }, get gold() { return mailPaint_().gold; },
    get mint() { return mailPaint_().mint; }, get line() { return mailPaint_().line; }, get page() { return mailPaint_().page; }, get foot() { return mailPaint_().foot; }, get box() { return mailPaint_().box; } };
  const MAIL_FONT = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const mailTable_ = (rows, style) => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="' + (style || '') + '">' + rows + '</table>';
  function mailButton_(label, url, main, look) {
    look = ' ' + (look || '') + ' ';
    const is = x => look.indexOf(' ' + x + ' ') >= 0, fill = is('green') ? MAIL_C.green : is('red') ? '#B3162B' : is('outline') ? '' : is('gold') || main ? MAIL_C.gold : '';
    if (look.trim()) {
      const ink = !fill ? MAIL_C.green : fill === MAIL_C.gold ? MAIL_C.deep : '#FFFFFF';
      return '<table role="presentation" cellpadding="0" cellspacing="0" border="0"' + (is('center') ? ' align="center"' : '') + (is('wide') ? ' width="100%"' : '') + ' style="margin:8px ' + (is('center') ? 'auto' : '0') + ' 22px"><tr><td align="center" style="border-radius:40px;' +
        (fill ? 'background:' + fill : 'border:2px solid ' + MAIL_C.green) + '"><a href="' + url + '" style="display:' + (is('wide') ? 'block' : 'inline-block') + ';padding:' + (fill ? '16px 34px' : '13px 30px') +
        ';font-size:16px;font-weight:bold;color:' + ink + ';text-decoration:none">' + label + '</a></td></tr></table>' + (is('center') ? '<div style="clear:both;font-size:0;line-height:0">&nbsp;</div>' : '');
    }
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 22px"><tr><td style="border-radius:40px;' +
      (main ? 'background:' + MAIL_C.gold : 'border:2px solid ' + MAIL_C.green) + '"><a href="' + url + '" style="display:inline-block;padding:' +
      (main ? '16px 34px' : '13px 30px') + ';font-size:16px;font-weight:bold;color:' + (main ? MAIL_C.deep : MAIL_C.green) + ';text-decoration:none">' + label + '</a></td></tr></table>';
  }
  function mailColumns_(list) {
    return mailTable_('<tr>' + list.map((c, i) => '<td width="' + Math.floor(100 / list.length) + '%" valign="top" style="padding:2px 8px 2px ' + (i ? '14px;border-left:3px solid ' + MAIL_C.gold : '0') +
      '"><div style="font-size:19px;line-height:1.25;font-weight:bold;color:' + MAIL_C.deep + '">' + c[0] + '</div><div style="font-size:13px;line-height:1.4;color:' + MAIL_C.soft +
      ';padding-top:4px">' + c[1] + '</div></td>').join('') + '</tr>', 'margin:8px 0 22px');
  }
  function mailStats_(came, chances, hours, points, note) {
    const mark = on => '<td width="38" height="38" align="center" valign="middle" style="width:38px;height:38px;' + (on ? 'background:' + MAIL_C.green : 'border:3px solid ' + MAIL_C.box + ';box-sizing:border-box') + '">' +
      (on ? '<span style="color:#ffffff;font-size:20px;line-height:38px;font-weight:bold">&#10003;</span>' : '&nbsp;') + '</td><td width="8"></td>';
    const line = (from, to) => '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px"><tr>' +
      Array.from({ length: to - from }, (_, i) => mark(from + i < came)).join('') + '</tr></table>';
    return mailTable_('<tr><td><div style="font-size:30px;line-height:1.2;font-weight:bold;color:' + MAIL_C.deep + ';margin:0 0 16px">' +
      (chances ? 'You joined ' + came + ' of ' + chances + (chances === 1 ? ' activity.' : ' activities.') : 'No activities for you this month.') + '</div>' +
      (chances && chances <= 10 ? line(0, Math.min(chances, 5)) + (chances > 5 ? line(5, chances) : '') : '') +
      '<div style="height:12px;line-height:12px;font-size:0">&nbsp;</div>' + mailColumns_([[hours, 'volunteer hours'], [points, 'points earned' + (note ? '<br>' + note : '')]]) + '</td></tr>');
  }
  function mailDay_(v) {
    const m = String(v || '').match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})/);
    return m ? '<div style="font-size:34px;line-height:1.05;font-weight:bold;color:#FFFFFF">' + m[1] + '</div><div style="font-size:14px;line-height:1.3;font-weight:bold;color:' + MAIL_C.gold + '">' + m[2].slice(0, 3) + '</div>'
      : '<div style="font-size:15px;line-height:1.3;font-weight:bold;color:#FFFFFF">' + v + '</div>';
  }
  const MAIL_POSTER = "font-family:Anton,Impact,'Arial Narrow Bold',sans-serif;text-transform:uppercase;font-weight:normal";
  function mailBlock_(kind, v, inline) {
    const tx = x => inline(String(x || '').replace(/\\n/g, '<br>')), pic = (u, style) => /^https?:/.test(emailImg_(u)) ? '<img src="' + emailImg_(u) + '" alt="" style="' + style + '">' : '';
    if (kind === 'event') return mailTable_('<tr><td width="84" align="center" valign="middle" style="background:' + MAIL_C.deep + ';padding:16px 6px;width:84px">' + mailDay_(v[0]) + '</td><td valign="middle" style="background:' + MAIL_C.mint +
      ';padding:14px 18px"><div style="font-size:18px;line-height:1.3;font-weight:bold;color:' + MAIL_C.deep + '">' + tx(v[1]) + '</div>' + v.slice(2).filter(x => String(x).trim()).map(x => '<div style="font-size:15px;line-height:1.5;color:' + MAIL_C.soft + '">' + tx(x) + '</div>').join('') + '</td></tr>', 'margin:4px 0 18px');
    const img = kind === 'photo' ? pic(v[0], 'display:block;width:100%;height:auto') : kind === 'person' ? pic(v[0], 'display:block;width:76px;height:76px;border-radius:38px;object-fit:cover') : '';   // without a picture the words take the whole width
    if (kind === 'photo') return mailTable_('<tr>' + (img ? '<td width="42%" valign="top" style="width:42%">' + img + '</td>' : '') + '<td valign="top" style="padding:0 0 0 ' + (img ? '18px' : '0') + '"><div style="font-size:18px;line-height:1.3;font-weight:bold;color:' + MAIL_C.deep +
      ';padding-bottom:6px">' + tx(v[1]) + '</div><div style="font-size:15px;line-height:1.6">' + tx(v[2]) + '</div></td></tr>', 'margin:4px 0 20px');
    if (kind === 'person') return mailTable_('<tr>' + (img ? '<td width="92" valign="top" style="width:92px">' + img + '</td>' : '') + '<td valign="middle"><div style="font-size:17px;line-height:1.3;font-weight:bold;color:' + MAIL_C.deep + '">' + tx(v[1]) +
      '</div><div style="font-size:14px;line-height:1.5;color:' + MAIL_C.soft + '">' + tx(v[2]) + '</div>' + (String(v[3] || '').trim() ? '<div style="font-size:15px;line-height:1.6;padding-top:6px">' + tx(v[3]) + '</div>' : '') + '</td></tr>', 'margin:4px 0 20px');
    if (kind === 'strip') { const c = { Gold: [MAIL_C.gold, MAIL_C.deep], Red: ['#B3162B', '#FFFFFF'], Mint: [MAIL_C.mint, MAIL_C.deep] }[v[0]] || [MAIL_C.deep, '#FFFFFF'];
      return mailTable_('<tr><td align="center" style="background:' + c[0] + ';padding:26px 22px;color:' + c[1] + ';font-size:32px;line-height:1.2;' + MAIL_POSTER + '">' + tx(v[1]) + '</td></tr>', 'margin:4px 0 20px'); }
    if (kind === 'quote') return mailTable_('<tr><td style="border-left:5px solid ' + MAIL_C.gold + ';padding:4px 0 4px 18px"><div style="font-size:20px;line-height:1.45;color:' + MAIL_C.deep + '">' + tx(v[0]) + '</div>' +
      (String(v[1] || '').trim() ? '<div style="font-size:14px;line-height:1.5;font-weight:bold;color:' + MAIL_C.soft + ';padding-top:6px">' + tx(v[1]) + '</div>' : '') + '</td></tr>', 'margin:4px 0 20px');
    return '<div style="height:26px;line-height:26px;font-size:0">&nbsp;</div>';
  }
  function mdToHtml_(body, C, later) {
    const out = [];
    let para = [], list = [], cards = [], quote = [], facts = [], steps = [], main = !later, look = '';
    const styled = base => { const s = (look.indexOf('center') >= 0 ? ';text-align:center' : '') + (look.indexOf('big') >= 0 && base === 'p' ? ';font-size:19px;line-height:1.55;color:' + MAIL_C.deep : ''); look = ''; return s; };
    const inline = x => x.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" style="color:' + C.a + ';font-weight:bold">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" style="color:' + C.a + ';word-break:break-all">$2</a>');
    const plain = x => x.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').trim();
    const fPara = () => { if (para.length) out.push('<p style="margin:0 0 16px' + styled('p') + '">' + para.map(inline).join('<br>') + '</p>'); para = []; };
    const fList = () => {
      if (list.length) out.push(mailTable_(list.map(l => '<tr><td width="20" valign="top" style="padding:9px 0 0"><div style="width:8px;height:8px;background:' + MAIL_C.gold +
        ';font-size:0;line-height:0">&nbsp;</div></td><td style="padding:2px 0 4px;font-size:15px;line-height:1.6">' + inline(l) + '</td></tr>').join(''), 'margin:0 0 16px'));
      list = [];
    };
    const fQuote = () => {
      if (quote.length) out.push(mailTable_('<tr><td style="background:' + MAIL_C.mint + ';padding:16px 18px;color:' + MAIL_C.ink + ';font-size:15px;line-height:1.6">' + quote.map(inline).join('<br>') + '</td></tr>', 'margin:0 0 18px'));
      quote = [];
    };
    const fCards = () => {
      const row = cards.length === 3 && cards.every(c => c[0].length <= 14 && c[1].length <= 8) ? 3 : 2;
      for (let i = 0; i < cards.length; i += row) out.push(mailColumns_(cards.slice(i, i + row).map(c => [inline(c[1]), inline(c[0])])));
      cards = [];
    };
    const fFacts = () => {
      if (!facts.length) return;
      if (facts.length <= 3 && facts.every(f => plain(f[1]).length <= 16)) out.push(mailColumns_(facts.map(f => [inline(f[1]), f[0]])));
      else out.push(mailTable_(facts.map((f, i) => '<tr><td width="34%" valign="top" style="padding:11px 12px 11px 0;font-size:14px;line-height:1.5;color:' + MAIL_C.soft + (i ? ';border-top:1px solid ' + MAIL_C.line : '') +
        '">' + f[0] + '</td><td valign="top" style="padding:10px 0;font-size:16px;line-height:1.5;font-weight:bold;color:' + MAIL_C.deep + (i ? ';border-top:1px solid ' + MAIL_C.line : '') + '">' + inline(f[1]) + '</td></tr>').join(''),
        'margin:0 0 20px;border-top:3px solid ' + MAIL_C.gold));
      facts = [];
    };
    const fSteps = () => {
      if (steps.length) out.push(mailTable_(steps.map((x, i) => '<tr><td width="46" valign="top" style="width:46px;padding:0 0 14px"><div style="width:32px;height:32px;border-radius:16px;background:' + MAIL_C.gold + ';color:' + MAIL_C.deep +
        ';font-size:16px;line-height:32px;font-weight:bold;text-align:center">' + (i + 1) + '</div></td><td valign="top" style="padding:3px 0 14px;font-size:16px;line-height:1.6">' + inline(x) + '</td></tr>').join(''), 'margin:0 0 8px'));
      steps = [];
    };
    const all = () => { fPara(); fList(); fQuote(); fCards(); fFacts(); fSteps(); };
    const button = (label, url, how) => { all(); out.push(mailButton_(label, url, main, how)); main = false; };
    const heading = x => { all(); out.push('<h2 style="margin:26px 0 12px;font-size:21px;line-height:1.3;font-weight:bold;color:' + MAIL_C.deep + styled('h') + '">' + x + '</h2>'); };
    String(body || '').replace(/\r/g, '').split('\n').forEach(line => {
      const t = line.trim();
      let m;
      if (!t) { all(); return; }
      if (/^<(table|div|p|img|ul|ol|h\d|hr|center)\b/i.test(t)) { all(); out.push(t); return; }
      if (!/^\d{1,2}[.)]\s/.test(t)) fSteps();
      if ((m = t.match(/^\[\[style ([a-z ]+)\]\]$/))) { all(); look = m[1]; return; }
      if ((m = t.match(/^\[\[(event|photo|person|strip|quote) ([^\]]*)\]\]$/))) { all(); out.push(mailBlock_(m[1], m[2].split('|').map(x => x.trim()), inline)); return; }
      if (t === '[[space]]') { all(); out.push(mailBlock_('space', [], inline)); return; }
      if ((m = t.match(/^\d{1,2}[.)]\s+(.+)$/))) { fPara(); fList(); fQuote(); fCards(); fFacts(); steps.push(m[1]); return; }
      if ((m = t.match(/^##\s+(.+)$/))) { heading(inline(m[1])); return; }
      if (t === '---') { all(); out.push('<div style="border-top:1px solid ' + MAIL_C.line + ';margin:18px 0"></div>'); return; }
      if ((m = t.match(/^>\s?(.*)$/))) { fPara(); fList(); fCards(); fFacts(); quote.push(m[1]); return; }
      if ((m = t.match(/^\[\[button ([^|\]]+)\|([^|\]]+)(?:\|([a-z ]*))?\]\]$/i))) { button(m[1].trim(), m[2].trim(), (m[3] || '').trim()); return; }
      if ((m = t.match(/^\[\[card ([^|\]]+)\|([^\]]*)\]\]$/i))) { fPara(); fList(); fQuote(); fFacts(); cards.push([m[1].trim(), m[2].trim()]); return; }
      if ((m = t.match(/^\[\[image ([^\]]+)\]\]$/i))) {
        all();
        const p = m[1].split('|').map(x => x.trim()), how = p[1] || '', w = how.indexOf('small') >= 0 ? '35%' : how.indexOf('half') >= 0 ? '60%' : '100%';
        const im = '<img src="' + emailImg_(p[0]) + '" alt="" style="display:block;width:' + w + ';height:auto' + (w !== '100%' ? ';margin:0 auto' : '') + '">';
        out.push('<div style="margin:0 0 18px">' + (/^https?:/.test(p[2] || '') ? '<a href="' + p[2] + '" style="text-decoration:none">' + im + '</a>' : im) + '</div>');
        return;
      }
      if ((m = t.match(/^\*\*([^*]{2,70})\*\*$/))) { heading(m[1].replace(/:\s*$/, '')); return; }
      if ((m = t.match(/^(?:- )?\*\*([^*]{2,50}?)\s*:\s*\*\*\s*(\S.*)$/))) {
        const label = m[1], v = m[2].trim();
        let x;
        if ((x = v.match(/^\[([^\]]+)\]\((https?:[^)\s]+)\)$/))) { button(x[1], x[2]); return; }
        if (/^https?:\/\/\S+$/.test(v)) {
          const what = label.replace(/\s*\blink$/i, '').trim();
          button(/^(apply|join|open|register|confirm|sign|watch)\b/i.test(what) ? what : 'Open the ' + what.toLowerCase(), v);
          return;
        }
        if (plain(v).length <= 60 && !/[.!?]$/.test(plain(v))) { fPara(); fList(); fQuote(); fCards(); facts.push([label, v]); return; }
      }
      if (/^- /.test(t)) { fPara(); fQuote(); fCards(); fFacts(); list.push(t.slice(2)); return; }
      fList(); fQuote(); fCards(); fFacts(); para.push(t);
    });
    all();
    return out.join('');
  }
  function wrapEmail_(inner, hero) {
    hero = hero || {};
    const C = heroColours_(hero.colour), logo = logoUrl_();
    const site = String(setting_('Signature website') || '').replace(/^https?:\/\//, '');
    const socials = [['Facebook', setting_('Facebook link')], ['Instagram', setting_('Instagram link')], ['LinkedIn', setting_('LinkedIn link')]]
      .filter(x => /^https?:/.test(String(x[1] || '').trim()))
      .map(x => '<a href="' + escHtml_(x[1]) + '" style="color:' + MAIL_C.gold + ';text-decoration:none;font-weight:bold">' + x[0] + '</a>');
    const title = String(hero.title || '').trim(), isLink = /^https?:\/\//.test(title), showHero = title && title !== '-';
    const tag = String(hero.tag || '').trim(), urgent = hero.colour === 'Red';
    const head = !showHero ? '<tr><td style="padding:22px 32px 0">' + (logo ? '<img src="' + logo + '" alt="The Aura" style="height:40px;width:auto;display:block">'
        : '<span style="font-weight:bold;color:' + MAIL_C.green + ';font-size:18px">The Aura</span>') + '</td></tr>'
      : hero.banner ? '<tr><td bgcolor="' + C.a + '" style="background:' + C.a + ';line-height:1.2"><img src="' + hero.banner + '" width="600" alt="' + (isLink ? 'The Aura' : title.replace(/"/g, '&quot;')) +
        '" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:' + C.fg + ';font-size:30px;font-weight:bold"></td></tr>'
      : '<tr><td align="center" bgcolor="' + C.a + '" style="background:' + C.a + ';background-image:linear-gradient(160deg,' + C.a + ' 0%,' + C.b + ' 100%);padding:0 32px 42px">' +
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#FFFFFF;border-radius:0 0 16px 16px;padding:12px 20px">' +
        (logo ? '<img src="' + logo + '" alt="The Aura" style="height:34px;width:auto;display:block">' : '<span style="font-weight:bold;color:' + MAIL_C.green + ';font-size:18px">The Aura</span>') +
        '</td></tr></table><div style="padding-top:34px;color:' + C.fg + ';font-family:Anton,Impact,\'Arial Narrow Bold\',sans-serif;font-size:46px;line-height:1.12;text-transform:uppercase">' + title + '</div></td></tr>';
    const contact = [site ? '<a href="https://' + escHtml_(site) + '" style="color:#FFFFFF;text-decoration:none">' + escHtml_(site) + '</a>' : '', escHtml_(setting_('Signature phone'))].filter(String).join(' &nbsp;&nbsp; ');
    return '<div style="margin:0;padding:0;background:' + MAIL_C.page + '">' + mailTable_('<tr><td align="center">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#FFFFFF;font-family:' + MAIL_FONT + ';text-align:left">' + head +
      '<tr><td style="padding:28px 32px 34px;color:' + MAIL_C.ink + ';font-size:16px;line-height:1.65">' +
      (tag ? '<div style="margin:0 0 16px;font-weight:bold;line-height:1.3;' + (urgent ? 'font-size:28px;color:#B3162B' : 'font-size:15px;color:' + MAIL_C.green) + '">' + tag + '</div>' : '') + inner +
      '<p style="margin:26px 0 0;font-size:15px;line-height:1.6;color:' + MAIL_C.soft + '">Warm regards,<br><b style="color:' + MAIL_C.ink + '">' + escHtml_(setting_('Signature name')) + '</b><br>' +
      escHtml_(setting_('Signature title')) + '</p></td></tr>' +
      '<tr><td style="background:' + MAIL_C.deep + ';padding:30px 32px 32px;color:' + MAIL_C.foot + ';font-size:13px;line-height:1.8">' +
      '<div style="font-size:20px;line-height:1.3;font-weight:bold;color:#FFFFFF;padding-bottom:14px">Protecting today,<br>sustaining tomorrow!</div>' +
      (socials.length ? '<div style="padding-bottom:8px">' + socials.join(' &nbsp;&nbsp; ') + '</div>' : '') + contact + '<br>' +
      escHtml_(setting_('Mail account')) + '<br>' + escHtml_(setting_('Signature address')) +
      (String(setting_('Email footer note') || '').trim() ? '<div style="padding-top:10px;font-size:12px">' + escHtml_(setting_('Email footer note')) + '</div>' : '') +
      '</td></tr></table></td></tr>') + '</div>';
  }
  function renderDraft_(t, data) {
    const d = {};
    Object.keys(data || {}).forEach(k => { d[k.toLowerCase()] = data[k]; });
    const has = k => { const v = d[String(k).toLowerCase()]; return v !== undefined && v !== null && String(v).trim() !== ''; };
    const missing = [];
    const cond = s => String(s || '').replace(/\[\[if ([^\]]+)\]\]([\s\S]*?)\[\[\/if\]\]/g, (m, k, inner) => has(k.trim()) ? inner : '');
    const fill = (s, html) => s.replace(/\{([A-Za-z][A-Za-z0-9 \-]{0,40})\}/g, (m, k) => {
      if (!has(k)) { if (missing.indexOf(k) < 0) missing.push(k); return m; }
      const v = d[k.toLowerCase()];
      return html && k.toLowerCase() !== 'summary table' ? escHtml_(v) : String(v);
    });
    const mode = TPL_MODES.indexOf(t.mode) >= 0 ? t.mode : 'Normal';
    const subject = fill(cond(t.subject), false);
    const hero = { title: fill(cond(t.hero || ''), true), tag: fill(cond(t.tag || ''), true), colour: t.colour, banner: emailBanner_(t) };
    const body = fill(cond(t.body), true);
    if (mode === 'Full HTML') return { subject: subject, html: body, missing: missing };
    const inner = mode === 'Body HTML' ? body : mdToHtml_(body, heroColours_('Green'));
    return { subject: subject, html: wrapEmail_(inner, hero), missing: missing };
  }
  return { render: renderDraft_, html: body => mdToHtml_(body, heroColours_('Green')), later: body => mdToHtml_(body, heroColours_('Green'), true), colours: heroColours_, banner: emailBanner_, img: emailImg_, logo: logoUrl_, heroOf: k => HERO_DEFAULTS[k] || null };
};
