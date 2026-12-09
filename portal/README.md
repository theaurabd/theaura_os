# The Aura Portal v2 — Setup Guide

Ek jaygay puro Aura: **Aura OS (HR)**, **Aura Tasks**, **Finance**, **CA Cohort 6**, ar je kono **Google Sheet**. Google Sheet gulai database thakbe. Portal shudhu shundor, secure jayga jekhane kaj hoy. Proti jon shudhu tototuku dekhe ar kore jototuku tar role ar Limits dey.

```
Browser (GitHub Pages, Sign in with Google)
   │  HTTPS + session
   ▼
Aura OS Apps Script (Portal.gs + PortalFinance.gs + PortalTasks.gs + PortalCohort.gs)
   ├── The_Aura_Operating_System sheet  (HR, members, attendance …)
   ├── The Aura's Finance System sheet  (shorashori read/write, same rules)
   ├── CA Cohort 6 Drive folder          (tracker, team ar facilitator sheet)
   ├── Connected sheets                  (je kono sheet)
   └── Aura Tasks web app  ──(signed key, server to server)──  Aura Tasks Hub
```

## Files

| File | Kothay jabe |
|---|---|
| `apps-script/Portal.gs` (notun version), `PortalFinance.gs`, `PortalTasks.gs`, `PortalCohort.gs` | **Aura OS** sheet er Apps Script |
| `aura-tasks/PortalBridge.gs` (notun), `aura-tasks/WebApp.gs` (purono ta replace) | **Aura Tasks Hub** er Apps Script |
| `portal/` er shob file (index.html, app.js, app.css, finance.js, tasks.js, cohort.js, logo-wide.png, logo-mark.png, favicon.png, apple-touch-icon.png) | GitHub repo `theaurabd/theaura_os` er `portal/` folder |
| `setup/config.js` | Shudhu prothombar: value boshiye `portal/` e. Age thakle touch korben na. |
| `demo/index.html` | Shudhu dekhar jonno. Upload lagbe na. |

Aura_OS.gs, Certificates.gs ar Finance sheet er nijer code e **kono change nai**. Aura Tasks e shudhu WebApp.gs e ekta line beshi (`apiPortal`).

> Prothombar setup korle (v1 kora na thakle) niche **"Prothombar"** ongsho age korun.

---

## Step 1 — Aura OS Apps Script update (officialtheaurabd@gmail.com)

1. Aura OS sheet > **Extensions > Apps Script**.
2. `Portal` file khule shob muche notun **Portal.gs** paste korun. Upore `GOOGLE_CLIENT_ID` abar boshan (age jeta chilo).
3. Bame **+ > Script** diye 3 ta notun file banan: `PortalFinance`, `PortalTasks`, `PortalCohort`. Proti tay matching code paste > **Save**.
4. Function list theke **portalSetup** > **Run**. Notun permission chaile **Allow** (Drive, onno sheet open, bairer request).
   Eta notun tab banabe (`31 Portal Files`, `32 Portal Sheets`), notun role gula add korbe (Finance Team, Finance Signer, Project Lead, Desk B, Facilitator), ar purono role gula ke notun module dibe.
5. **Deploy > Manage deployments** > ✏️ > Version: **New version** > **Deploy**. (Notun deployment na. URL same thakbe.)

## Step 2 — Finance sheet share

Finance sheet jodi officialtheaurabd@gmail.com er na hoy: Finance sheet > **Share** > `officialtheaurabd@gmail.com` > **Editor**.
Portal prothombar Finance kholar shomoy nije `Project Budgets` ar `Requests` tab ar Projects e `Lead, Start Date, End Date, Notes` column add korbe.

## Step 3 — Aura Tasks connect (theauracommon@gmail.com)

1. Aura Tasks Hub > **Extensions > Apps Script**.
2. **+ > Script** > nam `PortalBridge` > code paste > Save.
3. `WebApp` file er shob muche notun **WebApp.gs** paste > Save.
4. Function list theke **showPortalKey** > **Run** > niche **Execution log** e 64 akkhorer key dekhaben. Copy korun.
5. **Deploy > Manage deployments** > ✏️ > **New version** > Deploy. Web app link (`/exec`) copy korun.

## Step 4 — Portal GitHub e upload

1. GitHub e `portal/config.js` age thekei thakle ota jemon ache thakbe (zip e config.js nai, tai overwrite hobe na). Prothombar hole `setup/config.js` e API_URL ar GOOGLE_CLIENT_ID boshiye shathe upload korun.
2. GitHub > `theaura_os` > `portal` folder > **Add file > Upload files** > zip er `portal` folder er shob file drag > **Commit changes**.
3. 1–2 minute por: **https://theaurabd.github.io/theaura_os/portal/**

## Step 5 — Connections (portal e, Owner hishebe)

Portal > **System** > **Connections**:
- **Finance sheet ID**: age thekei boshano. **Test** chapun.
- **Aura Tasks web app link**: Step 3.5 er link > Save.
- **Aura Tasks portal key**: Step 3.4 er key > Save > **Test**.
- **Cohort Drive folder ID**: age thekei "Campus Ambassador Cohort 6" folder. Porer cohort e shudhu eta change.

Tarpor **CA cohort > Cohort overview** > **Find new sheets**. Portal folder er sheet gula naam dekhe khuje nibe (`P1 Phase Tracker`, `SKB_P1_Verification Sheet`, `SKB_P1_Cash Flow` …). P2–P4 er sheet banale abar **Find new sheets** chapben.

## Step 6 — Access ar Limits

Portal > **Access control**:
- **Role** = ki ki page ar kaj. **Limits** = kon project, board, CA team, wing. Person er nijer Limits role er Limits ke replace kore.
- Udahoron:

| Ke | Role | Limits | Member ID |
|---|---|---|---|
| Finance Executive, Deputy | Finance Team | — | dorkar (Tasks er jonno) |
| AGS, GS, President | Finance Signer (ba Admin) | — | dorkar |
| NTI project lead | Project Lead | Finance projects: Nourishing The Innocents 3.0 | dorkar |
| CA Deputy, Desk B | Desk B | — | dorkar |
| Facilitator (SKB) | Facilitator | CA teams: SKB | dorkar |

- **Finance signature**: approve/verify er jonno role e permission + **Finance settings > Who signs** e oi email er title (Finance Executive approve kore, AGS/GS/President verify). ⚠️ Ekhon Finance sheet e kono email nai, tai prothome **Finance settings** e 5 jon er email din.
- **Aura Tasks**: portal user er **Member ID** thakle "My tasks" ar "Team tasks" kaj kore. Wing lead kina, ke review kore — shob Aura Tasks er Assignments thekei ashe. "All tasks", "Wings & positions", "Tasks system" portal role diye dewa jay.

---

## Ki ki notun

**Finance (shohoj kora)**
- **Overview**: Cash in hand, ei mash e koto elo/gelo, "Waiting for your signature" (ek click e Approve/Verify, ba "Sign all"), 12 masher chart, taka kothay ache (account), kar taka (General/Restricted/Zakat), project card, board balance.
- **Projects**: proti project er page: budget head-wise vs khoroch (80% e holud, 100% er beshi lal), income/expense head-wise, entries, donors, bills. **Project report PDF** (FE, GS, President signature line shoho). Project close korte balance 0 hote hobe.
- **Bills & requests**: project team "Send a bill" / "Money I need first" / "Money I collected" pathay (bill er Drive link shoho). FE ek click e entry banay ("Cash – Name" account auto). Ferot pathale karon jay.
- **Ledger, Donations**: filter, bulk approve/verify, voucher drawer e signature chain. **Payment/Receipt voucher PDF**, donor er **Money receipt PDF** (taka in words, lakh/crore).
- **Accounts**: proti account er balance, ke dhore ache, **mashik check** (real balance likhle books er shathe milay), Dues & loans.
- **Statements**: je kono shomoy (This month, This year …), board/project: Income & Expenditure, Receipts & Payments by account, project-wise opening/in/out/closing. PDF, Copy, CSV.
- **Finance settings**: signer, head list, threshold portal thekei.
- Rule same: entry Pending > FE approve (nijer entry na) > expense verify (৳5,000 ba beshi hole AGS+GS+President teen jon) > Posted. Restricted/Zakat theke fund transfer e "ke approve korlo" likhte hoy. Kichu delete hoy na, shudhu Void.

**Aura Tasks** — members nijer link e kaj korbe (kono change nai). Portal e: My tasks, Team tasks (assign, QA review, send back, publish, deadline, reassign, WhatsApp nudge), All tasks dashboard, Wings & positions (kake kon position, temp team), Tasks system (health, mail queue, settings, link resend). Approve hole Aura OS e Contribution Pending hoy, HR approve kore — age jemon.

**CA Cohort 6** — Overview (team card, tracker, milestones, leaderboard), Team sheets (facilitator: activity verify, cash flow check, checklist; team er tasks, points, budget), Desk B (desk tasks, central fund, logistics, row add). Formula cell kokhono overwrite hoy na; dropdown cell e shudhu list er value. Facilitator shudhu nijer team. Team er nijer kaj ar shekha jemon ache temon e thakbe.

**Connected sheets** — je kono sheet (PR calendar, wing tracker …) link paste kore connect, kon role dekhbe, kon column edit korte parbe, ar "Wing/Team" column dile proti jon shudhu nijer row.

**PDF ar Copy shob jaygay**
- Proti table: **Copy** (filter kora row, ba ekta column, Sheets/WhatsApp e paste), **PDF** (logo header, filter likha), CSV.
- Proti record drawer: Copy, PDF. Upore 🖨 button: je page e achen sheta PDF.
- TrxID, ID te click = copy.
- PDF: print dialog e **Save as PDF** chapun.

**Logo** — sidebar, login, PDF header, favicon e Aura er asol logo.

---

## Security
- Google sign-in, server e token check, 2 ghonta idle / 12 ghonta max session, rate limit, "Sign out everyone".
- Proti request e server role + Limits check kore; hidden field server e kete fela hoy; browser e kono secret nai.
- Aura Tasks er shathe kotha hoy server-to-server, HMAC-SHA256 key diye, 5 minute er beshi purono ba ekbar use kora request reject. Key bodlate: Aura Tasks e `resetPortalKey` > `showPortalKey` > portal e notun key.
- Finance signature title Finance sheet e thake; portal Owner o nijer title chara approve korte pare na (separation of duties).
- Proti change portal Audit log e, finance change Finance Audit Log e o.

## Jodi lock out hoye jan
Aura OS Apps Script e `portalRecoverOwner` Run.

## Prothombar (v1 na kora thakle)
1. https://console.cloud.google.com (officialtheaurabd) > New project `Aura Portal` > **Google Auth Platform** > Get started > External > Create > **Publish app**.
2. **Clients > Create client > Web application** > Authorized JavaScript origins: `https://theaurabd.github.io` > Create > Client ID copy.
3. Portal.gs e `GOOGLE_CLIENT_ID` boshan, `portal/config.js` e `API_URL` (Aura OS web app `/exec`) ar `GOOGLE_CLIENT_ID` boshan. Tarpor upore Step 1 theke.
