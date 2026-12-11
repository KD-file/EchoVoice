"""Serve the EchoVoice frontend with browser caching disabled.

Python's built-in ``http.server`` sends no cache headers, so browsers may keep
an old ``core.js``/``script.js`` for a while after an edit and the app looks
like it did not update. Local files are tiny, so serving them with ``no-store``
is cheap and keeps development predictable.
"""

import argparse
import functools
import http.server


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description="Serve the EchoVoice frontend without caching.")
    parser.add_argument("port", type=int, help="port to listen on")
    parser.add_argument("--bind", default="127.0.0.1", help="address to bind (default: 127.0.0.1)")
    parser.add_argument("--directory", default=".", help="document root (default: current directory)")
    args = parser.parse_args()

    handler = functools.partial(NoCacheHandler, directory=args.directory)
    server = http.server.ThreadingHTTPServer((args.bind, args.port), handler)
    host, port = server.server_address[:2]
    print(f"Serving {args.directory} at http://{host}:{port}/ (cache disabled)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
