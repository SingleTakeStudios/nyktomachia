// Shared helper: starts Vite and headless Chrome with GPU rendering. One browser can host several isolated players.
import {AsyncLocalStorage} from 'node:async_hooks';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
/** Stands in for the mouse lock: even a hidden Chrome takes hold of the real cursor of the computer. Runs in the page. */
export function pretendLock() {
  let held = null;
  const hold = e => {
    if (e === held) return;
    held = e;
    document.dispatchEvent(new Event('pointerlockchange'));
  };
  Object.defineProperty(Document.prototype, 'pointerLockElement', {
    configurable: true,
    get: () => held,
  });
  Element.prototype.requestPointerLock = function () {
    return Promise.resolve().then(() => hold(this));
  };
  Document.prototype.exitPointerLock = () => queueMicrotask(() => hold(null));
}
/** Runs the jobs two at a time and closes the pages of each when it ends. A city takes a gigabyte or more: left open, twenty of them fill the memory of the computer. */
const mine = new AsyncLocalStorage();
export async function few(jobs, atOnce = 2) {
  const left = [...jobs];
  await Promise.all(
    Array.from({length: atOnce}, async () => {
      while (left.length) {
        const open = [],
          job = left.shift();
        try {
          await mine.run(open, job);
        } finally {
          for (const c of open) await c.close().catch(() => {});
        }
      }
    }),
  );
}
export async function launch() {
  const server = await createServer({
    server: {port: 0, hmr: false},
    logLevel: 'silent',
  });
  await server.listen();
  const base = `http://localhost:${server.httpServer.address().port}`;
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  });
  const player = async (
    path = '/',
    {viewport = {width: 1280, height: 720}, dense = 1, settings} = {},
  ) => {
    const ctx = await browser.newContext({viewport, deviceScaleFactor: dense});
    mine.getStore()?.push(ctx);
    await ctx.addInitScript(pretendLock);
    const page = await ctx.newPage(),
      errors = [];
    if (settings)
      await page.addInitScript(
        s => localStorage.setItem('nyktomachia.settings', JSON.stringify(s)),
        settings,
      );
    page.on('pageerror', e => errors.push(String(e.stack ?? e)));
    page.on('console', m => {
      if (
        (m.type() === 'error' || /THREE|unavailable/.test(m.text())) &&
        !/404/.test(m.text())
      )
        errors.push(m.text().slice(0, 1500));
    });
    await page.goto(base + path);
    return {page, errors, close: () => ctx.close()};
  };
  return {
    player,
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}
export async function open(path, viewport) {
  const b = await launch(),
    p = await b.player(path, {viewport});
  return {...p, close: b.close};
}
