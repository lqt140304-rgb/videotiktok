# Quy trình làm video bằng AI

Làm bằng AI hợp với hướng của kênh: AI làm hiệu ứng và bối cảnh rất tốt, còn khuôn mặt hay trôi. Vì vậy cách "lia nhanh, cắt ngắn, che mặt" gần như là bắt buộc.

Chưa chốt công cụ cụ thể (cần bổ sung tên công cụ ở mục 9). Tài liệu chia theo loại công cụ.

Ghi chú: người dùng đã cân nhắc three.js nhưng quyết định chủ yếu dùng AI.

## 1. Quy trình 5 bước

| Bước | Việc | Loại công cụ |
|---|---|---|
| 1 | Tạo ảnh chuẩn cho từng nhân vật, chốt thiết kế | Tạo ảnh, có hỗ trợ ảnh tham chiếu |
| 2 | Tạo ảnh khung đầu cho từng cảnh (nhân vật + bối cảnh) | Tạo ảnh, dùng ảnh chuẩn làm tham chiếu |
| 3 | Biến ảnh thành clip 4 đến 8 giây | Ảnh thành video |
| 4 | Ghép, cắt, thêm phụ đề, nhạc, tiếng | Phần mềm dựng (như CapCut) |
| 5 | Xuất 9:16, kiểm tra trên điện thoại | |

Vì sao làm theo ảnh khung đầu thay vì gõ chữ tạo thẳng video: nhân vật giữ được diện mạo, và duyệt từng cảnh trước khi tốn tiền tạo video.

## 2. Nguyên tắc giữ nhân vật nhất quán

1. Một khối mô tả cố định cho mỗi nhân vật, dán nguyên văn vào mọi prompt.
2. Luôn đính kèm ảnh chuẩn làm tham chiếu khi tạo ảnh cảnh.
3. Khối phong cách cố định cho cả kênh.
4. Đừng bắt AI vẽ chữ (biển hiệu, phụ đề). Thêm chữ ở bước dựng.
5. Giữ cảnh nhiều người ở mức tối thiểu, đám đông để mờ hoặc từ xa.
6. Nếu một cảnh lệch nhân vật, tạo lại ảnh khung đầu chứ đừng cố sửa video.

## 3. Khối phong cách (dán vào mọi prompt)

```
Stylized 3D animated film look, Vietnamese urban neighborhood alley,
vibrant saturated colors, painterly textures, cinematic lighting,
neon rim light on magical elements, shallow depth of field,
vertical 9:16, no text, no watermark
```

## 4. Khối mô tả nhân vật

**Bin**
```
Bin: a 10-year-old Vietnamese boy, stylized 3D, slightly large head,
short black messy hair, cream t-shirt and shorts, a red checkered
scarf (khan ran) around the neck, bright blue honeycomb-sole
sandals (dep to ong). Energetic, curious expression.
```

**Bà Tư**
```
Ba Tu: an elderly Vietnamese grandmother, short and round, gray hair
in a high bun with a hairpin, floral light-pink ao ba ba blouse,
holding a bamboo hand fan. Stern but warm face.
```

**Anh Hai**
```
Anh Hai: a tall thin Vietnamese motorbike-taxi driver in his 30s,
orange vest, black half-shell helmet, relaxed slouching posture,
one blue sandal and one red sandal on his feet. Carefree grin.
```

**Thần Dép**
```
Dep God: a colossal humanoid creature made of thousands of
sandals (honeycomb sandals in blue, orange, red) stacked and
fused into a giant body, two glowing red sandals as eyes,
orange and teal neon outline, sad and searching expression.
```

**Xoáy Lộc**
```
Loc Vortex: a giant golden tornado made of red lucky-money envelopes,
gold coins, yellow apricot blossoms, and square sticky rice cakes,
with a glowing broom of light at its core, gold and red neon glow.
```

## 5. Prompt cảnh quan trọng của Tập 1

Mỗi prompt gồm: khối nhân vật + khối phong cách + mô tả cảnh dưới đây.

| Cảnh | Mô tả cảnh | Ghi chú video |
|---|---|---|
| 1. Hook | `Low-angle close-up of many bare feet walking on patterned tile floor at night, empty doorstep with dust outlines of sandals` | Camera trượt chậm lên, 4 giây |
| 3. Dép bay | `Close-up of rows of sandals on a doorstep trembling and lifting into the air one by one, string lights flickering` | Zoom nhanh vào dép |
| 4. Thần Dép | `Low-angle wide shot: [Dep God] rising above a narrow Vietnamese alley at night, villagers tiny below, wind and dust` | Camera hạ thấp, hơi rung |
| 5. Rượt đuổi | `[Bin] sliding on a flying sandal through the alley, motion blur, [Dep God] chasing behind, sandals raining down` | Nhòe chuyển động để che mặt |
| 6. Cú ngoặt | `Close-up of [Dep God]'s giant hand holding one single sandal, sad glowing red eyes looking down at it` | Chậm, cảm xúc |
| 8. Tan biến | `Thousands of sandals dissolving into glowing light particles drifting back to house doors at sunrise` | Chuyển động mềm |

Mẹo: viết "motion blur, fast camera whip" vào prompt video của cảnh rượt đuổi.

## 6. Chỗ AI hay hỏng

| Lỗi | Cách né |
|---|---|
| Mặt nhân vật đổi giữa các cảnh | Dùng ảnh chuẩn làm tham chiếu, giữ cảnh có mặt ngắn dưới 2 giây |
| Số dép và đôi dép sai (đôi dép chéo ở cảnh 2) | Tạo ảnh riêng, chèn thêm ở bước dựng nếu cần |
| Bàn tay, ngón tay méo | Tránh cận tay lâu, ưu tiên cận chân, dép, đồ vật |
| Đám đông méo | Để mờ hoặc từ xa |
| Chữ trên biển hiệu sai | Tránh biển có chữ, hoặc thêm chữ ở bước dựng |
| Clip dài bị trôi hình | Giữ clip 4 đến 8 giây, ghép nhiều clip |
| Môi không khớp lời thoại | Né cận miệng khi nói |

## 7. Âm thanh và dựng

- Lời thoại: giọng đọc tổng hợp tiếng Việt hoặc tự thu. Mỗi nhân vật một giọng (Bin cao, Bà Tư trầm, Anh Hai khàn).
- Nhạc, SFX: dùng nhạc có giấy phép. SFX "lạch cạch" dép, gió, gầm trầm lấy từ kho miễn phí.
- Phụ đề: thêm ở bước dựng, chữ trắng to, từ khóa đổi vàng hoặc đỏ.
- Cắt nhanh: mỗi cảnh 1 đến 3 giây ở đoạn rượt đuổi.

## 8. Ước tính cho một tập

| Việc | Số lượng | Ghi chú |
|---|---|---|
| Ảnh khung đầu | khoảng 15 cảnh, tạo thử 2 đến 3 lần mỗi cảnh | Chọn bản đẹp nhất |
| Clip video | khoảng 15 đến 20 clip 4 đến 8 giây | Tạo thử vài lần mỗi clip |
| Dựng | 1 buổi | Phụ đề, nhạc, tiếng |

Nhịp ban đầu hợp lý: 1 tập trong 1 đến 2 tuần. Tập 2 cần xong trước 27/1/2027.

## 9. Việc còn thiếu

- [ ] Chốt công cụ tạo ảnh, tạo video, giọng đọc, phần mềm dựng.
- [ ] Điều chỉnh prompt theo cách công cụ nhận ảnh tham chiếu và độ dài clip tối đa.
- [ ] Viết trọn bộ prompt cho tất cả cảnh Tập 1 và Tập 2.
- [ ] Viết prompt cho 5 biểu cảm và 6 tư thế của Bin để tạo bộ ảnh chuẩn.
