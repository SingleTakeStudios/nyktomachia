// The desktop app: one window that shows the built game. The files come from inside the app, and nothing is ever loaded from the internet.
import {
  app,
  BrowserWindow,
  Menu,
  net,
  protocol,
  session,
  shell,
} from 'electron';
import {join, normalize, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const GAME = fileURLToPath(new URL('./game/', import.meta.url)),
  HOME = 'game://nyktomachia/index.html';

/** Serves the game under an address of its own. Unlike file://, it may fetch maps and sounds, start workers and keep saves. */
class GameFiles {
  static register() {
    protocol.registerSchemesAsPrivileged([
      {
        scheme: 'game',
        privileges: {
          standard: true,
          secure: true,
          supportFetchAPI: true,
          stream: true,
        },
      },
    ]);
  }
  static serve() {
    protocol.handle('game', request => {
      const {pathname} = new URL(request.url),
        file = normalize(
          join(
            GAME,
            decodeURIComponent(pathname === '/' ? '/index.html' : pathname),
          ),
        );
      if (!file.startsWith(GAME.endsWith(sep) ? GAME : GAME + sep))
        return new Response('Not found', {status: 404});
      return net
        .fetch(pathToFileURL(file).href)
        .catch(() => new Response('Not found', {status: 404}));
    });
  }
}

class GameWindow {
  constructor() {
    this.window = new BrowserWindow({
      width: 1440,
      height: 900,
      minWidth: 960,
      minHeight: 600,
      backgroundColor: '#07060d',
      title: 'Nyktomachia',
      icon: fileURLToPath(new URL('./icon.png', import.meta.url)),
      autoHideMenuBar: true,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    const page = this.window.webContents;
    // links on the About page open in the browser of the player, the licence texts in a window of the app
    page.setWindowOpenHandler(({url}) => {
      if (/^https:\/\//.test(url)) void shell.openExternal(url);
      return {action: url.startsWith('game://') ? 'allow' : 'deny'};
    });
    page.on('will-navigate', (e, url) => {
      if (!url.startsWith('game://')) e.preventDefault();
    });
    page.on('will-prevent-unload', e => e.preventDefault());
    void this.window.loadURL(HOME);
  }
  focus() {
    if (this.window.isMinimized()) this.window.restore();
    this.window.focus();
  }
}

GameFiles.register();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let game = null;
  app.on('second-instance', () => game?.focus());
  app.on('window-all-closed', () => app.quit());
  // not awaited: Electron only gets ready once this file has run to its end
  void app.whenReady().then(() => {
    GameFiles.serve();
    session.defaultSession.webRequest.onBeforeRequest(
      {urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*']},
      (_, answer) => answer({cancel: true}),
    );
    // no shortcuts that close the window: Ctrl+W is hyper speed
    Menu.setApplicationMenu(
      process.platform === 'darwin'
        ? Menu.buildFromTemplate([
            {role: 'appMenu'},
            {label: 'View', submenu: [{role: 'togglefullscreen'}]},
          ])
        : null,
    );
    game = new GameWindow();
  });
}
