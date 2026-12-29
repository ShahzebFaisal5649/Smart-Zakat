# Smart Zakat

Work out your Zakat, record a pledge, follow it until it is distributed, and apply for help. It began as a final year project. It is not a registered charity or a payment service: **no money is collected and no email is sent**.

## What it does

| Who | What they can do |
|---|---|
| Anyone | Zakat calculator, pledge as a guest and check it by reference, appeal map, listed organisations, updates, guides, assistant |
| Member | Pledge history and progress, CSV export, apply for help with documents, saved calculations, support tickets, feedback, notifications |
| Organisation | Send registration details for review and appear in the public directory |
| Reviewer | Review requests (ask for more, approve, decline, internal notes), organisations, tickets and feedback |
| Administrator | Everything above, plus confirm pledges as received, allocated and distributed, post updates, set metal prices, manage roles, analytics |

## Layout

```
api/index.js     Vercel function; every /api/* request is rewritten to it
backend/         Router, routes, Postgres schema and tests
frontend/        React and Vite (three.js, Leaflet)
shared/          Rules used by both sides
scripts/         Local server
```

## Run it locally

Needs Node.js 22.12 or newer. No database to install: PGlite stores data in `.data/`.

```bash
npm run setup
npm run build
ADMIN_SECRET=choose-a-long-private-key npm start   # http://localhost:4141
```

For front end development run `npm run dev:api` and `npm run dev` in two terminals.

Open `/setup` once and enter the `ADMIN_SECRET` to create the administrator. With the same key, `/setup` can later set a new password for an administrator who is locked out.

## Deploying on Vercel

The project root is the repository root. `vercel.json` installs both packages, builds `frontend/` and serves the API from `api/index.js`.

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres. All tables are created in the `zakat` schema on first request |
| `ADMIN_SECRET` | yes, to create the administrator | At least 16 characters. Without it setup is switched off |
| `GEMINI_API_KEY` or `GROQ_API_KEY` | no | AI answers. Without them the assistant answers from the built-in guides |
| `GOLD_API_KEY` or `METAL_API_KEY` | no | Live metal prices. Otherwise the administrator's prices, else labelled estimates |

## Security notes

Passwords are salted scrypt hashes. Sessions are server-side with an HttpOnly cookie. Writes need a custom request header. Rate limits are stored in Postgres. Documents are stored in the database (2 MB each, 6 per request, 20 MB per person), typed by their content, and readable only by the applicant and staff.

## Calculator rules

2.5% of net zakatable wealth held for one lunar year. Nisab is 612.36 g of silver (default) or 87.48 g of gold. Debts and unpaid bills due now are deducted. Crops, livestock and mines are not covered. Scholars differ on some points; ask a qualified one about your case.

## Known limits

- Email addresses are not verified and there is no email password reset.
- Vercel limits request size, hence the small file limits.
- The appeal map outline is simplified and only for orientation.
- Accounts and records from the earlier MongoDB version are not migrated.

## Tests

```bash
npm test && npm run lint && npm run build
```

## Map data

The relief map in `frontend/public/map` is built from [Natural Earth](https://www.naturalearthdata.com/) borders and rivers (public domain) and [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) for elevation. Boundaries are indicative.
