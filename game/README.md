# Last Citadel 1.0.3

Mở **Last-Citadel.html** bằng Chrome hoặc Edge có WebGL 2. Chọn một trong chín chiến trường thuộc Thành Sông, Phố Cảng và Đèo Núi. Mỗi ván chơi ngoại tuyến qua tám đêm trên một chiến trường. Dùng cùng vùng, bố cục, seed, tướng và điều lệ để tái lập. 

## Chế độ tám đêm

- Dùng 12 vàng và một tướng đầu ván ở điều lệ Tiêu chuẩn. Tuyển thêm một tướng giá 6 vàng. Lịch các đêm sau đổi đội hình theo seed.
- Chọn bệ để đặt một trong 8 tháp và một công trình phụ. Tháo trả một nửa giá làm tròn xuống. Bệ cao vượt tường chắn và tăng tầm bắn. Có 12 loại công trình tính cả cổng, xưởng và tường.
- Mở **Cải tạo tuyến** để đổi sáu ô giữa đường trống, tường, bệ nỏ cao và máng dầu. Tường và bệ nỏ đều chiếm lối. Máng dầu để địch đi qua. So tuyến cũ, tuyến dự kiến và số ô từng tháp bắn được. Dấu × chỉ đoạn ngoài tầm phòng thủ. Nếu công sự cản lối tới lõi hoặc nhốt tướng, lệnh chốt bị từ chối.
- Dừng trận để xem thứ tự các đòn đã khóa. Chạm quân địch rồi xem ô đẩy và đích dự tính tại thời điểm chạm, với các lệnh hiện tại. Đạn nỏ giữ hướng đã khóa và trúng vật cản trên đường. Pháo giữ ô đã báo và có thể làm tháp ngừng bắn. Nếu đã dựng Cửa xả, có thể làm chậm quân quanh điểm hợp tuyến trong 5 giây. Mỗi đêm có 6 lệnh dùng chung cho kỹ năng, đẩy và xả hào.
- Nhận 1 trong 3 thẻ ở mỗi bình minh sau khi thắng. Danh mục có 60 nâng cấp và 30 relic. Game dừng ở màn thưởng trước khi sang ngày kế. Các thẻ được giữ trong ván.
- Đêm 8 có trùm riêng theo vùng. Có 10 loại địch thường, 4 tinh nhuệ và 3 trùm, mỗi trùm có atlas tám hướng riêng. Lính thường và tinh nhuệ dùng lại bốn bộ khung theo nhóm. Lính giáp che đồng đội khỏi nỏ thường, trừ khi mục tiêu đang bị làm chậm. Nỏ xuyên giữ vai trò chống giáp, xuyên tối đa hai mục tiêu và gây nửa sát thương lên mục tiêu thứ hai.
- **Thành Sông** có triều cao làm chậm quân trên các ô nước cạn. Vực Lũ có thêm lối qua lại sát cổng. Dầu, sương hoặc chấn làm Húc Thành hở giáp. **Phố Cảng** có đường bến vòng qua cổng Nam. Vịnh Hẹp có thêm cầu bến ngoài. Xưởng ven bến thu 3 vàng mỗi sáng. Pháo Đài Nổi khóa ô làm tháp ngừng bắn, còn Nỏ canh hoặc Lò than làm hở giáp. **Đèo Núi** có đường lưng núi và vách đá chắn đòn bắn thẳng. Cửa Tuyết có thêm vật cản. Tháp nỏ, Nỏ xuyên hoặc Nỏ canh đặt cao có thể mở giáp Xe Kích Sơn.
- Nếu lõi trúng đòn, sáng hôm sau có thể xem lại quãng tiến của quân đầu tiên xuyên phòng tuyến. Dấu hư hại vẫn hiện quanh lõi và xưởng đã bị phá.
- Thắng mở 8 biến thể của 4 tướng, điều lệ Tiên phong và thử thách Mùa vây hãm. Hồ sơ nằm trong bộ nhớ trình duyệt nếu được hỗ trợ. Màn kết quả xuất JSON gồm seed, lịch, lệnh và thống kê từng đêm.

Trạng thái địch và các đòn đang lấy đà được cập nhật theo bước cố định. Trong cùng bước, tướng cập nhật trước địch theo thứ tự xuất hiện. Sau đó tháp bắn. Sát thương lõi có thể gây thua trước bước tháp. Các dấu đòn thể hiện trạng thái hiện tại và mất đi khi đòn bị hủy do nguồn đòn bị hạ.

Chạy đối chiếu cũ bằng cách thêm `?mode=trial` vào địa chỉ HTML. Tùy chọn này chỉ dành để tái hiện bản thử 0.3.0. Nội dung bên dưới mô tả bản thử đó.

## Chuẩn bị và thủ đồn

- Chọn **A · Bắc** hoặc **B · Nam** để xem hai tuyến dự kiến. Số giây là lúc tốp đầu tiên có thể tới điểm hợp tuyến khi đi liên tục. Nét mờ là tuyến hiện hành. Nét có mũi tên là tuyến đang xem. Áp dụng để chốt hoặc chốt lúc gọi đêm. Phải dời tướng khỏi cổng sắp đóng.
- Dùng 8 vàng đầu để đặt tháp hoặc xây xưởng. Nỏ nhắm một địch. Pháo đánh lan. Máng dầu làm chậm nhóm địch trong tầm. Chọn bệ và trỏ vào lựa chọn để xem tầm. Có thể chọn bệ ngay trên bản đồ.
- Xưởng tốn 4 vàng và cho 2 vàng mỗi bình minh khi còn nguyên. Xưởng bị phá mất kỳ thu đó, sau đó phục hồi. Tiền cấp cơ bản là 3 vàng mỗi sáng sau đêm đã vượt.
- **1–4** chọn tướng. Chạm vào ô đường để điều quân. Họ tự đánh. **Space** gọi đêm hoặc dùng kỹ năng. **Q/E** xoay camera. **P** dừng trận. **R** đặt lại góc nhìn. **M** xem từng khung và hướng.
- Nỏ Thủ hiện đường ngắm trước khi bắn. Đêm cuối có xe Húc Thành. Xe dừng sát lõi, lùi dầm, húc và hồi thế. Giữ lõi trên 0% tới khi toàn bộ quân địch đã bị đẩy lùi.
- Sau đêm 1 và 2, đọc dự báo đợt tới rồi nhận một trong ba thẻ. Mỗi lượt có hai nâng cấp và một relic. Nâng cấp áp dụng cho công trình cùng loại đã xây và sẽ xây. Phần thưởng theo ván, xuất hiện trong bảng Phòng tuyến và đặt lại khi chơi lại. Sau đêm 3, game chuyển sang tổng kết.

## Sáu nâng cấp và ba relic

| Phần thưởng | Tác dụng |
|---|---|
| Kính ngắm | Tháp nỏ tăng 1,25 tầm bắn. |
| Cần lên dây | Tháp nỏ giảm 20% thời gian giữa hai phát. |
| Đạn chẻ | Pháo đá tăng bán kính nổ từ 2,1 lên 2,85. |
| Bệ pháo xoay | Pháo đá tăng 1,1 tầm bắn. |
| Dầu đặc | Máng dầu làm chậm địch 1,36 giây sau mỗi lần trúng. |
| Dầu cháy | Máng dầu gây thêm 3 sát thương mỗi nhịp. |
| Ấn giữ lõi | Giảm tối đa 16 sát thương ở lần lõi bị đánh đầu tiên mỗi đêm. |
| Sổ tiếp tế | Nhận ngay 3 vàng và thêm 2 vàng mỗi bình minh còn lại. |
| Chuông trực | Hồi kỹ năng của cả đội trong 6 giây. Mốc cơ sở là 8 giây. |

## Đối chứng thay giờ xuất quân

Hai lịch dùng cùng 11 quân, 6 Bắc và 5 Nam, với cùng loại quân, thứ tự và khoảng cách xuất quân trong từng tốp. Ở đêm 1, cả hai tốp bắt đầu ở giây 0. Ở đêm 2, tốp Nam bắt đầu ở giây 6. Chạy từng ca từ đội hình và lõi nguyên vẹn, cùng một tháp nỏ bệ 3, tướng tự đánh, chưa nhận thưởng.

| Lịch | Mở A | Mở B |
|---|---|---|
| Đêm 1 · Hai tốp đi cùng lúc | 48% lõi, lọt 4 | 100% lõi, lọt 0 |
| Đêm 2 · Nam xuất phát muộn 6 giây | 100% lõi, lọt 0 | 48% lõi, lọt 4 |

Chạy `node game/battle.test.cjs` để tái hiện bốn ca. Kết quả áp dụng cho đội hình và công sự trên. Bài thử người chơi cần quan sát họ đọc giờ xuất quân và chọn cổng ra sao khi được đổi cả bố trí lẫn phần thưởng.

## Bộ sprite

- Bốn anh hùng và năm đơn vị địch. Mỗi đơn vị có 528 ô sprite ở tám hướng. Xem bảng mẫu `enemy-sprites.png` trong ZIP.
- Năm đơn vị địch gồm Lính Tro cận chiến, Tiền Vệ chạy nhanh, Nỏ Thủ đánh xa và có thể bắn xưởng, Hộ Giáp nhiều máu, cùng xe Húc Thành nhắm lõi.
- Bốn loại lính dùng khung xương IK `studio_64` của NB3 Pixel Character Craft với đầu, giáp, áo choàng và trang bị mới. ImageGen tạo thẻ đầu. Xe công thành có khung riêng cho bánh, thân xe, cờ và dầm húc. Ô atlas 96 × 96, điểm neo (48,76), thứ tự S, SE, E, NE, N, NW, W, SW. 
- Mỗi hàng ảnh chứa hai hướng, mỗi hướng dành 8 vị trí. Với chỉ số hướng d và khung f tính từ 0, cột là `8*(d%2)+f`, hàng là `floor((clip.row+d)/2)`. Dùng số khung và thời lượng trong motion.json. Tấn công chạm tại 306 ms, kỹ năng tại 415 ms.

## Dựng từ workspace

`game/lower-ford.js` giữ sơ đồ F1 và dùng chung dữ liệu cho dựng cảnh, đường đi và dự báo. `game/terrain.js` dựng địa hình và công trình mới từ các ô đó. Bản build lấy chất liệu, cây, hiệu ứng nước và thư viện Three.js từ tệp tham chiếu Hổ Phong. Các mô hình kiến trúc và bản đồ cũ không được nạp trong game.

```powershell
python -B game/motion.py
python -B game/build.py
node game/battle.test.cjs
node game/campaign.test.cjs
node game/balance.test.cjs
python -B game/verify.py --play
python -B -X utf8 game/verify_campaign.py
python -B game/preview.py --enemies
python -B game/package_release.py
```

Python cần Pillow, NumPy. Kiểm thử dùng Playwright và Chrome. Video minh họa dùng FFmpeg, không có âm thanh. Mẫu đầu và prompt nằm trong `pixel_chars/Ha-Luu`. Quy trình sprite dựa trên NB3 Pixel Character Craft. Đối chiếu khung chính, vũ khí, điểm neo và cảnh thật theo Astra Motion.

Bài tự động chạy ba cách chơi trên chín bố cục và năm seed. Có kiểm tra cổng, đẩy, dự báo, thưởng, hỏa lực và điều kiện kết thúc. Thời gian giao tranh trong mô phỏng chưa bao gồm thao tác của người chơi, nên kết quả không xác nhận thời lượng ván thực tế hoặc mức độ dễ hiểu của dự báo đối với người mới.
