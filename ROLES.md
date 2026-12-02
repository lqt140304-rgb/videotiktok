# Phân vai đội ngũ

Áp dụng cho mọi dự án trong repo `videotiktok` (hiện tại: video "Nồi cơm điện").

## 1. Ai làm gì

| Vai trò | Người/Công cụ | Phụ trách | Không làm |
|---|---|---|---|
| **CEO** | Claude | Nhận yêu cầu từ người dùng, lập kế hoạch, chia việc, quyết định chọn phương án, duyệt kết quả, báo cáo người dùng. Giữ `HANDOFF.md` luôn đúng. | Tự làm hết mọi việc kỹ thuật hoặc thiết kế khi đã có người phụ trách |
| **Giám đốc thiết kế** | Antigravity | Thiết kế chính: model 3D khung cảnh, nhân vật, đồ vật (bếp, nồi, bộ phận bên trong), chất liệu, ánh sáng, bố cục hình ảnh. | Quyết định kịch bản, thứ tự cảnh, phân việc kỹ thuật |
| **Nhân viên kỹ thuật** | Codex | Sửa lỗi, kiểm tra lỗi (chạy script, đọc log, render thử, rà soát code), viết và chạy test, xử lý các việc nhỏ được giao. Có thể hỗ trợ Antigravity ở việc nhỏ (chỉnh thông số, dựng bản thử, dọn file). | Thay đổi thiết kế hoặc kịch bản khi chưa được CEO duyệt |
| **Người dùng** | Chủ dự án | Duyệt ảnh xem trước và video, quyết định nội dung và phong cách. | — |

## 2. Quy trình làm việc

1. Người dùng nêu yêu cầu → **CEO** (Claude) lập kế hoạch và ghi vào `HANDOFF.md`.
2. Việc thiết kế 3D → giao **Antigravity**. Việc sửa lỗi, kiểm tra, việc nhỏ → giao **Codex**.
3. Mỗi việc giao phải có: file liên quan, mục tiêu, tiêu chí hoàn thành.
4. Khi xong, bên làm báo lại CEO. CEO kiểm tra kết quả (xem ảnh render, đọc log) rồi mới báo người dùng.
5. Ảnh và video xem trước gửi người dùng duyệt trước khi render bản cuối.

## 3. Quy tắc chung

- Chỉ CEO sửa `HANDOFF.md` và `ROLES.md`. Các bên khác báo CEO để cập nhật.
- Không sửa cùng một file cùng lúc. Trước khi sửa, kiểm tra xem file có thay đổi chưa commit của bên khác không.
- Không commit hay push khi chưa được người dùng cho phép.
- Không xoá khung hình đã render khi chưa kiểm tra số lượng file (xem bài học trong `HANDOFF.md`).

## 4. Liên hệ với việc chọn model

Vai trò ở trên là phân việc giữa các bên. Việc chọn model (Opus / Sonnet / Haiku) cho từng agent vẫn theo mục 1b của `HANDOFF.md`.
