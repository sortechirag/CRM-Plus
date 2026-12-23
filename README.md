<div align="center">

# CRM Plus

**A lead-management CRM for small sales teams: capture leads, move them through a pipeline, and keep every note and change on record.**

[**Live app →**](https://crmplus.web.app) &nbsp;·&nbsp; [API docs](#api) &nbsp;·&nbsp; [Run it locally](#getting-started)

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47a248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-Apache%202.0-blue)

</div>

<br />

![CRM Plus dashboard with pipeline breakdown, recent leads and activity feed](docs/screenshots/dashboard.png)

<sub>Screenshots use sample data.</sub>

---

## What it does

CRM Plus gives a team one place to track every lead from first contact to a closed deal.

- **Leads:** create, search, edit and assign leads. Mobile numbers and emails are normalised, so the same person can't be added twice.
- **Pipeline board:** drag a lead card between stages (New → Contacted → Qualified → Proposal → Won / Lost). Admins can add, rename, recolour and reorder stages.
- **Notes and activity timeline:** every lead keeps its notes plus an automatic history of who did what and when: created, imported, edited, reassigned, moved to a new stage, or noted.
- **Bulk import:** upload a CSV or Excel file of up to 5,000 rows. You get a preview that flags valid, duplicate and invalid rows before anything is saved, and every import is logged.
- **Team and access control:** admins create employee accounts, reset passwords and choose whether each employee sees **only their own leads** or **all leads**.
- **Dashboard:** your accessible leads, leads assigned to you, active stages and recent activity at a glance.

![Drag-and-drop pipeline board with lead cards grouped by stage](docs/screenshots/pipeline.png)

> The live app is for invited users. Accounts are created by an admin, so there is no public sign-up.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Firebase Hosting"]
    UI["React 19 SPA<br/>React Query · React Router<br/>dnd-kit · Tailwind 4"]
  end
  subgraph Server["Render"]
    API["Express 5 API (TypeScript)<br/>Zod validation · Helmet<br/>rate limiting · JWT auth"]
  end
  DB[("MongoDB Atlas<br/>Mongoose")]

  UI -- "REST /api/v1<br/>Bearer access token" --> API
  UI -. "httpOnly refresh cookie" .-> API
  API --> DB
```

The backend is organised by feature. Each module under `backend/src/modules` owns its own **routes → controller → service → validation**, which keeps HTTP handling, business rules and input schemas apart.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack React Query, React Router 7, React Hook Form + Zod, dnd-kit, Axios, Lucide icons |
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod, Argon2, JSON Web Tokens, Multer, ExcelJS, PapaParse |
| Security | Helmet, CORS allow-list, express-rate-limit, httpOnly cookies |
| Hosting | Firebase Hosting (frontend), Render (API), MongoDB Atlas (database) |

## Security

Authentication was the part of this build I spent the most care on:

- **Short-lived access tokens + rotating refresh tokens.** Access JWTs last 15 minutes by default. The refresh token lives in an `httpOnly` cookie, is stored **hashed** on the server, and is replaced on every refresh.
- **Refresh-token reuse detection.** If an already-used refresh token shows up again (a sign it was stolen), every session for that user is revoked at once.
- **Argon2id password hashing.** Changing or resetting a password signs the user out everywhere.
- **Expiring sessions.** A MongoDB TTL index deletes expired sessions automatically.
- **Rate limiting.** Auth endpoints allow 20 requests per 15 minutes and the rest of the API allows 300.
- **Server-side access rules.** Lead visibility (`SELF` or `ALL`) and admin-only actions are enforced in the API, not just hidden in the UI.

## Data model

| Collection | Purpose |
| --- | --- |
| `Employee` | Team member: role (`ADMIN` / `EMPLOYEE`), lead access (`SELF` / `ALL`), active flag |
| `Lead` | Contact details, source, company, current stage, owner and creator. Unique normalised mobile; unique email when present |
| `LeadStage` | Pipeline column: name, position, colour |
| `Note` | Free-text note on a lead, by an employee |
| `Activity` | Audit entry: action, old and new value, actor |
| `ImportJob` | Result of a bulk import: row counts and per-row errors |
| `AuthSession` | Hashed refresh token with expiry and revocation time |

<h2 id="api">API</h2>

All routes are prefixed with `/api/v1` and need a valid access token, except `login`, `refresh` and `logout`.

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Sign in, returns an access token and sets the refresh cookie |
| `POST` | `/auth/refresh` | Cookie | Rotate the refresh token, return a new access token |
| `POST` | `/auth/logout` | Cookie | Revoke the current session |
| `GET` | `/auth/me` | User | Current user |
| `POST` | `/auth/change-password` | User | Change password and revoke all sessions |
| `GET` | `/leads` | User | List leads (filtered by the user's access) |
| `POST` | `/leads` | User | Create a lead |
| `GET` | `/leads/:id` | User | Lead details |
| `PATCH` | `/leads/:id` | User | Update a lead |
| `PATCH` | `/leads/:id/stage` | User | Move a lead to another stage |
| `PATCH` | `/leads/:id/assign` | Admin | Reassign a lead |
| `DELETE` | `/leads/:id` | Admin | Delete a lead |
| `GET` / `POST` | `/leads/:leadId/notes` | User | List or add notes |
| `GET` | `/leads/:leadId/activities` | User | A lead's activity timeline |
| `GET` | `/activities/recent` | User | Recent activity across accessible leads |
| `GET` | `/stages` | User | List pipeline stages |
| `POST` / `PATCH` | `/stages`, `/stages/:id` | Admin | Create or edit stages |
| `POST` | `/imports/preview` | User | Upload a CSV / XLSX and get a row-by-row preview |
| `POST` | `/imports/confirm` | User | Save the previewed rows |
| `GET` | `/imports/:id` | User | Import job status and errors |
| `GET` | `/employees` | User | List employees |
| `POST` / `PATCH` | `/employees`, `/employees/:id` | Admin | Create or edit employees |
| `PATCH` | `/employees/:id/access` | Admin | Set lead access to `SELF` or `ALL` |
| `POST` | `/employees/:id/reset-password` | Admin | Reset a password |

`GET /health` returns `{ "status": "ok" }` for uptime checks.

<h2 id="getting-started">Getting started</h2>

You need **Node.js 20+** and a **MongoDB** database (local or a free Atlas cluster).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env    # then fill in the values below
npm run seed:admin      # creates the first admin and the default pipeline stages
npm run dev             # API on http://localhost:5000
```

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Two long random strings |
| `FRONTEND_URL` | Allowed browser origin(s), comma-separated |
| `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL_DAYS` | Token lifetimes (default `15m` and `30`) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD` | The first admin account the seed script creates |

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:5000/api/v1
npm run dev             # app on http://localhost:5173
```

Sign in with the admin email and password you set in the backend `.env`, then add your team from **Employees**.

## Project structure

```
CRM-Project/
├── backend/
│   └── src/
│       ├── config/          # environment parsing
│       ├── database/        # connection, Mongoose models, seed script
│       ├── middleware/      # auth, error handler, rate limiters
│       ├── modules/         # auth · leads · notes · activities · pipeline · imports · employees
│       │   └── <feature>/   # *.routes.ts → *.controller.ts → *.service.ts + *.validation.ts
│       ├── utils/           # token + phone/email normalisation helpers
│       └── server.ts
└── frontend/
    └── src/
        ├── components/      # layout (sidebar, top bar) and UI primitives
        ├── hooks/           # React Query hooks per resource
        ├── lib/             # API client with token refresh, auth context
        ├── pages/           # Dashboard, Leads, Lead detail, Pipeline, Import, Employees, Settings
        └── types/
```

## Deployment

- **API on Render:** build with `npm run build`, start with `npm start`. Set the same environment variables as `.env`, with `NODE_ENV=production` so the refresh cookie is sent cross-site (`SameSite=None; Secure`).
- **Frontend on Firebase Hosting:** `npm run build`, then `firebase deploy --only hosting`. All routes rewrite to `index.html` for client-side routing.

## License

[Apache 2.0](LICENSE) © Chirag Sorte
