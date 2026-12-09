import http.server
import socketserver
import webbrowser
import sys
from pathlib import Path

PORT = 8000                      
folder = Path(".")              
print(f"Serving {folder.resolve()}  at  http://localhost:{PORT}")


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