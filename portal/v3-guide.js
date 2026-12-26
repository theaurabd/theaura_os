/* Aura portal, version 3: a guide of one page for every role (1.11). It is made from the rights of the role, so it never speaks of a page the person cannot open.
   **Words between stars** are names of buttons. tests/v3-guide.js looks if each of them really exists in the portal. */
(function () {
  'use strict';
  const A = window.AuraApp; if (!A) return;
  const { S, html, put, $, ic, errorBox, PAGES, api, can } = A;
  /* page: [how often, what to do, needed right for this sentence, more sentences with rights ...]   D day, W week, M month, N when needed */
  const G = {
    dashboard: ['D', 'Open it first. It shows the week, and what is new for you.'],
    inbox: ['D', 'Everything that waits for your yes or no. Read the checks beside a line before you decide.'],
    look: ['N', 'Your colours, text size, menu and dashboard. **For me** changes only what you see. Press **Save** to keep it, **Back to normal** to undo everything.'],
    choices: ['N', 'At what hour the automatic work runs, what may be answered or approved alone, and the words Aura uses. Change it and press **Save**. **Back to normal** brings the first values.'],
    brief: ['D', 'What needs a decision, what waits and what is late. Press **Send it to me every morning** to get it as an email.'],
    ask: ['N', 'Write a question in English, Banglish or Bangla and press **Ask**. The answer names its source.'],
    library: ['N', 'The rules that hold today. Read a new one and press **I have read it**.'],
    ahead: ['M', 'How many people will probably come, and how long the money lasts. Use it when you plan.'],
    control: ['N', 'Every automatic email and job has a switch here. Look here first when an email did not go out.'],
    workers: ['W', 'Compare what an AI worker suggested with what people did. Switch it on only after its test time.'],
    'ai-desk': ['M', 'See what the AI cost. **Change the budget** sets the limit of a month.'],
    term: ['N', 'Only when a term ends. Plan who leaves and who comes; the roles change on the day.'],
    elections: ['N', '**Announce an election** starts one. The result opens only when two people open it together.', 'council.elect', 'Check who can stand: **Can stand** or **Cannot**.', 'council.check'],
    watch: ['W', 'A red line means a job stopped or a file is open to strangers. Start with the red ones.'],
    setup: ['N', 'After the release: start with the first line that says To do. A click on its name opens the right page.'],
    drive: ['N', 'Find a file by its name. **Upload** puts a new one into the folder that is open.', '', 'Once a month look at the people who left and still open files, and press **Close all**.', 'drive.manage'],
    maker: ['N', 'Write in one line what you need and press **Make it**. It lies in the right folder at once. For a letter you can also write **Your own text**.'],
    social: ['D', 'Open the Planner. **Create post** starts one for The Aura or for Raising Voices; somebody else gives the OK.', 'social.edit', 'Open the Inbox. Answer the red messages yourself, they are never answered by a machine.', 'social.reply'],
    tasks: ['D', 'Your own tasks. **Submit work** when it is done, **I\'m blocked** when you cannot go on.'],
    'tasks-team': ['D', 'Look at submitted work: **Approve** or **Send back**. **New task** gives work to somebody.'],
    'tasks-org': ['W', 'Look for overdue tasks and for wings where nothing moves.'],
    'tasks-structure': ['N', 'Who holds which position. **New temporary team** for work that ends one day.'],
    'tasks-system': ['N', 'The health check and the links of members. Never pass a personal link on to somebody else.'],
    projects: ['W', 'Open your project and look at Steps. Late steps are red.', '', '**Send a bill** stands under Money, with a photo of the receipt.', 'projects.lead', '**New project** starts from a template. When a programme goes its own way, the Owner presses **Take a copy** on its home.', 'projects.manage'],
    systems: ['N', 'Small registers that somebody of The Aura built. **Add a line** writes into one.'],
    meetings: ['W', 'Your meetings and the tasks from them.', '', '**New meeting** plans one. Write the minutes, then **Send to the chair**.', 'meetings.keep'],
    reports: ['M', 'The morning after an event a draft is ready. Read it, correct it, then send it.', 'projects.lead'],
    partners: ['W', 'Who waits for an answer or for a report.', '', 'Write down every talk with **Write it down**.', 'partners.keep'],
    store: ['N', 'Look where a thing is.', '', '**Give out** when somebody takes it, **It is back** when it returns.', 'store.keep'],
    forms: ['N', 'Read the answers.', '', 'Start from a ready form, from an empty page, or let the AI write it. Add parts with **Part** and choose under an answer where it leads. Look at it with **Preview**, then **Share**. In Telegram write /form and what you need. **Close** it when the date is over.', 'forms.create'],
    members: ['N', 'Search a member by name, phone or Member ID.', '', '**Add member** only after the search found nobody.', 'members.create'],
    leaderboard: ['M', 'Who came most often. The numbers come from the attendance log, nobody types them.'],
    alerts: ['W', 'Who did not come for a long time. Call before you write.'],
    care: ['W', 'Who stayed away. After a call press **I talked to them**.'],
    wings: ['M', 'Members by wing, cohort and stage.'],
    alumni: ['N', 'Who finished well and likes to help. **Ask for help** writes to them.', 'alumni.ask'],
    consent: ['M', 'How many members answered. For somebody under 18 a parent signs the paper.'],
    requests: ['D', 'What members asked on My Aura. Answer each one, also when it is not possible.'],
    'people-bank': ['N', 'Applicants, volunteers and guests. An email goes only to those who said yes.'],
    training: ['N', '**New training** leads you through seven steps, from the question to the report.', 'training.manage'],
    cases: ['D', 'Only the people of a case see it. Never speak or write about a case outside this page.'],
    interviews: ['N', '**New round** starts one. People choose their time themselves; you give marks during the talk.', 'interviews.manage'],
    cohort: ['W', 'Which phase each team is in, and which milestones are open.'],
    'cohort-team': ['W', 'Open a team, look at its activities and its cash flow.', '', 'Verify only what you have seen a proof for.', 'cohort.verify'],
    'cohort-desk': ['D', 'The desk tasks, the central fund and the logistics.'],
    'cohort-phase': ['N', 'Set the dates of a new phase. Every team gets its sheets.'],
    'ca-score': ['M', 'Every CA, counted from forms, points and attendance. It is a judgement about people: keep it to yourself.'],
    activities: ['N', 'Every event and meeting.', '', '**New activity** before the day, not after it.', 'activities.create'],
    attendance: ['N', 'Tick who came on the same day, then save.', 'attendance.mark'],
    leave: ['D', 'Who is away. Say yes or no within two days.', 'attendance.edit'],
    'attendance-log': ['N', 'Look here when a member says that a day is missing.'],
    checkins: ['N', '**Show QR** at the door. Everybody checks in with the own phone.', 'attendance.checkin'],
    'one-checkin': ['N', 'One page for every way to check in: **QR and link**, or the Meet Gate.'],
    gate: ['N', 'Online meetings that only members may enter. **New online meeting** makes one.', 'gate.meetings', 'During the meeting look who waits: **Let in** or **Keep out**.', 'gate.approve'],
    'gate-find': ['N', 'Find out who somebody in the Google Meet is.'],
    'gate-lists': ['N', 'Other emails of members, and people who may not come in.'],
    recognition: ['M', 'Awards and thanks.', '', '**New recognition** suggests one; somebody else approves it.', 'recognition.create'],
    certificates: ['N', 'Check a certificate by its ID.', '', '**Issue certificates** makes them for everybody who earned one.', 'certificates.issue'],
    'cert-print': ['N', 'Choose a design, then PDF or **Email**. Each one has a QR that proves it is real.'],
    contributions: ['W', 'Work that members did outside of events.', '', 'Look at the pending ones.', 'contributions.approve'],
    gm: ['D', 'New applications. The card above the list says whose fee came in the bKash statement. You still verify it yourself.'],
    ca: ['N', 'From the first form to the seat. The emails go out from this page, one step after the other.'],
    promotions: ['N', 'Who becomes CM or EM.'],
    updates: ['W', 'Members changed their data. Look at old and new, then say yes or no.', 'updates.approve'],
    blood: ['N', 'Somebody needs blood: choose the group and the place, and call the first in the list. Then **Log this request**.'],
    'blood-desk': ['D', 'Every request for blood and its next step. Press the green button, or let it run by itself.', '', 'Write down a request that came by phone with **New request**.', 'blood.send'],
    'blood-requests': ['D', 'Open requests. Close them when blood was found.'],
    donations: ['N', 'Write down every donation, so nobody is called too early.'],
    impact: ['M', 'Numbers for sponsors. **Print / save as PDF** gives you the page.'],
    'public-impact': ['N', 'Which numbers everybody may see. Tick only what the Board decided, then **Open the page**.', 'reports.publish'],
    donors: ['N', 'People who are no members and give blood.', '', 'After a donation press **Gave blood**, so nobody calls too early.', 'blood.edit'],
    whatsapp: ['N', 'Reminders by WhatsApp, only to members who said yes. Look at the money of the month first.'],
    autopilot: ['N', 'Read **Waits for you** first: change the text and press **Send**. Everything under **Done** was answered by the AI.', '', 'Press **Change** under **What the AI may know** and write what is true, then **Try it**.', 'settings.edit'],
    telegram: ['N', 'Press **Connect my Telegram** once. Then you can ask, write posts and give tasks there, and your notes come too.', '', 'Press **Add a group** and choose its work: a team like HR or Finance, or an own one in your words. **Change** opens it again.', 'settings.edit'],
    'ai-show': ['N', 'Choose a helper and see what it gets, what it answers and who decides.', '', 'Write your own case and press **Let it work**. Nothing is saved or sent.', 'workers.manage'],
    health: ['M', 'Records where something is missing.'],
    checker: ['W', 'What looks odd, and what would fit. Look at each line, then **Fill in**.', 'health.repair'],
    repair: ['W', 'Double rows. Tick and save; **Undo** takes a repair back.', 'health.repair'],
    templates: ['N', 'Every email Aura sends, and a hundred ready ones for meetings, events, partners and more. Change every word, picture and colour. **Ideas from your sent emails** shows what you write often: keep it or say no.'],
    'send-email': ['N', 'One template to a group. Fill in the blanks, press **Preview**, then **Send** or **Later**. Try it with your own address first.', 'emails.send'],
    outbox: ['D', 'Failed emails are red here.'],
    'mail-accounts': ['W', 'How many emails each account may still send today.'],
    mailroom: ['D', 'Every inbox in one place. Answer from the account the email came to.'],
    fin: ['D', 'Where the money is and what waits for you.', '', '**Send a bill** when you paid for The Aura.', 'finance.submit'],
    fees: ['W', 'Who paid and who is due.'],
    'fin-projects': ['W', 'Budget and spending of each project.'],
    'fin-requests': ['D', 'Bills on their way.', '', '**Make entry** puts one into the ledger, **Send back** returns it with a reason.', 'finance.entry'],
    'fin-ledger': ['D', 'Every entry with its signatures.', '', 'Look at the proof, then sign. A wrong entry is voided, never deleted.', 'finance.approve|finance.verify'],
    'fin-donations': ['N', 'Donations and their receipts.', '', '**New donation** gives the donor a receipt.', 'finance.entry'],
    'fin-accounts': ['M', 'Count the cash and press **Check balance** on the first days of a month.', 'finance.entry'],
    'fin-reports': ['M', '**Last month** and then **PDF** gives the statement for the Board.'],
    'fin-settings': ['N', 'Who signs, and from which amount three people sign.'],
    money: ['M', '**Bring in a statement** of bKash once a month and work through the lists.', 'money.match', '**Add photo** for expenses without a receipt.', 'money.match'],
    'year-audit': ['N', 'Two people outside Finance check a term. If they ask you, press **Answer**.'],
    sheets: ['N', 'Other sheets of The Aura. You see only what your role may see.'],
    rules: ['W', 'What Aura does by itself. **Try it** shows what a rule would do, before you switch it on.', 'rules.manage'],
    settings: ['N', 'Dates, amounts and lists. A change works at once for everybody.'],
    access: ['N', '**Add a person** gives somebody a role. Take it back on the day they leave the post.'],
    handover: ['N', 'Somebody leaves a post: **Start a handover**, so nothing is forgotten.'],
    audit: ['N', 'Who changed what, and when.'],
    system: ['W', 'The jobs, the backups and the connections. The last backup should be from this week.']
  };
  const WHEN = [['D', 'Every day'], ['W', 'Every week'], ['M', 'Every month'], ['N', 'When you need it']];
  /* sentences that hold for a role, by its rights */
  const RULES = [
    ['', 'What you do not see, your role may not open. Ask the Owner, do not borrow an account.'],
    ['', 'Every change is written down with your name. A mistake is no problem: say it early.'],
    ['', 'Somebody tells you about harassment: do not collect details, and do not write about it in a chat. Show them "Something is wrong" on My Aura.'],
    ['members.view', 'Phones, emails and addresses of members stay in the portal. No screenshot in a group.'],
    ['finance.submit', 'No receipt, no bill. Take the photo in the shop.'],
    ['finance.approve|finance.verify', 'Nobody signs an own expense. From the limit in the Finance settings on, three people sign.'],
    ['finance.entry', 'Never delete a line in the Finance sheet by hand. Void it in the ledger with a reason.'],
    ['emails.send', 'An email to many people cannot be called back. Read it once aloud before you send it.'],
    ['attendance.mark', 'Mark only people you saw. Fees, certificates and awards are counted from it.'],
    ['access.manage', 'Keep two Owners at any time. Give as few rights as the work needs.']
  ];
  /* the page of a member. The names between stars stand in member-page/index.html */
  const MEMBER = [['Every week', [['Today', 'What is next for you: the next event, open tasks, and one question at a time.'], ['Tasks', 'Your tasks from Aura Tasks. Say early when you cannot do one.'], ['Events', 'Say if you come. At the door you check in with the code or the QR.']]],
    ['When you need it', [['Team', 'The people you work with.'], ['Me', 'Your data, your days, your certificates. **Ask for a change** when something is wrong in it.'], ['Leave', 'You cannot come for some time: **I need leave**.'], ['Blood', 'After a donation press **I donated blood**, then nobody calls you too early.'], ['Help', '**Ask HR** for a question. **Something is wrong** is private: only few people read it.']]]];
  A.addNav('Overview', [['guide', 'Your guide', 'list', 'dashboard', 'One page: what you do every day, every week, and when you need it', () => true]]);
  const rich = t => String(t).split('**').map((x, i) => i % 2 ? html`<b>${x}</b>` : x);

  PAGES.guide = async m => {
    const me = S.boot.me, boss = can('access', 'manage'); let roles = [], pick = S.guideRole || '';
    if (boss) { if (!m.firstChild) put(m, html`<div class="card"><div class="skel" style="height:320px"></div></div>`); try { roles = (await api('accList')).roles.filter(r => r.name !== 'Owner'); } catch (e) { put(m, errorBox(e)); return; } }
    if (!document.body.contains(m)) return;
    const draw = () => {
      const role = roles.find(r => r.name === pick), P = role ? role.perms || {} : me.perms || {}, all = !role && me.owner, has = q => !q || all || q.split('|').some(x => { const i = x.indexOf('.'); return (P[x.slice(0, i)] || []).indexOf(x.slice(i + 1)) >= 0; });
      const open = x => { const act = x[5]; if (x[0] === 'guide') return false; if (!role) return A.mayOpen(x[0]); if (!has(x[3] + '.' + (x[3] === 'access' ? 'manage' : 'view'))) return false; return typeof act === 'function' ? Object.keys(P).some(k => P[k].some(a => ['approve', 'verify', 'board'].indexOf(a) >= 0)) : !act || has(x[3] + '.' + act); };
      const say = g => { const out = []; for (let i = 1; i < g.length; i += 2) if (has(g[i + 1])) out.push(g[i]); return out.join(' '); };
      const L = []; A.menu().forEach(g => g[1].forEach(x => { if (!open(x)) return; const e = G[x[0]], t = e ? say(e) : x[4]; if (t) L.push({ id: x[0], name: x[1], when: e ? e[0] : 'N', text: t, icon: x[2] }); }));
      const member = pick === '(member)', block = (title, rows) => rows.length ? html`<section class="gd-b" id="gd-${title.replace(/\W/g, '')}"><h3>${title}<em>${rows.length}</em></h3><dl>${rows}</dl></section>` : '', line = x => html`<div class="card"><i>${ic(x.icon || 'user')}</i><dt>${x.id && !role ? html`<a href="#/${x.id}">${x.name}</a>` : x.name}</dt><dd>${rich(x.text)}</dd></div>`, parts = member ? MEMBER.map(b => [b[0], b[1].length]) : WHEN.map(w => [w[1], L.filter(x => x.when === w[0]).length]).filter(w => w[1]);
      const title = member ? 'Member, on My Aura' : role ? role.name : me.owner ? 'Owner' : me.role;
      put(m, html`<div class="stack ov gd"><header class="ov-hi br-h"><div><h2 class="gd-t">${title}</h2><p>${member ? 'Every member has an own page. The personal link comes by email.' : role && role.description ? role.description : 'What your role does in the portal. Print it once and keep it beside you.'}</p></div><div class="row gd-top">${boss ? html`<select class="input" id="gd-r" aria-label="Guide for"><option value="">My own guide</option>${roles.map(r => html`<option value="${r.name}">${r.name}</option>`)}<option value="(member)">Member, on My Aura</option></select>` : ''}<button class="btn" data-print>${ic('print')}Print</button></div></header>
        <div class="ov-j">${parts.map(p => html`<button type="button" class="chip" data-to="${p[0].replace(/\W/g, '')}">${p[0]} <b>${p[1]}</b></button>`)}</div>
        ${member ? MEMBER.map(b => block(b[0], b[1].map(x => line({ name: x[0], text: x[1] })))) : WHEN.map(w => block(w[1], L.filter(x => x.when === w[0]).map(line)))}
        <section class="card gd-b gd-k"><h3>Good to know</h3><ul>${(member ? ['Your link is like a key. Do not send it to anybody.', 'You lost the link: open the page and press "Send me my link".', 'What you write under "Something is wrong" is not seen by your team.'] : RULES.filter(r => has(r[0])).map(r => r[1])).map(t => html`<li>${t}</li>`)}</ul></section></div>`);
      const s = $('#gd-r'); if (s) { s.value = pick; s.onchange = () => { pick = S.guideRole = s.value; draw(); }; } m.querySelector('[data-print]').onclick = () => window.print(); m.querySelectorAll('[data-to]').forEach(b => { b.onclick = () => $('#gd-' + b.dataset.to).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
    };
    draw();
  };
  A.guideText = { pages: G, member: MEMBER };
})();
