# Nghiệm thu bản sửa Last Citadel 1.0.2

| Mục review | Kết quả kiểm tra | Bằng chứng |
|---|---|---|
| Kẹt sau đêm 4 khi hết relic phù hợp | Đạt kiểm thử hồi quy. Game lấy relic chưa nhận ở nhóm khác và vào được đêm 5. | `node game/campaign.test.cjs` thử cạn toàn bộ nhóm phù hợp và xác nhận nhận thẻ thật. |
| Dự báo sau lệnh đẩy | Đạt hai ca mục tiêu đi vào hoặc đi ra khỏi đường đạn. | Bản sao trạng thái chạy theo bước 1/60 giây tới khi đòn chạm hoặc hủy. Kiểm tra kết quả và đảm bảo xem trước không đổi trạng thái gốc. Lệnh mới sau đó có thể đổi kết quả. |
| Kho dự trữ, điều lệ Tiên phong, ô xây số 3, tên trùm | Đạt kiểm thử chức năng. | Hai kho cộng 2 vàng. Tiên phong chọn bệ thường. Kiểm tra mọi ô tường riêng lẻ giữ thông đường ở cả hai trạng thái cổng trên chín bản đồ. Trùm hiển thị tên theo loại. |
| Đổi công năng và đọc độ phủ | Đạt phạm vi bản sửa. | Sáu ô mỗi bản đồ đổi giữa đường, tường, bệ nỏ cao, máng dầu. Bệ nỏ và tường chiếm lối. Bảng nháp cho biết chi phí, tuyến và số ô tháp bắn được. Dấu × chỉ phần ngoài tầm. |
| Bốn tháp giữ cổng A | Đạt đối chứng trên các seed đã thử. | Thắng 0/27 ca theo ma trận của review và 0/18 ca với hai seed bổ sung. Bài kiểm tra cũng bắt lỗi ván không thể kết thúc. |
| Có các cách xây khác khả thi | Đạt trong mẫu mô phỏng. | Xuyên giáp và hồi phục thắng 21/27, rồi 16/18. Máng dầu, pháo và khống chế thắng 26/27, rồi 12/18. Hai cách đều dùng cổng, đội hình và lệnh. |
| Ba biome có bài toán riêng | Có thay đổi đường và hành vi. | Thành Sông có ô nước theo triều. Phố Cảng có đường bến bỏ qua cổng Nam và xưởng ven bến. Đèo Núi có đường lưng núi bỏ qua cổng Bắc và vật cản tầm bắn. Vẫn dùng chung bộ mô-đun đá và kiến trúc. |
| Trùm, biến thể tướng, phần thưởng | Có lựa chọn và dấu hiệu riêng trong game. | Hai trùm có atlas tám hướng mới. Cách mở giáp khác nhau theo trùm. Biến thể tướng đổi ưu tiên mục tiêu, ngắt đòn, sửa xưởng hoặc gây trạng thái. Mỗi tháp có relic hỗ trợ. Nhiều lính vẫn dùng chung khung chuyển động theo nhóm. |
| Hình ảnh và hướng dẫn | Có thêm sân trú dân, ô bến gỗ, đường có gờ đá, dấu cháy và xem lại pha thủng đầu tiên. | Kiểm tra khung lấy đà, chạm và di chuyển theo Astra Motion. Giao diện có hướng dẫn riêng cho ván tám đêm. |
| Hiệu năng trận cuối | Có mẫu tại đêm 8. | p95 khoảng 5,6 ms giữa khung hình ở 1080p trên Chrome, RTX 5060. Mẫu 120 lần gọi khung hình khi còn 12–24 quân trong HUD, tính cả quân chờ sinh. Chưa đại diện mọi máy hoặc mọi tình huống đông quân. |
| Thời lượng 30–60 phút và khả năng đọc của người mới | Chờ dữ liệu người chơi thật. | Thời gian giao tranh mô phỏng không bao gồm thời gian suy nghĩ, xây dựng và đọc thẻ. Các ngưỡng 4/5 và 3/5 chưa có mẫu người chơi. |

## Đối chứng cổng trong chiến dịch

Giữ nguyên từng cặp đội hình, tháp, vàng và loại quân. Không dùng kỹ năng hay chọn thưởng. Mỗi ca bắt đầu với lõi nguyên vẹn. Trong hàng đêm 2, tốp Nam bắt đầu muộn hơn 6 giây. Hai tốp có cùng quân số và nhịp nội bộ.

| Chiến trường · Tướng · Bệ nỏ | Đêm 1 A/B | Đêm 2 A/B |
|---|---:|---:|
| Bến Lau · Pháp sư · bệ 6 | 50% / **85%** | **90%** / 70% |
| Kho Muối · Xạ thủ · bệ 4 | 70% / **75%** | **95%** / 60% |
| Yên Đá · Xạ thủ · bệ 3 | 70% / **80%** | **100%** / 75% |

Tái hiện bằng `node game/campaign.test.cjs`. Bài `node game/balance.test.cjs` chạy 135 ván trên chín bố cục, năm seed và ba cách chơi. Seed review là 1042, 911, 42. Seed bổ sung là 214 và 2048.

## Phiếu playtest người mới

Mời ít nhất 5 người chưa từng chơi Last Citadel. Dùng Đồn Hạ Lưu ở bài hai lịch hoặc Bến Lau trong chiến dịch. Trước khi gọi đêm, yêu cầu người chơi chỉ đường của hai tốp. Sau đó cho họ xem lịch quân đổi và yêu cầu nêu lý do giữ hay đổi cổng. Không nói đáp án trước. Ghi riêng điểm đúng về đường đi và lời giải thích về giờ hợp tuyến. Mốc plan là ít nhất 4/5 người chỉ đúng đường và 3/5 người giải thích được khi nào cần tách đoàn.

Với ván đủ tám đêm, dùng tốc độ 1× và tải nhật ký từ màn kết quả. Ghi tổng thời gian, thời gian dừng, đêm kết thúc, điểm không hiểu và lối xây. Dữ liệu này dùng để xác nhận mục tiêu 30–60 phút và độ rõ của đòn đã khóa. Dừng ghi nếu người chơi bỏ dở và đánh dấu ván dở.
