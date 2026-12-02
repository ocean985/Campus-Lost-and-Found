# System Design

Campus Lost & Found uses a React and TypeScript frontend, a Flask REST API,
and a SQLite database. The frontend handles the user interface, Flask
validates requests and applies changes, and SQLite stores the reports.

## Architecture

```mermaid
flowchart LR
    User[Campus user] --> UI[React and TypeScript frontend]
    UI <-->|HTTP and JSON| API[Flask REST API]
    API <-->|SQL| DB[(SQLite reports table)]
```

- **Frontend.** The landing page, records list, ticket panel, and report forms
  run in the browser. API calls are defined in
  [`frontend/src/api/reports.ts`](../frontend/src/api/reports.ts).
- **Backend.** [`backend/app.py`](../backend/app.py) defines the API routes,
  validates incoming data, and reads and writes SQLite.
- **Database.** Each ticket is stored as one row in the `reports` table.

## Data model

| Fields | Purpose |
|---|---|
| `id` | Numeric primary key assigned by SQLite. The UI formats it as a ticket number such as `LF-0006`. |
| `type` | Whether the item was `lost` or `found`. |
| `item_name`, `category`, `description`, `location`, `date`, `contact_email` | Details provided by the user. |
| `status` | Starts as `open` and changes to `claimed` when the ticket is marked as claimed. |
| `created_at` | Timestamp set when SQLite creates the row. |

## API

| Method and path | Operation |
|---|---|
| `GET /api/reports` | List or search reports. |
| `GET /api/reports/<id>` | Get one report. |
| `POST /api/reports` | Create a report. |
| `PUT /api/reports/<id>` | Update a report's details. |
| `PATCH /api/reports/<id>/claim` | Mark a report as claimed. |
| `DELETE /api/reports/<id>` | Permanently delete a report. |

The Records page sends keyword, type, and category filters to Flask. It
applies status filtering and column sorting in the browser. Flask also
supports a status filter for direct API requests.

## Example request flow

1. The user submits the **Log item** form.
2. React validates the form and sends JSON to `POST /api/reports`.
3. Flask validates the request again. If validation fails, it returns
   `400 Bad Request` with field errors for the form to display.
4. If validation passes, Flask inserts the report into SQLite and returns
   the saved row with `201 Created`.
5. React uses the returned ID to open the ticket.

## Deployment

In local development, Vite forwards `/api` requests to Flask. In the
deployed demo, Vercel serves the frontend and forwards API requests to
Flask on Fly.io. The SQLite database lives on a persistent Fly.io volume.
The demo has no user accounts, so anyone with access can change reports.