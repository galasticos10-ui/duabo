"""Máy chủ Web/LAN cho game Đua Bò.

Chạy: python server.py
Màn hình chính: http://localhost:8090
Điện thoại: quét QR trên màn hình, cùng mạng Wi-Fi với máy chủ.
"""

import argparse
import os
import sys
import traceback
from datetime import datetime
from pathlib import Path

from aiohttp import web

from offline_bridge import OfflineBridge


ROOT = Path(__file__).parent
LOG_FILE = ROOT / "server.log"


def log(message: str) -> None:
    line = f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {message}"
    print(line, flush=True)
    try:
        with LOG_FILE.open("a", encoding="utf-8") as file:
            file.write(line + "\n")
    except OSError:
        pass


async def index(_request: web.Request) -> web.FileResponse:
    return web.FileResponse(ROOT / "index.html")


async def health(_request: web.Request) -> web.Response:
    return web.json_response({"ok": True})


@web.middleware
async def no_stale_assets(request: web.Request, handler):
    response = await handler(request)
    if request.path == "/" or request.path.endswith((".html", ".js", ".glb", ".svg")):
        response.headers["Cache-Control"] = "no-cache"
    return response


def main() -> None:
    parser = argparse.ArgumentParser(description="Game Đua Bò Web/LAN")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8090")))
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args()

    app = web.Application(middlewares=[no_stale_assets])
    app.router.add_get("/", index)
    app.router.add_get("/healthz", health)
    OfflineBridge(ROOT, log).attach(app)
    # Chỉ public tài nguyên của game. Không phục vụ server.py, log, .git hay file cấu hình.
    for directory in ("models", "music", "themes", "vendor"):
        app.router.add_static(f"/{directory}/", ROOT / directory, show_index=False)

    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    log(f"Game chạy tại http://localhost:{args.port}")
    log("Mở màn hình game rồi quét QR để vào chơi")
    web.run_app(app, host=args.host, port=args.port, print=None, handler_cancellation=True)


if __name__ == "__main__":
    try:
        main()
    except OSError as exc:
        log(f"LỖI: không mở được cổng 8090: {exc}")
        raise
    except Exception:
        log("LỖI:\n" + traceback.format_exc())
        raise
