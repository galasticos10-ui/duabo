"""Tạo hai tay đua thử, giữ kết nối và tự tap khi game đang đua."""

import asyncio
import json
import random

import aiohttp


SERVER = "http://127.0.0.1:8090"
PLAYERS = (("Bò Đỏ Test", 9.0), ("Bò Xanh Test", 12.0))


async def run_player(name: str, taps_per_second: float) -> None:
    async with aiohttp.ClientSession() as session:
        async with session.post(f"{SERVER}/offline/join", json={"name": name}) as response:
            data = await response.json()
            if response.status != 200:
                raise RuntimeError(f"{name}: {data.get('error', response.status)}")
        token = data["token"]
        state = data.get("state", "lobby")
        ws_url = f"ws://127.0.0.1:8090/offline/controller-ws?token={token}"
        print(f"[FAKE] {name} đã vào phòng, tốc độ khoảng {taps_per_second:.0f} tap/giây", flush=True)

        try:
            async with session.ws_connect(ws_url, heartbeat=20) as ws:
                async def receive() -> None:
                    nonlocal state
                    async for message in ws:
                        if message.type != aiohttp.WSMsgType.TEXT:
                            continue
                        try:
                            event = json.loads(message.data)
                        except ValueError:
                            continue
                        if event.get("state"):
                            state = event["state"]

                reader = asyncio.create_task(receive())
                try:
                    while not reader.done():
                        # Gửi tap liên tục như người đang bấm điện thoại. Game chỉ áp dụng
                        # lực đẩy trong lúc đua, nên các tap ở phòng chờ không ảnh hưởng.
                        await ws.send_json({"type": "tap"})
                        jitter = random.uniform(0.85, 1.15)
                        await asyncio.sleep(jitter / taps_per_second)
                finally:
                    reader.cancel()
        finally:
            try:
                await session.post(f"{SERVER}/offline/leave", json={"token": token})
            except aiohttp.ClientError:
                pass


async def main() -> None:
    print("Hai user giả đang chạy. Nhấn Ctrl+C để cho cả hai rời phòng.", flush=True)
    await asyncio.gather(*(run_player(name, rate) for name, rate in PLAYERS))


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
