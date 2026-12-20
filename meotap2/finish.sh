#!/bin/bash
# Ghép khung hình + giọng đọc + hiệu ứng + nhạc nền -> build/final_1080.mp4
cd "$(dirname "$0")"
ffmpeg -y -v error -framerate 30 -i frames/f_%05d.png -i build/narration.wav -i build/sfx.wav -i build/music.wav \
 -filter_complex "[1:a]apad,volume=1.6[v];[2:a]volume=0.9[s];[3:a]volume=0.14[m];[v][s][m]amix=inputs=3:duration=longest:normalize=0,alimiter=limit=0.95[a]" \
 -map 0:v -map "[a]" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -c:a aac -b:a 160k -shortest build/final_1080.mp4
echo done
