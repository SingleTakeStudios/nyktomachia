// Shared helper: starts Vite and headless Chrome with GPU rendering. One browser can host several isolated players.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
export async function launch() {
  const server = await createServer({ server: { port: 0, hmr: false }, logLevel: "silent" }); await server.listen(); const base = `http://localhost:${server.httpServer.address().port}`;
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const player = async (path = '/', { viewport = { width: 1280, height: 720 }, settings } = {}) => {
    const ctx = await browser.newContext({ viewport }), page = await ctx.newPage(), errors = []; if (settings) await page.addInitScript(s => localStorage.setItem('nyktomachia.settings', JSON.stringify(s)), settings);
    page.on('pageerror', e => errors.push(String(e.stack ?? e))); page.on('console', m => { if ((m.type() === 'error' || /THREE|unavailable/.test(m.text())) && !/404/.test(m.text())) errors.push(m.text().slice(0, 1500)); });
    await page.goto(base + path); return { page, errors, close: () => ctx.close() };
  };
  return { player, close: async () => { await browser.close(); await server.close(); } };
}
export async function open(path, viewport) { const b = await launch(), p = await b.player(path, { viewport }); return { ...p, close: b.close }; }
