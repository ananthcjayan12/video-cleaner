#!/bin/bash
# Experiment: act like a phone through the tunnel (Host is not localhost) against a test server.
# Uploads a video in 5 MB slices, breaks one slice to check resume, creates a project, exports and downloads.
# Usage: e2e-phone-upload.sh <video> <port>
set -euo pipefail
FILE=$1; PORT=${2:-3099}; BASE=http://127.0.0.1:$PORT; HOST='Host: phone.example.test'
SIZE=$(stat -c %s "$FILE"); NAME=$(basename "$FILE"); CHUNK=$((5 * 1024 * 1024)); WORK=$(mktemp -d)
j() { python3 -c "import json,sys;print(json.load(sys.stdin)$1)"; }

echo "== remote request without upload must not open a desktop dialog"
curl -s -H "$HOST" -H 'Content-Type: application/json' -d '{}' $BASE/api/projects/select; echo

ID=$(curl -s -H "$HOST" -H 'Content-Type: application/json' -d "{\"name\":\"$NAME\",\"size\":$SIZE}" $BASE/api/uploads | j "['id']")
echo "== upload $ID ($SIZE bytes)"
split -b $CHUNK -d -a 3 "$FILE" "$WORK/part-"
OFFSET=0; N=0
for PART in "$WORK"/part-*; do
  if [ $N = 1 ]; then  # simulate a dropped connection: only half of this slice arrives
    head -c $((CHUNK / 2)) "$PART" > "$WORK/half"
    curl -s -H "$HOST" -X PUT --data-binary @"$WORK/half" "$BASE/api/uploads/$ID?offset=$OFFSET" > /dev/null
    echo "   half slice sent; server reports received=$(curl -s -H "$HOST" $BASE/api/uploads/$ID | j "['received']")"
    echo "   resending full slice at old offset -> $(curl -s -H "$HOST" -X PUT --data-binary @"$PART" "$BASE/api/uploads/$ID?offset=$OFFSET")"
    OFFSET=$(curl -s -H "$HOST" $BASE/api/uploads/$ID | j "['received']")
    tail -c +$((OFFSET - N * CHUNK + 1)) "$PART" > "$WORK/rest"
    OFFSET=$(curl -s -H "$HOST" -X PUT --data-binary @"$WORK/rest" "$BASE/api/uploads/$ID?offset=$OFFSET" | j "['received']")
  else
    OFFSET=$(curl -s -H "$HOST" -X PUT --data-binary @"$PART" "$BASE/api/uploads/$ID?offset=$OFFSET" | j "['received']")
  fi
  N=$((N + 1))
done
curl -s -H "$HOST" $BASE/api/uploads/$ID; echo
cmp "$FILE" "$(dirname $(ls -d ~/video-cleaner-media/e2e/uploads/$ID/upload.json))/$NAME" && echo "== uploaded file is byte-identical"

PROJECT=$(curl -s -H "$HOST" -H 'Content-Type: application/json' -d "{\"uploadIds\":[\"$ID\"]}" $BASE/api/projects/select | j "['id']")
echo "== project $PROJECT created from the upload"
EDL='{"keepRanges":[],"notes":[]}'
echo "== export (should save into the project, no dialog)"
curl -s -H "$HOST" -H 'Content-Type: application/json' -d '{"options":{"subtitles":true}}' $BASE/api/projects/$PROJECT/export-project-zip | python3 -c "import json,sys;d=json.load(sys.stdin);print({k:d.get(k) for k in ('downloadUrl','error','files')})" | tee "$WORK/zip.txt"
URL=$(python3 -c "import ast;print(ast.literal_eval(open('$WORK/zip.txt').read()).get('downloadUrl') or '')")
if [ -n "$URL" ]; then curl -s -H "$HOST" -o "$WORK/dl.zip" -D - "$BASE$URL" | grep -iE "^(HTTP|content-disposition|content-length)"; fi
rm -rf "$WORK"
