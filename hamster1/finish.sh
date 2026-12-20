#!/bin/bash
# ./finish.sh frames720 out/nhap_720.mp4  |  ./finish.sh frames out/hamster_tap1_1080x1920.mp4
# Mã hoá 2 lượt theo bitrate để file < 100 MB.
cd "$(dirname "$0")"; FR=${1:-frames}; OUT=${2:-out/hamster_tap1_1080x1920.mp4}; VB=${VB:-6000k}
python3 mix.py
ffmpeg -y -v error -i build/mix.wav -af "loudnorm=I=-15:TP=-1.5:LRA=9" -ar 48000 build/mix_ln.wav
P=$(mktemp -d)/pass
ffmpeg -y -v error -framerate 30 -i $FR/f_%05d.png -c:v libx264 -preset slow -b:v $VB -pass 1 -passlogfile $P -pix_fmt yuv420p -an -f mp4 /dev/null
ffmpeg -y -v error -framerate 30 -i $FR/f_%05d.png -i build/mix_ln.wav -map 0:v -map 1:a -c:v libx264 -preset slow -b:v $VB -maxrate 9000k -bufsize 12000k -pass 2 -passlogfile $P \
 -pix_fmt yuv420p -profile:v high -c:a aac -b:a 192k -movflags +faststart -shortest "$OUT"
ls -la "$OUT"
