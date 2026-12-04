"""Phòng chơi LAN: điện thoại quét QR, đặt tên và tap để điều khiển bò."""

import asyncio
import io
import json
import os
import re
import secrets
import socket
import time
from collections import deque
from pathlib import Path

import qrcode
import qrcode.image.svg
from aiohttp import WSMsgType, web


MAX_PLAYERS = 6
MAX_TAPS_PER_SECOND = 24
TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{16,80}$")


def lan_ip() -> str:
    """Tìm IP Wi-Fi/LAN mà không cần gửi gói tin ra Internet."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("192.0.2.1", 9))
        return sock.getsockname()[0]
    except OSError:
        try:
            return socket.gethostbyname(socket.gethostname())
        except OSError:
            return "127.0.0.1"
    finally:
        sock.close()


class OfflineBridge:
    def __init__(self, root: Path, log):
        self.root = root
        self.log = log
        self.players: dict[str, dict] = {}
        self.games: set[web.WebSocketResponse] = set()
        self.controllers: dict[str, set[web.WebSocketResponse]] = {}
        self.game_state = {"state": "lobby", "round": 1}
        self.lan_host = lan_ip()

    async def expire_unconnected(self, token: str) -> None:
        """Không để một lượt đăng ký bỏ dở chiếm chỗ trong phòng."""
        await asyncio.sleep(12)
        if token in self.players and token not in self.controllers:
            await self.remove_player(token, "không kết nối tay cầm")

    async def remove_player(self, token: str, reason: str = "rời phòng") -> None:
        player = self.players.pop(token, None)
        if not player:
            return
        await self.broadcast(self.games, {"type": "player_left", "userId": token})
        racing = self.game_state.get("state") in ("ready", "race")
        if racing and len(self.players) < MAX_PLAYERS:
            self.game_state = {**self.game_state, "state": "lobby"}
            await self.broadcast(self.games, {"type": "room_abort", "reason": "Thiếu người chơi"})
            # room_abort dựng lại phòng chờ; đưa những người còn kết nối trở lại đúng thứ tự đã vào.
            for p in self.players.values():
                if p["id"] in self.controllers:
                    await self.broadcast(self.games, {
                        "type": "join_race", "userId": p["id"], "nickname": p["name"], "text": "",
                    })
        await self.broadcast_status()
        self.log(f"RỜI PHÒNG | {player['name']} ({reason}) | còn {len(self.players)}/{MAX_PLAYERS}")

    async def finish_round(self, winner_id: str = "") -> None:
        """Hết một vòng: thu hồi toàn bộ vé chơi và trả điện thoại về màn hình đăng nhập."""
        sockets = {ws for group in self.controllers.values() for ws in group}
        # Gửi riêng kết quả để điện thoại của nhà vô địch hiện màn chúc mừng.
        for token, group in list(self.controllers.items()):
            await self.broadcast(group, {
                "type": "session_ended",
                "message": "Vòng đua đã kết thúc",
                "winner": bool(winner_id and token == winner_id),
            })
        names = [p["name"] for p in self.players.values()]
        self.players.clear()
        self.controllers.clear()
        for ws in sockets:
            if not ws.closed:
                await ws.close(code=1000, message=b"round finished")
        await self.broadcast_status()
        self.log(f"KẾT THÚC VÒNG | đã đưa {len(names)} người chơi ra khỏi phòng")

    def join_url(self, request: web.Request) -> str:
        configured = os.environ.get("GAME_URL", "").strip().rstrip("/")
        if configured:
            return configured + "/join"
        # Render và các reverse proxy kết thúc HTTPS ở phía trước aiohttp.
        # Dùng forwarded headers để QR mang đúng domain https công khai.
        public_host = request.headers.get("X-Forwarded-Host", request.host).split(",", 1)[0].strip()
        public_scheme = request.headers.get("X-Forwarded-Proto", request.scheme).split(",", 1)[0].strip()
        host, sep, port = public_host.rpartition(":")
        if not sep:  # không có cổng trong Host
            host, port = public_host, ""
        if host in ("localhost", "127.0.0.1", "::1", "[::1]"):
            host = self.lan_host
        authority = f"{host}:{port}" if port else host
        return f"{public_scheme}://{authority}/join"

    def status(self) -> dict:
        active = [p for p in self.players.values() if p["id"] in self.controllers]
        return {
            "type": "room_status",
            # Chỉ tay cầm đang nối WebSocket mới là người chơi thật trong phòng.
            # POST /join chưa mở tay cầm chỉ là một reservation ngắn, không được hiện như player cũ.
            "count": len(active),
            "max": MAX_PLAYERS,
            "players": [{"id": p["id"], "name": p["name"]} for p in active],
            "activePlayers": [{"id": p["id"], "name": p["name"]} for p in active],
            **self.game_state,
        }

    async def send_json(self, ws: web.WebSocketResponse, data: dict) -> None:
        if not ws.closed:
            await ws.send_str(json.dumps(data, ensure_ascii=False))

    async def broadcast(self, sockets, data: dict) -> None:
        dead = []
        for ws in list(sockets):
            try:
                await self.send_json(ws, data)
            except (ConnectionError, RuntimeError):
                dead.append(ws)
        for ws in dead:
            sockets.discard(ws)

    async def broadcast_status(self) -> None:
        status = self.status()
        await self.broadcast(self.games, status)
        all_controllers = {ws for group in self.controllers.values() for ws in group}
        await self.broadcast(all_controllers, status)

    async def info(self, request: web.Request) -> web.Response:
        return web.json_response({**self.status(), "joinUrl": self.join_url(request)})

    async def qr(self, request: web.Request) -> web.Response:
        qr = qrcode.QRCode(version=None, box_size=8, border=3)
        qr.add_data(self.join_url(request))
        qr.make(fit=True)
        image = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
        output = io.BytesIO()
        image.save(output)
        return web.Response(body=output.getvalue(), content_type="image/svg+xml",
                            headers={"Cache-Control": "no-store"})

    @staticmethod
    def clean_name(value) -> str:
        return " ".join(str(value or "").strip().split())[:24]

    async def join(self, request: web.Request) -> web.Response:
        try:
            body = await request.json()
        except (ValueError, TypeError):
            return web.json_response({"error": "Dữ liệu không hợp lệ"}, status=400)
        name = self.clean_name(body.get("name"))
        token = str(body.get("token") or "")
        if not name:
            return web.json_response({"error": "Hãy nhập tên người chơi"}, status=400)
        if token and not TOKEN_RE.fullmatch(token):
            token = ""
        current = self.players.get(token) if token else None
        # Một lượt chơi chỉ nhận người trong phòng chờ. Không cho đăng ký ở màn kết quả,
        # nếu không tên của lượt sau sẽ lẫn với danh sách vừa đua xong.
        if current is None and self.game_state.get("state") != "lobby":
            return web.json_response({"error": "Ván đang chạy, vui lòng chờ phòng mới"}, status=409)
        if current is None and len(self.players) >= MAX_PLAYERS:
            return web.json_response({"error": "Phòng đã đủ 6 người"}, status=409)
        if current is None:
            token = secrets.token_urlsafe(24)
            current = {
                "id": token, "name": name, "taps": deque(), "joined": time.time(),
                "tap_log_at": time.monotonic(), "tap_log_count": 0,
            }
            self.players[token] = current
            asyncio.create_task(self.expire_unconnected(token))
        else:
            current["name"] = name
            current.setdefault("tap_log_at", time.monotonic())
            current.setdefault("tap_log_count", 0)
        current["seen"] = time.time()
        await self.broadcast_status()
        self.log(f"Người chơi LAN vào phòng: {name} ({len(self.players)}/{MAX_PLAYERS})")
        return web.json_response({"token": token, "player": {"id": token, "name": name}, **self.status()})

    async def leave(self, request: web.Request) -> web.Response:
        try:
            token = str((await request.json()).get("token") or "")
        except (ValueError, TypeError):
            token = ""
        await self.remove_player(token)
        return web.json_response({"ok": True})

    async def game_ws(self, request: web.Request) -> web.WebSocketResponse:
        ws = web.WebSocketResponse(heartbeat=20)
        await ws.prepare(request)
        self.games.add(ws)
        self.log("MÀN HÌNH GAME | đã kết nối")
        await self.send_json(ws, self.status())
        # Không dựng lại reservation hoặc tay cầm đã rớt trên màn hình game mới.
        for p in self.players.values():
            if p["id"] in self.controllers:
                await self.send_json(ws, {"type": "join_race", "userId": p["id"], "nickname": p["name"], "text": ""})
        try:
            async for msg in ws:
                if msg.type != WSMsgType.TEXT:
                    continue
                try:
                    data = json.loads(msg.data)
                except ValueError:
                    continue
                if data.get("type") == "game_state":
                    state = str(data.get("state", ""))
                    if state in ("lobby", "ready", "race", "result"):
                        previous = self.game_state.get("state")
                        round_number = int(data.get("round") or 1)
                        changed = state != previous or round_number != self.game_state.get("round")
                        winner_id = str(data.get("winnerId") or "")
                        self.game_state = {"state": state, "round": round_number}
                        if changed:
                            labels = {"lobby": "CHỜ NGƯỜI", "ready": "CHUẨN BỊ", "race": "ĐANG ĐUA", "result": "KẾT QUẢ"}
                            self.log(f"TRẠNG THÁI | {labels[state]} | ván {round_number} | {len(self.players)}/{MAX_PLAYERS} người")
                            await self.broadcast_status()
                        if state == "result" and previous != "result":
                            await self.finish_round(winner_id)
                        # Sang ván mới, đưa lại các tay cầm vẫn đang trong phòng vào danh sách đua.
                        if state == "lobby" and previous != "lobby":
                            for p in self.players.values():
                                await self.broadcast(self.games, {
                                    "type": "join_race", "userId": p["id"], "nickname": p["name"], "text": "",
                                })
        finally:
            self.games.discard(ws)
            self.log("MÀN HÌNH GAME | đã ngắt kết nối")
        return ws

    async def controller_ws(self, request: web.Request) -> web.WebSocketResponse:
        token = request.query.get("token", "")
        player = self.players.get(token)
        if player is None:
            raise web.HTTPUnauthorized(text="Phiên chơi không hợp lệ")
        ws = web.WebSocketResponse(heartbeat=20)
        await ws.prepare(request)
        group = self.controllers.setdefault(token, set())
        first_connection = not group
        group.add(ws)
        self.log(f"TAY CẦM | {player['name']} đã kết nối")
        if first_connection:
            await self.broadcast(self.games, {
                "type": "join_race", "userId": token, "nickname": player["name"], "text": "",
            })
        await self.send_json(ws, {**self.status(), "type": "ready", "name": player["name"]})
        try:
            async for msg in ws:
                if msg.type != WSMsgType.TEXT:
                    continue
                try:
                    data = json.loads(msg.data)
                except ValueError:
                    continue
                if data.get("type") != "tap":
                    continue
                now = time.monotonic()
                try:
                    requested = max(1, min(6, int(data.get("count") or 1)))
                except (TypeError, ValueError):
                    requested = 1
                taps = player["taps"]
                while taps and now - taps[0] >= 1:
                    taps.popleft()
                accepted = min(requested, MAX_TAPS_PER_SECOND - len(taps))
                if accepted <= 0:
                    await self.send_json(ws, {"type": "tap_ack", "rate": len(taps), "accepted": 0})
                    continue
                taps.extend([now] * accepted)
                player["seen"] = time.time()
                player["tap_log_count"] += accepted
                if now - player["tap_log_at"] >= 1:
                    self.log(f"TAP | {player['name']} | {player['tap_log_count']} lần/giây")
                    player["tap_log_count"] = 0
                    player["tap_log_at"] = now
                await self.broadcast(self.games, {
                    "type": "tap", "userId": token, "nickname": player["name"], "count": accepted,
                })
                await self.send_json(ws, {"type": "tap_ack", "rate": len(taps), "accepted": accepted})
        finally:
            group.discard(ws)
            if not group and token in self.players:
                self.controllers.pop(token, None)
                self.log(f"TAY CẦM | {player['name']} đã ngắt kết nối")
                await self.remove_player(token, "mất kết nối tay cầm")
        return ws

    async def controller_page(self, _request: web.Request) -> web.FileResponse:
        return web.FileResponse(self.root / "controller.html")

    def attach(self, app: web.Application) -> None:
        app.router.add_get("/join", self.controller_page)
        app.router.add_get("/offline/info", self.info)
        app.router.add_get("/offline/qr.svg", self.qr)
        app.router.add_post("/offline/join", self.join)
        app.router.add_post("/offline/leave", self.leave)
        app.router.add_get("/offline/game-ws", self.game_ws)
        app.router.add_get("/offline/controller-ws", self.controller_ws)
