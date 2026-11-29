# Testing

How we show the app works, following Section 6 of our proposal: every CRUD operation end to end,
with the request, the response and the database change, plus invalid input and persistence.

## Summary

| Layer | Tool | What it checks | Count | Run with |
|---|---|---|---|---|
| Backend unit tests | pytest | Every route, validation rule and error code, on a throwaway database | 28 tests | `cd backend && python -m pytest -v` |
| API tests | Postman / Newman | Every endpoint over real HTTP, including all 400/404/405 cases | 31 requests, 110 checks | `npx newman run tests/postman/campus-lost-and-found.postman_collection.json` |
| Frontend unit tests | Vitest | Form validation matches the backend, date display, mock API | 13 tests | `cd frontend && npm test` |
| End-to-end tests | Playwright | A real browser drives the real app + backend, desktop and phone, plus axe-core accessibility scans of every screen | 15 tests × 2 screen sizes | `cd frontend && npm run test:e2e` |

All of these run automatically on every pull request (GitHub Actions, `.github/workflows/tests.yml`).

> The API tests and e2e tests need the backend running: `cd backend && python app.py`.
> They create their own report and delete it at the end, so the database is left as it was.

## Proposal Section 6, scenario by scenario

| Proposal scenario | Expected | Where it's tested |
|---|---|---|
| **Create:** submit a new report through the form | 201, new row, shows in the list without a manual refresh | Postman *1. Create → Create a valid report*; e2e *full CRUD*; pytest `test_create_returns_201_and_report` |
| **Read:** list, open one, search, filter by lost/found and category | Results match the database, newest first | Postman *2. Read* (10 requests); e2e *records table matches the database…* and *full CRUD*; pytest `test_list_*`, `test_search_filter`, `test_get_one` |
| **Update:** edit details | 200, change survives a reload | Postman *Edit report* + *Edit was saved*; e2e *full CRUD* reloads the page; pytest `test_update` |
| **Update:** mark as claimed | 200, `status` becomes `claimed` | Postman *Mark as claimed*; e2e *full CRUD*; pytest `test_claim` |
| **Delete** | 200 + message, then 404 | Postman *4. Delete*; e2e *full CRUD*; pytest `test_delete` |
| **Invalid input:** missing fields, bad email, future date | Form shows a clear message; backend still returns 400 if the form is bypassed | e2e *form blocks bad input* + *backend rejects bad data even if the form is bypassed*; Postman *1. Create* (9 bad-input requests); pytest `test_create_*_returns_400` |
| **Unknown id** | 404 | Postman *Get/Edit/Claim/Delete unknown id*; e2e *unknown tickets and pages show the not-found page* |
| **Persistence:** restart the server, data is still there | Reports still there | pytest `test_data_survives_app_restart`; manual step 8 below |
| Extra: SQL injection in search | Treated as plain text | Postman *SQL injection in search is just text*; pytest `test_search_input_is_not_sql_injection` |

## Live demo script (about 4 minutes)

Before presenting: `cd backend && python seed.py && python app.py`, then in another terminal `python scripts/load_demo_data.py` (22 more reports so the totals and map look lived-in), then `cd frontend && npm run dev`.
Open http://localhost:5173 with **DevTools → Network** open (filter: `Fetch/XHR`) so the class sees each request.

| # | Do this | Point out |
|---|---|---|
| 1 | Open the landing page, then **Open the records** | `GET /api/reports` → 200, JSON list, newest first; live totals on the landing page match the desk totals |
| 2 | Click **Lost**, pick **Keys**, then type `toyota` | Request changes to `?q=toyota&type=lost&category=Keys` |
| 3 | **Log item** → click *Create ticket* with the form empty | Messages under each field, **no request sent** (browser validation) |
| 4 | Fill it in and create | `POST /api/reports` → **201**, the new ticket opens (e.g. `LF-0006`) |
| 5 | Show the database (below) | New row is there |
| 6 | **Edit** → change the name → save; then **Mark as claimed** | `PUT` → 200, `PATCH /claim` → 200, ticket gets the *Claimed* stamp |
| 7 | **Delete** → confirm | `DELETE` → 200, *Void* stamp, toast "…was deleted"; open the old URL → "No ticket on file" |
| 8 | Stop Flask (Ctrl+C), start it again, refresh | Reports are still there (SQLite file) |
| 9 | Postman: send *Bad email → 400* | Backend rejects it even without the frontend: `{"error": "Validation failed.", "details": {...}}` |

**Show the database** (before and after steps 4, 6 and 7):

```bash
sqlite3 backend/lostfound.db "SELECT id, type, item_name, status FROM reports ORDER BY id DESC;"
```

Or open `backend/lostfound.db` in [DB Browser for SQLite](https://sqlitebrowser.org/).

## Evidence for the final report

| Evidence | Where |
|---|---|
| Postman collection | `tests/postman/campus-lost-and-found.postman_collection.json` (import into Postman) |
| Postman run results | Postman → Run collection → screenshot of the summary (31 requests, 110 passed) |
| App screenshots | `docs/screenshots/` |
| DevTools Network screenshots | Take during demo steps 1, 4, 6, 7 (request + JSON response) |
| Database before/after | Terminal screenshots of the `sqlite3` query above |
| Automated test runs | GitHub → Actions tab → latest run |
| Backup demo video | Record the demo script above (QuickTime → New Screen Recording) |

## Using the Postman collection

1. Postman → **Import** → choose `tests/postman/campus-lost-and-found.postman_collection.json`
2. Start the backend (`python app.py`)
3. Right-click the collection → **Run collection** → **Run**. Run it in order: request 1 creates the report the others use.

`baseUrl` is `http://127.0.0.1:5000`. Keep it as `127.0.0.1`: on Macs, AirPlay Receiver also listens on
port 5000, and `localhost:5000` can reach AirPlay instead of Flask (you'll get a 403 with no body).
To free the port anyway: System Settings → General → AirDrop & Handoff → turn off **AirPlay Receiver**.
