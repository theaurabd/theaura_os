/* Email editor, part 1: the text of a template <-> blocks, and everything the editor offers (blocks, ready designs, ready parts).
   The text stays in the same simple markup the sheet uses, so every old template opens here and every automatic email keeps working. */
(function () {
  'use strict';
  const FACT = /^(- )?\*\*([^*]{2,50}?)\s*:\s*\*\*\s*(\S.*)$/;
  const plain = x => x.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').trim();
  const linkName = l => { const w = l.replace(/\s*\blink$/i, '').trim(); return /^(apply|join|open|register|confirm|sign|watch)\b/i.test(w) ? w : 'Open the ' + w.toLowerCase(); };

  /** Lines with the condition they stand in: "[[if X]]a\nb[[/if]]" -> a and b only show when X is filled. Conditions inside a sentence stay text. */
  function linesOf(body) {
    const out = [], src = String(body || '').replace(/\r/g, '');
    let i = 0;
    while (i <= src.length) {
      const rest = src.slice(i), m = rest.match(/^[ \t]*\[\[if ([^\]]+)\]\]([\s\S]*?)\[\[\/if\]\](?=[ \t]*(?:\n|$|\[\[if ))/);
      if (m && !/\[\[if /.test(m[2])) {
        m[2].split('\n').forEach(l => out.push({ s: l, c: m[1].trim() }));
        i += m[0].length; i += src.slice(i).match(/^[ \t]*\n?/)[0].length;
        if (i >= src.length) break;
        continue;
      }
      const e = rest.indexOf('\n');
      out.push({ s: e < 0 ? rest : rest.slice(0, e), c: '' });
      if (e < 0) break;
      i += e + 1;
    }
    return out;
  }

  /** Every block: { t: type, c: shown only when this detail is filled, near: no empty line before it, …its own values }. */
  function parse(body) {
    const B = []; let gap = true, cur = null, style = '';
    const add = (b, c) => {
      if (c) b.c = c;
      if (!gap) b.near = 1;
      if (style) { if (b.t === 'text' || b.t === 'head') b.st = style; style = ''; }
      B.push(b); cur = b; gap = false;
    };
    const join = (t, c) => cur && !gap && cur.t === t && (cur.c || '') === (c || '');
    linesOf(body).forEach(L => {
      const t = L.s.trim(), c = L.c; let m;
      if (!t) { gap = true; cur = null; return; }
      if (/^<(table|div|p|img|ul|ol|h\d|hr|center)\b/i.test(t)) return add({ t: 'html', s: t }, c);
      if ((m = t.match(/^\[\[style ([a-z ]+)\]\]$/))) { style = m[1]; cur = null; return; }
      if ((m = t.match(/^\[\[(event|photo|person|strip|quote) ([^\]]*)\]\]$/))) return add({ t: m[1], v: m[2].split('|').map(x => x.trim()) }, c);
      if (t === '[[space]]') return add({ t: 'space' }, c);
      if ((m = t.match(/^\d{1,2}[.)]\s+(.+)$/))) { if (join('steps', c)) cur.s += '\n' + m[1]; else add({ t: 'steps', s: m[1] }, c); return; }
      if ((m = t.match(/^##\s+(.+)$/))) return add({ t: 'head', s: m[1] }, c);
      if (t === '---') return add({ t: 'line' }, c);
      if ((m = t.match(/^>\s?(.*)$/))) { if (join('box', c)) cur.s += '\n' + m[1]; else add({ t: 'box', s: m[1] }, c); return; }
      if ((m = t.match(/^\[\[button ([^|\]]+)\|([^|\]]+)(?:\|([a-z ]*))?\]\]$/i))) return add({ t: 'button', label: m[1].trim(), url: m[2].trim(), st: (m[3] || '').trim() }, c);
      if ((m = t.match(/^\[\[card ([^|\]]+)\|([^\]]*)\]\]$/i))) {
        const r = [m[1].trim(), m[2].trim()];
        if (join('cards', c)) cur.rows.push(r); else add({ t: 'cards', rows: [r] }, c);
        return;
      }
      if ((m = t.match(/^\[\[image ([^\]]+)\]\]$/i))) { const p = m[1].split('|').map(x => x.trim()); return add({ t: 'image', url: p[0], st: p[1] || '', link: p[2] || '' }, c); }
      if ((m = t.match(/^\*\*([^*]{2,70})\*\*$/))) return add({ t: 'head', s: m[1].replace(/:\s*$/, '') }, c);
      if ((m = t.match(FACT))) {
        const v = m[3].trim(); let x;
        if ((x = v.match(/^\[([^\]]+)\]\((\{[^}]+\}|https?:[^)\s]+)\)$/))) return add({ t: 'button', label: x[1], url: x[2], st: '' }, c);
        if (/^https?:\/\/\S+$/.test(v) || /^\{[^}]*(Link|Video)\}$/.test(v)) return add({ t: 'button', label: linkName(m[2]), url: v, st: '' }, c);
        if (plain(v).length <= 60 && !/[.!?]$/.test(plain(v))) {
          const r = [m[2], v, m[1] ? 1 : 0];
          if (join('facts', c)) cur.rows.push(r); else add({ t: 'facts', rows: [r] }, c);
          return;
        }
      }
      if (/^- /.test(t)) { if (join('list', c)) cur.s += '\n' + t.slice(2); else add({ t: 'list', s: t.slice(2) }, c); return; }
      if (join('text', c)) cur.s += '\n' + t; else add({ t: 'text', s: t }, c);
    });
    return B;
  }

  const val = x => String(x || '').replace(/\n/g, '\\n').replace(/\|/g, '/').replace(/\]/g, ')').trim();
  function one(b) {
    const each = p => String(b.s || '').split('\n').map(x => x.trim()).filter(Boolean).map(p).join('\n');
    const st = b.st ? '[[style ' + b.st + ']]\n' : '';
    switch (b.t) {
      case 'text': { const s = String(b.s || '').split('\n').map(x => x.trim()).join('\n').trim(); return s ? st + s : ''; }
      case 'head': return String(b.s || '').trim() ? st + '## ' + String(b.s).replace(/\n/g, ' ').trim() : '';
      case 'list': return each(x => '- ' + x);
      case 'steps': return each((x, i) => (i + 1) + '. ' + x);
      case 'box': return String(b.s || '').trim() ? String(b.s).split('\n').map(x => '> ' + x.trim()).join('\n') : '';
      case 'facts': return b.rows.filter(r => r[0] && r[1]).map(r => (r[2] ? '- ' : '') + '**' + String(r[0]).replace(/[*:]/g, '').trim() + ':** ' + String(r[1]).replace(/\n/g, ' ').trim()).join('\n');
      case 'cards': return b.rows.filter(r => r[0] && r[1]).map(r => '[[card ' + val(r[0]) + '|' + val(r[1]) + ']]').join('\n');
      case 'button': return '[[button ' + (val(b.label) || 'Open') + '|' + (val(b.url) || 'https://') + (b.st ? '|' + b.st : '') + ']]';
      case 'image': return b.url ? '[[image ' + val(b.url) + (b.st || b.link ? '|' + (b.st || 'full') : '') + (b.link ? '|' + val(b.link) : '') + ']]' : '';
      case 'event': case 'photo': case 'person': case 'strip': case 'quote': return '[[' + b.t + ' ' + b.v.map(val).join('|') + ']]';
      case 'line': return '---';
      case 'space': return '[[space]]';
      default: return String(b.s || '');
    }
  }
  function build(B) {
    let out = '', i = 0;
    while (i < B.length) {
      const c = B[i].c || '', near = B[i].near; let part = '';
      do { const x = one(B[i]); if (x) part += (part ? (B[i].near ? '\n' : '\n\n') : '') + x; i++; } while (c && i < B.length && (B[i].c || '') === c);
      if (part) out += (out ? (near ? '\n' : '\n\n') : '') + (c ? '[[if ' + c + ']]' + part + '[[/if]]' : part);
    }
    return out;
  }

  /* ---------------------------------------------------------------- names people understand */
  const GM = 'General member', CA = 'Campus ambassador', CM = 'Core member', EM = 'Executive member', MP = 'Member page', MC = 'Member care';
  const NAMES = {
    gm_ack: [GM, 'Application received'], gm_agreement: [GM, 'Shortlisted: sign the agreement'], gm_reminder: [GM, 'Agreement reminder'], gm_payment_problem: [GM, 'Payment problem'], gm_welcome: [GM, 'Welcome to The Aura'],
    ca_announcement: [CA, 'Recruitment is open'], ca_ack: [CA, 'Application received'], ca_screening_rejected: [CA, 'Not eligible'], ca_interview: [CA, 'Interview invitation'], ca_selected: [CA, 'Selected'], ca_waitlist: [CA, 'Waitlist'],
    ca_not_selected: [CA, 'Not selected'], ca_agreement_reminder: [CA, 'Confirm your position: reminder'], ca_payment_problem: [CA, 'Payment problem'], ca_welcome: [CA, 'Welcome'], ca_orientation: [CA, 'Orientation details'], ca_gm_invite: [CA, 'Invite to General Member'],
    cm_selected: [CM, 'Selected'], cm_not_selected: [CM, 'Not selected'], cm_payment_problem: [CM, 'Payment problem'], cm_confirmed: [CM, 'Position confirmed'], cm_renewal_notice: [CM, 'Term ending soon'], cm_renewed: [CM, 'Membership renewed'],
    em_interview: [EM, 'Interview invitation'], em_selected: [EM, 'Selected'], em_waitlist: [EM, 'Waitlist'], em_not_selected: [EM, 'Not selected'], em_welcome: [EM, 'Welcome'],
    link_launch: [MP, 'Your member page'], link_renewed: [MP, 'Link renewed'], link_reset: [MP, 'New link'], link_resend: [MP, 'Link sent again'], monthly_summary: [MP, 'Monthly summary'],
    contribution_approved: [MC, 'Contribution approved'], contribution_rejected: [MC, 'Contribution not approved'], recognition_approved: [MC, 'Award'], profile_update_approved: [MC, 'Profile updated'],
    profile_update_rejected: [MC, 'Profile update not approved'], birthday: [MC, 'Birthday'], we_miss_you: [MC, 'We miss you'], blood_request: [MC, 'Blood request to donors'], gate_approved: [MC, 'Meet Gate: approved to join']
  };
  const title = t => (NAMES[t.key] || [])[1] || t.name || String(t.key || '').replace(/_/g, ' ').replace(/^./, x => x.toUpperCase());
  const groupOf = t => (NAMES[t.key] || [])[0] || t.group || (t.system ? 'Other automatic emails' : 'Your emails');

  const BANNERS = ['event', 'meeting', 'notice', 'newsletter', 'training', 'volunteers', 'deadline', 'reminder', 'thanks', 'certificate', 'recognition', 'feedback', 'eid', 'new-year', 'birthday', 'blood-drive', 'blood', 'welcome', 'interview', 'orientation',
    'selected', 'shortlisted', 'waitlist', 'thank-you', 'result', 'received', 'update', 'now-open', 'confirm', 'confirmed', 'payment', 'welcome-ca', 'join-gm', 'core-member', 'welcome-em', 'term-ending', 'renewed', 'month', 'member-page', 'new-link',
    'contribution-approved', 'contribution-update', 'profile-updated', 'profile-update', 'miss-you'];

  /* ---------------------------------------------------------------- ready designs */
  const text = (...l) => l.join('\n\n');
  const READY = [
    { name: 'Event invitation', b: 'event', subject: 'You’re invited: [event name] | The Aura', tag: 'Open to every member',
      body: text('Dear {First Name},', 'We are hosting **[event name]** and we would love to have you with us.', '[[event 28 June|Event name|3:00 PM to 6:00 PM|Venue, Chattogram]]', '## Why you should come', '- What people will learn or do\n- Who will be there\n- What you take home', '[[button Confirm my seat|https://]]', 'See you there!') },
    { name: 'General meeting', b: 'meeting', subject: 'General meeting on [date] | The Aura', tag: 'For all members',
      body: text('Dear {First Name},', 'Please join our next general meeting.', '[[event 5 July|General meeting|5:00 PM sharp|Venue or Google Meet]]', '## Agenda', '1. What we did last month\n2. Plans for the next event\n3. Open floor: your ideas', '[[button I will join|https://]]', '> Cannot come? Please tell your wing lead before the meeting.') },
    { name: 'Important notice', b: 'notice', subject: 'Notice: [topic] | The Aura', tag: 'Notice',
      body: text('Dear {First Name},', '[[style big]]\nWrite the main point in one or two lines here.', '**Starts from:** 1 July 2026\n**For:** All active members\n**Contact:** HR Wing', 'Add the details members need to know.', 'Thank you for your cooperation.') },
    { name: 'Monthly newsletter', b: 'newsletter', subject: 'What we did this month | The Aura', tag: 'Newsletter',
      body: text('Dear {First Name},', '[[style big]]\nA short, warm opening about the month.', '[[card Events|3]]\n[[card Volunteers|120]]\n[[card Hours|480]]', '## Main story', '[[photo |Title of the story|Two or three lines about what happened and why it matters.]]', '[[photo |Second story|Two or three lines about it.]]',
        '[[quote “A nice line from a member.”|Member name, wing]]', '## Coming next', '[[event 12 July|Next event|3:00 PM|Chattogram]]', '[[button See our page|https://]]') },
    { name: 'Volunteers needed', b: 'volunteers', subject: 'Volunteers needed for [event name] | The Aura', tag: 'Volunteer call',
      body: text('Dear {First Name},', 'We need **[number of] volunteers** for [event name].', '**Date:** 20 July 2026\n**Reporting time:** 9:00 AM\n**Place:** Venue, Chattogram\n**Points:** 10', '## What you will do', '- First duty\n- Second duty', '[[button I want to volunteer|https://]]', '> Seats are limited. We confirm by email.') },
    { name: 'Training session', b: 'training', subject: 'Training: [topic] | The Aura', tag: 'Training',
      body: text('Dear {First Name},', 'Learn **[topic]** with us in one practical session.', '[[event 18 July|Topic of the session|4:00 PM to 6:00 PM|Online, Google Meet]]', '## Your trainer', '[[person |Trainer name|Role, organisation|One line about the trainer.]]', '## You will learn', '1. First skill\n2. Second skill\n3. Third skill', '[[button Register now|https://]]') },
    { name: 'Deadline reminder', b: 'deadline', subject: 'Last date: [topic] | The Aura', tag: 'Reminder',
      body: text('Dear {First Name},', 'This is a friendly reminder about **[topic]**.', '[[strip Gold|Closes on 30 June]]', 'It takes only two minutes.', '[[button Complete it now|https://]]', 'Already done? Please ignore this email. Thank you!') },
    { name: 'Thank you after an event', b: 'thanks', subject: 'Thank you for joining [event name] | The Aura', tag: 'Thank you',
      body: text('Dear {First Name},', 'Thank you for being part of **[event name]**. You made the day work.', '[[card Volunteers|45]]\n[[card People reached|300]]', '[[photo |A moment from the day|Choose a photo and write a line about it.]]', '[[quote “A line from a guest or participant.”|Guest name]]', '[[button See all photos|https://]]') },
    { name: 'Certificate is ready', b: 'certificate', subject: 'Your certificate is ready | The Aura', tag: 'Certificate',
      body: text('Dear {First Name},', 'Your certificate for **[programme name]** is ready.', '## How to get it', '1. Open your member page with the button below\n2. Find your certificate there\n3. Save it or share it', '[[button Open my member page|{Link}]]', 'Congratulations, and thank you for your work.') },
    { name: 'Feedback request', b: 'feedback', subject: 'Two minutes for your opinion? | The Aura', tag: 'Feedback',
      body: text('Dear {First Name},', 'Tell us how **[event name]** went for you. Your answer helps us plan the next one better.', '[[button Give my feedback|https://]]', '> It takes about two minutes and you can skip any question.') },
    { name: 'Blood donation drive', b: 'blood-drive', subject: 'Blood donation drive on [date] | The Aura', tag: 'Save a life',
      body: text('Dear {First Name},', 'One bag of blood can save a life. Join our blood donation drive.', '[[event 14 June|Blood donation drive|10:00 AM to 4:00 PM|Venue, Chattogram]]', '## Before you come', '- Sleep well and eat a proper meal\n- Drink plenty of water\n- Bring your ID card', '[[button I will donate|https://|red]]') },
    { name: 'Eid greeting', b: 'eid', subject: 'Eid Mubarak, {First Name}! | The Aura', tag: '',
      body: text('[[style center big]]\nDear {First Name}, may this Eid bring joy and peace to you and your family.', '[[quote Thank you for the kindness you share with people all year.|The Aura family]]', '[[style center]]\nEid Mubarak from all of us!') },
    { name: 'Blank email', b: '', subject: '', tag: '', body: text('Dear {First Name},', 'Write your message here.') }
  ];

  /* ---------------------------------------------------------------- ready parts and single blocks */
  const PARTS = [
    ['Event details', 'Date, place and a button', '[[event 28 June|Event name|3:00 PM to 6:00 PM|Venue, Chattogram]]\n\n[[button Confirm my seat|https://]]'],
    ['What to do next', 'Heading with three steps', '## What to do next\n\n1. First step\n2. Second step\n3. Third step'],
    ['Deadline', 'Strip, text and a button', '[[strip Gold|Closes on 30 June]]\n\nPlease complete it before the last date.\n\n[[button Complete it now|https://]]'],
    ['In numbers', 'Three big numbers', '## In numbers\n\n[[card Events|3]]\n[[card Volunteers|120]]\n[[card Hours|480]]'],
    ['Story with a photo', 'Photo, title and text', '[[photo |Title of the story|Two or three lines about what happened.]]'],
    ['Meet someone', 'Photo, name and role', '## Meet our guest\n\n[[person |Full name|Role, organisation|One line about this person.]]'],
    ['Questions', 'Who to ask', '## Questions?\n\n**Ask:** HR Wing\n**Phone:** 01XXXXXXXXX'],
    ['Member page', 'Opens each member’s own page', 'Your points and attendance are on your member page.\n\n[[button Open my member page|{Link}]]'],
    ['Warm ending', 'Line and closing words', '---\n\nThank you for being part of The Aura. If you have any question, just reply to this email.']
  ];
  const BLOCKS = [
    ['text', 'Text', '<path d="M4 6h16M4 11h16M4 16h10"/>', { s: 'Write your text here.' }],
    ['head', 'Heading', '<path d="M6 5v14M18 5v14M6 12h12"/>', { s: 'New heading' }],
    ['button', 'Button', '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M9 12h6"/>', { label: 'Open the page', url: '', st: '' }],
    ['image', 'Picture', '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 9"/>', { url: '', st: '', link: '' }],
    ['event', 'Event date', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', { v: ['28 June', 'Event name', '3:00 PM', 'Venue, Chattogram'] }],
    ['facts', 'Details', '<path d="M4 6h5M12 6h8M4 12h5M12 12h8M4 18h5M12 18h8"/>', { rows: [['Date', '28 June 2026', 0], ['Place', 'Chattogram', 0]] }],
    ['list', 'Bullet list', '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>', { s: 'First point\nSecond point' }],
    ['steps', 'Steps', '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 14h3l-3 4h3"/>', { s: 'First step\nSecond step' }],
    ['box', 'Highlight box', '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M7 10h10M7 14h6"/>', { s: 'Something members must not miss.' }],
    ['cards', 'Big numbers', '<path d="M5 19V9M12 19V5M19 19v-7"/>', { rows: [['Volunteers', '120'], ['Hours', '480']] }],
    ['photo', 'Photo and text', '<rect x="3" y="6" width="8" height="12" rx="1"/><path d="M14 8h7M14 12h7M14 16h4"/>', { v: ['', 'Title', 'A few lines about this.'] }],
    ['person', 'Person', '<circle cx="7" cy="9" r="3"/><path d="M2 18a5 5 0 0 1 10 0M15 9h7M15 13h5"/>', { v: ['', 'Full name', 'Role', ''] }],
    ['strip', 'Colour strip', '<rect x="2" y="8" width="20" height="8"/>', { v: ['Green', 'Big words here'] }],
    ['quote', 'Quote', '<path d="M5 5v14M9 8h11M9 12h11M9 16h6"/>', { v: ['“A line worth remembering.”', 'Name'] }],
    ['line', 'Line', '<path d="M3 12h18"/>', {}],
    ['space', 'Space', '<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>', {}]
  ];
  const BNAME = { html: 'Special code' }; BLOCKS.forEach(b => { BNAME[b[0]] = b[1]; });

  window.AuraMail = { parse, build, one, title, groupOf, BANNERS, READY, PARTS, BLOCKS, BNAME };
})();
