"""Tests for the Super L.E.O. Math Home Assistant app server (homeassistant/super_leo_math/server.py)."""
import http.client
import importlib.util
import json
import pathlib
import tempfile
import threading
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("math_server", ROOT / "homeassistant/super_leo_math/server.py")
math_server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(math_server)


class MathServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.data = pathlib.Path(self.tmp.name)
        self.start()

    def start(self):
        self.server = math_server.serve(0, ROOT / "dist", self.data, "127.0.0.1")
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def stop(self):
        self.server.shutdown()
        self.server.server_close()

    def tearDown(self):
        self.stop()
        self.tmp.cleanup()

    def request(self, method, path, body=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.server.server_address[1], timeout=5)
        raw = json.dumps(body).encode() if body is not None and not isinstance(body, bytes) else body
        conn.request(method, path, body=raw, headers=headers or {})
        res = conn.getresponse()
        data = res.read()
        conn.close()
        return res, data

    def put(self, body, headers=None):
        res, data = self.request("PUT", "/api/math", body, {"X-Game-Save": "1", "Content-Type": "application/json", **(headers or {})})
        return res.status, json.loads(data) if data else None

    def test_serves_the_game(self):
        res, data = self.request("GET", "/math.html")
        self.assertEqual(res.status, 200)
        self.assertIn(b"math.js", data)
        self.assertEqual(res.getheader("Cache-Control"), "no-store")
        res, _ = self.request("GET", "/")
        self.assertEqual((res.status, res.getheader("Location")), (302, "math.html"))

    def test_no_listing_or_escape(self):
        self.assertEqual(self.request("GET", "/../start_game.py")[0].status, 404)
        self.assertEqual(self.request("GET", "/%2e%2e/start_game.py")[0].status, 404)
        self.assertEqual(self.request("GET", "/api/")[0].status, 404)
        self.assertEqual(self.request("HEAD", "/api/math")[0].status, 405)

    def test_save_and_reload(self):
        res, data = self.request("GET", "/api/math")
        self.assertEqual(json.loads(data), {"rev": 0, "data": None})
        progress = {"settings": {"mode": "frames"}, "stars": 4, "changes": 3, "learner": {"n": 2}}
        self.assertEqual(self.put({"base": 0, "data": progress}), (200, {"rev": 1}))
        self.assertEqual(json.loads(self.request("GET", "/api/math?t=1")[1]), {"rev": 1, "data": progress})
        # It survives a restart, and the file holds no temporary leftovers.
        self.stop()
        self.start()
        self.assertEqual(json.loads(self.request("GET", "/api/math")[1])["data"]["stars"], 4)
        self.assertEqual(sorted(p.name for p in self.data.iterdir()), ["math-progress.json"])

    def test_stale_save_is_refused_with_the_newest_copy(self):
        self.put({"base": 0, "data": {"changes": 1}})
        status, body = self.put({"base": 0, "data": {"changes": 9}})
        self.assertEqual(status, 409)
        self.assertEqual(body, {"rev": 1, "data": {"changes": 1}})
        self.assertEqual(self.put({"base": 1, "data": {"changes": 9}}), (200, {"rev": 2}))

    def test_bad_writes(self):
        res, _ = self.request("PUT", "/api/math", {"base": 0, "data": {}}, {"Content-Type": "application/json"})
        self.assertEqual(res.status, 403, "needs the X-Game-Save header")
        self.assertEqual(self.put(b"not json")[0], 400)
        self.assertEqual(self.put({"base": 0, "data": [1]})[0], 400)
        self.assertEqual(self.put({"base": "0", "data": {}})[0], 400)
        # Announced as too large: refused before the body is read (sending 2 MB here would race the refusal).
        self.assertEqual(self.put(b"{}", {"Content-Length": str(math_server.MAX_BODY + 1)})[0], 413)
        self.assertEqual(self.request("POST", "/api/math", {})[0].status, 405)
        self.assertEqual(self.request("PUT", "/math.html", {}, {"X-Game-Save": "1"})[0].status, 405)
        self.assertEqual(json.loads(self.request("GET", "/api/math")[1]), {"rev": 0, "data": None})

    def test_unreadable_file_is_kept_aside(self):
        self.stop()
        (self.data / "math-progress.json").write_text("{broken")
        self.start()
        self.assertEqual(json.loads(self.request("GET", "/api/math")[1]), {"rev": 0, "data": None})
        kept = [p for p in self.data.iterdir() if p.name.startswith("math-progress.unreadable-")]
        self.assertEqual(len(kept), 1)
        self.assertEqual(kept[0].read_text(), "{broken")


if __name__ == "__main__":
    unittest.main()
