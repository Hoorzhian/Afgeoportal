import http.server
import socketserver
import webbrowser
import sys
from pathlib import Path

PORT = 8000                      # change to 8001 if 8000 is busy
folder = Path(".")               # the current folder

# --- list the geojson files in this folder ---
geojsonList = []
for each in folder.rglob("*.geojson"):
    geojsonList.append(each.name)

if len(geojsonList) > 0:
    print("GeoJSON files served:")
    for item in geojsonList:
        print("  -", item)
else:
    print("no geojson files here")

print(f"Serving {folder.resolve()}  at  http://localhost:{PORT}")

# --- start the server ---
handler = http.server.SimpleHTTPRequestHandler
with socketserver.TCPServer(("", PORT), handler) as httpd:
    # from here on, send the server's request logs to a file (stderr -> file)
    sys.stderr = open("server_log.txt", "a", buffering=1)
    webbrowser.open(f"http://localhost:{PORT}")
    httpd.serve_forever()


    handler = http.server.SimpleHTTPRequestHandler

with open("server_log.txt", "a", buffering=1) as log:   # open + guaranteed close
    msg = sys.stderr  
    log.write(msg)                                # redirect the signpost to it
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        webbrowser.open(f"http://localhost:{PORT}")
        httpd.serve_forever()