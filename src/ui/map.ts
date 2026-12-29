import { CITY, HALF_WORLD } from '../config.ts';
import { cityMap } from '../world/realcity/map.ts';
import { MAILBOXES, SITES, TOWNS } from '../world/layout.ts';
import { GRID, type WorldData } from '../world/worldgen.ts';
import type { Game } from '../game.ts';
import { t as tr } from '../i18n/i18n.ts';
import type { RoutePoint } from '../world/roads.ts';
import { EDGE, HERE, RING, rim } from '../world/links.ts';
import { PLACE } from '../story/borders.ts';

const N = 1024, PX = (HALF_WORLD * 2) / N, FINE = 10 / PX; // 10 m per map pixel on the island, 5 m in the cities
/** The open sea round the island goes on for ever; behind the wall of a city there is nothing to see. */
const SEA = [18, 80, 107] as const, BEYOND = CITY ? '#150d26' : `rgb(${SEA.join()})`, WIDE = 11200 / HALF_WORLD;
/** Ground colours in the cities, by the codes of realcity/map.ts. */
const COVER = [[176, 170, 158], [124, 142, 88], [178, 158, 120], [208, 200, 180], [128, 160, 110], [142, 134, 124]] as const;

/** Radar and full-screen map, both drawn from one image rendered out of the real terrain data. */
export class MapView {
  readonly image = document.createElement('canvas'); waypoint: [number, number] | null = null; route: RoutePoint[] = [];
  /** The full plan the route was cut from, for whoever is driving. `planId` changes with every new plan. */
  plan: RoutePoint[] = []; planId = 0;
  private mini: CanvasRenderingContext2D; private full: CanvasRenderingContext2D; private t = 0; private game: Game; private goalKey = '';
  constructor(game: Game, mini: HTMLCanvasElement, full: HTMLCanvasElement) {
    this.game = game; this.mini = mini.getContext('2d')!; this.full = full.getContext('2d')!; this.bake(game.world.data);
    full.addEventListener('click', e => { const r = full.getBoundingClientRect(), H = HALF_WORLD * this.reach, x = ((e.clientX - r.left) / r.width) * H * 2 - H, z = ((e.clientY - r.top) / r.height) * H * 2 - H; this.waypoint = this.waypoint && Math.hypot(this.waypoint[0] - x, this.waypoint[1] - z) < 200 ? null : [x, z]; this.t = 0; this.drawFull(); game.audio.play('ui_ok'); });
  }
  /** How far the full map reaches, in halves of the world: from the jet the island is small in a wide sea. */
  private get reach() { return !CITY && this.game.air.flying ? WIDE : 1; }
  /** The plasma wall, with its gates left open or marked shut. */
  private border(c: CanvasRenderingContext2D, w: number) {
    const b = this.game.borders; if (!b.up) return; c.lineCap = 'butt'; for (const [col, k] of [['rgba(150,90,255,.35)', 3], ['#a97bff', 1]] as const) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); if (CITY) { const [x, y] = px(-EDGE, -EDGE); c.rect(x, y, (EDGE * 2) / PX, (EDGE * 2) / PX); } else c.arc(...px(0, 0), RING / PX, 0, 7); c.stroke(); }
    for (const g of HERE) if (b.isOpen(g)) { const n = rim(g.x, g.z), [x0, y0] = px(g.x - n.nz * g.half, g.z + n.nx * g.half), [x1, y1] = px(g.x + n.nz * g.half, g.z - n.nx * g.half); c.strokeStyle = '#ffc83d'; c.lineWidth = w * 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  }
  private bake(w: WorldData) {
    this.image.width = this.image.height = N; const c = this.image.getContext('2d')!, img = c.createImageData(N, N), city = CITY ? cityMap() : null;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const q = j * 2 * GRID + i * 2, h = w.height[q]!, s = Math.max(0.55, Math.min(1.5, 1 + (h - w.height[q + 2]!) * 0.06)), k = (j * N + i) * 4;
      const col = h < 0 ? [22 + h * 0.4, 92 + h * 1.2, 122 + h] : h < 4 ? [214, 196, 150] : h > 330 ? [120 * s, 112 * s, 108 * s] : [(142 + h * 0.06) * s, (134 - h * 0.05) * s, (84 + h * 0.04) * s]; if (city && h >= 0) { const g = COVER[city.ground[Math.floor(((j + 0.5) / N) * city.groundSize) * city.groundSize + Math.floor(((i + 0.5) / N) * city.groundSize)]!]!; for (let q2 = 0; q2 < 3; q2++) col[q2] = g[q2]! * s; } if (!CITY && h < 0) { const f = Math.min(1, Math.max(0, (Math.max(Math.abs(i / N - 0.5), Math.abs(j / N - 0.5)) - 0.36) / 0.13)); for (let q2 = 0; q2 < 3; q2++) col[q2] = col[q2]! + (SEA[q2]! - col[q2]!) * f; } img.data[k] = col[0]!; img.data[k + 1] = col[1]!; img.data[k + 2] = col[2]!; img.data[k + 3] = 255;
    }
    c.putImageData(img, 0, 0); c.lineCap = 'round'; c.fillStyle = '#8d8a84'; if (!CITY) for (const t of TOWNS) { const [x, y] = px(t.x - (t.cols * t.block) / 2, t.z - (t.rows * t.block) / 2); c.fillRect(x, y, (t.cols * t.block) / PX, (t.rows * t.block) / PX); }
    for (const [st, w2] of [['#3a3632', 3.2], ['#f5ecd8', 1.8]] as const) { c.strokeStyle = st; for (const e of this.game.world.roads.edges) { if (CITY && e.walk && w2 > 2) continue; c.lineWidth = CITY ? ((e.half * 2) / PX) * (e.walk ? 0.5 : 0.8) + (w2 - 1.8) * 0.5 : e.urban ? w2 * 0.62 : w2; c.beginPath(); for (let i = 0; i < e.pts.length; i += 2) { const [x, y] = px(e.pts[i]!, e.pts[i + 1]!); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } }
  }
  update(dt: number) {
    const g = this.game, p = g.player.pos, goal = this.waypoint ? { x: this.waypoint[0], z: this.waypoint[1] } : g.missions.goal; if (this.waypoint && Math.hypot(this.waypoint[0] - p.x, this.waypoint[1] - p.z) < (g.player.vehicle?.spec.air ? 160 : g.player.vehicle ? 14 : 20)) this.arrive();
    const key = goal ? `${Math.round(goal.x / 8)},${Math.round(goal.z / 8)}` : ''; this.t -= dt;
    // One stable plan per goal: it only gets shorter as we go, and is redrawn when we stray from it.
    if (key !== this.goalKey || (this.t <= 0 && this.route.length > 1 && this.stray(p.x, p.z) > 26)) { this.t = 1.2; this.goalKey = key; this.planId++; const v = g.player.vehicle; this.route = this.plan = goal && !v?.spec.air && !g.deck.on ? g.world.roads.route(p.x, p.z, goal.x, goal.z, v ? v.s.yaw : undefined) : []; }
    this.drawMini();
  }
  /** Reached the player's own marker, or as near as the road goes. */
  arrive() { this.waypoint = null; }
  /** Trims the part already driven and returns the distance to what is left. */
  private stray(x: number, z: number): number {
    let bd = Infinity, bi = 0, at: RoutePoint = this.route[0]!;
    for (let i = 0; i < this.route.length - 1; i++) { const a = this.route[i]!, b = this.route[i + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < bd - 0.01) { bd = d; bi = i; at = [a[0] + dx * t, a[1] + dz * t, a[2], a[3]]; } }
    this.t = 0.3; this.route = [at, ...this.route.slice(bi + 1)]; return bd;
  }
  private drawMini() {
    const c = this.mini, g = this.game, S = c.canvas.width, h = S / 2, p = g.player.pos, v = g.player.vehicle, zoom = (g.deck.on ? 11 : v?.spec.air && !v.s.grounded ? 0.9 : v ? 2.6 - Math.min(1.1, Math.abs(v.speed) / 40) : 4.2) / FINE, a = g.cam.yaw;
    c.save(); c.clearRect(0, 0, S, S); c.beginPath(); c.arc(h, h, h - 3, 0, 7); c.clip(); c.fillStyle = BEYOND; c.fillRect(0, 0, S, S); c.translate(h, h); c.rotate(a + Math.PI); c.scale(zoom, zoom); const [ox, oy] = px(p.x, p.z); c.translate(-ox, -oy);
    if (g.deck.on) { c.fillStyle = '#0d0a18'; c.fillRect(ox - S, oy - S, S * 2, S * 2); c.lineWidth = 0.25; c.strokeStyle = '#3df5e6'; for (const [x, z, w, d] of g.deck.plan) { const [a1, b1] = px(x, z); c.fillStyle = '#3a2c62'; c.fillRect(a1, b1, w / PX, d / PX); c.strokeRect(a1, b1, w / PX, d / PX); } } else { c.drawImage(this.image, 0, 0); this.border(c, 3 / zoom); } this.line(c, 3.4 / Math.sqrt(zoom)); c.restore();
    const blip = (x: number, z: number, draw: (sx: number, sy: number) => void, clampIt = false) => { const dx = ((x - p.x) / PX) * zoom, dy = ((z - p.z) / PX) * zoom, co = Math.cos(a + Math.PI), si = Math.sin(a + Math.PI); let sx = dx * co - dy * si, sy = dx * si + dy * co; const d = Math.hypot(sx, sy), m = h - 14; if (d > m) { if (!clampIt) return; sx *= m / d; sy *= m / d; } draw(h + sx, h + sy); };
    const dot = (col: string, r: number) => (x: number, y: number) => { c.fillStyle = '#0c1420'; c.beginPath(); c.arc(x, y, r + 1.8, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    for (const m of MAILBOXES) blip(m.x, m.z, (x, y) => { c.fillStyle = '#0c1420'; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = '#ff7a2f'; c.fillRect(x - 4.4, y - 4.4, 8.8, 8.8); });
    for (const al of g.aliens.list) if (al.alive && !al.hidden) blip(al.pos.x, al.pos.z, dot('#ff4d6d', 4)); for (const x of g.air.targets) if (!x.dead && (x.kind === 'saucer' || x.kind === 'fighter')) blip(x.pos.x, x.pos.z, dot('#ff4d6d', 4)); const jet = g.vehicles.byTag('jet'); if (jet && jet !== v) blip(jet.s.x, jet.s.z, dot('#ffffff', 5)); blip(g.partner.pos.x, g.partner.pos.z, dot('#4fd6ff', 4.5), true);
    const van = g.vehicles.byTag('van'); if (van && van !== v) blip(van.s.x, van.s.z, dot('#ffffff', 4)); for (const m of g.missions.job ? [g.missions.goal!] : g.missions.markers) blip(m.x, m.z, dot(m.kind === 'danger' ? '#ff4d6d' : m.kind === 'start' ? '#ffc83d' : '#ffe08a', 7), true); if (this.waypoint) blip(...this.waypoint, dot('#d08bff', 6), true); if (g.air.flying && g.borders.up) for (const s of g.borders.fleet.ships) if (s.mesh.visible) blip(s.spec.x, s.spec.z, dot(s.spec.door ? '#ffc83d' : '#b06bff', 6), s.spec.door && g.borders.fleet.exposed); if (g.air.flying && g.borders.up) for (const q of HERE) if (g.borders.isOpen(q)) blip(q.x, q.z, dot('#ffc83d', 5), true);
    c.save(); c.translate(h, h); c.rotate(a - (v ? v.s.yaw : g.player.yaw)); c.fillStyle = '#fff'; c.strokeStyle = '#0c1420'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  private line(c: CanvasRenderingContext2D, w: number) { if (this.route.length < 2) return; c.lineJoin = c.lineCap = 'round'; for (const [st, k] of [['#1a1206', 1.9], ['#ffc83d', 1]] as const) { c.strokeStyle = st; c.lineWidth = w * k; c.beginPath(); this.route.forEach(([x, z], i) => { const [a, b] = px(x, z); if (i) c.lineTo(a, b); else c.moveTo(a, b); }); c.stroke(); } }
  drawFull() {
    const c = this.full, g = this.game, S = c.canvas.width, k = S / N, f = this.reach; c.save(); c.scale(k, k); c.fillStyle = BEYOND; c.fillRect(0, 0, N, N); c.translate(N / 2, N / 2); c.scale(1 / f, 1 / f); c.translate(-N / 2, -N / 2); c.drawImage(this.image, 0, 0); this.border(c, 2.5 * f); this.line(c, 4 * f); c.textAlign = 'center'; c.lineJoin = 'round';
    const label = (t: string, x: number, y: number, size: number, col = '#fff') => { size *= f > 1 ? f * 0.85 : 1; c.font = `600 ${size}px ${getComputedStyle(document.body).fontFamily}`; c.strokeStyle = 'rgba(10,18,30,.85)'; c.lineWidth = size / 4; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
    for (const m of MAILBOXES) { const [x, y] = px(m.x, m.z), seen = g.visited.has(m.id); c.fillStyle = '#0c1420'; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = seen ? '#ff7a2f' : '#9a9690'; c.fillRect(x - 4.5, y - 4.5, 9, 9); }
    if (g.borders.up) for (const q of HERE) if (CITY || f > 1) { const n = rim(q.x, q.z), open = g.borders.isOpen(q), d = CITY ? (n.nx ? (q.to ? 420 : 640) : 170) : 2600; label(q.to ? tr(open ? 'To {place}' : '{place}: closed', { place: tr(PLACE[q.to]) }) : tr('{place}: closed', { place: tr('Xanthi') }), ...px(q.x - n.nx * d, q.z - n.nz * d + (q.to ? 0 : 210)), CITY ? 26 : 34, open ? '#ffc83d' : '#c3a5ff'); }
    for (const t of TOWNS) if (f === 1 || t.id === 'port') { const [x, y] = px(t.x, t.z - (t.rows * t.block) / 2); label(tr(t.name), x, CITY ? y + (t.rows * t.block) / PX / 2 : y - 10, t.id === 'port' ? (f > 1 ? 34 : 25) : CITY ? 17 : 20); } for (const s of SITES) if (f === 1 && (s.model || CITY) && s.id !== 'depot' && !s.id.startsWith('spire')) { const [x, y] = px(s.x, s.z); label(tr(s.name), x, y + 26, 15, '#ffe6bf'); }
    const mark = (x: number, z: number, col: string, r: number) => { const [a, b] = px(x, z); c.beginPath(); c.arc(a, b, r * f, 0, 7); c.fillStyle = col; c.strokeStyle = '#0c1420'; c.lineWidth = 3 * f; c.stroke(); c.fill(); };
    if (g.borders.up) for (const s of g.borders.fleet.ships) if (s.mesh.visible) mark(s.spec.x, s.spec.z, '#b06bff', 11);
    for (const m of g.missions.job ? [g.missions.goal!] : g.missions.markers) mark(m.x, m.z, m.kind === 'danger' ? '#ff4d6d' : '#ffc83d', 8); if (this.waypoint) mark(...this.waypoint, '#d08bff', 8); const van = g.vehicles.byTag('van'); if (van) mark(van.s.x, van.s.z, '#ffffff', 5); mark(g.player.pos.x, g.player.pos.z, '#4fd6ff', 7); label(tr('YOU'), ...(px(g.player.pos.x, g.player.pos.z - 130 * f)), 15, '#bff0ff'); c.restore();
  }
}
const px = (x: number, z: number): [number, number] => [(x + HALF_WORLD) / PX, (z + HALF_WORLD) / PX];
