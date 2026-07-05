#!/usr/bin/env python3
import json
import mimetypes
import os
import re
import ssl
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))

from saas_runtime import EnterpriseHTTPMixin, build_settings, display_host  # noqa: E402

CURSOR_URL = "https://api.cursor.com/v0/chat/completions"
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

        prompt = body.get("prompt", "").strip() if isinstance(body.get("prompt"), str) else ""
        task = body.get("task", "").strip() if isinstance(body.get("task"), str) else ""
        rows = body.get("rows") if isinstance(body.get("rows"), list) else []
        categories = body.get("categories") if isinstance(body.get("categories"), list) else []
        if not prompt:
            self.send_json(400, {"error": "Missing prompt."})
            return

        api_key = os.environ.get("CURSOR_API_KEY")
        if not api_key:
            self.send_json(500, {"error": "CURSOR_API_KEY is not configured."})
            return

        payload = json.dumps({
            "model": os.environ.get("CURSOR_MODEL", "claude-4-sonnet"),
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": 1024,
        }).encode("utf-8")

        request = Request(
            CURSOR_URL,
            data=payload,
            method="POST",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
        )

        try:
            with urlopen(request, timeout=60) as response:
                data = json.loads(response.read())
        except HTTPError as error:
            try:
                data = json.loads(error.read())
            except json.JSONDecodeError:
                data = {}
            if rows:
                self.send_json(200, {"text": json.dumps(local_route(task or prompt, rows, categories))})
                return
            message = cursor_error_message(data)
            self.send_json(error.code, {"error": message})
            return
        except (URLError, TimeoutError) as error:
            if rows:
                self.send_json(200, {"text": json.dumps(local_route(task or prompt, rows, categories))})
                return
            self.send_json(502, {"error": str(error)})
            return

        choices = data.get("choices") or []
        message = choices[0].get("message", {}) if choices else {}
        text = message.get("content") or (choices[0].get("text") if choices else "") or ""
        if not text and rows:
            text = json.dumps(local_route(task or prompt, rows, categories))
        self.send_json(200, {"text": text})

    def send_json(self, status, body):
        content = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def end_headers(self):
        super().end_headers()


def cursor_error_message(data):
    if isinstance(data, dict):
        error = data.get("error")
        if isinstance(error, dict):
            return error.get("message") or "Cursor API request failed."
        if isinstance(error, str):
            return error
        if isinstance(data.get("message"), str):
            return data["message"]

    if isinstance(data, str):
        return data

    return "Cursor API request failed."


def local_route(task, rows, categories):
    category_titles = {
        "arch": "Architecture & Systems Thinking",
        "writing": "Writing & Career Documents",
        "sec": "Security Analysis & Research",
        "code": "Active Coding & Debugging",
        "life": "General Life & Quick Tasks",
    }
    for category in categories:
        if isinstance(category, dict) and category.get("id") and category.get("title"):
            category_titles[category["id"]] = category["title"]

    task_tokens = tokenize(task)
    best = None
    best_score = -1

    for row in rows:
        if not isinstance(row, dict):
            continue

        haystack = " ".join(str(row.get(key, "")) for key in ("task", "why", "note", "tool", "cat"))
        row_tokens = tokenize(haystack)
        score = len(task_tokens & row_tokens)

        row_task = str(row.get("task", "")).lower()
        task_lower = task.lower()
        if row_task and row_task in task_lower:
            score += 8
        if str(row.get("tool", "")).lower() in task_lower:
            score += 2

        if score > best_score:
            best = row
            best_score = score

    if not best and rows:
        best = rows[0]

    if not best:
        best = {"tool": "either", "cat": "life", "priority": "Low", "why": "No close routing rule was available.", "task": "Quick factual questions"}

    mode = recommend_mode(task, best)

    return {
        "tool": best.get("tool", "either"),
        "mode": mode["id"],
        "mode_label": mode["label"],
        "mode_reason": mode["reason"],
        "category": category_titles.get(best.get("cat"), best.get("cat", "General Life & Quick Tasks")),
        "priority": best.get("priority", "Low"),
        "confidence": "High" if best_score >= 3 else "Medium" if best_score >= 1 else "Low",
        "why": best.get("why", "This is the closest matching route in the local routing table."),
        "playbook": best.get("note") or f"Use {best.get('tool', 'the recommended tool')} for this task and keep the routing table open for context.",
        "closest_route": best.get("task", "Quick factual questions"),
    }


def recommend_mode(task, row):
    text = f"{task} {row.get('task', '')} {row.get('why', '')} {row.get('note', '')}".lower()
    category = row.get("cat")
    priority = row.get("priority")
    tool = row.get("tool")

    if tool == "gpt":
        return {
            "id": "gpt-default",
            "label": "GPT Default",
            "reason": "Use your normal ChatGPT model/context for quick life, Linux, study, and personal-history tasks.",
        }

    if tool == "cursor":
        return {
            "id": "cursor-agent",
            "label": "Cursor Agent",
            "reason": "Use Cursor Agent/Composer inside the codebase so it can edit files, run commands, and see project context.",
        }

    if tool == "either":
        return {
            "id": "either-default",
            "label": "Either default",
            "reason": "This task is low-stakes enough that whichever assistant is already open is fine.",
        }

    opus_terms = {
        "architecture", "system", "systems", "rag", "pipeline", "thesis",
        "methodology", "research", "forensics", "veracrypt", "multi-step",
        "hard reasoning", "complex", "design",
    }
    haiku_terms = {
        "quick", "short", "format", "formatting", "grammar", "translation",
        "translate", "message", "email", "factual", "small", "simple",
    }

    if any(term in text for term in opus_terms) or category == "arch":
        return {
            "id": "claude-opus",
            "label": "Opus",
            "reason": "Use Opus when the task needs deep thinking: architecture, research, hard reasoning, or multi-step planning.",
        }

    if priority == "Low" or (category == "life" and any(term in text for term in haiku_terms)):
        return {
            "id": "claude-haiku",
            "label": "Haiku",
            "reason": "Use Haiku for quick, low-risk work like formatting, short answers, small edits, or simple messages.",
        }

    return {
        "id": "claude-sonnet",
        "label": "Sonnet",
        "reason": "Use Sonnet for real work: writing, analysis, medium-complexity code, and practical research.",
    }


def tokenize(text):
    stopwords = {
        "a", "an", "and", "are", "for", "in", "is", "it", "my", "of", "or",
        "the", "this", "to", "with", "your", "i", "need", "task",
    }
    return {token for token in re.findall(r"[a-z0-9]+", text.lower()) if token not in stopwords and len(token) > 1}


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
