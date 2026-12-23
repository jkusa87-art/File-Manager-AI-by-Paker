#!/usr/bin/env bash
# Gotowy APK na emulatorze: instalacja, start okna, zapis zestawu przez systemowe okno.
set -euo pipefail
app=io.github.jkusa87art.filemanager
apk=android/app/build/outputs/apk
adb install "$apk/debug/app-debug.apk"
adb shell dumpsys package "$app" | grep -F "versionName=$(node -p "require('./package.json').version")"
adb shell am start -W -n "$app/.MainActivity"; sleep 8
mkdir -p shots; adb exec-out screencap -p > shots/android.png
convert shots/android.png -resize 300x -quality 60 shots/android.jpg 2>/dev/null && { echo ZRZUT; base64 -w 200 shots/android.jpg; echo KONIEC; } || true
adb shell pidof "$app"
adb shell am force-stop "$app"
adb install -t "$apk/androidTest/debug/app-debug-androidTest.apk"
adb shell am instrument -w "$app.test/$app.PackSmoke" | tee "$RUNNER_TEMP/pack-test.log"
grep -F 'PACK_SMOKE_PASS' "$RUNNER_TEMP/pack-test.log"
adb exec-out cat /sdcard/Download/Paker.pakerpack.json > "$RUNNER_TEMP/pack.json"
printf '%s' '{"format":1,"apps":["office"]}' | cmp - "$RUNNER_TEMP/pack.json"
echo 'PASS: Android'
