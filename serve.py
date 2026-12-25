"""Shows afgeohub on your own computer:   python serve.py
Then open http://localhost:5500/afgeohub/

Python's normal web server cannot send a piece of a file, and the map tiles (.pmtiles) need that.
"""
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # the data sits beside the afgeohub folder, vercel.json does the same online
        return super().translate_path(re.sub(r"^/afgeohub/(display|load)/", r"/\1/", path))

    def do_GET(self):
        asked = re.match(r"bytes=(\d+)-(\d+)$", self.headers.get("Range", ""))
        file = Path(self.translate_path(self.path))
        if not (asked and file.is_file()):
            return super().do_GET()
        size = file.stat().st_size
        start, end = int(asked[1]), min(int(asked[2]), size - 1)
        self.send_response(206)
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        with file.open("rb") as f:
            f.seek(start)
            self.wfile.write(f.read(end - start + 1))

if __name__ == "__main__":
    print("Open http://localhost:5500/afgeohub/   (stop with Ctrl + C)")
    ThreadingHTTPServer(("127.0.0.1", 5500), Handler).serve_forever()
