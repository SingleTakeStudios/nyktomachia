# Desktop app

`desktop/` packs the built game together with Electron (Chromium) into an app that plays without a browser and without the internet.

```
npm --prefix desktop install      # once
npm run desktop                   # builds the game and an app for this computer
node desktop/pack.mjs all         # out of the last build: macOS (Apple and Intel), Windows and Linux
npm run test:desktop              # starts the packaged app and plays a little
```

The apps end up in `desktop/out/` and are about 550 MB each: the game is about 245 MB of that, the rest is Chromium. They hold the game as it was when they were packed, so run the command again after a change. The first run for each system downloads its Electron.

- **Files.** `main.mjs` serves the game as `game://nyktomachia/`, because a page from `file://` may not fetch maps and sounds or start workers. Every request to the internet is refused; only links on the About page open, in the browser of the player.
- **Saves** are kept in the profile of the app and are not shared with the browser version.
- **Not signed.** macOS says the app is from an unidentified developer (System Settings, Privacy & Security, Open Anyway) and Windows shows SmartScreen (More info, Run anyway). To get rid of that takes an Apple Developer account and a Windows code signing certificate.
- **Why not the web view of the system** (Tauri and the like): much smaller, but then the game runs on another engine on every system (WebKit on macOS and Linux), and it has only been tested in Chromium.
- `icon.mjs` draws the icons again from the symbol in `index.html`.
