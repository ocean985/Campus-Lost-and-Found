"""
Loads realistic demo reports into the running app THROUGH THE API
(POST /api/reports, then PATCH /claim for a few), so it exercises the same
endpoints the frontend uses and never touches the database file directly.

Usage (backend must be running):
    python scripts/load_demo_data.py
    python scripts/load_demo_data.py --base-url http://127.0.0.1:5001

Safe to run twice: reports whose item name is already on file are skipped.
Standard library only, nothing to install.
"""

import argparse
import json
import sys
import urllib.error
import urllib.request

# (type, item_name, category, description, location, date, contact_email, claimed)
DEMO_REPORTS = [
    ("found", "Black North Face Backpack", "Bags", "Black backpack with a chemistry lab manual and a blue water bottle in the side pocket.", "Pickler Memorial Library, 2nd floor", "2026-11-03", "desk.pickler@example.com", True),
    ("lost", "AirPods Pro Case", "Electronics", "White AirPods Pro case with a small purple sticker on the back. Left earbud missing.", "Magruder Hall 2001", "2026-11-05", "jpark@example.com", False),
    ("found", "Student ID Card", "ID / Cards", "Truman student ID, last name starts with M. Turned in at the front desk.", "Student Union Building", "2026-11-06", "sub.info@example.com", True),
    ("lost", "Silver Ring", "Jewelry", "Thin silver band with a small engraved star on the inside. Sentimental value.", "REC Center locker room", "2026-11-07", "aokafor@example.com", False),
    ("found", "Green Hydro Flask", "Water Bottle", "40 oz green Hydro Flask, dented near the bottom, national parks stickers.", "Violette Hall 1000", "2026-11-09", "violette.office@example.com", False),
    ("lost", "Calculus Textbook", "Books", "Stewart Calculus, 9th edition. Name written inside the front cover.", "Ophelia Parrish", "2026-11-10", "lnguyen@example.com", False),
    ("found", "Car Keys on Lanyard", "Keys", "Honda key fob plus two small keys on a purple Truman lanyard.", "Kirk Building", "2026-11-11", "desk.kirk@example.com", False),
    ("found", "Gray Beanie", "Clothing", "Knit gray beanie with a pom-pom. Left on a bench outside.", "Centennial Hall", "2026-11-12", "centennial.desk@example.com", False),
    ("lost", "MacBook Charger", "Electronics", "USB-C MacBook charger with a white cable wrapped in green tape.", "Baldwin Hall 102", "2026-11-13", "rsmith@example.com", True),
    ("found", "Umbrella (Navy, Compact)", "Umbrella", "Compact navy umbrella with a wooden handle.", "McClain Hall", "2026-11-14", "mcclain.office@example.com", False),
    ("lost", "Prescription Glasses", "Other", "Black rectangular frames in a brown hard case.", "Health Sciences Building", "2026-11-16", "kbrown@example.com", False),
    ("found", "Wireless Mouse", "Electronics", "Logitech wireless mouse, gray, USB receiver still inside.", "Pickler Memorial Library, computer lab", "2026-11-17", "desk.pickler@example.com", False),
    ("lost", "Denim Jacket", "Clothing", "Light-wash denim jacket with a pin of a cat on the collar.", "Ryle Hall lounge", "2026-11-18", "tlee@example.com", False),
    ("found", "Room Key", "Keys", "Single silver key on a ring with a red tag, no name.", "Missouri Hall", "2026-11-19", "reslife.desk@example.com", False),
    ("lost", "Spiral Notebook", "Books", "Five-subject notebook, orange cover, Biology notes.", "Pershing Building", "2026-11-20", "dgarcia@example.com", False),
    ("found", "Tumbler with Straw", "Water Bottle", "Pink Stanley-style tumbler with a straw lid.", "Stokes Stadium bleachers", "2026-11-21", "athletics.desk@example.com", False),
    ("found", "Bluetooth Speaker", "Electronics", "Small black JBL speaker, still has some charge.", "BNB Hall", "2026-11-22", "reslife.desk@example.com", True),
    ("lost", "Bracelet", "Jewelry", "Beaded bracelet, purple and white beads.", "Dobson Hall", "2026-11-23", "pwhite@example.com", False),
    ("found", "Black Wallet", "ID / Cards", "Black leather wallet with a debit card and a gym card, no cash.", "General Services Building", "2026-11-24", "gsb.front@example.com", False),
    ("lost", "Tote Bag", "Bags", "Canvas tote with a sunflower print, has a library book inside.", "Barnett Hall", "2026-11-25", "egreen@example.com", False),
    ("found", "Scarf", "Clothing", "Long plaid scarf, red and green.", "Student Union Building, food court", "2026-11-26", "sub.info@example.com", False),
    ("lost", "Graphing Calculator", "Electronics", "TI-84 Plus CE, blue, initials J.R. scratched on the back.", "Violette Hall 1236", "2026-11-27", "jrivera@example.com", False),
]


def call(method, url, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as res:
        return json.load(res)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    # 127.0.0.1, not localhost: on Macs, AirPlay Receiver also listens on port 5000
    parser.add_argument("--base-url", default="http://127.0.0.1:5000")
    args = parser.parse_args()
    api = args.base_url.rstrip("/") + "/api/reports"

    try:
        existing = {r["item_name"].lower() for r in call("GET", api)}
    except (urllib.error.URLError, OSError) as e:
        sys.exit(f"Can't reach the API at {api} ({e}). Start the backend first: cd backend && python app.py")

    added = claimed = skipped = 0
    for type_, name, category, description, location, date, email, is_claimed in DEMO_REPORTS:
        if name.lower() in existing:
            skipped += 1
            continue
        report = call("POST", api, {
            "type": type_, "item_name": name, "category": category, "description": description,
            "location": location, "date": date, "contact_email": email,
        })
        added += 1
        if is_claimed:
            call("PATCH", f"{api}/{report['id']}/claim")
            claimed += 1

    print(f"Added {added} demo reports ({claimed} marked claimed), skipped {skipped} already on file.")


if __name__ == "__main__":
    main()
