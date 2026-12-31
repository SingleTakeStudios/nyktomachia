import {MarkerKind, TargetKind} from '../core/enums.ts';
import {CITY, HALF_WORLD} from '../config.ts';
import {cityMap} from '../world/realcity/map.ts';
import {MAILBOXES, SITES, TOWNS} from '../world/layout.ts';
import {GRID, type WorldData} from '../world/worldgen.ts';
import type {Game} from '../game.ts';
import {t as tr} from '../i18n/i18n.ts';
import type {RoutePoint} from '../world/roads.ts';
import {EDGE, HERE, RING, rim} from '../world/links.ts';
import {Region} from '../core/region.ts';
import {streetName, streetsOf, type Street} from '../world/streets.ts';
import type {RoadEdge} from '../world/roads.ts';

const CLOSEST = 16,
  N = 1024,
  PX = (HALF_WORLD * 2) / N,
  FINE = 10 / PX; // 10 m per map pixel on the island, 5 m in the cities
/** The open sea round the island goes on for ever; behind the wall of a city there is nothing to see. */
const SEA = [18, 80, 107] as const,
  BEYOND = CITY ? '#150d26' : `rgb(${SEA.join()})`,
  WIDE = 11200 / HALF_WORLD;
/** Ground colours in the cities, by the codes of realcity/map.ts. */
const COVER = [
  [176, 170, 158],
  [124, 142, 88],
  [178, 158, 120],
  [208, 200, 180],
  [128, 160, 110],
  [142, 134, 124],
  [158, 186, 200],
] as const;

/** Radar and full-screen map, both drawn from one image rendered out of the real terrain data. */
export class MapView {
  readonly image = document.createElement('canvas');
  /** The same without streets, for when they are drawn sharply on top. */ private bare =
    document.createElement('canvas');
  waypoint: [number, number] | null = null;
  route: RoutePoint[] = [];
  /** The full plan the route was cut from, for whoever is driving. `planId` changes with every new plan. */
  plan: RoutePoint[] = [];
  planId = 0;
  private mini: CanvasRenderingContext2D;
  private full: CanvasRenderingContext2D;
  private t = 0;
  private game: Game;
  private goalKey = '';
  constructor(game: Game, mini: HTMLCanvasElement, full: HTMLCanvasElement) {
    this.game = game;
    this.mini = mini.getContext('2d')!;
    this.full = full.getContext('2d')!;
    this.bake(game.world.data);
    this.streets = streetsOf(game.world.roads);
    this.boxes = game.world.roads.edges.map(e => {
      const b: Box = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < e.pts.length; i += 2) {
        const [x, y] = px(e.pts[i]!, e.pts[i + 1]!);
        grow(b, x, y);
      }
      return b;
    });
    this.controls(full);
  }
  /** All named streets, the widest first. */
  readonly streets: Street[];
  private boxes: Box[];
  private houses: {box: Box; path: Path2D}[] | null = null;
  /** The part of the full map on show: its middle in map pixels, and how much it is enlarged. */
  private view = {x: N / 2, y: N / 2, s: 1};
  private due = false;
  private controls(full: HTMLCanvasElement) {
    let held: {x: number; y: number; moved: boolean} | null = null;
    const at = (e: MouseEvent): [number, number] => {
      const r = full.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    };
    full.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        this.zoom(
          Math.exp(
            -Math.max(
              -160,
              Math.min(160, e.deltaMode ? e.deltaY * 33 : e.deltaY),
            ) * (e.ctrlKey ? 0.012 : 0.0028),
          ),
          ...at(e),
        );
      },
      {passive: false},
    );
    full.addEventListener('pointerdown', e => {
      if (e.button) return;
      held = {x: e.clientX, y: e.clientY, moved: false};
      full.setPointerCapture(e.pointerId);
    });
    full.addEventListener('pointermove', e => {
      if (!held) return;
      const dx = e.clientX - held.x,
        dy = e.clientY - held.y;
      if (!held.moved && Math.hypot(dx, dy) < 5) return;
      const w = full.getBoundingClientRect().width;
      full.style.cursor = 'grabbing';
      this.pan(-dx / w, -dy / w);
      held = {x: e.clientX, y: e.clientY, moved: true};
    });
    full.addEventListener('pointercancel', () => {
      held = null;
      full.style.cursor = '';
    });
    full.addEventListener('pointerup', e => {
      const click = held && !held.moved;
      held = null;
      full.style.cursor = '';
      if (!click) return;
      const v = this.view,
        [u, w] = at(e),
        x = (v.x + ((u - 0.5) * N) / v.s) * PX - HALF_WORLD,
        z = (v.y + ((w - 0.5) * N) / v.s) * PX - HALF_WORLD;
      this.waypoint =
        this.waypoint &&
        Math.hypot(this.waypoint[0] - x, this.waypoint[1] - z) <
          200 / Math.max(1, v.s)
          ? null
          : [x, z];
      this.t = 0;
      this.drawFull();
      this.game.audio.play('ui_ok');
    });
  }
  /** The whole map, as it looks when it is opened. */
  whole() {
    this.view = {x: N / 2, y: N / 2, s: 1 / this.reach};
    this.drawFull();
  }
  /** Enlarges the map; the place at `u`, `w` (0 to 1 across the picture) stays where it is. */
  zoom(by: number, u = 0.5, w = 0.5) {
    const v = this.view,
      s = Math.max(1 / this.reach, Math.min(CLOSEST, v.s * by)),
      k = N / v.s - N / s;
    v.x += (u - 0.5) * k;
    v.y += (w - 0.5) * k;
    v.s = s;
    this.pan(0, 0);
  }
  /** Moves the map by parts of the picture. */
  pan(du: number, dw: number) {
    const v = this.view,
      room = Math.max(0, (N * this.reach) / 2 - N / v.s / 2),
      keep = (q: number) => Math.max(N / 2 - room, Math.min(N / 2 + room, q));
    v.x = keep(v.x + (du * N) / v.s);
    v.y = keep(v.y + (dw * N) / v.s);
    if (this.due) return;
    this.due = true;
    requestAnimationFrame(() => {
      this.due = false;
      this.drawFull();
    });
  }
  /** How far the full map reaches, in halves of the world: from the jet the island is small in a wide sea. */
  private get reach() {
    return !CITY && this.game.air.flying ? WIDE : 1;
  }
  /** The plasma wall, with its gates left open or marked shut. */
  private border(c: CanvasRenderingContext2D, w: number) {
    const b = this.game.borders;
    if (!b.up) return;
    c.lineCap = 'butt';
    for (const [col, k] of [
      ['rgba(150,90,255,.35)', 3],
      ['#a97bff', 1],
    ] as const) {
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.beginPath();
      if (CITY) {
        const [x, y] = px(-EDGE, -EDGE);
        c.rect(x, y, (EDGE * 2) / PX, (EDGE * 2) / PX);
      } else c.arc(...px(0, 0), RING / PX, 0, 7);
      c.stroke();
    }
    for (const g of HERE)
      if (b.isOpen(g)) {
        const n = rim(g.x, g.z),
          [x0, y0] = px(g.x - n.nz * g.half, g.z + n.nx * g.half),
          [x1, y1] = px(g.x + n.nz * g.half, g.z - n.nx * g.half);
        c.strokeStyle = '#ffc83d';
        c.lineWidth = w * 2;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
      }
  }
  private bake(w: WorldData) {
    this.image.width = this.image.height = N;
    const c = this.image.getContext('2d')!,
      img = c.createImageData(N, N),
      city = CITY ? cityMap() : null;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const q = j * 2 * GRID + i * 2,
          h = w.height[q]!,
          s = Math.max(0.55, Math.min(1.5, 1 + (h - w.height[q + 2]!) * 0.06)),
          k = (j * N + i) * 4;
        const col =
          h < 0
            ? [22 + h * 0.4, 92 + h * 1.2, 122 + h]
            : h < 4
              ? [214, 196, 150]
              : h > 330
                ? [120 * s, 112 * s, 108 * s]
                : [
                    (142 + h * 0.06) * s,
                    (134 - h * 0.05) * s,
                    (84 + h * 0.04) * s,
                  ];
        if (city && h >= 0) {
          const g =
            COVER[
              city.ground[
                Math.floor(((j + 0.5) / N) * city.groundSize) *
                  city.groundSize +
                  Math.floor(((i + 0.5) / N) * city.groundSize)
              ]!
            ]!;
          for (let q2 = 0; q2 < 3; q2++) col[q2] = g[q2]! * s;
        }
        if (!CITY && h < 0) {
          const f = Math.min(
            1,
            Math.max(
              0,
              (Math.max(Math.abs(i / N - 0.5), Math.abs(j / N - 0.5)) - 0.36) /
                0.13,
            ),
          );
          for (let q2 = 0; q2 < 3; q2++)
            col[q2] = col[q2]! + (SEA[q2]! - col[q2]!) * f;
        }
        img.data[k] = col[0]!;
        img.data[k + 1] = col[1]!;
        img.data[k + 2] = col[2]!;
        img.data[k + 3] = 255;
      }
    c.putImageData(img, 0, 0);
    c.lineCap = 'round';
    c.fillStyle = '#8d8a84';
    if (!CITY)
      for (const t of TOWNS) {
        const [x, y] = px(
          t.x - (t.cols * t.block) / 2,
          t.z - (t.rows * t.block) / 2,
        );
        c.fillRect(x, y, (t.cols * t.block) / PX, (t.rows * t.block) / PX);
      }
    this.bare.width = this.bare.height = N;
    this.bare.getContext('2d')!.drawImage(this.image, 0, 0);
    this.roads(c, this.game.world.roads.edges, 1);
  }
  /** Streets with a dark edge. `s` is how much the picture is enlarged: the edge stays thin. */
  private roads(
    c: CanvasRenderingContext2D,
    edges: readonly RoadEdge[],
    s: number,
  ) {
    c.lineCap = c.lineJoin = 'round';
    for (const [st, w2] of [
      ['#3a3632', 3.2],
      ['#f5ecd8', 1.8],
    ] as const) {
      c.strokeStyle = st;
      for (const e of edges) {
        if (CITY && e.walk && w2 > 2) continue;
        c.lineWidth = CITY
          ? ((e.half * 2) / PX) * (e.walk ? 0.5 : 0.8) + ((w2 - 1.8) * 0.5) / s
          : ((e.urban ? w2 * 0.62 : w2) - 1.8) / s + (e.urban ? 1.4 : 1.8);
        c.beginPath();
        for (let i = 0; i < e.pts.length; i += 2) {
          const [x, y] = px(e.pts[i]!, e.pts[i + 1]!);
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        c.stroke();
      }
    }
  }
  /** The outlines of the buildings of a real city, in squares of 64 map pixels. Made the first time someone looks closely. */
  private blocks() {
    if (this.houses) return this.houses;
    const m = cityMap(),
      all = new Map<number, {box: Box; path: Path2D}>();
    for (let i = 0, at = 0; i < m.bld.length; i += 3) {
      const n = m.bld[i]!,
        [x0, y0] = px(m.corner[at]! / 10, m.corner[at + 1]! / 10),
        key = Math.floor(x0 / 64) * 64 + Math.floor(y0 / 64);
      let q = all.get(key);
      if (!q)
        all.set(
          key,
          (q = {
            box: [Infinity, Infinity, -Infinity, -Infinity],
            path: new Path2D(),
          }),
        );
      for (let k = 0; k < n; k++, at += 2) {
        const [x, y] = px(m.corner[at]! / 10, m.corner[at + 1]! / 10);
        grow(q.box, x, y);
        if (k) q.path.lineTo(x, y);
        else q.path.moveTo(x, y);
      }
      q.path.closePath();
    }
    return (this.houses = [...all.values()]);
  }
  update(dt: number) {
    const g = this.game,
      p = g.player.pos,
      goal = this.waypoint
        ? {x: this.waypoint[0], z: this.waypoint[1]}
        : g.missions.goal;
    if (
      this.waypoint &&
      Math.hypot(this.waypoint[0] - p.x, this.waypoint[1] - p.z) <
        (g.player.vehicle?.spec.air ? 160 : g.player.vehicle ? 14 : 20)
    )
      this.arrive();
    const key = goal
      ? `${Math.round(goal.x / 8)},${Math.round(goal.z / 8)}`
      : '';
    this.t -= dt;
    // One stable plan per goal: it only gets shorter as we go, and is redrawn when we stray from it.
    if (
      key !== this.goalKey ||
      (this.t <= 0 && this.route.length > 1 && this.stray(p.x, p.z) > 26)
    ) {
      this.t = 1.2;
      this.goalKey = key;
      this.planId++;
      const v = g.player.vehicle;
      this.route = this.plan =
        goal && !v?.spec.air && !g.deck.on
          ? g.world.roads.route(
              p.x,
              p.z,
              goal.x,
              goal.z,
              v ? v.s.yaw : undefined,
            )
          : [];
    }
    this.drawMini();
  }
  /** Reached the player's own marker, or as near as the road goes. */
  arrive() {
    this.waypoint = null;
  }
  /** Trims the part already driven and returns the distance to what is left. */
  private stray(x: number, z: number): number {
    let bd = Infinity,
      bi = 0,
      at: RoutePoint = this.route[0]!;
    for (let i = 0; i < this.route.length - 1; i++) {
      const a = this.route[i]!,
        b = this.route[i + 1]!,
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = Math.min(
          1,
          Math.max(
            0,
            ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1),
          ),
        ),
        d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (d < bd - 0.01) {
        bd = d;
        bi = i;
        at = [a[0] + dx * t, a[1] + dz * t, a[2], a[3]];
      }
    }
    this.t = 0.3;
    this.route = [at, ...this.route.slice(bi + 1)];
    return bd;
  }
  private drawMini() {
    const c = this.mini,
      g = this.game,
      S = c.canvas.width,
      h = S / 2,
      p = g.player.pos,
      v = g.player.vehicle,
      zoom =
        (g.deck.on
          ? 11
          : v?.spec.air && !v.s.grounded
            ? 0.9
            : v
              ? 2.6 - Math.min(1.1, Math.abs(v.speed) / 40)
              : 4.2) / FINE,
      a = g.cam.yaw + (g.compass?.off ?? 0);
    c.save();
    c.clearRect(0, 0, S, S);
    c.beginPath();
    c.arc(h, h, h - 3, 0, 7);
    c.clip();
    c.fillStyle = BEYOND;
    c.fillRect(0, 0, S, S);
    c.translate(h, h);
    c.rotate(a + Math.PI);
    c.scale(zoom, zoom);
    const [ox, oy] = px(p.x, p.z);
    c.translate(-ox, -oy);
    if (g.deck.on) {
      c.fillStyle = '#0d0a18';
      c.fillRect(ox - S, oy - S, S * 2, S * 2);
      c.lineWidth = 0.25;
      c.strokeStyle = '#3df5e6';
      for (const [x, z, w, d] of g.deck.plan) {
        const [a1, b1] = px(x, z);
        c.fillStyle = '#3a2c62';
        c.fillRect(a1, b1, w / PX, d / PX);
        c.strokeRect(a1, b1, w / PX, d / PX);
      }
    } else {
      c.drawImage(this.image, 0, 0);
      this.border(c, 3 / zoom);
    }
    this.line(c, 3.4 / Math.sqrt(zoom));
    c.restore();
    const blip = (
      x: number,
      z: number,
      draw: (sx: number, sy: number) => void,
      clampIt = false,
    ) => {
      const dx = ((x - p.x) / PX) * zoom,
        dy = ((z - p.z) / PX) * zoom,
        co = Math.cos(a + Math.PI),
        si = Math.sin(a + Math.PI);
      let sx = dx * co - dy * si,
        sy = dx * si + dy * co;
      const d = Math.hypot(sx, sy),
        m = h - 14;
      if (d > m) {
        if (!clampIt) return;
        sx *= m / d;
        sy *= m / d;
      }
      draw(h + sx, h + sy);
    };
    const dot = (col: string, r: number) => (x: number, y: number) => {
      c.fillStyle = '#0c1420';
      c.beginPath();
      c.arc(x, y, r + 1.8, 0, 7);
      c.fill();
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    for (const m of MAILBOXES)
      blip(m.x, m.z, (x, y) => {
        c.fillStyle = '#0c1420';
        c.fillRect(x - 6, y - 6, 12, 12);
        c.fillStyle = '#ff7a2f';
        c.fillRect(x - 4.4, y - 4.4, 8.8, 8.8);
      });
    for (const al of g.aliens.list)
      if (al.alive && !al.hidden) blip(al.pos.x, al.pos.z, dot('#ff4d6d', 4));
    for (const x of g.air.targets)
      if (
        !x.dead &&
        (x.kind === TargetKind.Saucer || x.kind === TargetKind.Fighter)
      )
        blip(x.pos.x, x.pos.z, dot('#ff4d6d', 4));
    const jet = g.vehicles.byTag('jet');
    if (jet && jet !== v) blip(jet.s.x, jet.s.z, dot('#ffffff', 5));
    blip(g.partner.pos.x, g.partner.pos.z, dot('#4fd6ff', 4.5), true);
    const van = g.vehicles.byTag('van');
    if (van && van !== v) blip(van.s.x, van.s.z, dot('#ffffff', 4));
    for (const m of g.memory?.lost
      ? []
      : g.missions.job
        ? [g.missions.goal!]
        : [...g.missions.markers, ...(g.calls?.markers ?? [])])
      blip(
        m.x,
        m.z,
        dot(
          m.kind === MarkerKind.Danger
            ? '#ff4d6d'
            : m.kind === MarkerKind.Start
              ? '#ffc83d'
              : '#ffe08a',
          7,
        ),
        true,
      );
    if (this.waypoint) blip(...this.waypoint, dot('#d08bff', 6), true);
    if (g.air.flying && g.borders.up)
      for (const s of g.borders.fleet.ships)
        if (s.mesh.visible)
          blip(
            s.spec.x,
            s.spec.z,
            dot(s.spec.door ? '#ffc83d' : '#b06bff', 6),
            s.spec.door && g.borders.fleet.exposed,
          );
    if (g.air.flying && g.borders.up)
      for (const q of HERE)
        if (g.borders.isOpen(q)) blip(q.x, q.z, dot('#ffc83d', 5), true);
    c.save();
    c.translate(h, h);
    c.rotate(g.cam.yaw - (v ? v.s.yaw : g.player.yaw));
    c.fillStyle = '#fff';
    c.strokeStyle = '#0c1420';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(0, -11);
    c.lineTo(8, 9);
    c.lineTo(0, 4);
    c.lineTo(-8, 9);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
  }
  private line(c: CanvasRenderingContext2D, w: number) {
    if (this.route.length < 2 || this.game.memory?.lost) return;
    c.lineJoin = c.lineCap = 'round';
    for (const [st, k] of [
      ['#1a1206', 1.9],
      ['#ffc83d', 1],
    ] as const) {
      c.strokeStyle = st;
      c.lineWidth = w * k;
      c.beginPath();
      this.route.forEach(([x, z], i) => {
        const [a, b] = px(x, z);
        if (i) c.lineTo(a, b);
        else c.moveTo(a, b);
      });
      c.stroke();
    }
  }
  drawFull() {
    const c = this.full,
      g = this.game,
      S = c.canvas.width,
      k = S / N,
      v = this.view,
      s = v.s,
      f = 1 / s,
      far = s < 0.6,
      half = N / 2 / s,
      seen: Box = [v.x - half, v.y - half, v.x + half, v.y + half],
      font = getComputedStyle(document.body).fontFamily,
      taken: Box[] = [];
    c.save();
    c.scale(k, k);
    c.fillStyle = BEYOND;
    c.fillRect(0, 0, N, N);
    c.translate(N / 2, N / 2);
    c.scale(s, s);
    c.translate(-v.x, -v.y);
    c.drawImage(s > 1.4 ? this.bare : this.image, 0, 0);
    if (s > 1.4) {
      if (CITY && s > 2.5) {
        c.fillStyle = '#978d80';
        c.strokeStyle = '#6f675d';
        c.lineWidth = 0.8 * f;
        for (const h of this.blocks())
          if (meet(h.box, seen)) {
            c.fill(h.path);
            if (s > 5) c.stroke(h.path);
          }
      }
      this.roads(
        c,
        g.world.roads.edges.filter((_, i) => meet(this.boxes[i]!, seen)),
        s,
      );
    }
    this.border(c, 2.5 * f);
    this.line(c, 4 * f);
    c.textAlign = 'center';
    c.lineJoin = 'round';
    /** Text keeps its size on the screen. `dy` is in screen units too. */
    const text = (
      t: string,
      x: number,
      y: number,
      size: number,
      col: string,
      dy = 0,
      turn = 0,
      edge = 'rgba(10,18,30,.85)',
    ) => {
      c.save();
      c.setTransform(
        k,
        0,
        0,
        k,
        (N / 2 + (x - v.x) * s) * k,
        (N / 2 + (y - v.y) * s) * k,
      );
      c.rotate(turn);
      c.font = `600 ${size}px ${font}`;
      c.strokeStyle = edge;
      c.lineWidth = size / 4;
      c.strokeText(t, 0, dy);
      c.fillStyle = col;
      c.fillText(t, 0, dy);
      const w = c.measureText(t).width / 2;
      c.restore();
      return w;
    };
    const label = (
      t: string,
      x: number,
      y: number,
      size: number,
      col = '#fff',
      dy = 0,
    ) => {
      if (far) size *= 0.85;
      const w = text(t, x, y, size, col, dy);
      taken.push([
        x - (w + 4) * f,
        y + (dy - size) * f,
        x + (w + 4) * f,
        y + (dy + size * 0.4) * f,
      ]);
    };
    for (const m of MAILBOXES) {
      const [x, y] = px(m.x, m.z),
        q = Math.min(1, f);
      c.fillStyle = '#0c1420';
      c.fillRect(x - 6 * q, y - 6 * q, 12 * q, 12 * q);
      c.fillStyle = g.visited.has(m.id) ? '#ff7a2f' : '#9a9690';
      c.fillRect(x - 4.5 * q, y - 4.5 * q, 9 * q, 9 * q);
    }
    if (g.borders.up)
      for (const q of HERE)
        if (CITY || far) {
          const n = rim(q.x, q.z),
            open = g.borders.isOpen(q),
            d =
              (CITY ? (n.nx ? (q.to ? 420 : 640) : 170) : 2600) *
              (CITY ? f : 1);
          label(
            q.to
              ? tr(open ? 'To {place}' : '{place}: closed', {
                  place: tr(Region.of(q.to).town),
                })
              : tr('{place}: closed', {place: tr('Athens')}),
            ...px(q.x - n.nx * d, q.z - n.nz * d + (q.to ? 0 : 210 * f)),
            CITY ? 26 : 34,
            open ? '#ffc83d' : '#c3a5ff',
            q.to && !open ? 38 : 0 /* below the ship that holds the gate */,
          );
        }
    for (const t of TOWNS)
      if (!far || t.id === 'port') {
        const [x, y] = px(t.x, CITY ? t.z : t.z - (t.rows * t.block) / 2);
        label(
          g.wordless || g.memory?.lost ? '?' : tr(t.name),
          x,
          y,
          t.id === 'port' ? (far ? 34 : 25) : CITY ? 17 : 20,
          '#fff',
          CITY ? 0 : -10,
        );
      }
    for (const q of SITES)
      if (
        !far &&
        (q.model || CITY) &&
        q.id !== 'depot' &&
        !q.id.startsWith('spire')
      )
        label(
          g.wordless || g.memory?.lost ? '?' : tr(q.name),
          ...px(q.x, q.z),
          15,
          '#ffe6bf',
          26,
        );
    if (s >= 1.5) this.names(c, seen, font, taken, text);
    const mark = (x: number, z: number, col: string, r: number) => {
      const [a, b] = px(x, z);
      c.beginPath();
      c.arc(a, b, r * f, 0, 7);
      c.fillStyle = col;
      c.strokeStyle = '#0c1420';
      c.lineWidth = 3 * f;
      c.stroke();
      c.fill();
    };
    if (g.borders.up)
      for (const q of g.borders.fleet.ships)
        if (q.mesh.visible) mark(q.spec.x, q.spec.z, '#b06bff', 11);
    for (const m of g.memory?.lost
      ? []
      : g.missions.job
        ? [g.missions.goal!]
        : [...g.missions.markers, ...(g.calls?.markers ?? [])])
      mark(m.x, m.z, m.kind === MarkerKind.Danger ? '#ff4d6d' : '#ffc83d', 8);
    if (this.waypoint) mark(...this.waypoint, '#d08bff', 8);
    const van = g.vehicles.byTag('van');
    if (van) mark(van.s.x, van.s.z, '#ffffff', 5);
    if (!g.compass?.on || g.compass.sure > 0) {
      mark(g.player.pos.x, g.player.pos.z, '#4fd6ff', 7);
      label(
        tr('YOU'),
        ...px(g.player.pos.x, g.player.pos.z),
        15,
        '#bff0ff',
        -13,
      );
    }
    c.restore();
  }
  /** Street names, the wide streets first and the lanes only from close by. Each lies along a straight part of its street, clear of all other text. */
  private names(
    c: CanvasRenderingContext2D,
    seen: Box,
    font: string,
    taken: Box[],
    text: (
      t: string,
      x: number,
      y: number,
      size: number,
      col: string,
      dy: number,
      turn: number,
      edge: string,
    ) => void,
  ) {
    const s = this.view.s,
      f = 1 / s,
      spots = new Map<string, [number, number][]>();
    c.save();
    let last = 0;
    for (const st of this.streets) {
      if (s < (st.half >= 5 ? 1.5 : st.half >= 4 ? 2.6 : 4.5)) continue;
      const a = px(st.box[0], st.box[1]),
        b = px(st.box[2], st.box[3]);
      if (!meet([...a, ...b], seen)) continue;
      const size = st.half >= 5 ? 17 : st.half >= 4 ? 15.5 : 14.5,
        name = this.game.wordless ? '· · ·' : streetName(st);
      if (size !== last) {
        c.font = `600 ${size}px ${font}`;
        last = size;
      }
      const w = c.measureText(name).width * f,
        near = spots.get(name) ?? [],
        at: number[] = [0],
        P: [number, number][] = [];
      spots.set(name, near);
      for (let i = 0; i < st.pts.length; i += 2) {
        P.push(px(st.pts[i]!, st.pts[i + 1]!));
        if (i)
          at.push(
            at[at.length - 1]! +
              Math.hypot(
                P[P.length - 1]![0] - P[P.length - 2]![0],
                P[P.length - 1]![1] - P[P.length - 2]![1],
              ),
          );
      }
      const len = at[at.length - 1]!;
      if (len < w * 1.05) continue;
      const point = (d: number): [number, number] => {
        let i = 1;
        while (i < at.length - 1 && at[i]! < d) i++;
        const q = (d - at[i - 1]!) / (at[i]! - at[i - 1]! || 1),
          [x0, y0] = P[i - 1]!,
          [x1, y1] = P[i]!;
        return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q];
      };
      const free = len - w,
        step = Math.max(24 * f, free / 60),
        tries = Math.floor(free / step); // from the middle of the street outwards
      for (let n = 0; n <= tries; n++) {
        const from = free / 2 + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * step;
        if (from < 0 || from > free) continue;
        const p = point(from),
          q = point(from + w),
          m = point(from + w / 2),
          x = (p[0] + q[0]) / 2,
          y = (p[1] + q[1]) / 2,
          h = size * 0.75 * f;
        if (
          Math.min(p[0], q[0]) < seen[0] ||
          Math.min(p[1], q[1]) < seen[1] ||
          Math.max(p[0], q[0]) > seen[2] ||
          Math.max(p[1], q[1]) > seen[3] ||
          Math.hypot(m[0] - x, m[1] - y) > size * 0.22 * f ||
          Math.hypot(q[0] - p[0], q[1] - p[1]) < w * 0.96 ||
          near.some(
            o => Math.hypot(o[0] - x, o[1] - y) < Math.max(330 * f, w * 1.6),
          )
        )
          continue;
        const cells: Box[] = [],
          parts = Math.max(1, Math.ceil(w / (h * 2)));
        for (let i = 0; i <= parts; i++) {
          const cx = p[0] + ((q[0] - p[0]) * i) / parts,
            cy = p[1] + ((q[1] - p[1]) * i) / parts;
          cells.push([cx - h, cy - h, cx + h, cy + h]);
        }
        if (cells.some(o => taken.some(t => meet(o, t)))) continue;
        let turn = Math.atan2(q[1] - p[1], q[0] - p[0]);
        if (turn > Math.PI / 2 || turn <= -Math.PI / 2) turn += Math.PI;
        text(
          name,
          x,
          y,
          size,
          '#2c2620',
          size * 0.34,
          turn,
          'rgba(250,244,230,.92)',
        );
        taken.push(...cells);
        near.push([x, y]);
      }
    }
    c.restore();
  }
}
type Box = [x0: number, y0: number, x1: number, y1: number];
const meet = (a: Box, b: Box) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const grow = (b: Box, x: number, y: number) => {
  b[0] = Math.min(b[0], x);
  b[1] = Math.min(b[1], y);
  b[2] = Math.max(b[2], x);
  b[3] = Math.max(b[3], y);
};
const px = (x: number, z: number): [number, number] => [
  (x + HALF_WORLD) / PX,
  (z + HALF_WORLD) / PX,
];
