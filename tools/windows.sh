#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
dest="$PWD/../KOR-Windows.exe"
work="$(mktemp -d)"
cp tools/windows.go KOR.html "$work/"
cd "$work"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags='-H=windowsgui -s -w' -o "$dest" windows.go
