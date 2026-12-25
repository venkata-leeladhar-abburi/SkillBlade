#!/bin/sh
# Turns the filmed pictures of one world into a seamless 8 second loop and its first picture.
# Usage: sh loop.sh <folder with the frames> <moor|forge|sky|court> <output folder>
set -e
cd "$1/$2"
ffmpeg -v error -y -framerate 30 -start_number 24 -i %04d.jpg -framerate 30 -t 0.8 -i %04d.jpg \
  -filter_complex "[0]settb=1/30,setpts=N[a];[1]settb=1/30,setpts=N[b];[a][b]xfade=transition=fade:duration=0.8:offset=7.2,hqdn3d=1.5:1.5:5:5,scale=in_range=pc:out_range=tv,format=yuv420p[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 26 -profile:v high -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -threads 3 "$3/$2.mp4"
ffmpeg -v error -y -i 0024.jpg -c:v libwebp -quality 86 -compression_level 6 "$3/$2.webp"
