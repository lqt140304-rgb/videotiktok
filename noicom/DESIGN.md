# Kế hoạch thiết kế: Nồi cơm điện trong bếp Việt

> Tài liệu để duyệt **trước khi dựng**. Đơn vị: mét. Gốc toạ độ (0,0,0) = tâm sàn bếp.
> Trục: X sang phải, Y vào sâu trong phòng (về phía tường sau), Z hướng lên.

---

## A. CHIẾC NỒI CƠM ĐIỆN

### A1. Chọn kiểu thiết kế
**Nồi cơ 1,8 lít kiểu gia đình Việt những năm 2000–2010.** Đây là loại có cần gạt nấu phía trước, 2 đèn báo và thân in hoa văn. Lý do chọn:
- Gần như nhà nào cũng từng có, nên người xem nhận ra ngay.
- Có **nút gạt cơ học** để thấy rõ cú "tách" bật lên. Nồi điện tử bấm nút không có chi tiết này.
- Bên trong đúng cơ chế nam châm cảm biến (nồi điện tử dùng chip, sai với kịch bản).

**Không sao chép logo hay kiểu dáng của hãng thật nào.** Trên thân chỉ ghi chữ "NỒI CƠM ĐIỆN 1.8L" và một thương hiệu giả.

### A2. Hình dáng và kích thước
| Bộ phận | Kích thước | Hình dạng |
|---|---|---|
| Thân ngoài | Ø 0,30 × cao 0,20 | Hình trụ phình nhẹ ở giữa (bụng rộng hơn miệng khoảng 1 cm), bo tròn mép trên và dưới |
| Đế | Ø 0,26 × 0,015 | Vành nhựa đen hơi lõm vào, có 4 chân cao su |
| Nắp | Ø 0,29, vòm cao 0,06 | Vòm thấp, bản lề phía sau, khe hở 2 mm với thân |
| Quai xách | rộng 0,18 | Quai nhựa xám dạng cung, gập nằm trên nắp, trục xoay ở hai bên thân |
| Van xả hơi | Ø 0,03 | Núm tròn có lỗ, đặt lệch về phía trước trên nắp |
| Mặt điều khiển | 0,08 × 0,06 | Mảng nhựa xám đậm ở chính diện, phần dưới thân |
| Cần gạt nấu | 0,035 × 0,015 | Gạt xuống là "Nấu", bật lên là "Ủ". Chữ in trên mặt: NẤU / Ủ |
| Đèn báo | 2 đèn Ø 0,006 | Đèn đỏ "NẤU", đèn vàng cam "Ủ", nằm trên cần gạt |
| Ổ cắm dây | phía sau | Ổ 2 chấu kèm dây điện đen vắt xuống kệ |

### A3. Vật liệu và màu sắc
- **Thân:** nhựa trắng ngà, bóng vừa. Một **dải hoa văn** quanh bụng nồi: hoa sen hoặc hoa mai màu hồng đất, xanh lá nhạt, cao khoảng 6 cm. Hoa văn vẽ bằng code (không lấy hình có bản quyền).
- **Nắp:** cùng màu trắng ngà, có viền inox mỏng sáng quanh mép.
- **Mặt điều khiển, đế, quai:** nhựa xám than, nhám.
- **Lớp "đã dùng nhiều năm":** vài vệt ố vàng nhẹ quanh van hơi, đế hơi bám bụi. Mục đích là trông như đồ thật trong bếp, không bóng loáng như đồ mới.

### A4. Cấu tạo bên trong (đúng nguyên lý, đặt đúng vị trí)
Nhìn mặt cắt từ trên xuống dưới:

| # | Bộ phận | Vị trí và kích thước | Vật liệu thật | Màu khi X-ray (mã màu xuyên suốt video) |
|---|---|---|---|---|
| 1 | **Nắp trong + gioăng cao su** | Dưới nắp ngoài | Nhôm, cao su | Xám nhạt |
| 2 | **Lòng nồi** | Ø 0,22 × cao 0,13, miệng có gờ vắt | Nhôm phủ chống dính đen bên trong | Bạc, rồi mờ khi X-ray lớp 2 |
| 3 | **Gạo + nước** | Trong lòng nồi. Nước ngang mặt gạo cộng 1 đốt ngón tay | Gạo hạt trắng; nước trong, sủi bọt | Nước **xanh dương**, gạo trắng |
| 4 | **Vỏ trong (thành bao)** | Ống bao quanh lòng nồi, cách 1 cm | Tôn mạ kẽm | Ẩn khi X-ray |
| 5 | **Mâm nhiệt** | Đĩa đúc Ø 0,18 × dày 0,02, lõm theo đáy nồi | Nhôm đúc | **Cam** (nóng lên dần) |
| 6 | **Sợi đốt** | Vòng xoắn chữ U nằm bên trong mâm nhiệt | Hợp kim | **Cam đỏ phát sáng** |
| 7 | **Cảm biến nam châm** | Trụ Ø 0,03 ở **tâm** mâm nhiệt, mặt trên chạm đáy nồi | Nam châm ferrite kèm cốc đồng | **Xanh điện (cyan)**, là nhân vật chính |
| 8 | **Lò xo** | Dưới nam châm, đẩy nó áp lên | Thép | Bạc |
| 9 | **Nam châm cố định + thanh đẩy** | Dưới lò xo | Nam châm thường | Xanh nhạt |
| 10 | **Cần gạt chữ L** | Từ đáy nam châm chạy ngang ra trước tới cần gạt nấu, trục xoay ở giữa | Thép | **Vàng** |
| 11 | **Tiếp điểm công tắc** | Phía sau mặt điều khiển | Đồng | Vàng đồng, có tia lửa nhỏ khi ngắt |
| 12 | **Thanh lưỡng kim (giữ ấm)** | Bên hông mâm nhiệt | 2 lớp kim loại dán nhau | **Tím**, nửa đồng nửa bạc |
| 13 | **Cầu chì nhiệt** | Gần dây nguồn | (chỉ thoáng qua) | Trắng |
| 14 | **Dây điện bên trong** | Nối ổ cắm → công tắc → sợi đốt | Dây bọc đỏ và đen | Đỏ/đen mảnh. Có **chấm sáng chạy dọc dây** khi có điện |

**Quy tắc màu:** bộ phận nào có màu riêng thì giữ màu đó trong suốt video, để người xem nhớ "xanh = nam châm, vàng = cần gạt".

---

## B. CĂN BẾP VIỆT

### B1. Tinh thần
**Bếp nhà ở quê miền Bắc, khoảng năm 2005–2015**: nồi cơm điện đã có trong nhà nhưng bếp củi vẫn còn. Sự đối lập này đi đúng câu chuyện "xưa và nay". Thời điểm là **chiều muộn khoảng 5 giờ, đang nấu cơm tối**: nắng vàng xiên, hơi cơm bốc lên, cảm giác ấm và hoài niệm.

### B2. Mặt bằng (phòng 4,0 × 3,2 m, trần 2,8 m)
```
                 TƯỜNG SAU (Y=+1.6) — cửa sổ song gỗ, nắng chiếu vào
   ┌────────────────────────────────────────────────┐
   │ [Chum nước]     [ CỬA SỔ ]        [Chạn bát]   │
   │   ●             ║║║║║║║║║          ┌──────┐   │
   │                                    │ bát  │   │
   │ [BẾP CỦI]       ┌──────────────┐   │ đĩa  │   │
   │  kiềng 3 chân   │ KỆ GỖ (cao   │   └──────┘   │
   │  nồi gang       │ 0.75m)       │               │
   │  đống củi       │ ★NỒI CƠM★    │  [rổ rá treo] │
   │  tường ám khói  │ mâm, bát     │               │
   │                 └──────────────┘               │
   └───────────── cửa ra vào (Y=-1.6), camera mở từ đây ─┘
```
- **Nồi cơm điện** đặt trên kệ gỗ ở chính giữa, toạ độ (0, 0,2, 0,75).
- **Bếp củi** ở góc trái phía sau (-1,4, 0,9): cách nồi điện khoảng 1,7 m, đủ để máy quay lia qua lại trong 1–2 giây.

### B3. Danh sách đồ vật
| Đồ vật | Mô tả | Vai trò |
|---|---|---|
| **Tường** | Vôi vàng nhạt, loang ố, bong tróc chân tường. Nửa dưới xám hơn do ẩm. Riêng góc bếp củi **ám khói đen** loang lên trần | Nền màu ấm, tạo chất "quê" |
| **Sàn** | Gạch đỏ (gạch tàu) 30×30, mạch vữa xám, vài viên mòn và sứt | Màu bổ trợ cho vàng và gỗ |
| **Cửa sổ** | Khung gỗ nâu, 6 song dọc, cánh mở. Bên ngoài là ánh trời vàng, không cần dựng cảnh ngoài | **Nguồn sáng chính**, tạo vệt nắng sọc trên kệ và nồi |
| **Kệ gỗ** | Mặt gỗ dày, 4 chân, vân gỗ cũ, có vệt nước | Nơi đặt "nhân vật chính" |
| **Trên kệ, cạnh nồi** | Mâm nhôm tròn, chồng 4 bát men lam (sứ trắng vẽ hoa xanh), ống đũa tre, ấm tích hoặc phích nước hoa | Khung cảnh bữa cơm Việt |
| **Bếp củi** | Kiềng ba chân bằng gạch, nồi gang đen có nắp gỗ, 4–5 thanh củi **đầu đỏ than** đang cháy, tro dưới đáy, que cời | Đối lập xưa/nay, có ánh lửa cam |
| **Chạn bát** | Tủ gỗ 2 tầng, cửa lưới, bên trong có bát đĩa | Chi tiết nền bên phải |
| **Chum nước** | Chum sành nâu bóng, nắp gỗ, gáo dừa | Chi tiết góc |
| **Rổ rá treo tường** | 2 cái, đan tre, treo đinh | Chi tiết tường |
| **Hơi nước** | Bốc từ van nồi cơm và nồi gang, cuộn nhẹ, có ánh nắng xuyên qua | Cho khung hình "sống" |
| **Hạt bụi trong nắng** | Vài chục hạt nhỏ lơ lửng trong vệt nắng | Không khí và chiều sâu |

### B4. Ánh sáng
- **Mặt trời** chiếu qua cửa sổ, màu vàng cam (khoảng 3.500K), góc thấp, tạo bóng song cửa sọc trên kệ.
- **Không khí có thể tích (volumetric) nhẹ** để thấy được tia nắng. Tốn render, có thể tắt nếu máy chậm.
- **Ánh lửa bếp củi:** đèn điểm màu cam, nhấp nháy ngẫu nhiên.
- **Đèn phụ trời** màu xanh lạnh, yếu, từ cửa ra vào. Tạo tương phản nóng/lạnh.
- **Khi vào X-ray:** nền bếp **tối đi khoảng 60% và hơi mờ nhòe**, để mắt người xem tập trung vào các bộ phận phát sáng.

---

## C. X-RAY: CÁCH NHÌN XUYÊN

### C1. Ba lớp X-ray (bật dần, không bật một lần)
| Lớp | Khi nào | Kết quả |
|---|---|---|
| **Lớp 0: đặc** | Mở cảnh bếp, đoạn lịch sử, kết | Nồi trông như đồ thật |
| **Lớp 1: vỏ ngoài trong suốt** | Từ đoạn "nhìn xuyên qua lớp vỏ" | Vỏ thân và nắp thành **kính mờ với viền phát sáng xanh nhạt** (càng ở mép càng sáng, giống phim X-ray). Lòng nồi, mâm nhiệt, dây điện lộ ra |
| **Lớp 2: lòng nồi trong suốt** | Từ đoạn "nam châm" | Lòng nồi cũng mờ đi. Thấy gạo, nước và tâm đáy nơi nam châm chạm |
| **Mặt cắt (tuỳ chọn)** | Đoạn "cần gạt" | Một mặt phẳng **cắt đôi** thân nồi theo trục trước–sau, kéo từ trên xuống. Thấy rõ toàn bộ đường cần gạt chữ L |

- Hai lớp chuyển qua lại trong khoảng 1 giây, có hiệu ứng **quét**: vùng trong suốt lan từ trên xuống như máy scan, không mờ đều.
- Mỗi lần chuyển lớp đi kèm tiếng "vù" nhẹ ở bước âm thanh.

### C2. Quy tắc làm nổi bật
- Bộ phận **đang được nói tới**: hiện màu riêng, phát sáng, có **viền sáng chạy quanh**.
- Bộ phận **chưa nói tới hoặc đã nói xong**: mờ xuống thành màu xám nhạt, độ trong suốt khoảng 70%.
- Thông thường chỉ **1 bộ phận nổi bật** một lúc, tối đa 2 bộ phận khi đang giải thích mối liên hệ (ví dụ nam châm → cần gạt).
- **Nhãn tên** nhỏ chỉ vào bộ phận: ví dụ "MÂM NHIỆT", "NAM CHÂM", kèm đường kẻ mảnh. Nhãn được thêm ở bước ghép, không render trong Blender.

### C3. Lớp nhiệt
- Mâm nhiệt và đáy nồi đổi màu theo nhiệt độ trong timeline: xám → cam → đỏ ở 103°C.
- Nước sôi có bọt nhỏ trồi lên, mặt nước rung nhẹ.
- Lúc nước cạn: bọt tắt, mặt nước tụt xuống, gạo nở "phồng" nhẹ.

---

## D. CHUYỂN ĐỘNG

### D1. Máy quay: MỘT cú liền mạch, không cắt
Ống kính 35mm cho cảnh rộng, chuyển dần lên 50–65mm khi cận. Chuyển động mượt có gia tốc. Có rung tay nhẹ như người cầm máy (biên độ rất nhỏ).

| Thời gian | Vị trí máy | Nhìn vào | Kiểu chuyển động |
|---|---|---|---|
| 0.0 | Sát đáy nồi phía trước, cách 12 cm | Nam châm | Bắt đầu đã đang trôi chậm (**không đứng yên ở khung đầu**) |
| 1.8 | Đi theo cú "tách", hơi giật nhẹ | Cần gạt | Rung máy nhỏ đúng lúc nút bật |
| 2.3 → 6.2 | **Lùi nhanh và nâng lên** tới 1,2 m phía trước, cao 1,3 m | Nồi | Kéo lùi có giảm tốc. Vỏ đặc lại trong lúc lùi |
| 6.7 → 8.5 | Xoay ngang (pan) sang trái | Bếp củi | Lia mượt, ống kính 35mm |
| 8.5 → 10.5 | Xoay ngược về và tiến lại gần | Nồi | |
| 11.0 → 13.9 | Tiến sát, cách 35 cm, hơi chếch trên | Nồi | Vào X-ray lớp 1 |
| 14.4 → 18.4 | Hạ thấp ngang đáy | Mâm nhiệt | Trượt ngang (dolly) chậm |
| 18.8 → 24.3 | Nâng lên, nhìn xiên vào lòng nồi | Mặt nước | Bay lên theo vòng cung |
| 24.8 → 28.3 | Lượn xuống tâm đáy, cách 10 cm | Nam châm | Vào X-ray lớp 2 |
| 28.7 → 35.5 | Bám theo cần gạt từ tâm ra trước | Cần gạt → nút | Đi theo vật thể (follow), có mặt cắt |
| 35.9 → 40.0 | Vòng sang hông phải | Thanh lưỡng kim | Quỹ đạo tròn (orbit) |
| 40.5 → 46.7 | Lùi ra toàn cảnh bếp, dừng ở góc đẹp | Bếp | Kéo lùi chậm. Khung cuối dùng làm ảnh bìa |

### D2. Chuyển động của vật thể
| Vật thể | Chuyển động |
|---|---|
| **Hook (0–1.8s)** | Nam châm từ xanh sáng → tắt → rơi 5 mm. Cần gạt xoay 15°, nút bật lên, đèn đỏ tắt, đèn vàng sáng, hơi nước phụt mạnh từ van. **Đoạn 28.7–35.5 diễn lại đúng chuỗi này**, nên ở hook người xem được thấy trước kết quả |
| Sợi đốt | Sáng cam theo nhiệt độ. Có chấm sáng "dòng điện" chạy dọc dây từ ổ cắm |
| Nước | Bọt nổi lên, mặt nước dao động. Đoạn "curie" thì mực nước tụt về 0 |
| Nam châm + lò xo | Lò xo nén khi nam châm áp lên, bung ra khi nam châm rơi |
| Cần gạt chữ L | Xoay quanh trục giữa. Đầu sau đi xuống, đầu trước đẩy nút lên |
| Tiếp điểm | Tách ra, có tia lửa nhỏ |
| Thanh lưỡng kim | Cong lên khi nóng, duỗi khi nguội, 2 chu kỳ. Sợi đốt chớp theo nhịp |
| Hơi nước | Bốc liên tục, mạnh lên khi đang sôi, yếu đi khi ủ |
| Lửa bếp củi | Than nhấp nháy, có tàn lửa bay nhẹ |
| Bụi nắng | Trôi lơ lửng rất chậm |

---

## E. LỚP PHỦ TRÊN VIDEO (thêm ở bước ghép, không render)
- **Phụ đề từng chữ:** giữa màn hình, chữ vàng viền đen. Khi máy quay ở đáy nồi thì đẩy chữ lên 1/3 trên để không che hình.
- **Ô nhiệt độ:** góc phải trên, kiểu nhiệt kế. Số chạy theo timeline, màu đổi xanh → cam → đỏ. **Hiện to giữa màn hình ở giây 0** ("103°C") để tạo hook.
- **Nhãn bộ phận:** chữ in hoa nhỏ, đường kẻ mảnh, hiện ra và tắt đi theo đoạn đang nói.
- **Hiệu ứng âm thanh:** "tách" của cần gạt, nước sôi lục bục, tiếng lửa tí tách, tiếng "vù" khi scan X-ray, kèm nhạc nền lofi nhỏ. Nguồn âm thanh: Pixabay hoặc ElevenLabs SFX.

---

## F. KỸ THUẬT VÀ THỜI GIAN RENDER
- Dựng 100% bằng Python trong Blender 5.3, không cần add-on. Hoa văn và vật liệu (gỗ, gạch, vôi) là **vật liệu thủ tục** sinh bằng node, không tải ảnh.
- Nếu muốn đẹp hơn: thay vật liệu gỗ, gạch, vôi bằng texture **CC0 của Poly Haven** (tự do dùng thương mại).
- **Ước tính render** trên máy bạn (đo ở video quạt: 0,8 giây mỗi khung): cảnh này phức tạp hơn nhiều, dự kiến **3–6 giây mỗi khung**. 1.400 khung tức là khoảng **1,5–2,5 tiếng**. Nếu bật tia nắng volumetric có thể gấp đôi. Đây là ước lượng, sẽ đo thật ở phiên 4.

## G. CẦN BẠN CHỐT
1. Kiểu nồi: **nồi cơ trắng hoa văn** (đề xuất), hay nồi điện tử hiện đại?
2. Bếp: **quê miền Bắc, có bếp củi** (đề xuất), hay bếp thành phố tập thể?
3. Hoa văn trên thân: hoa sen hồng / hoa mai vàng / không hoa văn?
4. Tia nắng volumetric: bật (đẹp hơn, render lâu gấp đôi) hay tắt?
5. Mặt cắt ở đoạn cần gạt: có hay không?
