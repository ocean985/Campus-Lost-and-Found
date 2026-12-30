#automated tests for the Lost and Found API (each test uses a brand new temporary database [real lostfound.db is never touched]

import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

#let tests import app.py 
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app  

# one field at a time is changes so we can test the bad input
def good_report(**changes):
    report = {
        "type": "lost",
        "item_name": "Black Umbrella",
        "category": "Umbrella",
        "description": "Black Umbrella with Truman Logo in Presidential room",
        "location": "Library",
        "date": "2026-11-10",
        "contact_email": "test@example.com",
    }
    report.update(changes)
    return report


class ApiTests(unittest.TestCase):
    # runs before every test (makes a new temporary database and app)
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp.name) / "test.db"
        self.app = create_app(self.db_path)
        self.client = self.app.test_client()

    #runs after every test and deletes the temporary database
    def tearDown(self):
        self.tmp.cleanup()

    #lets each test post a report in one line
    def create(self, **changes):
        return self.client.post("/api/reports", json=good_report(**changes))

    # create a good report (201, id 1 and status open)
    def test_create_returns_201_and_report(self):
        res = self.create()
        self.assertEqual(res.status_code, 201)
        body = res.get_json()
        self.assertEqual(body["id"], 1)
        self.assertEqual(body["status"], "open")
        self.assertEqual(body["item_name"], "Black Umbrella")

    #leaving out a required field (400 code that names the field)
    def test_create_missing_field_returns_400(self):
        data = good_report()
        del data["location"]
        res = self.client.post("/api/reports", json=data)
        self.assertEqual(res.status_code, 400)
        self.assertIn("location", res.get_json()["details"])

    #field with only spaces (empty)
    def test_create_blank_field_returns_400(self):
        res = self.create(item_name="   ")
        self.assertEqual(res.status_code, 400)
        self.assertIn("item_name", res.get_json()["details"])

    #email without a proper format (rejected)
    def test_create_bad_email_returns_400(self):
        res = self.create(contact_email="not-an-email")
        self.assertEqual(res.status_code, 400)
        self.assertIn("contact_email", res.get_json()["details"])

    # date after today(rejected)
    def test_create_future_date_returns_400(self):
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        res = self.create(date=tomorrow)
        self.assertEqual(res.status_code, 400)
        self.assertIn("date", res.get_json()["details"])

    #wrong format or fake dates (rejected)
    def test_create_bad_date_format_returns_400(self):
        for bad in ["11/10/2026", "2026-13-45", "yesterday"]:
            res = self.create(date=bad)
            self.assertEqual(res.status_code, 400, bad)

    # type can only be lost or found
    def test_create_bad_type_returns_400(self):
        res = self.create(type="stolen")
        self.assertEqual(res.status_code, 400)
        self.assertIn("type", res.get_json()["details"])

    # 101 characters (over max_length)
    def test_create_too_long_returns_400(self):
        res = self.create(item_name="x" * 101)
        self.assertEqual(res.status_code, 400)

    # text that is not JSON (400 code) (server still works)
    def test_create_invalid_json_returns_400(self):
        res = self.client.post(
            "/api/reports", data="this is not json",
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 400)

    #number where text is expected (rejected)
    def test_create_non_string_field_returns_400(self):
        res = self.create(item_name=123)
        self.assertEqual(res.status_code, 400)

    # read new empty database (empty list)
    def test_list_empty(self):
        res = self.client.get("/api/reports")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), [])

    # newest report first
    def test_list_returns_newest_first(self):
        self.create(item_name="First")
        self.create(item_name="Second")
        names = [r["item_name"] for r in self.client.get("/api/reports").get_json()]
        self.assertEqual(names, ["Second", "First"])

    # asking for 1 report by id should return it
    def test_get_one(self):
        self.create()
        res = self.client.get("/api/reports/1")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["id"], 1)

    # an id that does not exist (404 code)
    def test_get_missing_returns_404(self):
        res = self.client.get("/api/reports/999")
        self.assertEqual(res.status_code, 404)
        self.assertIn("error", res.get_json())

    # checks the keyword search and the type/category filters (alone and together)
    def test_search_filter(self):
        self.create(type="lost", item_name="Black Wallet", category="Wallet")
        self.create(type="found", item_name="Blue Bottle", category="Water Bottle",
                    description="Hydro flask", location="Violette Hall")
        self.create(type="found", item_name="Car Keys", category="Keys",
                    description="Toyota key fob")

        def names(query):
            res = self.client.get("/api/reports" + query)
            self.assertEqual(res.status_code, 200)
            return sorted(r["item_name"] for r in res.get_json())

        self.assertEqual(names("?q=wallet"), ["Black Wallet"])
        self.assertEqual(names("?q=violette"), ["Blue Bottle"])  # matches location
        self.assertEqual(names("?type=found"), ["Blue Bottle", "Car Keys"])
        self.assertEqual(names("?category=keys"), ["Car Keys"])  # not case sensitive
        self.assertEqual(names("?type=found&category=Keys"), ["Car Keys"])
        self.assertEqual(names("?q=nothingmatchesthis"), [])

    #type filter that is not lost/found (400)
    def test_filter_bad_type_returns_400(self):
        res = self.client.get("/api/reports?type=stolen")
        self.assertEqual(res.status_code, 400)

    # weird SQL search should match nothing and not mess with the table
    def test_search_input_is_not_sql_injection(self):
        self.create()
        res = self.client.get("/api/reports?q=' OR '1'='1")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), [])
        # table must still be there and still have the row
        self.assertEqual(len(self.client.get("/api/reports").get_json()), 1)

    # status filter: open, claimed, alone and with another filter, any case
    def test_status_filter(self):
        self.create(item_name="Black Wallet")
        self.create(item_name="Car Keys", type="found")
        self.client.patch("/api/reports/1/claim")

        def names(query):
            res = self.client.get("/api/reports" + query)
            self.assertEqual(res.status_code, 200)
            return sorted(r["item_name"] for r in res.get_json())

        self.assertEqual(names("?status=claimed"), ["Black Wallet"])
        self.assertEqual(names("?status=open"), ["Car Keys"])
        self.assertEqual(names("?status=OPEN"), ["Car Keys"])  # not case sensitive
        self.assertEqual(names("?status=open&type=lost"), [])

    # status filter that is not open/claimed (400 that names the field)
    def test_filter_bad_status_returns_400(self):
        res = self.client.get("/api/reports?status=lost")
        self.assertEqual(res.status_code, 400)
        self.assertIn("status", res.get_json()["details"])

    # % _ and \ in a search are plain characters, not LIKE wildcards
    def test_search_wildcards_are_literal(self):
        self.create(item_name="100% Cotton Hoodie")
        self.create(item_name="my_keys")
        self.create(item_name="mykeys")
        self.create(item_name="Back\\Slash Bag")

        def names(q):
            res = self.client.get("/api/reports", query_string={"q": q})
            self.assertEqual(res.status_code, 200)
            return sorted(r["item_name"] for r in res.get_json())

        self.assertEqual(names("%"), ["100% Cotton Hoodie"])
        self.assertEqual(names("100%"), ["100% Cotton Hoodie"])
        self.assertEqual(names("my_"), ["my_keys"])
        self.assertEqual(names("_"), ["my_keys"])
        self.assertEqual(names("\\"), ["Back\\Slash Bag"])
        self.assertEqual(names("keys"), ["my_keys", "mykeys"])  # normal search still works

    # editing a report has to change it and save
    def test_update(self):
        self.create()
        res = self.client.put(
            "/api/reports/1", json=good_report(item_name="Brown Wallet", type="found")
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["item_name"], "Brown Wallet")
        # change got saved
        saved = self.client.get("/api/reports/1").get_json()
        self.assertEqual(saved["item_name"], "Brown Wallet")
        self.assertEqual(saved["type"], "found")

    # editing with a bad email (rejected)
    def test_update_invalid_returns_400(self):
        self.create()
        res = self.client.put("/api/reports/1", json=good_report(contact_email="bad"))
        self.assertEqual(res.status_code, 400)

    # editing an id that does not exist (404)
    def test_update_missing_returns_404(self):
        res = self.client.put("/api/reports/999", json=good_report())
        self.assertEqual(res.status_code, 404)

    # marking as claimed needs to change the status and save it
    def test_claim(self):
        self.create()
        res = self.client.patch("/api/reports/1/claim")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["status"], "claimed")
        self.assertEqual(self.client.get("/api/reports/1").get_json()["status"], "claimed")

    # claiming an id that does not exist (404)
    def test_claim_missing_returns_404(self):
        res = self.client.patch("/api/reports/999/claim")
        self.assertEqual(res.status_code, 404)

    # after deleting, the report needs to be gone from the list and by id
    def test_delete(self):
        self.create()
        res = self.client.delete("/api/reports/1")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(self.client.get("/api/reports/1").status_code, 404)
        self.assertEqual(self.client.get("/api/reports").get_json(), [])

    # deleting an id that does not exist (404 code)
    def test_delete_missing_returns_404(self):
        res = self.client.delete("/api/reports/999")
        self.assertEqual(res.status_code, 404)

    # a new app on the same file should still see the old data
    def test_data_survives_app_restart(self):
        self.create()
        # makes second app on the same database file (like restarting server)
        client2 = create_app(self.db_path).test_client()
        res = client2.get("/api/reports")
        self.assertEqual(len(res.get_json()), 1)

    # wrong URL (JSON 404) (not HTML page)
    def test_unknown_route_returns_json_404(self):
        res = self.client.get("/api/nothing")
        self.assertEqual(res.status_code, 404)
        self.assertIn("error", res.get_json())

    # wrong method (PUT on the list URL) (JSON 405)
    def test_wrong_method_returns_json_405(self):
        res = self.client.put("/api/reports")
        self.assertEqual(res.status_code, 405)
        self.assertIn("error", res.get_json())

    #react address (CORS allow header)
    def test_cors_header_for_allowed_origin(self):
        res = self.client.get(
            "/api/reports", headers={"Origin": "http://localhost:5173"}
        )
        self.assertEqual(
            res.headers.get("Access-Control-Allow-Origin"), "http://localhost:5173"
        )

    #a huge request body is refused (413) and nothing is saved
    def test_huge_body_is_refused(self):
        res = self.create(description="x" * 100_000)
        self.assertEqual(res.status_code, 413)
        self.assertEqual(self.client.get("/api/reports").get_json(), [])


if __name__ == "__main__":
    unittest.main()
