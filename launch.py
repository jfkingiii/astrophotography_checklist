"""Serve the local app and open the browser after the server is listening."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os
import time
import webbrowser

os.chdir(Path(__file__).resolve().parent)
url = f"http://localhost:8765/?launch={time.time_ns()}"
try:
    server = ThreadingHTTPServer(("127.0.0.1", 8765), SimpleHTTPRequestHandler)
except OSError as exc:
    if exc.winerror == 10048:
        print("A local server is already listening on port 8765.")
        webbrowser.open(url)
    else:
        raise
else:
    print("Astrophotography Checklist is ready at http://localhost:8765")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
