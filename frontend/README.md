# Frontend

React 19 + TypeScript, built with Vite (same setup as HW4). Talks to the Flask API in [`../backend`](../backend).

## Run it

Start the backend first (see the main README), then:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Vite forwards every `/api/...` request to Flask at `http://127.0.0.1:5000`.

> **Mac users:** macOS AirPlay Receiver also listens on port 5000. That's why the proxy uses
> `127.0.0.1` and not `localhost`. If the backend runs on another port:
> `BACKEND_URL=http://127.0.0.1:5001 npm run dev`

**No backend handy?** `npm run dev:mock` runs the UI on fake in-memory data that behaves like the real API
(same sample reports as `backend/seed.py`, same 400/404 responses).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 5173 (uses the real backend) |
| `npm run dev:mock` | Dev server with fake data, no backend needed |
| `npm test` | Unit tests (Vitest): validation rules, date formatting, mock API contract |
| `npm run test:e2e` | Browser tests (Playwright) against the real backend, desktop + phone size |
| `npm run build` | Type-check and build to `dist/` |

First time running e2e tests: `npx playwright install chromium`.
The e2e tests create their own report and delete it at the end, so your data is left as it was.

## Pages

| URL | Page | API calls |
|---|---|---|
| `/` | Search, Lost/Found tabs, category filter, report cards | `GET /api/reports?q=&type=&category=` |
| `/reports/new` | Post a report | `POST /api/reports` |
| `/reports/:id` | Report details, email the poster, mark claimed, edit, delete | `GET`, `PATCH /claim`, `DELETE` |
| `/reports/:id/edit` | Edit form | `GET`, `PUT /api/reports/:id` |
| anything else | 404 page | |

Filters live in the URL (`/?type=found&category=Keys`), so a search can be bookmarked or shared.

## How it handles errors

- **Form validation** runs in the browser first, using the same rules as `validate_report()` in `backend/app.py`
  (required fields, email format, no future dates, length limits).
- If the backend still returns **400**, the messages in `details` show under the matching fields.
- **404** from the API shows the "lost too" page.
- If the backend is down, the list shows "Couldn't load reports" with a **Try again** button.

## Code map

```
src/
  api/reports.ts        every API call in one place (fetch + error handling)
  api/errors.ts         ApiError (status + per-field details)
  api/mock.ts           fake backend for `npm run dev:mock`
  types.ts              Report type + category list (matches the database columns)
  validation.ts         form rules, mirrors the backend
  format.ts             date display helpers
  components/           ReportForm, ReportCard, CategoryIcon, Badges, Toast
  pages/                one file per page
  index.css             all styles; colors are CSS variables at the top (light + dark mode)
e2e/reports.spec.ts     Playwright end-to-end tests
```
