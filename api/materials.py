
import json
import os
import re
import urllib.parse
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler

from dbbyte import DBByte, DBByteError


BUCKET = os.environ.get("DBBYTE_BUCKET", "smart-exam-training")
SUPABASE_URL = os.environ.get("VITE_SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY", "")

MAX_PDF_BYTES = 50 * 1024 * 1024
MAX_BODY_BYTES = 10 * 1024

ADMIN_ROLES = ("admin", "super_admin")
KEY_PATTERN = re.compile(r"^[A-Za-z0-9._-]+\.pdf$")


class SupabaseCheckError(Exception):
    pass


def check_supabase_config():
    if not SUPABASE_URL:
        raise SupabaseCheckError(
            "Vercel is missing VITE_SUPABASE_URL."
        )

    if not SUPABASE_KEY:
        raise SupabaseCheckError(
            "Vercel is missing VITE_SUPABASE_PUBLISHABLE_KEY."
        )


def supabase_get(url, token):
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {token}",
            "apikey": SUPABASE_KEY,
            "Accept": "application/json",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            return json.loads(response.read())

    except urllib.error.HTTPError as error:
        raise SupabaseCheckError(
            f"Supabase returned HTTP {error.code} during authorization."
        ) from None

    except urllib.error.URLError:
        raise SupabaseCheckError(
            "Could not connect to Supabase. Check the Vercel server connection."
        ) from None

    except json.JSONDecodeError:
        raise SupabaseCheckError(
            "Supabase returned an invalid response."
        ) from None


def get_user_id(token):
    check_supabase_config()

    data = supabase_get(
        f"{SUPABASE_URL}/auth/v1/user",
        token,
    )

    if not isinstance(data, dict):
        raise SupabaseCheckError(
            "Supabase did not return a valid user."
        )

    user_id = data.get("id")

    if not user_id:
        raise SupabaseCheckError(
            "Supabase authentication did not return a user ID."
        )

    return user_id


def is_admin(token, user_id):
    query = urllib.parse.urlencode({
        "select": "role",
        "user_id": f"eq.{user_id}",
        "limit": "10",
    })

    rows = supabase_get(
        f"{SUPABASE_URL}/rest/v1/user_roles?{query}",
        token,
    )

    if not isinstance(rows, list):
        raise SupabaseCheckError(
            "Supabase returned an unexpected user_roles response."
        )

    roles = [
        row.get("role")
        for row in rows
        if isinstance(row, dict)
    ]

    return any(role in ADMIN_ROLES for role in roles)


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
        self.wfile.write(json.dumps(body).encode("utf-8"))

    def do_POST(self):

        authorization = self.headers.get("Authorization", "")
        token = ""

        if authorization.startswith("Bearer "):
            token = authorization[7:].strip()

        if not token:
            return self._send(
                401,
                {"error": "Please sign in again."},
            )

        # Verify the signed-in Supabase user.
        try:
            user_id = get_user_id(token)

        except SupabaseCheckError as error:
            return self._send(
                401,
                {"error": str(error)},
            )

        # Verify the user's role.
        try:
            if not is_admin(token, user_id):
                return self._send(
                    403,
                    {
                        "error": (
                            "Your account does not have an admin role "
                            "in the user_roles table."
                        )
                    },
                )

        except SupabaseCheckError as error:
            return self._send(
                403,
                {
                    "error": (
                        f"Could not verify your admin role: {error}"
                    )
                },
            )

        try:
            length = int(self.headers.get("Content-Length", 0))

            if length <= 0 or length > MAX_BODY_BYTES:
                return self._send(
                    413,
                    {"error": "Invalid request size."},
                )

            body = json.loads(self.rfile.read(length) or b"{}")

            if not isinstance(body, dict):
                return self._send(
                    400,
                    {"error": "Invalid request body."},
                )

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
                        {
                            "error": (
                                "PDF must be between 1 byte and 50 MB."
                            )
                        },
                    )

                api_key = os.environ.get("DBBYTE_API_KEY")

                if not api_key:
                    return self._send(
                        500,
                        {
                            "error": (
                                "Vercel is missing DBBYTE_API_KEY."
                            )
                        },
                    )

                db = DBByte(api_key=api_key)

                # Only the upload authorization is requested here.
                # The PDF uploads directly from the browser to DBByte.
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
                        {
                            "error": (
                                "DBByte returned an invalid upload link."
                            )
                        },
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

            return self._send(
                400,
                {"error": "Unknown action."},
            )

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
