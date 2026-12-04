#!/bin/bash
set -e
cd "$(dirname "$0")"
npx cap sync android
cd android
chmod +x gradlew
./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk ~/storage/downloads/Rosary.apk
echo "DONE - Rosary.apk in Downloads"