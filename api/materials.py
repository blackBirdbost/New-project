import json
import os
import re
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler

from dbbyte import DBByte, DBByteError

BUCKET = os.environ.get("DBBYTE_BUCKET", "Smart-Exam-Training")
SUPABASE_URL = os.environ.get("VITE_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY", "")

MAX_PDF_BYTES = 50 * 1024 * 1024
MAX_BODY_BYTES = 10 * 1024
ADMIN_ROLES = ("admin", "super_admin")
KEY_PATTERN = re.compile(r"^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*\.pdf$")


def _supabase_request(url, token):
    return urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {token}", "apikey": SUPABASE_KEY},
    )


def get_user_id(token):
    """Returns the signed-in user's id, or None if the session is not valid."""
    try:
        req = _supabase_request(f"{SUPABASE_URL}/auth/v1/user", token)
        with urllib.request.urlopen(req, timeout=10) as r:
            if r.status != 200:
                return None
            return json.loads(r.read()).get("id")
    except Exception:
        return None


def is_admin(token, user_id):
    """Checks user_roles for an admin or super_admin role."""
    query = urllib.parse.urlencode({
        "select": "role",
        "user_id": f"eq.{user_id}",
        "role": f"in.({','.join(ADMIN_ROLES)})",
        "limit": "1",
    })
    try:
        req = _supabase_request(f"{SUPABASE_URL}/rest/v1/user_roles?{query}", token)
        with urllib.request.urlopen(req, timeout=10) as r:
            rows = json.loads(r.read())
            return isinstance(rows, list) and len(rows) > 0
    except Exception:
        return False


def valid_key(key):
    return isinstance(key, str) and len(key) <= 500 and KEY_PATTERN.match(key) is not None


class handler(BaseHTTPRequestHandler):
    def _send(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_POST(self):
        token = (self.headers.get("Authorization") or "").replace("Bearer ", "")
        if not token:
            return self._send(401, {"error": "Please sign in again."})

        user_id = get_user_id(token)
        if not user_id:
            return self._send(401, {"error": "Please sign in again."})

        if not is_admin(token, user_id):
            return self._send(403, {"error": "Only admins can manage learning materials."})

        try:
            length = int(self.headers.get("Content-Length", 0))
            if length > MAX_BODY_BYTES:
                return self._send(413, {"error": "Request is too large."})
            body = json.loads(self.rfile.read(length) or b"{}")
            action = body.get("action")

            if action == "upload-url":
                key = body.get("key")
                if not valid_key(key):
                    return self._send(400, {"error": "The file name must be a PDF using letters, numbers, dots, dashes, or underscores."})
                try:
                    size = int(body.get("size", 0))
                except (TypeError, ValueError):
                    return self._send(400, {"error": "File size is missing or invalid."})
                if size <= 0 or size > MAX_PDF_BYTES:
                    return self._send(400, {"error": "PDF must be between 1 byte and 50 MB."})

                db = DBByte(api_key=os.environ["DBBYTE_API_KEY"])
                result = db.objects.upload_url(BUCKET, key, content_type="application/pdf", size=size)
                return self._send(200, result)

            if action == "sign":
                key = body.get("key")
                if not valid_key(key):
                    return self._send(400, {"error": "Invalid file key."})
                db = DBByte(api_key=os.environ["DBBYTE_API_KEY"])
                result = db.objects.sign(BUCKET, key, expires_in=600)
                return self._send(200, result)

            return self._send(400, {"error": "Unknown action."})

        except DBByteError as e:
            return self._send(e.status or 500, {"error": e.message, "hint": getattr(e, "hint", None)})
        except Exception as e:
            return self._send(500, {"error": f"Server error: {type(e).__name__}: {e}"})
