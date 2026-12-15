// CAT Mail: a small Windows desktop window for the CAT Corporation webmail.
package main

import (
	"os"
	"path/filepath"

	webview2 "github.com/jchv/go-webview2"
	"golang.org/x/sys/windows"
)

const (
	appName    = "CAT Mail"
	webmailURL = "https://webmail.catcorporation.top"
)

func main() {
	// Keep cookies/logins in the user's profile, not next to the .exe,
	// so the app also works from Program Files or a read-only folder.
	dataDir := filepath.Join(os.Getenv("LOCALAPPDATA"), "CATMail")
	_ = os.MkdirAll(dataDir, 0o700)

	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  dataDir,
		WindowOptions: webview2.WindowOptions{
			Title:  appName,
			Width:  1280,
			Height: 820,
			IconId: 1, // icon resource embedded by go-winres
			Center: true,
		},
	})
	if w == nil {
		msg, _ := windows.UTF16PtrFromString(
			"CAT Mail needs the Microsoft Edge WebView2 Runtime.\n\n" +
				"Install it from Microsoft (search for \"WebView2 Runtime\"), then start CAT Mail again.")
		title, _ := windows.UTF16PtrFromString(appName)
		windows.MessageBox(0, msg, title, windows.MB_OK|windows.MB_ICONERROR)
		os.Exit(1)
	}
	defer w.Destroy()

	w.SetSize(1000, 650, webview2.HintMin)
	w.Navigate(webmailURL)
	w.Run()
}
