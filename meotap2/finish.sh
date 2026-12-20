#!/bin/bash
# Ghép khung hình + âm thanh đã trộn sẵn (build/mix.wav: giọng + tiếng động + nhạc, -14 LUFS) -> build/final_1080.mp4
# Tạo lại âm thanh: python3 music.py && python3 sfx.py && python3 mix.py
cd "$(dirname "$0")"
ffmpeg -y -v error -framerate 30 -i frames/f_%05d.png -i build/mix.wav \
 -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -c:a aac -b:a 192k -shortest build/final_1080.mp4
echo done
