# Smart Zakat

Work out your Zakat, record a pledge, follow it until it is distributed, and apply for help. It began as a final year project. It is not a registered charity or a payment service: **no money is collected and no email is sent**.

Live: https://smart-zakat-demo.vercel.app

Full documentation (features, architecture, data model, API): [docs/Smart-Zakat-Documentation.pdf](docs/Smart-Zakat-Documentation.pdf)

![Home page](docs/home.jpg)

## Features by role

| Who | What they can do |
|---|---|
| Anyone | Zakat calculator, a Zakat date reminder as a calendar file, pledge as a guest (also anonymously) and check it by reference, appeal map, listed organisations, updates, causes, guides, the eligibility guide PDF, the assistant |
| Member | Pledge history and progress, cancel a pledge not yet received, CSV export, apply for help with documents and reply to the reviewer, saved calculations, a Zakat ledger (record what was paid against each saved year, to which of the eight recipient groups, with CSV export and printing), support tickets, feedback, notifications, search (Ctrl K), list an organisation |
| Organisation | A member account chosen as "Organisation" at sign-up. Sends registration details for review and appears in the public directory once approved, with the date a reviewer checked the registration number |
| Reviewer | See all pledges and requests, review requests (ask for more, approve, decline, internal notes), organisations (approval requires a record of how the registration number was checked), tickets and feedback, analytics |
| Administrator | Everything above, plus mark pledges received, allocated and distributed, post updates, set metal prices, choose how long documents are kept (180 days after a request closes unless changed, or never delete), change roles, disable accounts and issue one-time password reset codes |

Reviewers cannot review their own request or organisation. A pledge made anonymously does not show the donor's name, contact or note to anyone else, staff included.

The 3D views (three.js) show the balance of wealth against nisab, a jar for a pledge, the four stages of a pledge, a relief map of Pakistan with approved requests, the reviewer's trays and the charts. Motion is reduced for people who ask for less of it.

## Screenshots

Made-up data from a local run.

| Calculator | Appeal map |
|---|---|
| ![Calculator](docs/calculator.jpg) | ![Appeal map](docs/appeals.jpg) |

| Pledge form | Pledge progress |
|---|---|
| ![Give](docs/give.jpg) | ![Pledge](docs/pledge.jpg) |

| Member overview | A request under review |
|---|---|
| ![Member](docs/member.jpg) | ![Request](docs/request.jpg) |

| Staff overview | Analytics |
|---|---|
| ![Staff](docs/admin.jpg) | ![Analytics](docs/analytics.jpg) |

![Zakat ledger](docs/ledger.jpg)

<img src="docs/mobile.jpg" alt="Calculator on a phone" width="260">

## Run it locally

Needs Node.js 22.12 or newer. No database to install: PGlite stores data in `.data/`.

```bash
git clone https://github.com/ShahzebFaisal5649/Smart-Zakat.git
cd Smart-Zakat
npm run setup
npm run build
ADMIN_SECRET=choose-a-long-private-key npm start   # http://localhost:4141
```

In PowerShell: `$env:ADMIN_SECRET='choose-a-long-private-key'; npm start`. Set `PORT` to use another port. For front end development run `npm run dev:api` and `npm run dev` in two terminals.

A member who forgets a password asks an administrator, who creates a code on the People page. The member enters it at `/reset` within an hour.

Open `/setup` once and enter the `ADMIN_SECRET` to create the administrator. With the same key, `/setup` can later set a new password for an administrator who is locked out. Anyone who has the key can do the same, so remove `ADMIN_SECRET` from the server once the administrator exists and add it back only to recover.

## Configuration

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`) | when deployed | Postgres. All tables are created in the `zakat` schema on first request |
| `ADMIN_SECRET` | to create the administrator | At least 16 characters. Without it setup is switched off |
| `GEMINI_API_KEY` or `GROQ_API_KEY` | no | AI answers in the assistant. Without them it answers from a short built-in list. With one, the question is sent to that provider |
| `GEMINI_MODEL`, `GROQ_MODEL` | no | Override the model names |
| `GOLD_API_KEY` or `METAL_API_KEY` | no | Live metal prices, cached for an hour. Otherwise the administrator's prices, else estimates labelled as such |

## Tests and checks

```bash
npm test        # 19 tests: API against PGlite, and the Zakat rules
npm run lint
npm run build
```

CI (GitHub Actions) runs the same on every push.

## Deploy

On Vercel the project root is the repository root. `vercel.json` installs both packages, builds `frontend/` and serves the API from `api/index.js`. Add the variables above.

## Layout

```
api/index.js     Vercel function; every /api/* request is rewritten to it
backend/         Router, routes, Postgres schema and tests
frontend/        React and Vite (three.js, Leaflet)
shared/          Rules used by both sides
scripts/         Local server
```

## Security notes

Passwords are salted scrypt hashes. Sessions are server-side, last 14 days and use an HttpOnly cookie. Writes need a custom request header. Rate limits are stored in Postgres. Documents are stored in the database (2 MB each, 6 per request, 20 MB per person), typed by their content, and readable only by the applicant and staff. An applicant can delete their files before review starts, or after a request is turned down or withdrawn. An administrator can have files deleted 30, 90, 180 or 365 days after a request is closed (off by default, on the Requests page). There is no scheduled job: overdue files are removed the next time requests or documents are opened, and database backups may keep them longer.

## Calculator rules

2.5% of net zakatable wealth held for one lunar year, rounded up to a whole rupee. Nisab is 612.36 g of silver (default) or 87.48 g of gold. Debts and unpaid bills due now are deducted. Crops, livestock and mines are not covered. Scholars differ on some points; ask a qualified one about your case.

## Known limits

- No payments: a pledge becomes "Received" only when an administrator says so.
- Email addresses are not verified. Password reset depends on an administrator handing the member a code, because the site sends no email.
- The Zakat ledger records what a person says they paid. It does not confirm any payment.
- A guest who pledges anonymously leaves no contact, so only the reference links them to the pledge.
- Organisation registration numbers are not checked by the software. A reviewer checks them and writes down how before approving.
- Vercel limits request size, hence the small file limits.
- The relief map is for orientation; boundaries are indicative. The street map view loads tiles from OpenStreetMap, and some photos load from Unsplash.
- Accounts and records from the earlier MongoDB version are not migrated.

## Map data

The relief map in `frontend/public/map` is built from [Natural Earth](https://www.naturalearthdata.com/) borders and rivers (public domain) and [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) for elevation.
