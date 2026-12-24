#!/usr/bin/env bash
# Gotowy APK na emulatorze: start bez zgody, zgoda na pliki, operacje na prawdziwych plikach, zrzuty ekranu.
set -euo pipefail
app=io.github.jkusa87art.filemanager
apk=android/app/build/outputs/apk
shot(){ mkdir -p shots; adb exec-out screencap -p > "shots/$1.png"; echo "ZRZUT $1"; base64 -w 200 "shots/$1.png"; echo KONIEC; }
adb install "$apk/debug/app-debug.apk"
adb shell dumpsys package "$app" | grep -F "versionName=$(node -p "require('./package.json').version")"
adb shell am start -W -n "$app/.MainActivity"; sleep 9; shot zgoda
adb shell pidof "$app"
adb shell am force-stop "$app"
adb shell appops set "$app" MANAGE_EXTERNAL_STORAGE allow
adb install -t "$apk/androidTest/debug/app-debug-androidTest.apk"
adb shell am instrument -w "$app.test/$app.PhoneTest" | tee "$RUNNER_TEMP/phone.log"
grep -F 'PHONE_TEST_PASS' "$RUNNER_TEMP/phone.log"
adb shell am start -W -n "$app/.MainActivity"; sleep 6; shot start
adb shell wm user-rotation lock 1 || true; sleep 4; shot bokiem
echo 'PASS: Android'
