# few sample reports in the database (only adds data when the table is empty {no duplicates while rerunning})

import sqlite3

from app import create_app

# each tuple = 1 report (same order as INSERT columns)
#  the insert column has basically (type, item_name, category, description, location, date, contact_email)
SAMPLE_REPORTS = [
    ("lost", "Black Umbrella", "Umbrella", "Black Umbrella with Truman Logo in Presidential room", "Pickler Memorial Library", "2026-11-10", "student1@example.com"),
    ("found", "Blue Water Bottle", "Water Bottle", "Blue Oala Water Bottle with flamingo sticker", "Violette Hall 1236", "2026-11-12", "student2@example.com"),
    ("lost", "Car Keys", "Keys", "Toyota key fob on a red lanyard.", "Student Union Building", "2026-11-15", "student3@example.com"),
    ("found", "Gray Hoodie", "Clothing", "Gray hoodie, size medium, left on a chair.", "Magruder Hall", "2026-11-18", "student4@example.com"),
    ("lost", "Scientific Calculator", "Electronics", "TI-84 calculator with initials on the back.", "Ophelia Parrish", "2026-11-20", "student5@example.com"),
]


def main():
    # create_app also makes sure the reports table exists
    app = create_app()
    conn = sqlite3.connect(app.config["DATABASE"])
    try:
        # counts the rows first (prevents adding samples again)
        count = conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
        if count > 0:
            print(f"Table already has {count} reports, nothing added.")
            return
        # runs the same INSERT once for every tuple in the list
        conn.executemany(
            "INSERT INTO reports "
            "(type, item_name, category, description, location, date, contact_email) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            SAMPLE_REPORTS,
        )
        conn.commit()
        print(f"Added {len(SAMPLE_REPORTS)} sample reports.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
