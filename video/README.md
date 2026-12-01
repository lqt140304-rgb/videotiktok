# Video: Vì sao quạt tự quay qua lại?

Video dọc 1080x1920, 30fps, dài khoảng 76 giây, giọng đọc **Kim Thanh** (VieNeu-TTS).

## Đã có sẵn trong repo
- `build/narration.wav`: giọng đọc, đã tạo sẵn
- `build/timeline.json`: thời gian từng đoạn và từng chữ
- `build/fan.blend`: cảnh Blender đã dựng xong, chỉ việc render

## Render trên máy bạn (cần Blender 5.x)
```bash
blender -b video/build/fan.blend -a       # ra video/build/frames/f_0001.png ...
python video/finish.py --font "Arial"     # ra video/build/final.mp4 (cần ffmpeg)
# thêm nhạc nền:  python video/finish.py --music nhac.mp3
```
Render bằng EEVEE, 32 mẫu, máy có GPU mất khoảng 15–30 phút.
Bị ngắt giữa chừng: trong Blender, tắt Overwrite ở Output để render tiếp từ khung đang dở.

## Sửa nội dung
1. Sửa lời thoại trong `script.json` (mỗi đoạn có `shot` là cảnh quay)
2. `.venv-tts/bin/python video/tts.py`: tạo lại giọng đọc và timeline
3. `blender -b -P video/scene.py`: dựng lại cảnh theo timeline mới
   (thêm `-- --preview` để xem nhanh bằng Cycles ở độ phân giải thấp)

Các cảnh quay có sẵn: `fan_hero`, `fan_side`, `worm`, `gear`, `linkage`, `linkage_close`.
Muốn chỉnh góc máy thì sửa dict `shots` trong `scene.py`.
