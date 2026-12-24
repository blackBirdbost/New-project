import json
import os
import urllib.request
from http.server import BaseHTTPRequestHandler

from dbbyte import DBByte, DBByteError

BUCKET = os.environ.get("DBBYTE_BUCKET", "Smart-Exam-Training")
SUPABASE_URL = os.environ.get("VITE_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY", "")


def signed_in(token):
    req = urllib.request.Request(
        f"{SUPABASE_URL}/auth/v1/user",
        headers={"Authorization": f"Bearer {token}", "apikey": SUPABASE_KEY},
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status == 200
    except Exception:
        return False


class handler(BaseHTTPRequestHandler):
    def _send(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_POST(self):
        token = (self.headers.get("Authorization") or "").replace("Bearer ", "")
        if not token or not signed_in(token):
            return self._send(401, {"error": "Please sign in again."})

        try:
            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length) or b"{}")
            db = DBByte(api_key=os.environ["DBBYTE_API_KEY"])

            if body.get("action") == "upload-url":
                result = db.objects.upload_url(
                    BUCKET, body["key"], content_type="application/pdf", size=int(body["size"])
                )
            elif body.get("action") == "sign":
                result = db.objects.sign(BUCKET, body["key"], expires_in=600)
            else:
                return self._send(400, {"error": "Unknown action."})
            return self._send(200, result)
        except DBByteError as e:
            return self._send(e.status or 500, {"error": e.message, "hint": getattr(e, "hint", None)})
        except Exception as e:
            return self._send(500, {"error": f"Server error: {type(e).__name__}: {e}"})
