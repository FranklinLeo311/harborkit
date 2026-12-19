"""A page made by Python, to show the components need no JavaScript framework. Run from the project folder after a build."""
import json, sys
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs

ROOT = Path(__file__).resolve().parents[2]
FILES = {"/harborkit.js": ROOT / "dist/harborkit.js", "/harborkit-grid.js": ROOT / "dist/harborkit-grid.js", "/vue.js": ROOT / "tests/hosts/out/vue.js", "/react.js": ROOT / "tests/hosts/out/react.js"}
ROASTS = ["Light", "Medium", "Dark"]

class Page(BaseHTTPRequestHandler):
    def send(self, body, kind="text/html; charset=utf-8"):
        data = body.encode() if isinstance(body, str) else body
        self.send_response(200); self.send_header("Content-Type", kind); self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)
    def do_GET(self):
        if self.path in FILES: return self.send(FILES[self.path].read_bytes(), "text/javascript; charset=utf-8")
        if self.path in ("/vue", "/react"): return self.send(f'<!doctype html><html lang="en"><title>Host</title><div id="app"></div><script src="{self.path}.js"></script></html>')
        rows = [{"id": i, "lot": f"Lot {i}", "kilos": i * 7 % 90} for i in range(1, 501)]
        options = "".join(f"<option>{escape(r)}</option>" for r in ROASTS)
        self.send(f"""<!doctype html><html lang="en"><title>From Python</title><script src="/harborkit.js"></script><script src="/harborkit-grid.js"></script>
<form method="post"><hk-input name="buyer" label="Buyer" required></hk-input><hk-select name="roast" label="Roast">{options}</hk-select><hk-button type="submit">Send</hk-button></form><hk-grid></hk-grid>
<script>document.querySelector('hk-grid').options = {{ height: 300, columns: [{{ key: 'lot', title: 'Lot' }}, {{ key: 'kilos', title: 'Kilos', type: 'number' }}], rows: {json.dumps(rows)} }}; HarborKit.setTheme({{ accent: '#27407a' }});</script></html>""")
    def do_POST(self):
        form = parse_qs(self.rfile.read(int(self.headers["Content-Length"])).decode())
        self.send(f"<!doctype html><title>Received</title><p>Python received {escape(form['buyer'][0])}, {escape(form['roast'][0])}</p>")
    def log_message(self, *a): pass

ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 5192), Page).serve_forever()
