"""Serveur local de développement, sans cache (le navigateur recharge toujours les derniers fichiers).

Usage : python scripts/serveur.py [port] [adresse]
  python scripts/serveur.py                 -> http://localhost:8080, accessible aussi depuis le wifi
  python scripts/serveur.py 8081 127.0.0.1  -> seulement depuis cet ordinateur
L'API (classements, réponses) ne tourne qu'en ligne, sur Vercel.
"""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class SansCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    adresse = sys.argv[2] if len(sys.argv) > 2 else "0.0.0.0"
    racine = Path(__file__).resolve().parent.parent
    serveur = ThreadingHTTPServer((adresse, port), partial(SansCache, directory=str(racine)))
    print(f"LEVEL 31 en local : http://localhost:{port}  (Ctrl+C pour arrêter)", flush=True)
    serveur.serve_forever()


if __name__ == "__main__":
    main()
