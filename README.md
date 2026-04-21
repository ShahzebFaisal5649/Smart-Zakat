# Smart Zakat — Management System

> A full-stack MERN platform for Zakat calculation, collection, and distribution — built to connect donors, NGOs, and administrators through a transparent, Shari'ah-compliant workflow.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Admin Setup](#admin-setup)
- [Pages & Routes](#pages--routes)
- [Design System](#design-system)

---

## Overview

Smart Zakat is a web-based Zakat management system that automates the process of Zakat calculation, donation collection, aid application, and fund distribution. The platform supports three user roles — **Donor**, **NGO**, and **Admin** — each with dedicated workflows.

Key highlights:
- Live Nisab calculation using real-time gold/silver prices
- Stripe-powered online donation with anonymous giving option
- AI chatbot (Google Gemini + Groq fallback) for Zakat & Fiqh Q&A
- NGO registration and application tracking portal
- Interactive appeal map powered by Leaflet
- Admin dashboard with analytics, donation management, and application approvals

---

## Features

| Feature | Description |
|---|---|
| Zakat Calculator | Live Nisab check with gold/silver API prices; calculates Zakat obligation |
| Online Donations | Stripe Checkout with anonymous donation support; email receipts |
| Aid Applications | Multi-step application form with document upload and status tracking |
| NGO Portal | NGO registration, verification, and partnership management |
| AI Chatbot | Gemini-powered Q&A for Zakat rules and Islamic finance questions |
| Appeal Map | Leaflet map showing approved aid applications by location |
| Admin Dashboard | Full CRUD — manage donations, applications, NGOs, tickets, media |
| Analytics | Charts for donation trends, user growth, application stats |
| Support Tickets | Users submit tickets; admin responds from dashboard |
| Testimonials | Community feedback with star ratings |
| Info Desk | FAQ accordion + downloadable Zakat guides |
| Programs Page | 8 Zakat distribution programs with images and beneficiary stats |

---

## Tech Stack

### Frontend
| Library | Version | Purpose |
|---|---|---|
| React | 19 | UI framework |
| Vite | 8 | Build tool & dev server |
| React Router DOM | 7 | Client-side routing |
| Axios | 1.x | HTTP client |
| Recharts | 3.x | Analytics charts |
| Lucide React | 1.x | Icon library |
| React Leaflet | 5.x | Interactive maps |
| Framer Motion | 12.x | Animations |

### Backend
| Library | Version | Purpose |
|---|---|---|
| Express | 5 | Web framework |
| Mongoose | 9 | MongoDB ODM |
| JSON Web Token | 9 | Authentication |
| bcryptjs | 3 | Password hashing |
| Stripe | 22 | Payment processing |
| Nodemailer | 8 | Email receipts |
| Multer | 2 | File/document uploads |
| express-rate-limit | 8 | API rate limiting |

### Services
- **MongoDB Atlas** — cloud database
- **Stripe** — payment gateway (test mode)
- **Google Gemini API** — AI chatbot primary
- **Groq API** — AI chatbot fallback
- **GoldAPI / MetalPriceAPI** — live Nisab prices

---

## Project Structure

```
ZAKAT FYP/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── middleware/
│   │   └── authMiddleware.js      # JWT protect + admin guard
│   ├── models/
│   │   ├── User.js
│   │   ├── Donation.js
│   │   ├── Application.js
│   │   ├── NGO.js
│   │   ├── Ticket.js
│   │   ├── Testimonial.js
│   │   └── Media.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── donationRoutes.js
│   │   ├── applicationRoutes.js
│   │   ├── ngoRoutes.js
│   │   ├── nisabRoutes.js
│   │   ├── chatbotRoutes.js
│   │   ├── ticketRoutes.js
│   │   ├── testimonialRoutes.js
│   │   └── mediaRoutes.js
│   ├── uploads/                   # Uploaded documents (gitignored)
│   ├── .env                       # Environment variables
│   └── server.js                  # Express app entry point
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   │   └── logo.png           # Smart Zakat logo
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   └── Footer.jsx
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── AboutUs.jsx
    │   │   ├── Programs.jsx
    │   │   ├── InfoDesk.jsx
    │   │   ├── Calculator.jsx
    │   │   ├── Donation.jsx
    │   │   ├── DonationSuccess.jsx
    │   │   ├── Application.jsx
    │   │   ├── MyApplications.jsx
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   ├── AdminSetup.jsx
    │   │   ├── Analytics.jsx
    │   │   ├── NGORegister.jsx
    │   │   ├── Chatbot.jsx
    │   │   ├── Map.jsx
    │   │   ├── Support.jsx
    │   │   ├── Testimonials.jsx
    │   │   └── DocumentUpload.jsx
    │   ├── index.css              # Global design tokens + utility classes
    │   └── main.jsx
    └── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+
- MongoDB Atlas account (or local MongoDB)

### 1. Clone the repository

```bash
git clone <repo-url>
cd "ZAKAT FYP"
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Install frontend dependencies

```bash
cd ../frontend
npm install
```

### 4. Configure environment variables

Copy the example below into `backend/.env` and fill in your values:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
NODE_ENV=development
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
GOLD_API_KEY=your_goldapi_key
METAL_API_KEY=your_metalpriceapi_key
FRONTEND_URL=http://localhost:5173
ADMIN_SECRET=your_admin_secret_passphrase
```

### 5. Run the project

**Backend** (port 5000):
```bash
cd backend
npm start
```

**Frontend** (port 5173):
```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret for signing JWT tokens |
| `ADMIN_SECRET` | Yes | Passphrase to register/delete the admin account |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key (use `sk_test_` for development) |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret (`whsec_...`) |
| `EMAIL_USER` | Yes | Gmail address for sending donation receipts |
| `EMAIL_PASS` | Yes | Gmail App Password (not your login password) |
| `GEMINI_API_KEY` | Yes | Google Gemini API key for AI chatbot |
| `GROQ_API_KEY` | No | Groq API key (fallback if Gemini fails) |
| `GOLD_API_KEY` | No | GoldAPI.io key for live Nisab gold price |
| `METAL_API_KEY` | No | MetalPriceAPI key for live Nisab silver price |
| `FRONTEND_URL` | Yes | Frontend origin for CORS (e.g. `http://localhost:5173`) |

---

## API Reference

### Auth — `/api/auth`
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | Public | Register donor or NGO |
| POST | `/register/admin` | Secret key | Create admin (one-time, requires `ADMIN_SECRET`) |
| DELETE | `/admin` | Secret key | Delete existing admin (to replace) |
| GET | `/admin/exists` | Public | Check if admin account exists |
| POST | `/login` | Public | Login, returns JWT |
| GET | `/profile` | JWT | Get current user profile |
| PUT | `/profile` | JWT | Update profile / change password |
| GET | `/users` | Admin | Get user counts by role |

### Donations — `/api/donations`
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/create-checkout-session` | JWT | Create Stripe Checkout session |
| POST | `/webhook` | Stripe sig | Handle Stripe webhook events |
| GET | `/` | Admin | List all donations (paginated) |
| GET | `/my` | JWT | Current user's donations |

### Applications — `/api/applications`
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | JWT | Submit aid application |
| GET | `/` | Admin | List all applications |
| GET | `/my` | JWT | Current user's applications |
| PUT | `/:id/status` | Admin | Approve / reject application |

### NGOs — `/api/ngos`
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | JWT | Register NGO |
| GET | `/` | Admin | List all NGOs |
| PUT | `/:id/status` | Admin | Approve / reject NGO |

### Other Routes
- `GET /api/nisab` — Live Nisab values (gold + silver prices)
- `POST /api/chatbot` — AI chatbot message (rate limited: 10/min)
- `GET/POST /api/tickets` — Support tickets
- `GET/POST /api/testimonials` — Testimonials
- `GET/POST /api/media` — Media/announcements (admin)

---

## Admin Setup

The admin account cannot be created through the public registration page. Use the dedicated setup page:

1. Go to [http://localhost:5173/admin/setup](http://localhost:5173/admin/setup)
2. Enter your name, email, password, and the `ADMIN_SECRET` value from `.env`
3. Click **Create Admin Account**
4. Login at [http://localhost:5173/login](http://localhost:5173/login)

**To replace the admin:** Visit `/admin/setup` again — it shows a "Delete Existing Admin" panel where you can remove the current admin (requires `ADMIN_SECRET`) and immediately register a new one.

---

## Pages & Routes

| Route | Page | Access |
|---|---|---|
| `/` | Home | Public |
| `/about` | About Us | Public |
| `/programs` | Programs | Public |
| `/info-desk` | Info Desk / FAQ | Public |
| `/calculator` | Zakat Calculator | Public |
| `/donation` | Make a Donation | Authenticated |
| `/donation/success` | Donation Success | Authenticated |
| `/application` | Apply for Aid | Authenticated |
| `/my-applications` | My Applications | Authenticated |
| `/ngo-register` | NGO Registration | Authenticated |
| `/chatbot` | AI Assistant | Authenticated |
| `/map` | Appeal Map | Public |
| `/support` | Support Tickets | Authenticated |
| `/testimonials` | Testimonials | Public |
| `/login` | Login | Public |
| `/register` | Register | Public |
| `/admin` | Admin Dashboard | Admin only |
| `/analytics` | Analytics | Admin only |
| `/admin/setup` | Admin Setup | Public (secret-gated) |

---

## Design System

The UI follows a **Deep Green + Gold** palette extracted from the Smart Zakat logo.

| Token | Value | Usage |
|---|---|---|
| `--primary` | `#062B1B` | Navbar, headings, section backgrounds |
| `--primary-light` | `#0D3D28` | Hover states |
| `--primary-dark` | `#031409` | Active / pressed states |
| `--gold` | `#D4A827` | Accents, badges, CTA buttons |
| `--gold-light` | `#E2BC4A` | Gold hover |
| `--gold-dark` | `#A8821A` | Gold active |
| `--bg` | `#F8F9FA` | Page background |
| `--text` | `#1F2937` | Body text |
| `--text-secondary` | `#4B5563` | Subtitles, captions |

Fonts: **Poppins** (headings) + **Inter** (body) via Google Fonts.

---

*Smart Zakat — Connecting generosity with accountability.*
