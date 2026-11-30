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
| `npm run test:e2e` | Browser tests (Playwright) against the real backend, desktop + phone size, including axe-core accessibility scans |
| `npm run build` | Type-check and build to `dist/` |

First time running e2e tests: `npx playwright install chromium`.
The e2e tests create their own report and delete it at the end, so your data is left as it was.

## Screens

| URL | Screen | API calls |
|---|---|---|
| `/` | Landing: live totals, latest ticket, how it works, recently logged, 3D campus map | `GET /api/reports` |
| `/records` | Records: desk totals, search, Lost/Found, category, Open/Claimed, sortable table | `GET /api/reports` (totals) and `GET /api/reports?q=&type=&category=` (table) |
| `/reports/:id` | Records with the ticket panel open (full screen on phones): details, email, mark claimed, edit, delete | `GET /api/reports/:id`, `PATCH /claim`, `DELETE` |
| `/reports/new` | Log item form | `POST /api/reports` |
| `/reports/:id/edit` | Edit form | `GET`, `PUT /api/reports/:id` |
| anything else | Not found | |

Filters and sorting live in the URL (`/records?type=lost&status=open&sort=date&dir=asc`), so a view can be bookmarked.
`q`, `type` and `category` are sent to the backend; `status` and sorting are applied in the browser.

## Design

Built as the desk's claim-ticket system: every report is a numbered ticket (`LF-0005` = row id 5).
Navy header and navy-framed panels with square corners, ticket numbers and dates in carbon purple, red only for delete.
The desk totals are tabs on top of the table and double as filters.
Claiming a ticket stamps it *Claimed* and turns it into a lilac carbon copy; deleting stamps it *Void*
and tears a red hatched edge before the row is removed. The stamps are SVG impressions (`components/Stamp.tsx`).
Three bundled typefaces (they work offline): Unbounded for headlines, Figtree for reading, JetBrains Mono for ticket numbers and counts.
Found items are green and lost items cobalt; there is no orange or cream anywhere. Colors are CSS variables at the top of `src/index.css`.
The landing hero is built in three depths under one light from the upper left: the campus in 3D far back, the latest ticket
standing on a plinth in the middle, and the header in front.

The campus is real: building footprints, streets and fields come from OpenStreetMap (© OpenStreetMap contributors, ODbL),
saved as `src/data/campus.json` in metres. Heights are estimated from floor counts. `components/Campus3D.tsx` extrudes the
footprints with three.js, lights them with one directional light that casts every shadow, and stands a pin on each building
with open tickets. three.js loads as a separate chunk only on the landing page. Without WebGL the page still works:
the hot-spot list beside the map carries the same numbers.
Motion (counts ticking up, the ticket tearing open, rows settling in, sections revealing) is short and switches off when the system asks for reduced motion.

## How it handles errors

- **Form validation** runs in the browser first, using the same rules as `validate_report()` in `backend/app.py`
  (required fields, email format, no future dates, length limits).
- If the backend still returns **400**, the messages in `details` show under the matching fields.
- **404** from the API shows the "No ticket on file" page.
- If the backend is down, the table shows "Can't reach the records" with a **Try again** button.

## Code map

```
src/
  api/reports.ts          every API call in one place (fetch + error handling)
  api/errors.ts           ApiError (status + per-field details)
  api/mock.ts             fake backend for `npm run dev:mock`
  types.ts                Report type + category list (matches the database columns)
  validation.ts           form rules, mirrors the backend
  format.ts               dates and ticket numbers
  pages/Home.tsx          landing page (all figures come live from the API)
  pages/Records.tsx       totals, filters, sortable table; opens the ticket panel
  campus.ts               campus buildings and the words a report's location is matched on
  data/campus.json        Truman building footprints, streets and fields from OpenStreetMap
  components/Campus3D     the campus in 3D (three.js): one light, shadows, pins per building
  components/CampusMap    3D map section with the hot-spot list (works without WebGL)
  hooks/motion.ts         count-up numbers and scroll reveal (off with reduced motion)
  components/TicketPanel  one ticket: details, claim, edit, delete (with confirm)
  components/ReportForm   log / edit form
  components/             Stamp, Chips, CategoryIcon, Toast
  index.css               all styles; colors are variables at the top
e2e/reports.spec.ts       Playwright end-to-end tests
e2e/accessibility.spec.ts axe-core accessibility scans of every screen
```
