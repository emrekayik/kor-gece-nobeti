#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
dir="../KOR.app/Contents"
mkdir -p "$dir/MacOS" "$dir/Resources"
cp KOR.html "$dir/Resources/"
cat > "$dir/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>KOR</string>
<key>CFBundleIdentifier</key><string>com.kor.gecenobeti</string>
<key>CFBundleName</key><string>KOR</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.31.0</string>
<key>CFBundleVersion</key><string>31</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
swiftc -module-cache-path "${TMPDIR:-/tmp}/kor-swift-cache" -O tools/Desktop.swift -o "$dir/MacOS/KOR"
codesign --force --sign - ../KOR.app
codesign --verify --deep --strict ../KOR.app
