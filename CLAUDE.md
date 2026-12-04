# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo này.

## Dự án

"Đua Bò Ruộng Bùn" — game đua bò 3D (three.js) chạy hoàn toàn offline trên LAN. Một máy tính
chạy màn hình trường đua, tối đa 6 điện thoại cùng Wi-Fi quét QR vào làm tay cầm, tap càng nhanh
thì bò chạy càng nhanh. Không cần Internet, không tài khoản, không dịch vụ ngoài.

## Ngôn ngữ

**Toàn bộ code dùng tiếng Việt**: comment, chuỗi UI, log máy chủ, tên biến mô tả nghiệp vụ.
Viết code mới theo đúng lối đó — comment tiếng Việt, giải thích *tại sao* (thường kèm ngày hoặc
lý do chủ kênh yêu cầu), không chú thích lại điều code đã nói rõ.

## Chạy và kiểm thử

```bash
.venv/bin/python server.py --host 0.0.0.0        # máy chủ, mặc định cổng 8090
.venv/bin/python server.py --port 8091           # cổng 8090 bận thì đổi
.venv/bin/python tools/fake_players.py           # 2 tay đua giả tự tap (chạy kèm ?test2=1)
tail -f server.log                               # log sự kiện thời gian thực
```

Trên Windows người dùng cuối chỉ bấm đúp `CHOI-GAME.bat` (tự tạo `.venv`, cài
`requirements.txt`, mở trình duyệt). `MO-TOAN-MAN-HINH.bat` mở cửa sổ app riêng, `XEM-LOG.bat`
theo dõi log.

Không có bước build, không có bundler, không có test tự động. Sửa file là xong — tải lại trang.
Phần phụ thuộc JS (three.js + addons) đã vendor sẵn trong `vendor/three/`, nạp qua importmap;
không thêm npm/CDN.

Kiểm thử bằng tay từ console trình duyệt:
- `window.duaBo.snapshot()` — ảnh chụp trạng thái ván (state, racers, camera, hàng đợi giọng).
- `window.duaBo.event({type:'tap', userId:'x', count:3})` — bơm sự kiện như từ tay cầm.
- `?debug` mở thêm `window.__duabo`, `__trackState()`, `__spotOn(uid)`.
- `?perf` hiện bảng FPS/draw call, số liệu cũng nằm ở `window.__perf`.

## Kiến trúc

Bốn phần, mỗi phần một file:

| File | Vai trò |
|---|---|
| `server.py` | aiohttp: phục vụ `index.html`, `/healthz`, static, gắn `OfflineBridge`, ghi `server.log` |
| `offline_bridge.py` | Phòng chơi LAN: QR, `POST /offline/join`, hai kênh WebSocket, rate-limit tap |
| `index.html` | **Cả game** — một ES module ~9.600 dòng: 3D, vật lý, camera, MC, HUD, âm thanh |
| `controller.html` | Trang tay cầm trên điện thoại (~160 dòng, không phụ thuộc gì) |

`themes/*.js` là các cảnh đua nạp động; `models/*.glb` là mô hình nén Draco dựng sẵn.

### Ranh giới trạng thái (quan trọng)

- **Máy chủ sở hữu danh sách người chơi.** Chỉ tay cầm đang mở WebSocket mới tính là người chơi
  thật (`status()` lọc theo `self.controllers`); `POST /offline/join` chỉ là chỗ giữ tạm, hết 12
  giây không nối tay cầm thì bị thu hồi (`expire_unconnected`).
- **Màn hình game sở hữu trạng thái ván.** `index.html` gửi `{type:'game_state', state, round,
  winnerId}` mỗi 700 ms; máy chủ chỉ phản chiếu lại và dùng nó để chốt vòng.
- Khi `state` sang `result`, `finish_round()` đá *toàn bộ* tay cầm ra, xoá token, bắt điện thoại
  đăng nhập lại cho vòng sau. Đây là chủ ý, đừng "sửa" thành giữ phiên.
- Mất một tay cầm lúc đang `ready`/`race` sẽ phát `room_abort` và kéo cả phòng về `lobby`.

### Luồng sự kiện

Mọi thứ đổ vào một hàm duy nhất: `ingest(e)` trong `index.html` (~dòng 4717). Các loại dùng ở
bản LAN: `join_race`, `tap`, `player_left`, `room_abort`, `room_status`.

`ingest()` còn xử lý `gift`, `like`, `share`, `follow` — di sản của bản TikTok LIVE cũ. Hệ thống
quà/buff/phá đám (`BUFFS`, `SAB`, phượng hoàng, Thần Bò) vẫn còn nguyên nhưng **không có nguồn
kích hoạt ở bản offline** (`LIVE_KEY = ''`, `Voice.serverVoices = []`, `Telemetry = null`, máy
chủ không có route `/tts` hay `/gifts`). Thư mục `data/tts` là cache mp3 cũ, đã gitignore.
Đừng xoá các hệ thống đó khi dọn dẹp trừ khi được yêu cầu rõ; cũng đừng nối lại dịch vụ mạng.

### Mô hình tap → tốc độ

1. Điện thoại gom các lần chạm trong 35 ms, gửi tối đa 6 tap mỗi gói (`flushTaps`).
2. Máy chủ chặn trên `MAX_TAPS_PER_SECOND = 24` mỗi người (cửa sổ trượt 1 giây), rồi phát
   `{type:'tap', userId, count}` cho màn hình game và `tap_ack` về điện thoại.
3. `onTap()` cộng `1.35 * count` vào `r.tapSpeed` (trần 18). `simulate()` cho `tapSpeed` rơi theo
   `exp(-1.8*dt)` và chỉ tính tốc độ khi lần tap gần nhất trong 0,5 giây — đệm cho Wi-Fi rớt gói.

### Vòng đời ván

`lobby → ready → race → result → lobby`. Chuyển `lobby → ready` xảy ra khi đủ
`START_PLAYERS` người chơi thật (6, hoặc 2 nếu mở `?test2=1`) — **không theo đồng hồ**. Bò nhà
(`house`) chỉ để lấp sân cho đông.

`MAX_PLAYERS = 6` trong `offline_bridge.py` và `MAX_RACERS = 6` trong `index.html` phải luôn
bằng nhau.

### Cảnh đua (themes)

Mỗi ván bốc ngẫu nhiên một cảnh trong `THEME_LIST`. Cảnh `angiang` dựng thẳng trong
`index.html`; các cảnh khác là module `themes/<id>.js` export default:

```js
{ name, icon, groundTint, skirtTint, tod, track: { shape, hills }, async build(ctx) {} }
```

`ctx` do `themeCtx()` tạo (quanh dòng 2552) — cung cấp `pathAt`, `groundY`, `distToTrack`,
`instanced()`, `freeSpot()`, `loadProps()`, `landmark()`, `extra()`, `hideNearCamera()`. Mọi hàm
hình học đã bind vào đường đua của chính cảnh đó. `?theme=<id>` giữ cố định một cảnh khi thử.

(Comment trong code nhắc tới `themes/README.md` — file này không tồn tại.)

### Mô hình 3D

`models/*.glb` nén Draco, giải nén qua `DRACOLoader` dùng chung (`window.duaBoGLTF`). Các script
`blender/*.py` được nhắc trong comment **không có trong cây repo này** — mô hình là tài sản dựng
sẵn, không tái tạo được tại chỗ. Mọi `loadProps()` cảnh phụ đều `.catch()` để thiếu file thì cảnh
vẫn dựng được.

Ghi công tác giả mô hình CC BY 4.0 nằm ở `CREDITS.md` — thêm mô hình mới thì bổ sung vào đó.

## Quy ước cần giữ

- **Danh sách thư mục static là cố ý**: `server.py` chỉ mở `models`, `music`, `themes`, `vendor`.
  Thêm thư mục tài nguyên mới thì phải thêm vào đó; không bao giờ phục vụ cả thư mục gốc
  (tránh lộ `server.py`, log, `.env`).
- Chất lượng tự hạ bậc: `Quality` (0–4) giảm bóng, cảnh phụ, pixel ratio khi FPS tụt. Thêm hiệu
  ứng nặng thì gắn `ctx.extra()` hoặc kiểm tra `Quality.level` để máy yếu còn chạy nổi.
- Tham số URL hiện có: `obs safe fit fps pr q autoq bright contrast sat theme tod lobby fill
  test2 debug perf preload pha aa music gifts nogift spam`.
- `GAME_URL` (biến môi trường) ép domain in trong QR; nếu không có thì `join_url()` suy ra từ
  `X-Forwarded-Host`/`X-Forwarded-Proto`, và thay `localhost` bằng IP LAN dò được.
- Triển khai web dùng `render.yaml` (Render, `startCommand: python server.py --host 0.0.0.0`,
  health check `/healthz`).
