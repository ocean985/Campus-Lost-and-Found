# System Workflow

Campus Lost & Found helps campus users log lost or found items, search existing
reports, and record when an item has been returned. Each report appears in the
app as a numbered ticket.

## 1. Log a lost or found item

1. Select **Log item** and choose **Lost** or **Found**.
2. Enter the item name, category, description, location, date, and contact email.
3. Select **Create ticket**. If a field is invalid, the form shows what needs
   to be corrected.
4. When the report is saved, the app opens the new ticket with status **Open**.

## 2. Find and open a ticket

1. Go to **Records**.
2. Search by item name, description, or location. Use the type, category, and
   status filters to narrow the results.
3. Select a ticket to view its details. The email link opens your email app
   so you can contact the person listed on the report.

## 3. Update, claim, or delete a ticket

- **Edit.** Open the ticket, select **Edit**, change the details, and save.
  The app returns to the updated ticket.
- **Mark as claimed.** After the item is returned, select **Mark as claimed**.
  The ticket stays in the records and appears under **Returned**.
- **Delete.** Select **Delete** and confirm. The app permanently removes the
  ticket from the records.

## Ticket lifecycle

```mermaid
flowchart TD
    Start([Open Campus Lost & Found]) --> Home["Home page shows ticket totals, recent reports, and the campus map"]
    Home --> Next{"What does the user want to do?"}

    Next -->|Log a lost or found item| Form["Enter item details, location, date, and contact email"]
    Form --> Submit["Submit report"]
    Submit --> Valid{"Does the report pass validation?"}
    Valid -->|No| Fix["Show errors so the user can correct the form"]
    Fix --> Form
    Valid -->|Yes| Create["Save a new ticket with Open status"]
    Create --> Ticket["Open the ticket details"]

    Next -->|Browse existing reports| Records["Open Records"]
    Records --> Search["Browse, search, filter, or sort reports"]
    Search --> Match{"Any matching reports?"}
    Match -->|No| Empty["Show empty results"]
    Empty --> Search
    Match -->|Yes| Select["Select a ticket"]
    Select --> Found{"Does the ticket still exist?"}
    Found -->|No| Missing["Show ticket not found"]
    Missing --> Records
    Found -->|Yes| Ticket

    Ticket --> Action{"What does the user want to do?"}
    Action -->|Contact reporter| Email["Open the user's email app"]
    Action -->|Edit details| Edit["Edit the report and submit changes"]
    Edit --> EditValid{"Do the changes pass validation?"}
    EditValid -->|No| EditErrors["Show form errors"]
    EditErrors --> Edit
    EditValid -->|Yes| Save["Save changes"]
    Save --> Ticket

    Action -->|Mark as claimed after pickup| Claim["Set status to Claimed so it appears under Returned"]
    Claim --> Ticket

    Action -->|Delete ticket| Confirm{"Confirm deletion?"}
    Confirm -->|Cancel| Ticket
    Confirm -->|Delete| Delete["Permanently remove the report"]
    Delete --> Records

    Action -->|Back to Records| Records
```