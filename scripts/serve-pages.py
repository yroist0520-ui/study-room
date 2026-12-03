# 模拟 GitHub Pages：子路径托管 + 404.html 回退（行为对齐真实 Pages）
# 用法：python3 scripts/serve-pages.py [port] [base]
import http.server
import os
import socketserver
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist'))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5310
BASE = sys.argv[2] if len(sys.argv) > 2 else '/study-room'


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?', 1)[0].split('#', 1)[0]
        if BASE != '/' and p.startswith(BASE):
            p = p[len(BASE):]
        p = p.lstrip('/')
        full = os.path.join(ROOT, p)
        if os.path.isdir(full):
            full = os.path.join(full, 'index.html')
        return full

    def send_head(self):
        path = self.path.split('?', 1)[0]
        if not os.path.isfile(self.translate_path(self.path)):
            # 真实 Pages 行为：找不到文件就返回 404.html（状态码 404），
            # 地址栏保持用户请求的路径不变，由页面脚本完成回退。
            body = os.path.join(ROOT, '404.html')
            if os.path.isfile(body):
                self.send_response(404)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(os.path.getsize(body)))
                self.end_headers()
                with open(body, 'rb') as f:
                    self.wfile.write(f.read())
                return None
        return super().send_head()

    def log_message(self, *args):
        pass


class Server(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == '__main__':
    with Server(('127.0.0.1', PORT), Handler) as httpd:
        print(f'serving {ROOT} base={BASE} on {PORT}', flush=True)
        httpd.serve_forever()
