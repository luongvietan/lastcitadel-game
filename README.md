# Last Citadel

Game thủ thành chiến thuật HD-2D chơi ngoại tuyến trong một tệp HTML duy nhất. Mỗi ván kéo dài tám đêm trên một trong chín chiến trường thuộc ba vùng Thành Sông, Phố Cảng và Đèo Núi. Người chơi chọn cổng, xây tháp, cải tạo tuyến, ra lệnh cho tướng và chọn thưởng giữa các đêm để giữ lõi thành tới sáng.

## Tải bản chơi

Bản build được phát hành trên trang **Releases**, không lưu trong git:

- Trang phát hành: <https://github.com/luongvietan/lastcitadel-game/releases/latest>
- `Last-Citadel-1.0.3.zip`: gói đầy đủ (game HTML, README, CHANGELOG, REVIEW, atlas sprite và giấy phép NB3).
- `Last-Citadel.html`: bản chạy trực tiếp một tệp.
- `Last-Citadel-1.0.3.zip.sha256`: mã kiểm tra SHA-256 của gói ZIP.

Kiểm tra gói tải về trên PowerShell:

```powershell
Get-FileHash Last-Citadel-1.0.3.zip -Algorithm SHA256
Get-Content Last-Citadel-1.0.3.zip.sha256
```

Mở `Last-Citadel.html` (hoặc tệp đã giải nén trong ZIP) bằng Chrome hoặc Edge có WebGL 2. Không cần cài đặt hay kết nối mạng.

Hướng dẫn chơi đầy đủ nằm trong [`game/README.md`](game/README.md). Tóm tắt điều khiển:

| Phím / thao tác | Tác dụng |
|---|---|
| Chọn cổng **A · Bắc** / **B · Nam** | Xem tuyến dự kiến, chốt cổng trước khi gọi đêm |
| Chọn bệ, tháp, công trình | Xây tháp, xưởng, công trình phụ; cải tạo sáu ô giữa đường |
| **1–4** | Chọn tướng |
| Chạm ô đường | Điều quân |
| **Space** | Gọi đêm hoặc dùng kỹ năng |
| **Q / E** | Xoay camera |
| **P** | Dừng trận để xem thứ tự đòn đã khóa |
| **R** | Đặt lại góc nhìn |
| **M** | Xem bộ động tác / hướng |

## Nội dung

- 8 đêm trên mỗi chiến trường, 9 bản đồ, 3 biome với luật riêng (triều sông, đường bến cảng, vách núi chắn tầm bắn).
- 8 loại tháp, 12 công trình tính cả cổng, xưởng và tường; 10 lính thường, 4 tinh nhuệ, 3 trùm.
- 60 nâng cấp và 30 relic, 4 tướng với 8 biến thể, điều lệ Tiên phong và thử thách Mùa vây hãm.
- Bố cục, lịch địch và thứ tự thẻ tái lập theo seed; hồ sơ lưu trong trình duyệt; màn kết quả xuất JSON.
- Mô phỏng theo bước cố định, dự báo đòn đã khóa, đẩy quân và xả hào.

## Cấu trúc kho

| Đường dẫn | Nội dung |
|---|---|
| `game/` | Mã nguồn game (`content.js`, `battle.js`, `view.js`, `lower-ford.js`, `terrain.js`, `setup.js`), mẫu HTML, script build/kiểm thử/đóng gói |
| `pixel_chars/Ho-Phong/motion/` | Atlas sprite 8 hướng và `motion.json` dùng khi build và đóng gói |
| `pixel_chars/Ha-Luu/` | Mẫu đầu quân địch và bảng sprite (nguồn của `game/motion.py`) |
| `Thanh-Ho-Phong.html` | Tệp nguồn cảnh tham chiếu mà `game/build.py` đọc khi ghép bản build |
| `.agents/skills/nb3-pixel-character-craft/` | Skill, công cụ và giấy phép NB3 dùng cho sprite |
| `game/checks/`, `*-study/`, video, ảnh tham chiếu | Tài liệu nghiên cứu và ảnh kiểm thử, không đưa vào git |
| Gói ZIP, file SHA-256, `Last-Citadel.html` | Sản phẩm build, phát hành qua GitHub Releases |

## Build có thể tái lập

Bản 1.0.3 được kiểm với các phiên bản công cụ sau:

| Thành phần | Phiên bản |
|---|---|
| Python | 3.12.10 |
| Node.js | 24.14.1 |
| Pillow | 12.2.0 |
| NumPy | 2.4.4 |
| Playwright (Python) | 1.58.0 |
| Google Chrome | 159.0.8154.113 |
| FFmpeg | tùy chọn, chỉ cho `preview.py` xuất video |

Thư viện Node chỉ dùng mô-đun có sẵn, không có `npm install`. Playwright điều khiển Chrome cài sẵn qua `channel='chrome'`, không tải Chromium riêng. Cài thư viện Python đã ghim phiên bản:

```powershell
python -m pip install -r requirements.txt
```

Quy trình từ mã nguồn tới gói phát hành:

```powershell
# 1. Tùy chọn: dựng lại atlas từ pixel_chars/Ha-Luu và công cụ NB3
python -B game/motion.py

# 2. Ghép Last-Citadel.html từ game/, Thanh-Ho-Phong.html và pixel_chars/
python -B game/build.py

# 3. Kiểm thử logic, chiến dịch và cân bằng
node game/battle.test.cjs
node game/campaign.test.cjs
node game/balance.test.cjs

# 4. Kiểm thử thật trong Chrome
python -B game/verify.py --play
python -B -X utf8 game/verify_campaign.py

# 5. Đóng gói, kiểm tra bản giải nén và ghi SHA-256
python -B -X utf8 game/package_release.py
```

Tính tái lập:

- `game/build.py` là biến đổi thuần từ tệp nguồn UTF-8, không dùng thời gian, số ngẫu nhiên hay đường dẫn tuyệt đối; ghi LF cố định. Build lại cho cùng một `Last-Citadel.html` và cùng SHA-256. Có thể tự kiểm bằng cách chạy `python -B game/build.py` hai lần rồi so `Get-FileHash Last-Citadel.html -Algorithm SHA256`.
- `game/package_release.py` cố định thứ tự tệp, thời gian ZIP (`2026-12-24 00:00:00`), thuộc tính POSIX và mức nén 7, nên ZIP có cùng SHA-256 khi chạy lại trên cùng phiên bản Python/zlib. Script tự mở lại ZIP, so từng byte, giải nén và chạy lại `verify.py --play` cùng `verify_campaign.py` trên bản đã giải nén trước khi ghi `.sha256`.
- Không cần bước `motion.py` khi chỉ build lại game từ atlas đã có trong kho.

## Phát hành lên GitHub Releases

Build không được commit vào git (xem `.gitignore`). Sau khi đóng gói và kiểm tra:

```powershell
gh release create v1.0.3 Last-Citadel-1.0.3.zip Last-Citadel-1.0.3.zip.sha256 Last-Citadel.html `
  --title "Last Citadel 1.0.3" --notes "Xem mục 1.0.3 trong CHANGELOG.md"
```

## Kiểm thử và nghiệm thu

- `game/battle.test.cjs`: liên thông, dự báo, cổng chốt nguyên tử, lệnh đẩy/chặn, nâng cấp, relic, va chạm, thắng/thua.
- `game/campaign.test.cjs`: 9 bản đồ × 8 đêm, đối chứng thay giờ xuất quân.
- `game/balance.test.cjs`: ba cách chơi tham chiếu trên 5 seed, đối chứng ba Nỏ xuyên và 16 cặp một loại tháp.
- `game/verify.py --play`: 11 atlas, 5.808 khung × 792 góc, luồng màn mở đầu, camera, điều khiển, đêm, kỹ năng, thưởng và chân dung trong Chrome.
- `game/verify_campaign.py`: chơi thật 8 đêm qua giao diện, 7 lượt chọn thẻ, xuất nhật ký seed 1042 và mở khóa.

Kết quả nghiệm thu từng mục nằm trong [`game/REVIEW-1.0.3.md`](game/REVIEW-1.0.3.md). Các hạng mục cần người chơi thật — thời lượng 30–60 phút/ván, ≥4/5 người mới chỉ đúng đường và ≥3/5 giải thích khi nào tách đoàn — vẫn đang **chờ dữ liệu playtest** theo phiếu trong REVIEW.

## Lịch sử thay đổi và ghi công

- Xem [`CHANGELOG.md`](CHANGELOG.md) cho 1.0.3, 1.0.2 và 1.0.0.
- Atlas và công cụ tạo sprite dựa trên NB3 Pixel Character Craft; giấy phép đi kèm tại `.agents/skills/nb3-pixel-character-craft/LICENSE` và được chép vào gói phát hành dưới tên `NB3-LICENSE.txt`.
- Chất liệu cảnh, cây và thư viện Three.js lấy từ tệp tham chiếu Hổ Phong (`Thanh-Ho-Phong.html`). Các tài liệu nghiên cứu tham khảo khác được giữ ngoài kho git.
