# Đua Bò offline — hướng dẫn vận hành

Game chạy hoàn toàn trên một máy tính và mạng Wi-Fi nội bộ, không cần TikTok hay tài khoản Internet. Tối đa 6 điện thoại tham gia mỗi phòng.

## Khởi động trên Windows

1. Cài Python 3.11 trở lên và chọn **Add Python to PATH** khi cài.
2. Bấm đúp `CHOI-GAME.bat`.
3. Lần đầu chạy cần Internet để tải hai thư viện Python. Các lần sau có thể chạy offline.
4. Nếu Windows Firewall hỏi, chọn **Allow access** cho mạng **Private**.
5. Trình duyệt sẽ mở game tại `http://localhost:8090`.

Muốn mở game trong một cửa sổ riêng, chạy `MO-TOAN-MAN-HINH.bat` sau khi máy chủ đã bật.

## Cho người chơi tham gia

1. Máy tính và các điện thoại phải kết nối cùng một Wi-Fi.
2. Người chơi quét QR đang hiện trên màn hình game.
3. Nhập tên và bấm **Vào đua**.
4. Khi cuộc đua bắt đầu, chạm nhanh vào nút mũi tên trên điện thoại. Chạm càng nhanh, bò chạy càng nhanh.

Phòng nhận tối đa 6 người. Đóng cửa sổ `CHOI-GAME.bat` để tắt máy chủ và kết thúc phòng.

## Xem log sự kiện thời gian thực

Trên Windows, bấm đúp `XEM-LOG.bat` trong khi game đang chạy.

Trên Linux/macOS, mở Terminal thứ hai tại thư mục game và chạy:

```bash
tail -f server.log
```

Log hiển thị người vào/rời phòng, tay cầm kết nối, số lần tap mỗi giây và trạng thái của ván đua. Nhấn `Ctrl+C` để ngừng xem log; thao tác này không tắt game.

## Nếu điện thoại không vào được

- Kiểm tra điện thoại và máy tính có cùng Wi-Fi hay không.
- Tắt dữ liệu di động/VPN trên điện thoại rồi quét QR lại.
- Không dùng mạng Wi-Fi có bật “AP isolation” hoặc “client isolation”.
- Trên Windows, cho phép Python qua Firewall ở mạng Private.
- Có thể mở đường dẫn được in cạnh QR trực tiếp trong trình duyệt điện thoại.

Trên Linux có UFW, cho phép cổng game bằng lệnh:

```bash
sudo ufw allow 8090/tcp
```

## Chạy thủ công trên Linux/macOS

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python server.py --host 0.0.0.0
```

Sau đó mở `http://localhost:8090` trên máy tính.
