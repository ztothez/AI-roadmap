#!/usr/bin/env python3
import json
import mimetypes
import os
import re
import ssl
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))

from saas_runtime import EnterpriseHTTPMixin, build_settings, display_host  # noqa: E402

TOGETHER_URL = "https://api.together.ai/v1/chat/completions"
OWNERS = [owner for owner in json.loads((ROOT / "owners.json").read_text()) if "category" in owner]
SETTINGS = build_settings("AI Roadmap", ROOT, 5173)


def load_env_file():
    env_path = ROOT / ".env"
    if not env_path.exists():
        return

    for line in env_path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue

        key, value = stripped.split("=", 1)
        os.environ.setdefault(key, value.strip().strip("'\""))


class RouteHandler(EnterpriseHTTPMixin, SimpleHTTPRequestHandler):
    app_settings = SETTINGS
    default_document = "Route.html"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(ROOT) or any(part.startswith(".") for part in path.relative_to(ROOT).parts):
            self.send_error(404)
            return None
        return super().send_head()

    def do_GET(self):
        path = urlparse(self.path).path
        if not self.prepare_request(allow_unauthenticated=path in ("/healthz", "/api/healthz")):
            return
        if self.handle_enterprise_get(path):
            return
        if path == "/":
            self.path = "/Route.html"
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if not self.prepare_request():
            return
        if path != "/route":
            self.send_json(404, {"error": "Not found."})
            return

        try:
            length = int(self.headers.get("content-length", "0"))
            body = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "Invalid JSON body."})
            return

        task = (body.get("task") or body.get("prompt")) if isinstance(body, dict) else None
        if not isinstance(task, str) or not task.strip():
            self.send_json(400, {"error": "Missing task."})
            return
        owner, confidence = local_route(task)
        api_key = os.environ.get("TOGETHER_API_KEY")
        if api_key:
            descriptions = {item["id"]: item["why"] for item in OWNERS}
            payload = {
                "model": os.environ.get("TOGETHER_MODEL") or "MiniMaxAI/MiniMax-M3.1-Flash",
                "messages": [
                    {"role": "system", "content": "Return only the owner ID from " + json.dumps(descriptions)},
                    {"role": "user", "content": task},
                ],
            }
            request = Request(TOGETHER_URL, data=json.dumps(payload).encode(), headers={
                "User-Agent": "ai-roadmap/1.0", "Authorization": f"Bearer {api_key}", "Content-Type": "application/json",
            })
            try:
                with urlopen(request, timeout=15) as response:
                    selection = json.load(response)["choices"][0]["message"]["content"].strip().lower()
                for item in OWNERS:
                    if item["id"] == selection:
                        owner, confidence = item, "Medium"
                        break
            except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError):
                pass  # Keep the deterministic result when Together AI is unavailable.
        result = {
            "tool": owner["id"], "category": owner["category"], "priority": owner["priority"],
            "confidence": confidence, "why": owner["why"], "playbook": owner["note"],
            "closest_route": owner["role"],
        }
        self.send_json(200, {"text": json.dumps(result)})

    def send_json(self, status, body):
        content = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def end_headers(self):
        super().end_headers()


def local_route(task):
    normalized = " " + " ".join(re.findall(r"[a-z0-9]+", task.lower())) + " "
    best = next(owner for owner in OWNERS if owner["id"] == "claude")
    best_score = 0
    for owner in OWNERS:
        terms = [*owner["keywords"], owner["id"].replace("-", " ")]
        score = sum(len(term.split()) ** 2 for term in terms if f" {term} " in normalized)
        if score > best_score:
            best, best_score = owner, score
    return best, "High" if best_score >= 2 else "Medium" if best_score else "Low"


if __name__ == "__main__":
    load_env_file()
    mimetypes.add_type("text/babel; charset=utf-8", ".jsx")
    cert_file = os.environ.get("SSL_CERT_FILE")
    key_file = os.environ.get("SSL_KEY_FILE")
    scheme = "https" if cert_file and key_file else "http"
    server = ThreadingHTTPServer((SETTINGS.host, SETTINGS.port), RouteHandler)

    if cert_file and key_file:
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(cert_file, key_file)
        server.socket = context.wrap_socket(server.socket, server_side=True)

    print(f"Route app listening on {scheme}://{display_host(SETTINGS.host)}:{SETTINGS.port}/Route.html")
    server.serve_forever()
