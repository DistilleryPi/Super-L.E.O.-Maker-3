"""Super L.E.O. Math as a Home Assistant app.

Serves the game in dist/ and keeps one shared copy of the math progress (settings, stars and the
number line and ten frames practice memories) in the app's /data folder, so it follows the player
between devices. Standard library only.

GET  api/math  -> {"rev": n, "data": {...} or null}
PUT  api/math  <- {"base": n, "data": {...}} with header X-Game-Save: 1
               -> 200 {"rev": n+1}, or 409 {"rev": n, "data": {...}} when base is not the newest.

Reached two ways: Home Assistant ingress (the sidebar panel, behind HA's login) and an open port on
the home network. Writes need the X-Game-Save header, which a page on another site cannot send
without a CORS preflight that this server never approves.
"""
import argparse
import http.server
import json
import os
import pathlib
import tempfile
import threading
import time
import urllib.parse

MAX_BODY = 2_000_000
API = "/api/math"


class Store:
    """The progress file. Writes are atomic and numbered; a stale base is refused."""

    def __init__(self, folder):
        self.path = pathlib.Path(folder) / "math-progress.json"
        self.lock = threading.Lock()
        self.current = self._load()

    def _load(self):
        if not self.path.exists():
            return {"rev": 0, "data": None}
        try:
            saved = json.loads(self.path.read_text(encoding="utf-8"))
            if isinstance(saved.get("rev"), int) and isinstance(saved.get("data"), (dict, type(None))):
                return {"rev": saved["rev"], "data": saved["data"]}
        except (OSError, ValueError, AttributeError):
            pass
        # Keep an unreadable file for a person to look at instead of overwriting it.
        self.path.replace(self.path.with_name(f"math-progress.unreadable-{int(time.time())}.json"))
        return {"rev": 0, "data": None}

    def read(self):
        with self.lock:
            return dict(self.current)

    def write(self, base, data):
        with self.lock:
            if base != self.current["rev"]:
                return False, dict(self.current)
            new = {"rev": self.current["rev"] + 1, "data": data}
            fd, tmp = tempfile.mkstemp(dir=self.path.parent, prefix=".math-progress-", suffix=".json")
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as f:
                    json.dump(new, f, separators=(",", ":"))
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(tmp, self.path)
            except BaseException:
                pathlib.Path(tmp).unlink(missing_ok=True)
                raise
            self.current = new
            return True, dict(new)


def make_handler(web, store):
    class Handler(http.server.SimpleHTTPRequestHandler):
        server_version = "SuperLeoMath"
        sys_version = ""

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(web), **kwargs)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            super().end_headers()

        def route(self):
            return urllib.parse.urlsplit(self.path).path

        def reply(self, status, body):
            raw = json.dumps(body, separators=(",", ":")).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self):
            path = self.route()
            if path == API:
                return self.reply(200, store.read())
            if path in ("", "/"):
                # Relative, so it also works under the ingress path.
                self.send_response(302)
                self.send_header("Location", "math.html")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            return super().do_GET()

        def do_HEAD(self):
            if self.route() == API:
                return self.send_error(405)
            return super().do_HEAD()

        def list_directory(self, path):
            self.send_error(404)
            return None

        def do_PUT(self):
            if self.route() != API:
                return self.send_error(405)
            if self.headers.get("X-Game-Save") != "1":
                return self.reply(403, {"error": "missing X-Game-Save header"})
            try:
                length = int(self.headers.get("Content-Length", ""))
            except ValueError:
                return self.reply(411, {"error": "length required"})
            if length < 0 or length > MAX_BODY:
                return self.reply(413, {"error": "too large"})
            try:
                body = json.loads(self.rfile.read(length))
            except ValueError:
                return self.reply(400, {"error": "not JSON"})
            if not isinstance(body, dict) or not isinstance(body.get("base"), int) or not isinstance(body.get("data"), dict):
                return self.reply(400, {"error": "expected {base, data}"})
            ok, result = store.write(body["base"], body["data"])
            if ok:
                return self.reply(200, {"rev": result["rev"]})
            return self.reply(409, result)

        do_POST = do_DELETE = do_PATCH = lambda self: self.send_error(405)

        def log_message(self, fmt, *args):
            pass

    return Handler


def serve(port, web, data, host="0.0.0.0"):
    store = Store(data)
    server = http.server.ThreadingHTTPServer((host, port), make_handler(pathlib.Path(web), store))
    server.daemon_threads = True
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--port", type=int, default=8099)
    parser.add_argument("--web", default="/app/www")
    parser.add_argument("--data", default="/data")
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args()
    server = serve(args.port, args.web, args.data, args.host)
    print(f"Super L.E.O. Math on port {args.port}, progress in {args.data}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
