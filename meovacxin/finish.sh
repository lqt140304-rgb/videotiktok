#!/bin/bash
# Ghép khung hình + giọng đọc + nhạc nền (nhạc nhỏ hơn giọng) -> build/final.mp4
cd "$(dirname "$0")"
ffmpeg -y -v error -framerate 30 -i frames/f_%05d.png -i build/narration.wav -i build/music.wav \
 -filter_complex "[1:a]apad,volume=1.6[v];[2:a]volume=0.16[m];[v][m]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]" \
 -vf "crop=720:1280:0:0" -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -c:a aac -b:a 160k -shortest build/final.mp4
echo done
