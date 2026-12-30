"""
Campus Lost and Found using Flask REST API (CS 315 final project)
This is the backend part of our project, it takes requests from react frontend, checks the data, saves it in a sqllite database, and sends json back
for the data flow: react -> http request -> flask route -> sqllitee -> json response -> react
"""

# all from the python library (standard) (no need to install any of these)
import os
import re
import sqlite3
from datetime import date, datetime
from pathlib import Path

# these three come from pip (they are in requirements.txt)
from dotenv import load_dotenv
from flask import Flask, current_app, g, jsonify, request
from flask_cors import CORS

# load_dotenv reads the .env file (if there is one) and puts the values into environment variables (prevents hard code settings in the code)
load_dotenv()

# to ensure BASE_DIR is the backend folder (pathlib instead of typing backend/lostfound.db because pathlib builds the path platform independent)
BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "lostfound.db"

#SQL that makes the reports table
# every report is 1 row
# id (number [autoincrement])
# CHECK parts refuses any type that is not lost/found and any status that is not open/claimed
# IF NOT EXISTS (no table, make one if not continues) makes it rerunnable 
SCHEMA = """
CREATE TABLE IF NOT EXISTS reports (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    type          TEXT NOT NULL CHECK (type IN ('lost', 'found')),
    item_name     TEXT NOT NULL,
    category      TEXT NOT NULL,
    description   TEXT NOT NULL,
    location      TEXT NOT NULL,
    date          TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed')),
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""

# what user need to send for creating or editing a report
REQUIRED_FIELDS = [
    "type", "item_name", "category", "description",
    "location", "date", "contact_email",
]
# (id, status and created_at set by server)

# setting maximum acceptable length to avoid getting a giant string and filling up the database
MAX_LENGTHS = {
    "item_name": 100,
    "category": 50,
    "description": 1000,
    "location": 200,
    "contact_email": 254,
}

#setting up a general pattern for emails (not exactly perfect but it catches the normal mistakes)
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

# returns a database connection(first call opens the connection and then it reused the same one)
def get_db():
    # g is flask's storage for 1 request
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["DATABASE"])
        # row_factory lets me read a row by column name (row["item_name"])
        # instead of by position number
        g.db.row_factory = sqlite3.Row
    return g.db

# flask runs this when a request is finished and it closes the connection so database it automatically closed
def close_db(error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()

# report table is created if not its already there and it has a separate connection so this runs once when the app starts
def init_db(db_path):
    conn = sqlite3.connect(db_path)
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        # finally makes sure the connection closes even if something fails
        conn.close()


def row_to_dict(row):
    """A sqlite3.Row can't go straight into jsonify, so I turn it into a
    normal dictionary first."""
    return {key: row[key] for key in row.keys()}

# validations

# we check it in backend too so there is validation for running in just postman with no frontend 

# checks the json body that came with a create (POST) or edit (PUT) request
def validate_report(data):
    #returns cleaned_data and errors (dictionary)
    
    errors = {}
    cleaned = {}

    # if we had no json object 
    if not isinstance(data, dict):
        return None, {"body": "Request body must be a JSON object."}

    # for none existing field thats not a string or is empty or spaces
    for field in REQUIRED_FIELDS:
        value = data.get(field)
        if value is None or not isinstance(value, str) or value.strip() == "":
            errors[field] = f"{field} is required and must be a non-empty string."
        else:
            cleaned[field] = value.strip()

    # to check if type is lost or found (not case sensitive)
    if "type" in cleaned:
        cleaned["type"] = cleaned["type"].lower()
        if cleaned["type"] not in ("lost", "found"):
            errors["type"] = "type must be 'lost' or 'found'."

    # checks the length limits from MAX_LENGTHS
    for field, limit in MAX_LENGTHS.items():
        if field in cleaned and len(cleaned[field]) > limit:
            errors[field] = f"{field} must be at most {limit} characters."

    # checks the email format (only if the field was filled in and has no error yet)
    if "contact_email" in cleaned and "contact_email" not in errors:
        if not EMAIL_PATTERN.match(cleaned["contact_email"]):
            errors["contact_email"] = "contact_email is not a valid email address."

    #date in format YYYY-MM-DD (real date, not in future)
    # strptime gives ValueError if the text does not fit the format
    if "date" in cleaned:
        try:
            parsed = datetime.strptime(cleaned["date"], "%Y-%m-%d").date()
            if parsed > date.today():
                errors["date"] = "date cannot be in the future."
        except ValueError:
            errors["date"] = "date must be a real date in YYYY-MM-DD format."

    return cleaned, errors

# 400 response that lists what was wrong with each field
def bad_request(errors):
    return jsonify({"error": "Validation failed.", "details": errors}), 400

# 404 response (no report with that id)
def not_found(report_id):
    return jsonify({"error": f"Report {report_id} not found."}), 404

# making and returning th app (flask), its as a function so we can have tests that make new app with temporary db
def create_app(db_path=None):
    app = Flask(__name__)

    # It picks the first database file that exists in the db_path given to this function (the tests use this), 
    # DATABASE_PATH from the .env file and 
    # the default lostfound.db in the backend folder
    app.config["DATABASE"] = str(
        db_path or os.environ.get("DATABASE_PATH") or DEFAULT_DB_PATH
    )
    init_db(app.config["DATABASE"])

    # a report is a few KB at most, so refuse huge request bodies before reading them into memory
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024

    # tells flask to run close_db at the end of every request
    app.teardown_appcontext(close_db)

    # (CORS)browser blocks the React page (port 5173) from calling the API until API allows it (allows only the frontend addresses listed in CORS_ORIGINS)
    origins = os.environ.get(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    )
    CORS(app, origins=[o.strip() for o in origins.split(",") if o.strip()])
    # escapes \, % and _ in the search text so LIKE treats them as normal characters (searching "50%" finds "50%")
    def escape_like(value):
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    # GET /api/reports  (list all with optional search and filters) 
    @app.route("/api/reports", methods=["GET"])
    def list_reports():
        # these come from the URL
        q = request.args.get("q", "").strip()
        category = request.args.get("category", "").strip()
        report_type = request.args.get("type", "").strip().lower()
        status = request.args.get("status", "").strip().lower()

        if report_type and report_type not in ("lost", "found"):
            return bad_request({"type": "type filter must be 'lost' or 'found'."})

        if status and status not in ("open", "claimed"):
            return bad_request({"status": "status filter must be 'open' or 'claimed'."})

        #starting with WHERE 1=1 (always true) so we can just add AND for each filter the user gave, without worrying about the first one
        sql = "SELECT * FROM reports WHERE 1=1"
        params = []

        # keyword search looks in the name, description and location
        #  % is anything before/after so it matches partial words
        if q:
            sql += (
                " AND (item_name LIKE ? ESCAPE '\\'"
                " OR description LIKE ? ESCAPE '\\'"
                " OR location LIKE ? ESCAPE '\\')"
            )
            like = f"%{escape_like(q)}%"
            params.extend([like, like, like])
        # category must match exactly, but NOCASE ignores case
        if category:
            sql += " AND category = ? COLLATE NOCASE"
            params.append(category)
        if report_type:
            sql += " AND type = ?"
            params.append(report_type)
        if status:
            sql += " AND status = ?"
            params.append(status)

        # newest report first
        sql += " ORDER BY id DESC"
 
        rows = get_db().execute(sql, params).fetchall()
        return jsonify([row_to_dict(r) for r in rows]), 200

    # GET /api/reports/<id>  (one report)
    @app.route("/api/reports/<int:report_id>", methods=["GET"])
    def get_report(report_id):
        row = get_db().execute(
            "SELECT * FROM reports WHERE id = ?", (report_id,)
        ).fetchone()
        # fetchone gives None when nothing matched (404 code)
        if row is None:
            return not_found(report_id)
        return jsonify(row_to_dict(row)), 200

    # POST /api/reports  (new report is created)
    @app.route("/api/reports", methods=["POST"])
    def create_report():
        # silent=True means if the body is not valid JSON we get None back (flask doesn't crash) and the validate_report func sends 400 code
        data = request.get_json(silent=True)
        cleaned, errors = validate_report(data)
        if errors:
            return bad_request(errors)

        db = get_db()
        cursor = db.execute(
            "INSERT INTO reports "
            "(type, item_name, category, description, location, date, contact_email) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                cleaned["type"], cleaned["item_name"], cleaned["category"],
                cleaned["description"], cleaned["location"], cleaned["date"],
                cleaned["contact_email"],
            ),
        )
        #saves the change to the database file
        db.commit()

        # lastrowid is id for new row by SQLite (row is read back so response has everything)
        row = db.execute(
            "SELECT * FROM reports WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
        # 201 means "created"
        return jsonify(row_to_dict(row)), 201

    # PUT /api/reports/<id>  (edit a report)
    @app.route("/api/reports/<int:report_id>", methods=["PUT"])
    def update_report(report_id):
        db = get_db()
        #makes sure report exists, if not 404
        existing = db.execute(
            "SELECT id FROM reports WHERE id = ?", (report_id,)
        ).fetchone()
        if existing is None:
            return not_found(report_id)

        # checking the new data same way as when creating
        data = request.get_json(silent=True)
        cleaned, errors = validate_report(data)
        if errors:
            return bad_request(errors)

        db.execute(
            "UPDATE reports SET type = ?, item_name = ?, category = ?, "
            "description = ?, location = ?, date = ?, contact_email = ? "
            "WHERE id = ?",
            (
                cleaned["type"], cleaned["item_name"], cleaned["category"],
                cleaned["description"], cleaned["location"], cleaned["date"],
                cleaned["contact_email"], report_id,
            ),
        )
        db.commit()

        row = db.execute(
            "SELECT * FROM reports WHERE id = ?", (report_id,)
        ).fetchone()
        return jsonify(row_to_dict(row)), 200

    #PATCH /api/reports/<id>/claim  (mark as claimed/returned)
    @app.route("/api/reports/<int:report_id>/claim", methods=["PATCH"])
    def claim_report(report_id):
        db = get_db()
        cursor = db.execute(
            "UPDATE reports SET status = 'claimed' WHERE id = ?", (report_id,)
        )
        db.commit()
        # rowcount is how many rows the UPDATE changed (0 is no report so it is a 404)
        if cursor.rowcount == 0:
            return not_found(report_id)

        row = db.execute(
            "SELECT * FROM reports WHERE id = ?", (report_id,)
        ).fetchone()
        return jsonify(row_to_dict(row)), 200

    # DELETE /api/reports/<id>  (remove report)
    @app.route("/api/reports/<int:report_id>", methods=["DELETE"])
    def delete_report(report_id):
        db = get_db()
        cursor = db.execute("DELETE FROM reports WHERE id = ?", (report_id,))
        db.commit()
        # 0 means nothing was deleted because the id did not exist
        if cursor.rowcount == 0:
            return not_found(report_id)
        return jsonify({"message": f"Report {report_id} deleted."}), 200

    # so that react gets a json eroor message instead of html error page
    @app.errorhandler(404)
    def handle_404(error):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def handle_405(error):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def handle_500(error):
        return jsonify({"error": "Internal server error."}), 500

    return app


# only runs with python app.py (not when the tests import this file)
if __name__ == "__main__":
    app = create_app()
    # port and flask_debug come from the .env file (defaults 5000 and off)
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    # 127.0.0.1 means only this computer can reach the server
    app.run(host="127.0.0.1", port=port, debug=debug)
