# CAT Mail (Windows)

A small desktop window for https://webmail.catcorporation.top.
Uses the Microsoft Edge WebView2 Runtime (built into Windows 10/11).
Logins are stored in %LOCALAPPDATA%\CATMail.

- CATMail-amd64.exe: normal Intel/AMD PCs
- CATMail-arm64.exe: Windows on ARM (e.g. Snapdragon laptops)

## Change the icon or URL, then rebuild (on Linux or Windows with Go installed)
1. Replace winres/icon.png (square PNG, 256x256 or larger) and/or edit webmailURL in main.go.
2. go install github.com/tc-hib/go-winres@latest
3. go-winres make --arch amd64,arm64
4. GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-H windowsgui -s -w" -o CATMail-amd64.exe .
