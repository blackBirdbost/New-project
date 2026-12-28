
import json
import os
import re
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler

from dbbyte import DBByte, DBByteError

BUCKET = os.environ.get("DBBYTE_BUCKET", "smart-exam-training")
SUPABASE_URL = os.environ.get("VITE_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY", "")

MAX_PDF_BYTES = 50 * 1024 * 1024
MAX_BODY_BYTES = 10 * 1024
ADMIN_ROLES = ("admin", "super_admin")
KEY_PATTERN = re.compile(r"^[A-Za-z0-9._-]+\.pdf$")


def _supabase_request(url, token):
    return urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {token}",
            "apikey": SUPABASE_KEY,
        },
    )


def get_user_id(token):
    try:
        req = _supabase_request(f"{SUPABASE_URL}/auth/v1/user", token)
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status != 200:
                return None
            return json.loads(response.read()).get("id")
    except Exception:
        return None


def is_admin(token, user_id):
    query = urllib.parse.urlencode({
        "select": "role",
        "user_id": f"eq.{user_id}",
        "role": f"in.({','.join(ADMIN_ROLES)})",
        "limit": "1",
    })
    try:
        req = _supabase_request(
            f"{SUPABASE_URL}/rest/v1/user_roles?{query}",
            token,
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            rows = json.loads(response.read())
            return isinstance(rows, list) and len(rows) > 0
    except Exception:
        return False


def valid_key(key):
    return (
        isinstance(key, str)
        and len(key) <= 300
        and KEY_PATTERN.fullmatch(key) is not None
    )


def get_value(obj, name, default=None):
    if isinstance(obj, dict):
        return obj.get(name, default)
    return getattr(obj, name, default)


class handler(BaseHTTPRequestHandler):
    def _send(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_POST(self):
        token = (self.headers.get("Authorization") or "").replace(
            "Bearer ", "", 1
        ).strip()

        if not token:
            return self._send(401, {"error": "Please sign in again."})

        user_id = get_user_id(token)
        if not user_id:
            return self._send(401, {"error": "Please sign in again."})

        if not is_admin(token, user_id):
            return self._send(
                403,
                {"error": "Only admins can manage learning materials."},
            )

        try:
            length = int(self.headers.get("Content-Length", 0))
            if length <= 0 or length > MAX_BODY_BYTES:
                return self._send(413, {"error": "Invalid request size."})

            body = json.loads(self.rfile.read(length) or b"{}")
            action = body.get("action")

            if action == "upload-url":
                key = body.get("key")

                if not valid_key(key):
                    return self._send(
                        400,
                        {"error": "Invalid PDF file name."},
                    )

                try:
                    size = int(body.get("size", 0))
                except (TypeError, ValueError):
                    return self._send(
                        400,
                        {"error": "File size is missing or invalid."},
                    )

                if size <= 0 or size > MAX_PDF_BYTES:
                    return self._send(
                        400,
                        {"error": "PDF must be between 1 byte and 50 MB."},
                    )

                api_key = os.environ.get("DBBYTE_API_KEY")
                if not api_key:
                    return self._send(
                        500,
                        {"error": "Vercel is missing DBBYTE_API_KEY."},
                    )

                db = DBByte(api_key=api_key)

                # The PDF itself is NOT sent through this Vercel function.
                # Only a short-lived upload authorization is returned.
                link = db.objects.upload_url(
                    BUCKET,
                    key,
                    content_type="application/pdf",
                    size=size,
                )

                upload_url = get_value(link, "url")
                method = get_value(link, "method", "PUT")
                headers = get_value(link, "headers", {})

                if not upload_url or not isinstance(headers, dict):
                    return self._send(
                        502,
                        {"error": "DBByte returned an invalid upload link."},
                    )

                return self._send(
                    200,
                    {
                        "key": key,
                        "url": upload_url,
                        "method": method,
                        "headers": headers,
                    },
                )

            return self._send(400, {"error": "Unknown action."})

        except DBByteError as error:
            return self._send(
                error.status or 500,
                {
                    "error": error.message,
                    "hint": getattr(error, "hint", None),
                },
            )
        except Exception as error:
            return self._send(
                500,
                {
                    "error": (
                        f"Server error: {type(error).__name__}: {error}"
                    )
                },
            )
