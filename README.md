# Smart Zakat

A MERN app for working out Zakat, donating to a cause, following a donation until it is distributed, and reviewing requests for help. Built as a Final Year Project. It is a study project, not a registered charity or a payment service.

![Home page](docs/screenshots/home.jpg)

## What it does

| Who | What they can do |
|---|---|
| Anyone | Use the Zakat calculator, donate as a guest, register an NGO, see the appeal map, read guides |
| Donor | See a timeline for each donation (received, allocated, distributed) and download a PDF receipt |
| Applicant | Submit a request with identity and supporting documents and follow its status |
| Admin | Approve or reject requests and NGOs, move donations through the timeline, answer tickets, view charts |

| Calculator | Donation timeline |
|---|---|
| ![Calculator](docs/screenshots/calculator.jpg) | ![Donation timeline](docs/screenshots/donation-timeline.jpg) |

| Admin analytics | Appeal map |
|---|---|
| ![Analytics](docs/screenshots/admin-analytics.jpg) | ![Appeal map](docs/screenshots/appeal-map.jpg) |

Screenshots use made-up sample data.

## Calculator rules

- 2.5% of net zakatable wealth, once it has been held for one lunar year (hawl).
- Nisab: 612.36 g of silver (52.5 tola, the default) or 87.48 g of gold (7.5 tola).
- Counted: gold and silver by weight, cash, bank balances, trade stock, shares and funds, money owed to you, other zakatable wealth.
- Deducted: debts due now and unpaid bills.
- Not covered: crops, livestock and mines, which follow different rules.

Scholars differ on points such as jewellery in regular use and long term debts. Treat the result as an estimate and ask a qualified scholar.

## Browser demo

A front end built without `VITE_API_URL` runs as a clearly labelled demo: every `/api` call is answered in the browser from invented sample data kept in `localStorage`. You can sign in as the donor or the admin, donate (nothing is charged), download a demo receipt and move donations through the timeline. No files are uploaded, no email is sent, and the assistant gives a few prepared answers instead of AI. "Reset demo" starts again. `npm run dev` talks to the real API; set `VITE_DEMO=true` to try the demo there.

The home and calculator pages draw your wealth as forty stacks of coins in 3D (three.js): the red rails mark nisab and, above it, one stack in forty steps out as Zakat. The calculator also keeps your Zakat date and exports a calendar reminder one lunar year on (354 days; moon sighting can differ).

## Run it locally

Needs Node.js 22.12 or newer.

### Quick demo, no accounts or keys

```bash
cd backend
npm install
npm run demo        # in-memory database with sample data, API on port 5000
```

```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```

| Demo account | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `DemoPass123` |
| Donor | `donor@example.com` | `DemoPass123` |

The first install or demo run downloads a MongoDB binary, which can be several hundred megabytes. In demo mode payments are simulated, receipts are marked as demo, and no email or AI service is contacted. Data is lost when the server stops.

### With your own database

```bash
cd backend
cp .env.example .env    # set MONGO_URI, JWT_SECRET, ADMIN_SECRET and FRONTEND_URL
npm start
```

Create the admin account at `/admin/setup` using your `ADMIN_SECRET`.

Optional services, each switched on by its key in `.env`:

| Feature | Variables | Without them |
|---|---|---|
| Card payments | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments are disabled (or simulated with `DEMO_PAYMENTS=true` outside production) |
| Email | `EMAIL_USER`, `EMAIL_PASS` | No email is sent |
| AI assistant | `GEMINI_API_KEY` or `GROQ_API_KEY` | The assistant says it is not configured |
| Live metal prices | `GOLD_API_KEY` or `METAL_API_KEY` | Fixed estimates, clearly labelled. Update them in `backend/utils/nisab.js` |

For Stripe, point a webhook for `checkout.session.completed` at `/api/donations/webhook`. A donation is recorded only when a signed event arrives.

## Tests

```bash
cd backend && npm test
cd frontend && npm run lint && npm test && npm run build
```

The backend tests run the API against an in-memory MongoDB. The frontend tests cover the Zakat calculation, the lunar year reminder and the demo API. GitHub Actions runs both on every push and pull request.

## Layout

```
backend/    Express 5 and Mongoose API (app.js, routes/, models/, utils/, test/)
frontend/   React 19 and Vite (src/pages, src/components, src/lib, test/)
```

## API summary

| Route | Purpose |
|---|---|
| `/api/auth` | Register, log in, profile, one-time admin setup |
| `/api/donations` | Checkout, Stripe webhook, history, timeline, PDF receipts |
| `/api/applications` | Aid requests, private documents, public map data |
| `/api/ngos` | NGO registration and review |
| `/api/stats` | Admin totals for the charts |
| `/api/nisab` | Metal prices and nisab thresholds |
| `/api/tickets`, `/api/testimonials`, `/api/media`, `/api/chatbot` | Support, feedback, gallery, assistant |

## Deploying

- Demo only: import the repository into Vercel as it is. The root `vercel.json` builds `frontend/` and no environment variables are needed.
- With the real API:
- Set `VITE_API_URL` to the API address when building the frontend, and `FRONTEND_URL` (comma separated list allowed) on the API so CORS accepts it.
- Uploaded files are written to the server's disk. Serverless hosts and free tiers do not keep them, so use persistent storage or an object store before relying on uploads.

## Known limits

- Email addresses are not verified and there is no password reset.
- The login token is kept in `localStorage`.
- NGO registration is open and is not linked to a user account.
- The admin gallery has no public page yet.
- Programme descriptions on the site are illustrative.
