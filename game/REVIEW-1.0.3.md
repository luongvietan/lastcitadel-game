# Nghiệm thu bản sửa Last Citadel 1.0.3

| Mục review | Kết quả kiểm tra | Bằng chứng |
|---|---|---|
| Cân bằng ba cách chơi sau khi điều chỉnh Nỏ xuyên, Máng dầu, Tháp chấn và điểm yếu trùm | Đạt ngưỡng 1.0. | `node game/balance.test.cjs` thoát 0. **Bốn tháp giữ A**: 0/27 và 0/18, 8 đêm trùm lấy đà, 0 ván giữ lõi 100%. **Xuyên giáp và hồi phục**: 25/27 và 18/18, 15 đêm trùm lấy đà, 14 ván giữ lõi 100%. **Máng dầu, pháo và khống chế**: 25/27 và 18/18, 15 đêm trùm lấy đà, 14 ván giữ lõi 100%. |
| Chiến lược tham chiếu chi tiêu hợp lý | Đạt; không nới ngưỡng kiểm thử. | Với chiến lược cũ, 1.0.3 chỉ đạt 14/27 và 9/18 ở cách Xuyên giáp vì xưởng và Lò rèn 7 vàng được mua trước, khiến đêm 8 không đủ vàng đổi bùa khắc trùm. `game/test-strategy.cjs` được xếp lại: dựng tháp theo kế hoạch trước, mua xưởng khi còn vàng, đổi bùa khắc trùm trước Lò rèn/Kho đạn/Đèn hiệu; chọn cổng theo tổng độ phủ hai tuyến và nhân đôi trọng số tuyến trùm ở đêm 8; cách Xuyên giáp dựng Dầu → Sương → Xuyên → Pháo/Canh → Than → Chuông và dùng Nỏ canh ở bệ 0 vùng Đèo Núi. `game/verify_campaign.py` cũng dựng tháp, xưởng rồi mới đổi bùa và chọn cổng theo tổng độ phủ đọc từ `#coverage[data-covered]` thay vì cố định A/B. |
| Ba Nỏ xuyên đối chứng | Đạt. | 2/90 ván thắng, 0 ván giữ lõi 100% (ngưỡng ≤18/90 và 0). Seed 17 và 2026 mỗi seed thắng 1/9; tám seed còn lại 0/9. |
| Một loại tháp | Đạt 16/16 cặp. | Thắng/18 ở cổng A/B: Nỏ 0/0, Pháo 8/10, Dầu 8/4, Xuyên 6/1, Sương 0/0, Than 0/0, Canh 2/0, Chuông 3/8. Mọi cặp có 0 ván giữ lõi 100% (ngưỡng ≤13 và ≤4). |
| Tám đêm, chín bản đồ, công sự và dự báo | Đạt. | `node game/campaign.test.cjs` PASS: 9 bản đồ × 8 đêm, thời gian giao tranh mô phỏng 672–750 giây, lõi còn 90–100%; kiểm tra liên thông, công sự động, dự báo, thưởng, tháp và trùm. `node game/battle.test.cjs` PASS các khối F1, nâng cấp/relic, xây dựng, khóa dự báo, va chạm và thắng/thua. |
| Chrome mở bản build và luồng chiến dịch | Đạt. | `python -B -X utf8 game/verify.py --play` PASS: 5.808 khung × 792 góc của 11 atlas, màn mở đầu, camera, dừng, thưởng và chân dung 390 px, không lỗi console. `python -B -X utf8 game/verify_campaign.py` PASS: 8 đêm từ màn mở đầu, 7 lượt nhận thẻ, xuất nhật ký seed 1042, mở khóa biến thể và điều lệ. |
| Thời lượng 30–60 phút và khả năng đọc của người mới | Chờ dữ liệu người chơi thật. | Thời gian giao tranh mô phỏng 8 đêm khoảng 672–750 giây, chưa gồm thời gian xây, đọc thẻ và suy nghĩ. Chưa có mẫu người chơi để xác nhận 30–60 phút/ván, ≥4/5 người mới chỉ đúng đường và ≥3/5 giải thích khi nào tách đoàn. |

## Thay đổi cân bằng 1.0.3

- Nỏ xuyên: 7 vàng, tầm 6,1, 30 sát thương, 1,95 giây; xuyên tối đa hai mục tiêu, mục tiêu thứ hai nhận nửa sát thương.
- Máng dầu: 4 vàng, tầm 3,3, 2 sát thương mỗi 0,5 giây. Tháp đặt trên ô công sự dầu được cộng thêm tầm, sát thương và thời gian làm chậm.
- Tháp sương: 6 vàng, tầm 4,75, 10 sát thương, 0,94 giây. Lò than: 7 vàng, tầm 4,9, 14 sát thương, 1,15 giây.
- Nỏ canh: 7 vàng, tầm 7,4, 23 sát thương, 1,5 giây. Tháp chấn: 8 vàng, tầm 4,25, 12 sát thương, 2 giây; không làm chậm trùm và giảm 40% thời gian làm chậm lên tinh nhuệ.
- Điểm yếu trùm: Húc Thành hở giáp trước sương, trường và chấn; Pháo Đài Nổi hở giáp trước đòn trùm và thiêu đốt; Xe Kích Sơn hở giáp trước tháp đặt cao kiểu nỏ đá, trùm hoặc xuyên. Đòn mở giáp giữ 5,2 giây và không bị giảm giáp; trùm chưa hở chỉ nhận 54% (Pháo Đài Nổi) hoặc 23% (Húc Thành, Xe Kích Sơn) sát thương.
- Hộ Giáp nhận 84% sát thương từ tháp không xuyên khi bị làm chậm và 32% khi không bị làm chậm; Nỏ thường còn bị giảm thêm khi Hộ Giáp đứng che. Các thay đổi này nằm trong `game/content.js` và `game/battle.js`.

## Đối chứng cổng trong chiến dịch

Giữ nguyên từ 1.0.2. Bốn ca trong `node game/battle.test.cjs` cho kết quả 48% / 100% ở đêm 1 và 100% / 48% ở đêm 2. Ba cặp lịch trong `node game/campaign.test.cjs`:

| Chiến trường · Tướng · Bệ nỏ | Đêm 1 A/B | Đêm 2 A/B |
|---|---:|---:|
| Bến Lau · Pháp sư · bệ 6 | 50% / **85%** | **90%** / 70% |
| Kho Muối · Xạ thủ · bệ 4 | 70% / **75%** | **95%** / 60% |
| Yên Đá · Xạ thủ · bệ 3 | 70% / **80%** | **100%** / 75% |

## Phiếu playtest người mới

Mời ít nhất 5 người chưa từng chơi Last Citadel. Dùng Đồn Hạ Lưu ở bài hai lịch hoặc Bến Lau trong chiến dịch. Trước khi gọi đêm, yêu cầu người chơi chỉ đường của hai tốp. Sau đó cho họ xem lịch quân đổi và yêu cầu nêu lý do giữ hay đổi cổng. Không nói đáp án trước. Ghi riêng điểm đúng về đường đi và lời giải thích về giờ hợp tuyến. Mốc plan là ít nhất 4/5 người chỉ đúng đường và 3/5 người giải thích được khi nào cần tách đoàn.

Với ván đủ tám đêm, dùng tốc độ 1× và tải nhật ký từ màn kết quả. Ghi tổng thời gian, thời gian dừng, đêm kết thúc, điểm không hiểu và lối xây. Dữ liệu này dùng để xác nhận mục tiêu 30–60 phút và độ rõ của đòn đã khóa. Dừng ghi nếu người chơi bỏ dở và đánh dấu ván dở. Chưa có phiếu nào được thu trong bản 1.0.3.
