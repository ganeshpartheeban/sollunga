#!/bin/bash
# Turns the recording (record.mjs) into one narrated mp4.
#   tools/demo-video/assemble.sh tools/demo-video/out final.mp4
# Needs ffmpeg/ffprobe (FFMPEG=/path/to/ffmpeg) and the macOS `say` voice for the narration.
# The app's own voice (Tamil sentences it showed while recording) is fetched from /api/tts and
# mixed in at the moment each sentence appeared on screen.
set -e
OUT=$(cd "${1:-tools/demo-video/out}" && pwd)   # absolute, node_json requires it
FINAL=${2:-sollunga-demo.mp4}
HERE=$(cd "$(dirname "$0")" && pwd)
FFMPEG=${FFMPEG:-ffmpeg}
FFPROBE=${FFPROBE:-$(dirname "$FFMPEG")/ffprobe}
[ -x "$FFPROBE" ] || FFPROBE=ffprobe
W=1280; H=800
node_json() { node -e "const j=require('$OUT/cuts.json');$1"; }
BASE=$(node_json 'console.log(j.base)')
VOICE=$(node -e "console.log(require('$HERE/narration.json').voice)")
RATE=$(node -e "console.log(require('$HERE/narration.json').rate)")
dur() { # seconds; falls back to ffmpeg's own Duration line when there is no ffprobe
  if command -v "$FFPROBE" >/dev/null 2>&1; then "$FFPROBE" -v error -show_entries format=duration -of csv=p=0 "$1"
  else "$FFMPEG" -i "$1" 2>&1 | sed -n 's/.*Duration: \([0-9]*\):\([0-9]*\):\([0-9.]*\).*/\1 \2 \3/p' | awk '{printf "%.3f\n", $1*3600+$2*60+$3}'; fi
}
narrate() { # id text → $OUT/narr-id.aiff
  say -v "$VOICE" -r "$RATE" -o "$OUT/narr-$1.aiff" "$2"
}

# ---- title card: rendered by the browser so it uses the app's look ----------------------
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}), args: ["--disable-features=MacAppCodeSignClone"] });
  const c = await b.newContext({ viewport: { width: '"$W"', height: '"$H"' }, recordVideo: { dir: "'"$OUT"'/title", size: { width: '"$W"', height: '"$H"' } } });
  const p = await c.newPage();
  await p.goto("file://'"$HERE"'/title.html");
  await p.waitForTimeout(12000);
  const v = p.video(); await c.close(); await b.close();
  require("fs").renameSync(await v.path(), "'"$OUT"'/title.webm");
})();'
narrate title "$(node -e "console.log(require('$HERE/narration.json').title)")"
TD=$(dur "$OUT/narr-title.aiff")
TLEN=$(node -e "console.log(Math.max(8, Math.ceil($TD + 1.2)))")
"$FFMPEG" -y -v error -t "$TLEN" -i "$OUT/title.webm" -i "$OUT/narr-title.aiff" \
  -filter_complex "[0:v]scale=$W:$H,fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=20[v];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad[a]" \
  -map "[v]" -map "[a]" -t "$TLEN" -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 128k "$OUT/seg-00-title.mp4"
echo "file 'seg-00-title.mp4'" > "$OUT/concat.txt"

# ---- each recorded segment: cut, narrate, mix in the app's own voice ----------------------
N=$(node_json 'console.log(j.cuts.length)')
i=0
while [ $i -lt $N ]; do
  id=$(node_json "console.log(j.cuts[$i].id)")
  video=$(node_json "console.log(j.cuts[$i].video)")
  off=$(node_json "console.log(j.cuts[$i].offset.toFixed(3))")
  len=$(node_json "console.log(j.cuts[$i].duration.toFixed(3))")
  text=$(node -e "console.log(require('$HERE/narration.json').segments['$id'] ?? '')")
  narrate "$id" "$text"
  nd=$(dur "$OUT/narr-$id.aiff")
  # the segment lasts as long as the longer of the video cut and its narration
  seglen=$(node -e "console.log(Math.max($len, $nd + 0.8).toFixed(3))")
  inputs=(-ss "$off" -t "$len" -i "$video" -i "$OUT/narr-$id.aiff")
  filt="[0:v]scale=$W:$H,fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=30[v];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.0[n0]"
  mix="[n0]"; count=1
  # the app's spoken sentences, fetched from the same server, placed where they appeared
  K=$(node_json "console.log(j.cuts[$i].speech.length)")
  k=0
  while [ $k -lt $K ]; do
    at=$(node_json "console.log(Math.round(j.cuts[$i].speech[$k].at*1000))")
    stext=$(node_json "process.stdout.write(j.cuts[$i].speech[$k].text)")
    slang=$(node_json "console.log(j.cuts[$i].speech[$k].lang)")
    clip="$OUT/app-$id-$k.mp3"
    if [ ! -s "$clip" ]; then
      node -e "fetch('$BASE/api/tts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:process.argv[1],lang:'$slang'})}).then(async r=>{if(!r.ok)process.exit(2);require('fs').writeFileSync('$clip',Buffer.from(await r.arrayBuffer()))})" "$stext" || true
    fi
    if [ -s "$clip" ]; then
      inputs+=(-i "$clip")
      filt="$filt;[$count:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=$at|$at,volume=0.9[s$count]"
      mix="$mix[s$count]"; count=$((count+1))
    fi
    k=$((k+1))
  done
  if [ $count -gt 1 ]; then filt="$filt;${mix}amix=inputs=$count:duration=longest:normalize=0,apad[a]"; else filt="$filt;[n0]apad[a]"; fi
  "$FFMPEG" -y -v error "${inputs[@]}" -filter_complex "$filt" -map "[v]" -map "[a]" -t "$seglen" \
    -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 128k "$OUT/seg-$(printf %02d $((i+1)))-$id.mp4"
  echo "file 'seg-$(printf %02d $((i+1)))-$id.mp4'" >> "$OUT/concat.txt"
  echo "segment $id: video ${len}s narration ${nd}s → ${seglen}s, app voice clips: $((count-1))"
  i=$((i+1))
done

# ---- join ---------------------------------------------------------------------------------
"$FFMPEG" -y -v error -f concat -safe 0 -i "$OUT/concat.txt" -c copy "$FINAL"
echo "wrote $FINAL ($(dur "$FINAL") s)"
