import { Language, RegionId } from '../core/enums.ts';
import { keys, language, t } from '../i18n/i18n.ts';
import { ROUTE } from '../world/route.ts';
import { PLACE_TIPS, TIPS } from './tips.ts';

const RAD = Math.PI / 180, up = (lat: number) => -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD, $ = (id: string) => document.getElementById(id)!;
const SEEN = 'nyktomachia.tip', /** How long a tip stays. */ READ = 7500, /** The whole way at the jet's own pace; whoever loads faster gets there sooner. */ TRIP = 16000;
const away = (r: RegionId) => r === RegionId.Harbour || r === RegionId.Factory || r === RegionId.Capital, stop = (r: RegionId) => ROUTE.find(s => s.id === (r === RegionId.AthensAgain || r === RegionId.Home ? 'athens' : r))!, name = (r: RegionId) => t(ROUTE.find(s => s.region === r)!.name);
type Point = readonly [number, number];

/** Kilometres between two places on the Earth. */
export function kilometres(a: RegionId, b: RegionId): number {
  const p = stop(a), q = stop(b), h = Math.sin(((q.lat - p.lat) * RAD) / 2) ** 2 + Math.cos(p.lat * RAD) * Math.cos(q.lat * RAD) * Math.sin(((q.lon - p.lon) * RAD) / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h)));
}

/** The loading screen between two places: a map with the couple on their way, and something to read. The page stands still while a city is built, so everything that moves is an animation of the browser's own and the map is drawn only once. */
export class Journey {
  private since = performance.now(); private moves: Animation[] = []; private timer = 0; private place: string | undefined;
  constructor(from: RegionId | null, to: RegionId, war: boolean, /** They have been given aircraft for the other world, and for the way there. */ gift = false) {
    if (from === to) from = null; this.place = war ? PLACE_TIPS[to] : undefined; $('jr-to').textContent = name(to); $('jr-from').textContent = from ? name(from) : ''; $('s-journey').classList.toggle('still', !from);
    const sky = away(to) || (from !== null && away(from)), ground = sky && away(to) && (!from || away(from)); $('jr-far').textContent = !from ? '' : ground ? t(gift ? 'By air, under two suns' : 'By van. Nobody flies here.') : sky ? t('4 light years, give or take a parcel') : t('{n} km by air', { n: kilometres(from, to).toLocaleString(language() === Language.Greek ? 'el-GR' : 'en-US') });
    $('jr-craft').classList.toggle('van', ground && !gift); $('jr-craft').classList.toggle('disc', sky && !ground && gift); this.tip(); $('s-journey').onclick = () => this.tip(); this.timer = window.setInterval(() => this.tip(), READ);
    if (ground) this.travel(from !== null, this.ground()); else if (sky) this.travel(true, this.space(away(to))); else void this.map(from, to);
  }

  /** The last stretch, and everything put away. Resolves when the couple have arrived. */
  async arrive() {
    const rest = 2600 - (performance.now() - this.since); if (rest > 0) await new Promise(r => setTimeout(r, rest));
    for (const a of this.moves) { const left = TRIP - Number(a.currentTime ?? 0); if (left > 0) a.updatePlaybackRate(Math.max(1, left / 650)); }
    await Promise.race([Promise.all(this.moves.map(a => a.finished.catch(() => null))), new Promise(r => setTimeout(r, 1000))]); clearInterval(this.timer); $('s-journey').onclick = null; for (const a of this.moves) a.cancel();
  }

  private tip() {
    let text = this.place; this.place = undefined; if (!text) { let n = 0; try { n = Number(localStorage.getItem(SEEN)) || 0; localStorage.setItem(SEEN, `${(n + 1) % TIPS.length}`); } catch { n = Math.floor(Math.random() * TIPS.length); } text = TIPS[n % TIPS.length]!; }
    const p = $('jr-tip'); p.innerHTML = keys(t(text)); p.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 350, easing: 'ease-out' });
  }

  private sheet(id: string) { const c = $(id) as HTMLCanvasElement, d = Math.min(devicePixelRatio || 1, 2); c.width = innerWidth * d; c.height = innerHeight * d; const x = c.getContext('2d')!; x.scale(d, d); x.lineCap = x.lineJoin = 'round'; return x; }

  /** Both ends in view above the text, and the way between them bent like on the map of the world. */
  private async map(from: RegionId | null, to: RegionId) {
    const W = innerWidth, H = innerHeight, a = stop(from ?? to), b = stop(to), ax = a.lon, bx = b.lon + (Math.abs(b.lon - a.lon) > 180 ? Math.sign(a.lon - b.lon) * 360 : 0), ay = up(a.lat), by = up(b.lat), k = Math.min(from ? 230 : 34, (W * 0.56) / Math.max(1, Math.abs(bx - ax)), (H * 0.32) / Math.max(0.5, Math.abs(by - ay))), mx = (ax + bx) / 2, my = (ay + by) / 2;
    const X = (x: number) => (x - mx) * k + W / 2, Y = (y: number) => (y - my) * k + H * 0.29, c = this.sheet('jr-map'); c.fillStyle = '#0e3048'; c.fillRect(0, 0, W, H);
    this.travel(from !== null, this.bend([X(ax), Y(ay)], [X(bx), Y(by)]), from ? [[X(ax), Y(ay)], [X(bx), Y(by)]] : [[X(bx), Y(by)]]);
    const land = (await import('./world.json')).default as number[][], path = new Path2D(); for (const r of land) { let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]!; y += r[i + 1]!; const v = up(Math.max(-84, Math.min(84, y / 1000))); if (i) path.lineTo(x / 1000, v); else path.moveTo(x / 1000, v); } path.closePath(); }
    for (const o of [-360, 0, 360]) { c.save(); c.translate(X(o), Y(0)); c.scale(k, k); c.strokeStyle = 'rgba(111,177,201,.2)'; c.lineWidth = 9 / k; c.stroke(path); c.fillStyle = '#b4aa93'; c.fill(path); c.strokeStyle = '#6fb1c9'; c.lineWidth = 1.2 / k; c.stroke(path); c.restore(); }
  }
  private bend(a: Point, b: Point): Point[] { const dx = b[0] - a[0], dy = b[1] - a[1], s = dx < 0 ? -0.16 : 0.16, cx = (a[0] + b[0]) / 2 + dy * s, cy = (a[1] + b[1]) / 2 - dx * s; return Array.from({ length: 41 }, (_, i) => { const u = i / 40, v = 1 - u; return [v * v * a[0] + 2 * u * v * cx + u * u * b[0], v * v * a[1] + 2 * u * v * cy + u * u * b[1]] as const; }); }

  private stars(c: CanvasRenderingContext2D, high: number) { let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,${235 + rnd() * 20},${215 + rnd() * 40},${0.25 + rnd() * 0.7})`; c.beginPath(); c.arc(rnd() * innerWidth, rnd() * high, 0.4 + rnd() * 1.1, 0, 7); c.fill(); } }
  private ball(c: CanvasRenderingContext2D, x: number, y: number, r: number, tones: [string, string, string]) { const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, tones[0]); g.addColorStop(0.6, tones[1]); g.addColorStop(1, tones[2]); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  /** From one world to the other. */
  private space(out: boolean): Point[] {
    const W = innerWidth, H = innerHeight, c = this.sheet('jr-map'), u = Math.min(W, H); c.fillStyle = '#070b16'; c.fillRect(0, 0, W, H); this.stars(c, H); const earth: Point = [W * 0.16, H * 0.38], theirs: Point = [W * 0.84, H * 0.26];
    this.ball(c, ...earth, u * 0.1, ['#9fd4ee', '#2f78ad', '#0b2238']); this.ball(c, ...theirs, u * 0.14, ['#ffd0b0', '#a4527c', '#2a1236']); c.strokeStyle = 'rgba(255,214,170,.55)'; c.lineWidth = 3; c.beginPath(); c.ellipse(...theirs, u * 0.23, u * 0.045, -0.35, -0.35, Math.PI + 0.35); c.stroke();
    const line = this.bend([earth[0] + u * 0.13, earth[1] - u * 0.03], [theirs[0] - u * 0.25, theirs[1] + u * 0.04]); return out ? line : line.reverse();
  }
  /** Along the road on their world, under its two suns. */
  private ground(): Point[] {
    const W = innerWidth, H = innerHeight, c = this.sheet('jr-map'), g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, '#0a4a66'); g.addColorStop(0.65, '#b0688a'); g.addColorStop(1, '#f0a58c'); c.fillStyle = g; c.fillRect(0, 0, W, H); this.stars(c, H * 0.22); this.ball(c, W * 0.7, H * 0.24, H * 0.06, ['#fff6e0', '#ffe2ae', '#ffcf90']); this.ball(c, W * 0.79, H * 0.33, H * 0.026, ['#fff', '#ffd9d0', '#ffb8a8']);
    let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (const [tone, base, tall] of [['#7d4a6e', 0.48, 0.2], ['#43284c', 0.505, 0.13]] as const) { c.fillStyle = tone; for (let x = -20; x < W + 20;) { const w = H * (0.02 + rnd() * 0.045), h = H * tall * (0.25 + rnd() * 0.75); c.beginPath(); c.moveTo(x, H * base); c.lineTo(x, H * base - h + w / 2); c.arc(x + w / 2, H * base - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, H * base); c.fill(); x += w * (1 + rnd() * 0.7); } c.fillRect(0, H * base - 1, W, H * 0.05); }
    c.fillStyle = '#1b1426'; c.fillRect(0, H * 0.505, W, H); return Array.from({ length: 41 }, (_, i) => [W * (0.14 + (0.72 * i) / 40), H * 0.52] as const);
  }

  /** The dotted way, the ends, and the craft with its trail. The trail is a finished picture behind a window that slides open along the longer side of the way. */
  private travel(go: boolean, way: Point[], ends: Point[] = []) {
    const W = innerWidth, H = innerHeight, c = this.sheet('jr-way'), a = way[0]!, b = way.at(-1)!, line = (x: CanvasRenderingContext2D) => { x.beginPath(); for (const [i, p] of way.entries()) if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); x.stroke(); };
    if (go) { c.strokeStyle = ends.length ? 'rgba(10,18,30,.75)' : 'rgba(247,239,223,.6)'; c.lineWidth = 3; c.setLineDash([1, 9]); line(c); c.setLineDash([]); } for (const [i, [x, y]] of ends.entries()) { c.beginPath(); c.arc(x, y, 6.5, 0, 7); c.fillStyle = i === ends.length - 1 ? '#ffc83d' : '#f7efdf'; c.fill(); c.strokeStyle = '#0a121e'; c.lineWidth = 2.5; c.stroke(); }
    $('jr-ring').style.translate = `${b[0]}px ${b[1]}px`; if (!go) return; const x = this.sheet('jr-trail'); x.strokeStyle = 'rgba(12,24,38,.5)'; x.lineWidth = 7; line(x); x.strokeStyle = '#ff7a2f'; x.lineWidth = 4; line(x);
    const wide = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]), k = wide ? 0 : 1, size = wide ? W : H, on = b[k] > a[k]; let turn = 0;
    const craft: Keyframe[] = [], pane: Keyframe[] = [], picture: Keyframe[] = []; for (const [i, p] of way.entries()) {
      const u = way[Math.max(0, i - 1)]!, v = way[Math.min(way.length - 1, i + 1)]!, raw = Math.atan2(v[1] - u[1], v[0] - u[0]); turn = i ? turn + Math.atan2(Math.sin(raw - turn), Math.cos(raw - turn)) : raw;
      const slide = on ? p[k] - size : p[k], by = (d: number) => ({ transform: wide ? `translate(${d}px, 0)` : `translate(0, ${d}px)` }); craft.push({ transform: `translate(${p[0]}px, ${p[1]}px) rotate(${turn}rad)` }); pane.push(by(slide)); picture.push(by(-slide)); }
    const how: KeyframeAnimationOptions = { duration: TRIP, easing: 'cubic-bezier(.14, .5, .3, 1)', fill: 'both' }; this.moves = [$('jr-craft').animate(craft, how), $('jr-pane').animate(pane, how), $('jr-trail').animate(picture, how)];
  }
}
