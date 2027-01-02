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
# chmura na próbę: serwer WebDAV na tym komputerze (emulator widzi go pod 10.0.2.2)
pip install -q --break-system-packages wsgidav cheroot || pip install -q wsgidav cheroot
mkdir -p "$RUNNER_TEMP/dav"; cat > "$RUNNER_TEMP/dav.yaml" <<Y
host: 0.0.0.0
port: 8765
provider_mapping: { "/": "$RUNNER_TEMP/dav" }
simple_dc: { user_mapping: { "*": { ola: { password: "Tajne-1" } } } }
http_authenticator: { accept_basic: true, accept_digest: false, default_to_digest: false }
Y
python3 -m wsgidav.server.server_cli -c "$RUNNER_TEMP/dav.yaml" > "$RUNNER_TEMP/dav.log" 2>&1 &
sleep 4
adb install -t "$apk/androidTest/debug/app-debug-androidTest.apk"
adb shell am instrument -w "$app.test/$app.PhoneTest" | tee "$RUNNER_TEMP/phone.log"
grep -F 'PHONE_TEST_PASS' "$RUNNER_TEMP/phone.log"
adb shell am start -W -n "$app/.MainActivity"; sleep 6; shot start
adb shell wm user-rotation lock 1 || true; sleep 4; shot bokiem
bash tests/silnik.sh "$app" "$app.MainActivity"
echo 'PASS: Android'
