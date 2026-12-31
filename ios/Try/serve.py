# 시뮬레이터 시험용: 이 저장소의 노아노트를 예시 공책과 함께 127.0.0.1:8788 에 띄운다 (v20261231-F)
import http.server, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a): super().__init__(*a, directory=ROOT)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        if self.path.split('?')[0] not in ('/', '/index.html'): return super().do_GET()
        page = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read().replace('</body>', '<script src="/ios/Try/seed.js"></script></body>').encode()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(page))); self.end_headers(); self.wfile.write(page)
http.server.ThreadingHTTPServer(('127.0.0.1', 8788), H).serve_forever()
