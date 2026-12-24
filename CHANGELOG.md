# Changelog

Các thay đổi đáng chú ý của Last Citadel. Định dạng tham chiếu Keep a Changelog; phiên bản theo SemVer.

## [1.0.3] - 2026-12-24

### Cân bằng
- Nỏ xuyên: 7 vàng, tầm 6,1, 30 sát thương, chu kỳ 1,95 giây; xuyên tối đa hai mục tiêu, mục tiêu thứ hai nhận nửa sát thương.
- Máng dầu: 4 vàng, tầm 3,3, 2 sát thương mỗi 0,5 giây. Tháp đặt trên ô công sự dầu được cộng thêm tầm, sát thương và thời gian làm chậm.
- Tháp sương: 6 vàng, tầm 4,75, 10 sát thương, 0,94 giây. Lò than: 7 vàng, tầm 4,9, 14 sát thương, 1,15 giây.
- Nỏ canh: 7 vàng, tầm 7,4, 23 sát thương, 1,5 giây. Tháp chấn: 8 vàng, tầm 4,25, 12 sát thương, 2 giây; không làm chậm trùm và giảm 40% thời gian làm chậm lên tinh nhuệ.
- Điểm yếu trùm: Húc Thành hở giáp trước sương, trường và chấn; Pháo Đài Nổi hở giáp trước đòn trùm và thiêu đốt; Xe Kích Sơn hở giáp trước tháp đặt cao kiểu nỏ đá, trùm hoặc xuyên. Đòn mở giáp giữ 5,2 giây, không bị giảm giáp; trùm chưa hở chỉ nhận 54% (Pháo Đài Nổi) hoặc 23% (Húc Thành, Xe Kích Sơn) sát thương.
- Hộ Giáp nhận 84% sát thương từ tháp không xuyên khi bị làm chậm và 32% khi không bị làm chậm; Nỏ thường còn bị giảm thêm khi Hộ Giáp đứng che.

### Kiểm thử và công cụ
- Cập nhật chiến lược tham chiếu trong `game/test-strategy.cjs` cho hợp lý sau nerf: dựng tháp trước, mua xưởng khi còn vàng, đổi bùa khắc trùm trước Lò rèn/Kho đạn/Đèn hiệu, chọn cổng theo tổng độ phủ (nhân đôi tuyến trùm ở đêm 8). Không thay đổi ngưỡng `balance.test.cjs`.
- Thêm `#coverage[data-covered]` trong `game/view.js` để UI và kiểm thử đọc tổng độ phủ.
- Cập nhật `game/verify_campaign.py` theo thứ tự xây mới và chọn cổng theo độ phủ.
- `game/package_release.py`: ZIP có metadata cố định để tái lập theo byte, thêm `CHANGELOG.md` vào gói, vẫn tự kiểm tra bản giải nén trong Chrome trước khi ghi `.sha256`.
- Build phát hành (`Last-Citadel.html`, ZIP, `.sha256`) chuyển khỏi git sang GitHub Releases.

### Kết quả kiểm thử
- `balance.test.cjs`: Bốn tháp giữ A 0/27 và 0/18; Xuyên giáp và hồi phục 25/27 và 18/18; Máng dầu, pháo và khống chế 25/27 và 18/18; ba Nỏ xuyên 2/90 với 0 ván giữ lõi 100%; 16/16 cặp một loại tháp đạt ngưỡng.
- `battle.test.cjs`, `campaign.test.cjs`, `verify.py --play`, `verify_campaign.py` đều PASS. Chi tiết trong `game/REVIEW-1.0.3.md`.
- Còn chờ dữ liệu người chơi thật: 30–60 phút/ván, ≥4/5 người mới chỉ đúng đường và ≥3/5 giải thích khi nào tách đoàn.

## [1.0.2] - 2026-12-22

### Sửa lỗi
- Sửa kẹt sau đêm 4 khi cạn relic phù hợp: lấy relic chưa nhận ở nhóm khác và vào được đêm 5.
- Dự báo sau lệnh đẩy tính đúng mục tiêu đi vào hoặc ra khỏi đường đạn, không làm đổi trạng thái gốc.
- Sửa kho dự trữ cộng vàng, điều lệ Tiên phong chọn bệ thường, kiểm tra thông đường cho mọi ô tường ở ô xây số 3, tên trùm hiển thị theo loại.

### Nội dung và giao diện
- Đổi công năng sáu ô giữa đường: trống, tường, bệ nỏ cao và máng dầu; bảng nháp hiển thị chi phí, tuyến và số ô tháp bắn được với dấu × ngoài tầm.
- Ba biome có bài toán riêng: Thành Sông có ô nước theo triều; Phố Cảng có đường bến bỏ qua cổng Nam và xưởng ven bến; Đèo Núi có đường lưng núi và vách đá chắn tầm bắn.
- Hai trùm có atlas tám hướng mới; biến thể tướng đổi ưu tiên mục tiêu, ngắt đòn, sửa xưởng hoặc gây trạng thái; mỗi tháp có relic hỗ trợ.
- Thêm sân trú dân, ô bến gỗ, đường có gờ đá, dấu cháy và xem lại pha thủng đầu tiên.
- Hiệu năng đêm 8: p95 khoảng 5,6 ms/khung ở 1080p trên Chrome, RTX 5060 (mẫu 120 khung khi còn 12–24 quân trong HUD).

### Kết quả kiểm thử
- Bốn tháp giữ cổng A: 0/27 và 0/18. Xuyên giáp và hồi phục 21/27 rồi 16/18; Máng dầu, pháo và khống chế 26/27 rồi 12/18.
- `verify.py`, `verify_campaign.py` và bộ kiểm thử logic PASS; chi tiết trong `game/REVIEW-1.0.2.md`.

## [1.0.0] - 2026-12-22

### Bản phát hành đầu tiên
- Chế độ thủ thành 8 đêm trên 9 chiến trường thuộc 3 vùng, seed tái lập bố cục, lịch địch và thứ tự thẻ.
- 8 tháp, 12 công trình (tính cả cổng, xưởng và tường), 10 lính thường, 4 tinh nhuệ, 3 trùm, 60 nâng cấp và 30 relic.
- 4 tướng với 8 biến thể, điều lệ Tiên phong, thử thách Mùa vây hãm, hồ sơ trình duyệt và xuất JSON nhật ký ván.
- Dựng thử và so tuyến trước khi chốt, cải tạo công sự, lệnh đẩy/xả hào giới hạn mỗi đêm, xem đích đòn đã khóa khi dừng trận.
- Màn mở đầu chọn vùng, bố cục, seed, tướng, điều lệ; giữ hai đêm đối chứng của Hạ Lưu và chế độ `?mode=trial` tái hiện bản thử 0.3.0.
- Bộ sprite 8 hướng 528 khung cho 4 anh hùng và 5 đơn vị địch, dựng từ công cụ NB3 Pixel Character Craft.
