// Build using tools/windows.sh. Keep the embedded game offline.
package main

import (
	_ "embed"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
)

//go:embed KOR.html
var game []byte

func main() {
	base, err := os.UserCacheDir()
	if err != nil {
		return
	}
	dir := filepath.Join(base, "KOR", "game")
	if os.MkdirAll(dir, 0700) != nil {
		return
	}
	path := filepath.Join(dir, "KOR.html")
	if os.WriteFile(path, game, 0600) != nil {
		return
	}
	page := (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(path)}).String()
	for _, root := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		for _, name := range []string{"Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"} {
			exe := filepath.Join(os.Getenv(root), name)
			if filepath.IsAbs(exe) && exec.Command(exe, "--app="+page).Start() == nil {
				return
			}
		}
	}
	exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", page).Start()
}
