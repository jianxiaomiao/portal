"""Loopback-only Three.js study. Expose the lab, the installed Three modules and one model."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse

here = Path(__file__).resolve().parent
repo = here.parents[1]

class Lab(SimpleHTTPRequestHandler):
    def translate_path(self, url):
        path = unquote(urlsplit(url).path).lstrip('/')
        if path == 'model/Town.meshopt.glb':
            return str(repo / 'src/codeville/resources/Town.meshopt.glb')
        if path.startswith('vendor/'):
            parent, name = repo / 'node_modules/three', path[7:]
        else:
            parent, name = here, path or 'index.html'
        dest = (parent / name).resolve()
        if not dest.is_relative_to(parent.resolve()) or dest.suffix not in {'.html', '.css', '.js'}:
            return str(here / '.absent')
        return str(dest)
    def list_directory(self, path):
        self.send_error(404)
    def log_message(self, *args):
        pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=49256)
    ThreadingHTTPServer(('127.0.0.1', parser.parse_args().port), Lab).serve_forever()
