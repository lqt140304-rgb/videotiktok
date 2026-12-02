# BÀN GIAO: Video TikTok "Nồi cơm điện: vì sao tự nhảy nút?"

Tài liệu cho **session Claude Code chạy local trên máy Windows của người dùng**, nhận tiếp việc từ session cloud.
Repo: `lqt140304-rgb/videotiktok` · nhánh **`claude/practical-brahmagupta-i0bpe9`** · thư mục làm việc **`D:\video\videotiktok`**

---

## 1. Về người dùng và cách làm việc (đọc kỹ)
- Giao tiếp **tiếng Việt**. Người dùng không rành dòng lệnh: chạy hộ, đừng bắt họ gõ lệnh.
- **Ổ C gần đầy.** Mọi thứ (repo, Blender, khung hình, cache) để trên **ổ D**. Không cài phần mềm lên C nếu không hỏi trước.
- Muốn làm theo **phiên nhỏ**: mỗi bước xong thì gửi ảnh hoặc video xem trước, chờ duyệt rồi mới làm tiếp. Thích **lên kế hoạch kỹ trước khi làm**.
- **Yêu cầu đã chốt về hình ảnh** (rút từ video quạt làm trước, video đó bị chê):
  1. **Không cắt cảnh.** Một cú máy liền mạch, chuyển ý bằng zoom hoặc di chuyển máy.
  2. **Bắt buộc có X-ray** nhìn xuyên vào trong, nhưng **chia rõ từng phần, tránh rối mắt**: mỗi bộ phận một màu riêng; bộ phận không được nhắc tới thì mờ đi.
  3. Bộ phận phải **nằm đúng vị trí trong sản phẩm**, không tách rời như video quạt.
  4. Mô hình **không được sơ sài**. Bảng điều khiển nồi làm theo ảnh mẫu người dùng gửi: gờ nhựa trắng đỉnh vòm, huy hiệu tròn xám có COOK/WARM (ở đây là NẤU/Ủ), khe gạt phía dưới.
- **Số liệu kênh:** 2.000 lượt xem thì 60% còn ở giây 2, chỉ 30% còn ở giây 6. **6 giây đầu là quan trọng nhất.** Khung hình đầu phải có chuyển động, không có giây im lặng nào.
- Giọng đọc: **VieNeu-TTS, giọng "Hải Đăng"**, đọc từng câu riêng để ngữ điệu tự nhiên.
- **Đã chốt:** nồi cơ trắng hoa văn sen hồng; bếp quê miền Bắc có bếp củi; **tắt** volumetric; **có** mặt cắt ở đoạn cần gạt.

## 1a. Phân vai đội ngũ
Xem `ROLES.md`. Tóm tắt: **Claude = CEO** (lập kế hoạch, chia việc, duyệt); **Antigravity = giám đốc thiết kế** (model 3D cảnh, nhân vật, đồ vật); **Codex = nhân viên kỹ thuật** (sửa lỗi, kiểm tra, việc nhỏ).

## 1b. Cách chia việc giữa các model (người dùng yêu cầu)
| Model | Vai trò | Ví dụ |
|---|---|---|
| **Opus** | **Bộ não:** lên kế hoạch, thiết kế, quyết định, xem và đánh giá ảnh render, viết prompt giao việc | Đọc ảnh 12 khung mốc rồi quyết định sửa gì; viết lại `STATES`/`CAM` |
| **Sonnet** | **Tay chân:** làm việc có hướng dẫn rõ ràng (viết hoặc sửa code theo spec, chạy render, sửa lỗi) | Dựng thêm đồ vật trong bếp theo danh sách; render bản nháp; chỉnh `LABELS` theo toạ độ cho sẵn |
| **Haiku** | **Việc rất đơn giản** | Pull/tải code, commit và push, đếm file, chép hoặc xoá thư mục, kiểm tra đường dẫn |

Khi giao việc cho agent, chọn đúng model (`model: "sonnet"` hoặc `"haiku"`). Prompt giao việc phải tự đủ thông tin (file, mục tiêu, tiêu chí xong).

## 2. Môi trường trên máy người dùng
| Thứ | Trạng thái |
|---|---|
| Blender 5.3.0 bản portable | `D:\video\blender\blender-5.3.0-windows-x64\blender.exe` (bản cài bằng winget lỗi 1603 nên dùng bản này) |
| Python 3.12 | Có, lệnh `python` |
| ffmpeg | Có, Gyan build 9.1, nằm trong PATH |
| Git | **ĐÃ GỠ.** Muốn cập nhật repo: tải ZIP của nhánh, hoặc hỏi người dùng có muốn cài lại Git không |
| Repo hiện tại | `D:\video\videotiktok`: **bản cũ, chưa có thư mục `noicom/`** → phải tải bản mới (xem mục 6) |
| GPU | Có. Video quạt render EEVEE mất **0,7–0,8 giây/khung** ở 1080x1920 |

## 3. Bài học từ lỗi đã gặp (đừng lặp lại)
- File `.blend` từng chứa đường dẫn tuyệt đối Linux (`/home/user/...`). Trên Windows, Blender hiểu thành `C:\home\...` và ghi khung hình nhầm sang ổ C. **Luôn render với `-o "//frames/f_"`** (đường dẫn tương đối theo file .blend). Script đã sửa nhưng vẫn nên truyền `-o`.
- Từng xoá mất khung hình đã render do chạy `Remove-Item` sau khi `Move-Item` bị lỗi. **Kiểm tra số file trước khi xoá.**
- Trong PowerShell, chạy file .exe có dấu cách trong đường dẫn phải dùng `& "đường dẫn"`.
- `finish.py` chạy ffmpeg với `cwd=build` để tránh lỗi dấu `:` của ổ đĩa trong filter `ass`. Đừng đổi lại.
- Nếu `import bmesh` lỗi khi chạy bpy dạng module: phải `import bpy` trước.

## 4. Cấu trúc dự án nồi cơm (`noicom/`)
| File | Vai trò |
|---|---|
| `STORYBOARD.md` | Kịch bản, bảng thời gian, cú máy theo từng đoạn |
| `DESIGN.md` | **Thiết kế chi tiết** (bắt buộc đọc): kích thước nồi, 14 bộ phận bên trong và màu mã, mặt bằng bếp, 3 lớp X-ray, bảng điểm máy quay, chuyển động |
| `script.json` | Lời đọc 10 đoạn (beat), có `temp` cho nhiệt kế |
| `tts.py` | Tạo `build/narration.wav` và `build/timeline.json`. Cần VieNeu, **đã chạy xong, không cần chạy lại** trừ khi đổi lời |
| `make_textures.py` | Vẽ hoa văn sen, tạo `assets/lotus_band.png` (cần Pillow) |
| `cooker.py` | `build_cooker(location)`: dựng nồi. Vật liệu `xr_mat` có các node Value `xray` (trong suốt), `xcode` (màu mã), `glow` |
| `kitchen.py` | `build_kitchen()`: dựng bếp, collection "Kitchen", trả về lights/materials/fire_light |
| `scene.py` | **Ghép toàn bộ**: trạng thái X-ray theo beat (`STATES`), sự kiện (`pop`, nước cạn, mặt cắt, lưỡng kim), hơi nước volume, máy quay `CAM` (13 điểm) → `build/noicom.blend` |
| `finish.py` | Ghép video: phụ đề từng chữ (vị trí theo beat), nhiệt kế, chữ "103°C" ở hook, nhãn bộ phận, SFX → `build/final.mp4` |
| `assets/sfx/` | Hiệu ứng âm thanh tự tổng hợp (click, whoosh, boil, fire) và `make_sfx.py` |
| `export_anchors.py` | Chiếu vị trí 7 bộ phận lên màn hình từng khung → `build/anchors.json` (cho mũi tên của `finish.py`). **Chạy lại mỗi khi đổi `CAM` hoặc vị trí bộ phận** |
| `preview_cooker.py`, `preview_kitchen.py` | Render ảnh xem trước riêng nồi / riêng bếp |
| `preview_parts.py` | Render 6 ảnh cận bộ phận (a nồi đặc, b X-ray tổng, c mâm nhiệt, d cảm biến, e cần gạt, f lưỡng kim). Có cờ gỡ lỗi `QUICK`, `DBG`, `HIDE`, `ONLYVIS`, `NOBOOL`, `BEND`, `PCT`, `NOSIDE` |
| `preview_noi_v2.png`, `preview_bep_v1.png`, `preview_phien4_v3_lopphu.png`, `preview_bophan_v1.png`, `preview_nhaynut_v1.png` | Ảnh xem trước người dùng đã xem |

### Ghi chú kỹ thuật `cooker.py` (bản chi tiết hoá, commit `390a695`)
- Mỗi bộ phận dựng bằng bộ dựng mesh nhiều màu `MB`: màu, độ kim loại và độ nhám lưu theo từng chi tiết qua thuộc tính "Aux". Kênh B của "Aux" là hệ số trộn màu mã riêng: lá đồng lưỡng kim dùng 0.36, mặc định 0.65.
- X-ray (`xcode`): màu mã trộn 65% với màu thật, giữ bump, có phát sáng nhẹ, nên vẫn thấy vít, vòng lò xo, ren.
- **Không đổi tên** các object `nam_cham_nhiet`, `can_gat_L`, `mam_nhiet`, `soi_dot`, `nuoc`, `phim_gat`, `thanh_luong_kim`, `coc_dong`, `hop_cat` và các khoá của dict `P` (scene.py và export_anchors.py dùng chúng).
- **Nhảy nút:** empty `nc_cum` (`P["magnet_asm"]`) chứa nam châm vĩnh cửu và `thanh_day`; khi bật, cụm này tụt `P["pop_drop"] = 0.0065` m. Nam châm nhiệt và chén đồng đứng yên.
- Thanh lưỡng kim: modifier SIMPLE_DEFORM "uon" uốn xuống quanh empty `tam_uon_luong_kim` (cố định ở đầu kẹp).
- Mặt cắt: tai mâm 90° chỉ bật boolean khi hộp cắt `hop_cat` hạ thấp (driver `z < 0.3`), để khung không cắt vẫn nhanh: khoảng 0,05 s/khung khi không cắt, 0,25 s/khung khi cắt (bpy, chưa tính render).
- Camera cận cần `clip_start = 0.005`; mặc định 0.1 sẽ cắt mất chi tiết.

Timeline (giây): hook 0–1.8 · hook2 2.3–6.2 · history 6.7–10.5 · xray 11–13.9 · plate 14.4–18.4 · water 18.8–24.3 · magnet 24.8–28.3 · curie 28.7–35.5 · keepwarm 35.9–40 · outro 40.5–46.7. Tổng 1.430 khung, 30 khung/giây.

## 5. Tiến độ
| Phiên | Trạng thái |
|---|---|
| 1. Kịch bản, giọng, storyboard | ✅ Đã duyệt |
| 2. Dựng nồi | ✅ Bản 2 đã gửi. Còn rối mắt ở X-ray (nước và lòng nồi che bộ phận). Đã tăng mức mờ lên 0.88 nhưng **chưa kiểm tra** |
| 3. Dựng bếp | ✅ Bản 1 đã gửi. Hạn chế: bóng song cửa còn nhạt (`sun.data.energy=14`), cảnh ngoài cửa sổ hơi hoạt hình, vệt khói thành mảng, chạn bát/chum/rổ chưa được kiểm tra trong khung hình |
| 4. Ghép, X-ray, chuyển động, máy quay | ✅ Bản 3 (`noicom/preview_phien4_v3_lopphu.png`). Đã sửa: máy lùi ~0.6 m, DOF f/11, lòng nồi trong suốt khi không nói tới, transparent_max_bounces=64 (hết khối đen), cảnh giữ ấm thấy thanh lưỡng kim. **Chỉ mới kiểm tra bằng Cycles preview, CHƯA render EEVEE 100%** |
| 5. Lớp phủ và âm thanh | ✅ Mũi tên bám bộ phận (`export_anchors.py` → `build/anchors.json`, **phải chạy lại mỗi khi đổi CAM**), thẻ ý chính góc trên trái, nhiệt kế, chữ 103°C ở hook. **Phụ đề giữa đã tắt theo yêu cầu** (bật lại bằng `--subs`) |
| 6. Chi tiết hoá bộ phận nồi | ✅ Người dùng yêu cầu "chi tiết hơn, nhìn phát ra luôn". Đã gửi `preview_bophan_v1.png` và `preview_nhaynut_v1.png`. `noicom.blend` và `anchors.json` đã dựng lại. **Chưa nhận phản hồi của người dùng.** Còn tồn tại: xem mục 6b |

## 6b. Lỗi và hạn chế đã biết
- Đầu sau cần gạt lún 1–2 mm dưới sàn nồi khi nghiêng (khó thấy ở khoảng cách bình thường).
- Chưa render lại X-ray cận thanh lưỡng kim sau khi tách màu đồng/thép. Kiểm tra lúc render 12 khung mốc.
- Bọt khí parent vào nước, nên dẹt theo khi nước cạn (đoạn curie).
- Cảnh giữ ấm (keepwarm) máy quay hơi gần, vòng sợi đốt hồng lấn khung; phím gạt trông hơi nhỏ trong khung.
- SFX tự tổng hợp nghe hơi "máy". Bếp: bóng song cửa nhạt, cảnh ngoài cửa sổ hoạt hình, vệt khói thành mảng.
- Đã hỏi người dùng có muốn thêm chữ to "Nồi cơm không biết cơm đã chín?" ở 2 giây đầu (vì đã bỏ phụ đề) nhưng **chưa có câu trả lời**. Hỏi lại khi gửi bản nháp.

## 6. Việc cần làm tiếp (theo thứ tự)
1. **Lấy code mới nhất** của nhánh về `D:\video\videotiktok` (ZIP: `https://github.com/lqt140304-rgb/videotiktok/archive/refs/heads/claude/practical-brahmagupta-i0bpe9.zip`, cần trình duyệt đã đăng nhập vì repo riêng tư). Giữ nguyên thư mục `D:\video\blender`.
2. Dựng file cảnh: `& $B -b -P noicom\scene.py`, với `$B = "D:\video\blender\blender-5.3.0-windows-x64\blender.exe"`. Rồi `& $B -b -P noicom\export_anchors.py` (script tự mở `build\noicom.blend`, mất vài phút) để tạo lại `anchors.json`. (File `.blend` trong repo đã dựng sẵn bản mới nhất, nhưng dựng lại cho chắc.)
3. (Đã làm trên cloud bằng Cycles; nên làm lại bằng EEVEE trên máy) **Render 12 khung mốc** (t = 0.5, 1.75, 4.5, 8.5, 13.5, 17, 22, 27, 31, 34.2, 38, 46 giây; khung = 1 + t×30), ghép thành một tấm ảnh, **tự xem bằng mắt** rồi kiểm tra:
   - Máy quay có xuyên vào nồi, kệ hay tường không.
   - Hook (0–2s) có thấy rõ nam châm, cần gạt, nút bật không.
   - Mỗi đoạn X-ray đã đủ rõ chưa (chỉ bộ phận được nhắc tới nổi bật).
   - Mặt cắt có hiện đúng không; vật liệu trên **EEVEE** có giống bản Cycles không (chưa ai kiểm tra EEVEE).
   - Hơi nước có quá dày hay quá mỏng không.
   Sửa trong `scene.py` (`CAM`, `STATES`), `cooker.py`, `kitchen.py`. Gửi tấm ảnh cho người dùng duyệt.
4. Render bản nháp toàn bộ ở 50% độ phân giải để kiểm tra chuyển động, rồi gửi người dùng.
5. Chỉnh `LABELS` (và `SUB_Y` nếu cần) trong `finish.py` theo khung thật.
6. Render bản cuối: `& $B -b noicom\build\noicom.blend -o "//frames/f_" -a`, rồi `python noicom\finish.py --font "Arial"` → `noicom\build\final.mp4`.
7. Commit và push lên nhánh trên (nếu có Git), hoặc báo người dùng.

## 7. Ý tưởng đã đề xuất cho các tập sau
Series "Bên trong đồ vật nhà Việt" (ấm siêu tốc, bình nóng lạnh, máy giặt, xe máy số…) dùng chung căn bếp/căn nhà 3D. Format "xưa và nay". Mỗi tập kết bằng một câu hỏi để kéo bình luận. Phụ đề căn thời gian từng chữ bằng WhisperX.
