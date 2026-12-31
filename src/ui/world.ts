import {RegionId} from '../core/enums.ts';
import {Region} from '../core/region.ts';
import {REGION} from '../config.ts';
import type {Game} from '../game.ts';
import {t} from '../i18n/i18n.ts';
import {liberated} from '../world/cities.ts';
import {
  ELSEWHERE,
  LEGS,
  ROUTE,
  latest,
  stopAt,
  standing,
  unlocked,
  type Stop,
  stranded,
} from '../world/route.ts';

const RAD = Math.PI / 180,
  /** Web Mercator, in degrees of longitude. */ up = (lat: number) =>
    -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD,
  WIDEST = 0.9,
  CLOSEST = 60;
const at = (s: Stop) => [s.lon, up(s.lat)] as const,
  C = {
    sea: '#0e3048',
    land: '#b4aa93',
    edge: '#6fb1c9',
    free: '#ffc83d',
    war: '#c65cff',
    shut: '#8a94a3',
    way: '#ff7a2f',
  };

/** Everything there is to see on the map. */
const PLACES = [...ROUTE, ...ELSEWHERE],
  HERE = stopAt(REGION);
const AWAY: ReadonlySet<string> = new Set(['harbour', 'factory', 'capital']);
/** The map of the world: the stops of the story, and a flight to every one that is open. */
export class WorldMap {
  pick: Stop = ROUTE[0]!;
  private c: CanvasRenderingContext2D;
  private game: Game;
  private land: Path2D | null = null;
  private view = {x: 0, y: 0, s: 1};
  private due = false;
  private changed: () => void;
  constructor(game: Game, canvas: HTMLCanvasElement, changed: () => void) {
    this.game = game;
    this.changed = changed;
    this.c = canvas.getContext('2d')!;
    let held: {x: number; y: number; moved: boolean} | null = null;
    const on = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return [
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      ] as const;
    };
    canvas.onwheel = e => {
      e.preventDefault();
      this.zoom(
        Math.exp(
          -Math.max(
            -160,
            Math.min(160, e.deltaMode ? e.deltaY * 33 : e.deltaY),
          ) * (e.ctrlKey ? 0.012 : 0.0028),
        ),
        ...on(e),
      );
    };
    canvas.onpointerdown = e => {
      if (e.button) return;
      held = {x: e.clientX, y: e.clientY, moved: false};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (!held) {
        canvas.style.cursor = this.near(...on(e)) ? 'pointer' : '';
        return;
      }
      const dx = e.clientX - held.x,
        dy = e.clientY - held.y;
      if (!held.moved && Math.hypot(dx, dy) < 5) return;
      const w = canvas.getBoundingClientRect().width;
      canvas.style.cursor = 'grabbing';
      this.pan(-dx / w, -dy / w);
      held = {x: e.clientX, y: e.clientY, moved: true};
    };
    canvas.onpointercancel = () => {
      held = null;
    };
    canvas.onpointerup = e => {
      const h = held;
      held = null;
      canvas.style.cursor = '';
      if (!h || h.moved) return;
      const s = this.near(...on(e));
      if (s) this.choose(s.id);
    };
  }
  /** Opens on the stretch that has been made, with the place the couple are in chosen. */
  open() {
    this.pick = HERE;
    this.view = {x: 27.6, y: up(39.2), s: 22};
    this.draw();
    if (this.land) return;
    void import('./world.json').then(m => {
      const p = new Path2D();
      for (const r of m.default as number[][]) {
        let x = 0,
          y = 0;
        for (let i = 0; i < r.length; i += 2) {
          x += r[i]!;
          y += r[i + 1]!;
          const v = up(Math.max(-84, Math.min(84, y / 1000)));
          if (i) p.lineTo(x / 1000, v);
          else p.moveTo(x / 1000, v);
        }
        p.closePath();
      }
      this.land = p;
      this.draw();
    });
  }
  choose(id: string) {
    this.pick = PLACES.find(s => s.id === id) ?? this.pick;
    const [x, y] = at(this.pick),
      v = this.view,
      half = 0.42 * (360 / v.s);
    if (Math.abs(x - v.x) > half || Math.abs(y - v.y) > half) {
      v.x = x;
      v.y = y;
    }
    this.draw();
    this.changed();
  }
  private down = (ship: string) => !!this.game.stats[`down_${ship}`];
  isOpen(s: Stop) {
    return !!s.region && unlocked(s.region, this.game.story, this.down);
  }
  /** The visit that a flight to `s` leads to. */
  visit(s: Stop): Region {
    return latest(s.region!, this.game.story, this.down);
  }
  isFree(s: Stop) {
    const {story} = this.game;
    return s.front
      ? liberated(s.front, story)
      : this.isOpen(s) &&
          (this.visit(s).quiet || standing(this.visit(s).id, story).free);
  }
  /** Why the couple cannot leave for `s` now, or nothing if they can. */
  barred(s: Stop): string {
    const g = this.game;
    if (s.front)
      return this.isFree(s)
        ? t(s.front.how)
        : t('Other soldiers are fighting here. Listen to the news in the van.');
    if (!s.region) return t('This part of the journey has not been made yet.');
    if (s === HERE) return t('You are here.');
    if (!this.isOpen(s)) return t('The way there is still shut.');
    if (stranded(g.story) && !AWAY.has(s.region))
      return t('There is no way off this world yet.');
    if (g.missions.active || g.missions.setPiece || g.deck.on)
      return t('Finish the current mission first');
    return g.player.down ||
      g.partner.down ||
      g.aliens.list.some(a => a.alive && a.pos.distanceTo(g.player.pos) < 90)
      ? t('Not while somebody is shooting at you.')
      : '';
  }
  state(s: Stop): string {
    if (s.front) return this.isFree(s) ? t('Freed') : t('At war');
    if (!s.region) return t('Not made yet');
    if (!this.isOpen(s)) return t('Locked');
    const to = this.visit(s),
      q = standing(to.id, this.game.story);
    return q.free
      ? t('Freed')
      : to.quiet
        ? t('Freed. The story goes on here.')
        : t('At war: mission {n} of {of}', {n: q.next, of: q.of});
  }

  zoom(by: number, u = 0.5, w = 0.5) {
    const v = this.view,
      s = Math.max(WIDEST, Math.min(CLOSEST, v.s * by)),
      k = 360 / v.s - 360 / s;
    v.x += (u - 0.5) * k;
    v.y += (w - 0.5) * k;
    v.s = s;
    this.pan(0, 0);
  }
  pan(du: number, dw: number) {
    const v = this.view;
    v.x = Math.max(-180, Math.min(180, v.x + (du * 360) / v.s));
    v.y = Math.max(-110, Math.min(135, v.y + (dw * 360) / v.s));
    if (this.due) return;
    this.due = true;
    requestAnimationFrame(() => {
      this.due = false;
      this.draw();
    });
  }
  private near(u: number, w: number) {
    const v = this.view,
      d = (s: Stop) => {
        const [x, y] = at(s);
        return Math.hypot(
          ((x - v.x) * v.s) / 360 + 0.5 - u,
          ((y - v.y) * v.s) / 360 + 0.5 - w,
        );
      },
      s = [...PLACES].sort((a, b) => d(a) - d(b))[0]!;
    return d(s) < 0.035 ? s : null;
  }

  draw() {
    const c = this.c,
      W = c.canvas.width,
      v = this.view,
      k = (W * v.s) / 360,
      X = (x: number) => (x - v.x) * k + W / 2,
      Y = (y: number) => (y - v.y) * k + W / 2,
      font = getComputedStyle(document.body).fontFamily,
      f = W / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = C.sea;
    c.fillRect(0, 0, W, W);
    if (this.land) {
      c.setTransform(k, 0, 0, k, W / 2 - v.x * k, W / 2 - v.y * k);
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(111,177,201,.22)';
      c.lineWidth = (9 * f) / k;
      c.stroke(this.land);
      c.fillStyle = C.land;
      c.fill(this.land);
      c.strokeStyle = C.edge;
      c.lineWidth = (1.4 * f) / k;
      c.stroke(this.land);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    for (const s of PLACES) {
      const [x, y] = at(s),
        px = X(x),
        py = Y(y),
        r = (s.front ? 44 : 74) * f,
        free = this.isFree(s),
        g = c.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, free ? 'rgba(255,214,102,.75)' : 'rgba(120,34,170,.6)');
      g.addColorStop(1, free ? 'rgba(255,200,61,0)' : 'rgba(120,34,170,0)');
      c.fillStyle = g;
      c.fillRect(px - r, py - r, r * 2, r * 2);
    }
    c.lineCap = 'round';
    for (const leg of LEGS) {
      const a = at(leg.a),
        b = at(leg.b),
        open = unlocked(leg.to.id, this.game.story, this.down),
        /* the short way round, so a leg over the Pacific is drawn at both edges of the map */ round =
          Math.abs(b[0] - a[0]) > 180 ? Math.sign(a[0] - b[0]) * 360 : 0;
      for (const o of round ? [0, -round] : [0]) {
        const ax = X(a[0] + o),
          ay = Y(a[1]),
          bx = X(b[0] + round + o),
          by = Y(b[1]),
          bend = 0.16;
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo(
          (ax + bx) / 2 + (by - ay) * bend,
          (ay + by) / 2 - (bx - ax) * bend,
          bx,
          by,
        );
        c.setLineDash(open ? [] : [2 * f, 11 * f]);
        c.strokeStyle = 'rgba(10,18,30,.8)';
        c.lineWidth = 8 * f;
        c.stroke();
        c.strokeStyle = open ? C.way : C.shut;
        c.lineWidth = 4.5 * f;
        c.stroke();
      }
    }
    c.setLineDash([]);
    c.textBaseline = 'middle';
    const taken: number[][] = [],
      first = (s: Stop) =>
        s === this.pick ? 0 : s === HERE ? 1 : s.region ? 2 : 3;
    for (const s of [...PLACES].sort((p, q) => first(p) - first(q))) {
      const [x, y] = at(s),
        px = X(x),
        py = Y(y),
        open = !!s.front || this.isOpen(s),
        r = (s === this.pick ? 14 : s.front ? 7 : 10) * f,
        west = s.id === RegionId.Athens || s.id === RegionId.Thessaloniki,
        name = t(s.name);
      c.beginPath();
      c.arc(px, py, r, 0, 7);
      c.fillStyle = !open ? C.shut : this.isFree(s) ? C.free : C.war;
      c.fill();
      c.strokeStyle = s === this.pick ? '#fff' : '#0a121e';
      c.lineWidth = 3.5 * f;
      c.stroke();
      if (s === HERE) {
        c.beginPath();
        c.arc(px, py, r + 8 * f, 0, 7);
        c.strokeStyle = '#4fd6ff';
        c.lineWidth = 4 * f;
        c.stroke();
      }
      c.font = `600 ${(s === this.pick ? 34 : s.front ? 22 : 28) * f}px ${font}`;
      const above = s.id === RegionId.Serres;
      c.textAlign = above ? 'center' : west ? 'right' : 'left';
      const tx = above ? px - 12 * f : px + (west ? -1 : 1) * (r + 14 * f),
        ty = py + (above ? -34 * f : s.id === RegionId.Xanthi ? 20 * f : 0);
      const w = c.measureText(name).width,
        x0 = above ? tx - w / 2 : west ? tx - w : tx,
        box = [x0 - 4 * f, ty - 15 * f, x0 + w + 4 * f, ty + 15 * f];
      if (
        taken.some(
          q =>
            q[0]! < box[2]! &&
            q[2]! > box[0]! &&
            q[1]! < box[3]! &&
            q[3]! > box[1]!,
        )
      )
        continue;
      taken.push(box);
      c.strokeStyle = 'rgba(10,18,30,.88)';
      c.lineWidth = 7 * f;
      c.strokeText(name, tx, ty);
      c.fillStyle = open ? '#f7efdf' : '#b9c1cc';
      c.fillText(name, tx, ty);
    }
  }
}
