# Last Citadel · Tạo hình nhân vật Hổ Phong

**Bản chuyển động 02** · [Chơi màn thủ cầu](../../Last-Citadel.html) · [Xem đủ 8 hướng](../../Last-Citadel-Motion.mp4) · [Bảng khung](motion/motion.json) · [Hướng dẫn tích hợp](../../game/README.md). Bản này dùng bốn dáng bên dưới làm mẫu, với thân và trang bị dựng theo khớp. Mỗi nhân vật có 9 động tác, 8 hướng và 528 khung trong ô 96 × 96, neo tại (48,76). Bấm M trong trận để xem từng khung.

## Bản tạo hình tĩnh 01

![Bốn vai trò ở góc đông nam](Ho-Phong-4-vai-tro.png)

**Phạm vi đã chọn** · Dùng [nb3-pixel-character-craft](https://github.com/cayden970207/nb3-pixel-character-craft/tree/519beae0b306bdc26e19b371b8ad16fd8456d641) cho tạo hình nhân vật. Bộ công cụ [cài trong dự án](../../.agents/skills/nb3-pixel-character-craft/SKILL.md) ở phiên bản 3.0.0. Giữ [chuẩn Hổ Phong](../../Ho-Phong-study/REFERENCE.md) cho môi trường, ánh sáng và camera. Dùng [năm lab](../../Ho-Phong-Labs-study/Nghien-cuu.md) để kiểm tra khả năng đọc từng dáng trong cảnh.

**Bản thử 01** · Dùng ImageGen tích hợp với thẻ mẫu và dáng của NB3, sau đó tách bằng công cụ gốc của repo. Chưa chạy model Nano Banana 3. Mẫu dùng `studio_64`, `iso8`, chỉ vẽ hướng đông nam (SE). Bảng này trình bày bốn người khác nhau, mỗi người một tư thế đứng. Không phát bốn ô thành một chu kỳ.

| Ô từ trái, tính từ 0 | PNG nền trong suốt | Dấu nhận diện khi thu nhỏ | Kích thước phần nhìn thấy |
|---|---|---|---|
| 0 | [Hộ vệ](ho-ve-SE.png) | Vai thép rộng, khiên đỏ có dấu cổng thành | 34 × 56 px |
| 1 | [Công binh](cong-binh-SE.png) | Kính đồng, vai vàng đất, búa vuông | 30 × 57 px |
| 2 | [Xạ thủ](xa-thu-SE.png) | Mũ trùm lục, bao tên và cánh cung | 32 × 55 px |
| 3 | [Pháp sư](phap-su-SE.png) | Tóc bạc, tà áo chàm, tinh thể lam | 33 × 56 px |

**Nhập thử.** [Dải PNG](roles-SE.png) rộng 256 px, cao 64 px, không đệm giữa ô. Mỗi ô 64 × 64, neo đề xuất tại (32,58) từ góc trên trái, ngay dưới hàng cuối có màu ở y = 57. Dùng lọc Nearest và tạo bóng chân trong cảnh. Mốc (24,44) ở lab dành cho ô 48 × 48. Đặt theo cùng chiều cao hiển thị trong thế giới để so, tránh phóng nhân vật theo tỷ lệ kích thước ảnh.

**Kiểm tra trước khi nhân rộng.** Thử cùng góc cầu vào ban ngày và ban đêm, ở mức zoom xa. Kiểm tra nhận diện bằng hình dáng khi bỏ màu, vị trí gót, độ rõ dây cung và viền tóc. Xạ thủ thấp hơn một pixel so với cận dưới 56 px trong catalog. Chỉ số `leak_pct` của bộ tách 1×4 là 17,61%, đo mức lẫn màu khi lấy mẫu trong ô. Không dùng số này làm tỷ lệ nền hồng còn lại. Ảnh đã tách không có điểm đục thỏa đồng thời R > 150, B > 150, G < 90. Vẫn cần rà viền và điểm sáng ở kích thước chơi.

**Quy ước khi bổ sung hoạt ảnh.** Kiểm tra tay cầm khiên, búa, cung và trượng khi đổi hướng. Với vật bất đối xứng, dựng riêng hướng đối diện. Giữ bản lab làm mốc so sánh.

## Nguồn và cách tách lại

- [Mẫu nét và tỷ lệ](../../.agents/skills/nb3-pixel-character-craft/starters/studio_64/west_fantasy_nb3_card.png) · [Thẻ bố cục SE](../../.agents/skills/nb3-pixel-character-craft/mannequins/studio_64/iso8/cards/ref2_idle_SE_h0.png) · [Giấy phép gốc](../../.agents/skills/nb3-pixel-character-craft/LICENSE)
- [Ảnh gốc nền hồng](raw/roles-SE.png) · [Prompt đã dùng](raw/prompt.txt). Bố cục thử dùng mỗi vị trí của thẻ SE cho một vai trò để so cùng tỷ lệ.

Chạy từ thư mục gốc dự án với Python, Pillow và NumPy. Lệnh ghi ra dải kiểm tra riêng.

```powershell
$skill = '.agents/skills/nb3-pixel-character-craft'
python "$skill/tools/extract_nb3_strip.py" --input pixel_chars/Ho-Phong/raw/roles-SE.png --archetype studio_64 --layout 1x4 --ref2 "$skill/mannequins/studio_64/iso8/cards/ref2_idle_SE_h0.png" --output pixel_chars/Ho-Phong/roles-SE-check.png
```
