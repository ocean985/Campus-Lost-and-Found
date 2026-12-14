<div align="center">

# Campus Lost & Found

**The campus lost & found desk's records system.**

Log lost and found items as numbered tickets, look them up, update them,
mark them claimed when the owner picks them up, and remove old ones. Every ticket is a row in a database.

CS 315 Internet Programming · Fall 2026 · Truman State University

### [**▶ Live demo: campus-lost-found-cs315.vercel.app**](https://campus-lost-found-cs315.vercel.app)

[![Backend tests](https://github.com/ocean985/Campus-Lost-and-Found/actions/workflows/tests.yml/badge.svg)](https://github.com/ocean985/Campus-Lost-and-Found/actions/workflows/tests.yml)
[![Frontend tests](https://github.com/ocean985/Campus-Lost-and-Found/actions/workflows/frontend.yml/badge.svg)](https://github.com/ocean985/Campus-Lost-and-Found/actions/workflows/frontend.yml)

![Landing page with live desk totals](docs/screenshots/landing.jpg)

</div>

## Contents

- [The problem](#the-problem)
- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Live demo](#live-demo)
- [Presentation](#presentation)
- [User manual](#user-manual)
- [System manual](#system-manual)
- [Getting started](#getting-started)
- [API](#api)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Team](#team)
- [Use of generative AI](#use-of-generative-ai)

## The problem

Lost items on campus end up scattered across front desks, group chats and flyers. Someone who
loses a calculator in Ophelia Parrish has no single place to check, and someone who finds one has
no easy way to reach the owner. **Campus Lost & Found** keeps every report in one searchable database
that the desk can update as items come in and go back to their owners.

## Features

Each feature maps to a database operation.

| Feature | What it does | Operation |
|---|---|---|
| **Landing page** | Live desk totals, the latest ticket, how it works, recently logged items, a 3D map of Truman's real campus (OpenStreetMap buildings) with a pin on every building that has open tickets | Read (`GET`) |
| **Log item** | New ticket (e.g. `LF-0006`) for a lost or found item: what, category, where, when, description, contact email | Create (`POST`) |
| **Records table** | Every ticket, newest first; desk totals (on file, waiting for owner, still missing, returned) that double as filters | Read (`GET`) |
| **Search and filter** | Keyword search across item, description and place; Lost/Found; category; Open/Claimed; sortable columns | Read (`GET ?q=&type=&category=&status=`) |
| **Ticket panel** | Full record beside the table, with a one-click email to the contact | Read (`GET /<id>`) |
| **Edit** | Change any field of a ticket | Update (`PUT`) |
| **Mark as claimed** | Stamps the ticket *Claimed* and moves it to Returned | Update (`PATCH /claim`) |
| **Delete** | Asks to confirm, stamps the ticket *Void*, removes the row | Delete (`DELETE`) |
| **Validation on both sides** | The form explains each mistake; the API still rejects bad data with `400` | |

Works on phones and desktops, with keyboard and screen readers (checked automatically with axe-core).

## Screenshots

| Records | Claimed ticket |
|---|---|
| ![Records table with desk totals](docs/screenshots/records.jpg) | ![Ticket stamped claimed](docs/screenshots/ticket-claimed.jpg) |
| **How it works (landing)** | **Where things turn up (landing)** |
| ![Four steps mapped to CRUD](docs/screenshots/landing-steps.jpg) | ![3D campus map with open tickets by building](docs/screenshots/landing-map.jpg) |
| **Filtered: open lost items** | **Form validation** |
| ![Records filtered to open lost items](docs/screenshots/filtered.jpg) | ![Log item form showing validation messages](docs/screenshots/form-validation.jpg) |

<p align="center">
  <img src="docs/screenshots/mobile-landing.jpg" width="240" alt="Landing page on a phone">
  &nbsp;
  <img src="docs/screenshots/mobile.jpg" width="240" alt="Records on a phone">
  &nbsp;
  <img src="docs/screenshots/mobile-ticket.jpg" width="240" alt="Claimed ticket on a phone">
</p>

## How it works

```mermaid
flowchart LR
    A["React + TypeScript<br/>(browser, port 5173)"] -- "HTTP + JSON<br/>/api/reports" --> B["Flask REST API<br/>(port 5000)"]
    B -- "SQL with ? placeholders" --> C[("SQLite<br/>lostfound.db")]
    C -- rows --> B
    B -- "JSON + status code<br/>200 / 201 / 400 / 404" --> A
```

1. The user does something in the React app, for example submits the *Log item* form.
2. The form is checked in the browser first, then sent as JSON to the Flask API (`POST /api/reports`).
3. Flask validates it again, saves it to SQLite and returns the saved report with `201 Created`.
4. React shows the new report. Errors come back as `400` with a message per field, or `404` for missing reports.

| Part | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, three.js (3D campus map) |
| Backend | Python, Flask, flask-cors, python-dotenv |
| Database | SQLite (one `reports` table) |
| Testing | pytest, Postman/Newman, Vitest, Playwright, GitHub Actions |
| Tools | VS Code, Postman, browser DevTools, GitHub |

## Live demo

**https://campus-lost-found-cs315.vercel.app**

| Part | Where it runs |
|---|---|
| Frontend (React build) | Vercel. `frontend/vercel.json` sends every `/api/*` request on to the backend, so the browser only ever talks to one address |
| Backend (Flask + gunicorn) | Fly.io: https://campus-lost-found-cs315.fly.dev/api/reports. The SQLite file is on a persistent volume, so reports survive restarts and redeploys. The machine sleeps when idle, so the first request after a while takes a few seconds |

It's loaded with the sample and demo reports. There are no accounts (by design for this project), so anyone with the link can add, edit, claim or delete reports.

<details>
<summary><b>How to redeploy</b></summary>

```bash
# backend (needs the Fly CLI and access to the app)
cd backend && fly deploy

# frontend (needs the Vercel CLI and access to the project)
cd frontend && npx vercel@latest deploy --prod

# reload demo data into the live database
python scripts/load_demo_data.py --base-url https://campus-lost-found-cs315.fly.dev
```

Deploy files: `backend/Dockerfile`, `backend/fly.toml`, `backend/.dockerignore`, `frontend/vercel.json`.
</details>

## Presentation

**[📄 Presentation slides (PDF)](docs/PRESENTATION_SLIDES.pdf)**: 17 slides for the final presentation and demo.

| Slides | Presenter | Topic |
|---|---|---|
| 3–5 | Betel | The problem, our idea, the major features |
| 6–7 | Saron | User workflow and the user's manual |
| 8–10 | Ocean | Architecture, REST API, validation |
| 11–12 | Tutu | Frontend: records, tickets, phones and the 3D map |
| 13–17 | Eyael | Live demo, testing, results, how we worked |

## User manual

**[📄 User's Manual (PDF)](docs/USER_MANUAL.pdf)**, written by Saron. It's a step-by-step guide for people using the desk's
website, with no technical knowledge needed. It covers:

- what you can do from the home page
- **Use case 1:** report something you lost
- **Use case 2:** report something someone found, and change a detail on a saved ticket
- **Use case 3:** search for something you lost, and what to do if you can't find it
- **Use case 4:** mark an item as returned, and delete a duplicate or mistaken report

## System manual

**[📄 System Manual (PDF)](docs/SYSTEM_MANUAL.pdf)** is the developer's guide (16 pages). It covers:

- the architecture, with diagrams, and how the frontend, API and database talk to each other
- the technologies and every major backend and frontend module
- the database schema and the full REST API
- installation, running, all four test layers and a manual verification checklist
- deployment to Vercel and Fly.io, troubleshooting, and security and limitations

Its source is [docs/manual-src/system_manual.html](docs/manual-src/system_manual.html), and the rebuild command is at the top of that file.

## Getting started

You need **Python 3.10+** and **Node.js 20+**.

### 1. Backend (terminal 1)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # optional: change port, database path, CORS origins
python seed.py                     # optional: adds 5 sample reports
python app.py                      # API on http://127.0.0.1:5000
```

Want a fuller demo? With the backend running, load 22 more realistic reports from around campus
(added through the API, 4 of them claimed; safe to run twice):

```bash
python scripts/load_demo_data.py
```

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev                        # app on http://localhost:5173
```

Open **http://localhost:5173**. In development, Vite forwards `/api` requests to Flask.

> [!TIP]
> **On a Mac?** AirPlay Receiver also uses port 5000, so `http://localhost:5000` can reach AirPlay
> (403, empty page) instead of Flask. Use **`http://127.0.0.1:5000`** for the API and in Postman.
> The frontend already does. You can also turn AirPlay Receiver off in
> *System Settings → General → AirDrop & Handoff*.

> [!NOTE]
> No backend running? `npm run dev:mock` starts the frontend on fake data that behaves like the real API.

## API

Base URL: `http://127.0.0.1:5000`. Everything is JSON.

| Method | Path | Success | Errors |
|---|---|---|---|
| `GET` | `/api/reports?q=&category=&type=&status=` | `200` + list, newest first | `400` bad `type` or `status` filter |
| `GET` | `/api/reports/<id>` | `200` + report | `404` |
| `POST` | `/api/reports` | `201` + new report | `400` |
| `PUT` | `/api/reports/<id>` | `200` + updated report | `400`, `404` |
| `PATCH` | `/api/reports/<id>/claim` | `200`, `status` becomes `claimed` | `404` |
| `DELETE` | `/api/reports/<id>` | `200` + `{"message": ...}` | `404` |

<details>
<summary><b>Report fields</b></summary>

| Field | Type | Rules |
|---|---|---|
| `id` | number | Set by the server |
| `type` | text | `lost` or `found` |
| `item_name` | text | Required, max 100 characters |
| `category` | text | Required, max 50 |
| `description` | text | Required, max 1000 |
| `location` | text | Required, max 200 |
| `date` | text | Required, `YYYY-MM-DD`, not in the future |
| `contact_email` | text | Required, valid email, max 254 |
| `status` | text | `open` or `claimed`; set by the server |
| `created_at` | text | Set by the server (UTC) |

</details>

<details>
<summary><b>Example: create a report</b></summary>

```bash
curl -X POST http://127.0.0.1:5000/api/reports \
  -H "Content-Type: application/json" \
  -d '{"type":"found","item_name":"Gray Hoodie","category":"Clothing",
       "description":"Size medium, left on a chair.","location":"Magruder Hall",
       "date":"2026-11-18","contact_email":"student4@example.com"}'
```

`201 Created`
```json
{
  "id": 6, "type": "found", "item_name": "Gray Hoodie", "category": "Clothing",
  "description": "Size medium, left on a chair.", "location": "Magruder Hall",
  "date": "2026-11-18", "contact_email": "student4@example.com",
  "status": "open", "created_at": "2026-11-28 18:04:11"
}
```

</details>

<details>
<summary><b>Example: validation error</b></summary>

`POST /api/reports` with a bad email and a future date returns `400 Bad Request`:
```json
{
  "error": "Validation failed.",
  "details": {
    "contact_email": "contact_email is not a valid email address.",
    "date": "date cannot be in the future."
  }
}
```

</details>

## Testing

| What | Tool | Run it |
|---|---|---|
| Backend unit tests (31) | pytest | `cd backend && python -m pytest -v` |
| API tests, every endpoint and error (31 requests) | Postman / Newman | `npx newman run tests/postman/campus-lost-and-found.postman_collection.json` |
| Frontend unit tests | Vitest | `cd frontend && npm test` |
| Browser tests against the real backend, desktop + phone, plus accessibility scans (axe-core) | Playwright | `cd frontend && npm run test:e2e` |

All of them run on every pull request through GitHub Actions. **[docs/TESTING.md](docs/TESTING.md)** maps each
scenario in our proposal to its tests and includes the live demo script.

## Project structure

```
Campus-Lost-and-Found/
├── backend/
│   ├── app.py              Flask API: routes, validation, SQLite
│   ├── seed.py             adds 5 sample reports
│   ├── tests/test_api.py   pytest suite
│   └── .env.example        settings (port, database path, CORS)
├── frontend/
│   ├── src/api/            every API call in one place
│   ├── src/pages/          Landing, Records (table + ticket), Log item, Edit, 404
│   ├── src/components/     ticket panel, form, stamp, chips, toast
│   └── e2e/                Playwright browser tests
├── scripts/
│   └── load_demo_data.py   loads demo reports through the API
├── tests/postman/          Postman collection
├── docs/
│   ├── TESTING.md          test plan, demo script, evidence checklist
│   ├── PRESENTATION_SLIDES.pdf  final presentation (17 slides)
│   ├── USER_MANUAL.pdf     user's manual (4 use cases)
│   ├── SYSTEM_MANUAL.pdf   system manual (architecture, setup, testing, deployment)
│   └── screenshots/
└── .github/workflows/      CI
```

## Team

| Member | Proposal | Build | Links |
|---|---|---|---|
| Betel Gurara | Project overview and problem | | [GitHub](https://github.com/BetelJambo-tech) · [LinkedIn](https://www.linkedin.com/in/betel-gurara/) |
| Saron Gebremichael | User workflow, minimum working version | System Design, System Workflow, User's Manual | [GitHub](https://github.com/Saron292) · [LinkedIn](https://www.linkedin.com/in/saron-gebremichael/) |
| Ocean Panta | Technologies and architecture | Backend: Flask API, database, pytest suite | [GitHub](https://github.com/ocean985) · [LinkedIn](https://www.linkedin.com/in/ocean-panta-65971a35b/) |
| Tutu Mtetwa | Testing, work plan, coordination, AI use | Frontend, Postman collection, CI | [GitHub](https://github.com/tutumtetwa) · [LinkedIn](https://www.linkedin.com/in/tutu-mtetwa/) |
| Eyael Lera | Testing, work plan, coordination, AI use | Testing, live demo | [GitHub](https://github.com/Eyael-l) · [LinkedIn](https://www.linkedin.com/in/eyaelmlera/) |

The site also has a [team page](https://campus-lost-found-cs315.vercel.app/team).

**How we work:** each feature goes on its own branch and into a pull request, and another member reviews it before it's merged.
No one pushes straight to `main`. Secrets go in `backend/.env`, which git ignores.

## Use of generative AI

As planned in our proposal, team members used AI tools (ChatGPT, Claude and GitHub Copilot, depending on the
member) for brainstorming, explaining errors and unfamiliar code, debugging, suggesting test cases and
proofreading. Claude was used to help build the frontend, the Postman collection and this documentation.
The member who added AI-assisted code reviewed, tested and understood it before opening a pull request,
and no passwords, keys or personal data were shared with AI tools. The final report lists the tools in more detail.
