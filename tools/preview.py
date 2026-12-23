"""Shows this site at http://localhost:8080. Unlike Python's built-in server it lets videos seek, as GitHub Pages does."""
import http.server, os, re, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
                      '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf'}
    left = None

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def send_head(self):
        self.left = None
        want, path = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('Range', '')), self.translate_path(self.path)
        if not want or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        first, last = int(want[1]), min(int(want[2] or size - 1), size - 1)
        if first > last:
            self.send_error(416)
            return None
        f = open(path, 'rb')
        f.seek(first)
        self.left = last - first + 1
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {first}-{last}/{size}')
        self.send_header('Content-Length', str(self.left))
        self.end_headers()
        return f

    def copyfile(self, source, target):
        try:
            if self.left is None:
                return super().copyfile(source, target)
            while self.left > 0 and (part := source.read(min(65536, self.left))):
                target.write(part)
                self.left -= len(part)
        except ConnectionError:
            pass  # the browser skipped ahead or closed the page

    def log_message(self, *a):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = os.name != 'nt'


try:
    server = Server(('127.0.0.1', PORT), Handler)
except OSError:
    print(f'The preview is already running at http://localhost:{PORT}/. You can close this window.')
    time.sleep(6)
    sys.exit(0)
print(f'Your portfolio is at http://localhost:{PORT}/\nKeep this window open while you look at it. Close it to stop.')
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
