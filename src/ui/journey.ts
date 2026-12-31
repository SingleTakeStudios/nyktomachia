import {Language, RegionId} from '../core/enums.ts';
import {Region} from '../core/region.ts';
import {keys, language, t} from '../i18n/i18n.ts';
import {gifted, stopAt, way, type Stop} from '../world/route.ts';
import {PLACE_TIPS, TIPS} from './tips.ts';

const RAD = Math.PI / 180,
  up = (lat: number) =>
    -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD,
  $ = (id: string) => document.getElementById(id)!;
const SEEN = 'nyktomachia.tip',
  /** How long a tip stays. */ READ = 7500,
  /** The whole way at the jet's own pace; whoever loads faster gets there sooner. */ TRIP = 16000;
const away = (r: RegionId) => Region.of(r).spec.theirs === true;
type Point = readonly [number, number];
/** A place on the way, with its name. */
type Node = readonly [x: number, y: number, name: string];

/** The loading screen between two places: a map with the couple on their way, and something to read. The page stands still while a city is built, so everything that moves is an animation of the browser's own and the map is drawn only once. */
export class Journey {
  private since = performance.now();
  private moves: Animation[] = [];
  private timer = 0;
  /** Stretches from stop to stop. */ private legs = 1;
  private place: string | undefined;
  constructor(
    from: RegionId | null,
    to: RegionId,
    war: boolean,
    story: number,
    down: (ship: string) => boolean,
  ) {
    /* they have been given aircraft for the other world, and for the way there */ const gift =
      gifted(story);
    if (from === to) from = null;
    this.place = war ? PLACE_TIPS[to] : undefined;
    $('jr-to').textContent = t(Region.of(to).town);
    $('jr-from').textContent = from ? t(Region.of(from).town) : '';
    $('s-journey').classList.toggle('still', !from);
    const sky = away(to) || (from !== null && away(from)),
      ground = sky && away(to) && (!from || away(from)),
      trip = from && !sky ? way(from, to, story, down) : null;
    this.legs = trip ? trip.stops.length - 1 : 1;
    $('jr-far').textContent = !from
      ? ''
      : ground
        ? t(gift ? 'By air, under two suns' : 'By van. Nobody flies here.')
        : sky
          ? t('4 light years, give or take a parcel')
          : t('{n} km by air', {
              n: trip!.km.toLocaleString(
                language() === Language.Greek ? 'el-GR' : 'en-US',
              ),
            });
    $('jr-craft').classList.toggle('van', ground && !gift);
    $('jr-craft').classList.toggle('disc', sky && !ground && gift);
    this.tip();
    $('s-journey').onclick = () => this.tip();
    this.timer = window.setInterval(() => this.tip(), READ);
    if (ground) this.travel(from !== null, this.ground());
    else if (sky) this.travel(true, this.space(away(to)));
    else void this.map(trip?.stops ?? [stopAt(to)]);
  }

  /** The last stretch, and everything put away. Resolves when the couple have arrived. */
  async arrive() {
    const rest =
      Math.min(4400, 2400 + this.legs * 200) - (performance.now() - this.since);
    if (rest > 0) await new Promise(r => setTimeout(r, rest));
    for (const a of this.moves) {
      const left = TRIP - Number(a.currentTime ?? 0);
      if (left > 0) a.updatePlaybackRate(Math.max(1, left / 650));
    }
    await Promise.race([
      Promise.all(this.moves.map(a => a.finished.catch(() => null))),
      new Promise(r => setTimeout(r, 1000)),
    ]);
    clearInterval(this.timer);
    $('s-journey').onclick = null;
    for (const a of this.moves) a.cancel();
    $('jr-trail').replaceChildren();
  }

  private tip() {
    let text = this.place;
    this.place = undefined;
    if (!text) {
      let n = 0;
      try {
        n = Number(localStorage.getItem(SEEN)) || 0;
        localStorage.setItem(SEEN, `${(n + 1) % TIPS.length}`);
      } catch {
        n = Math.floor(Math.random() * TIPS.length);
      }
      text = TIPS[n % TIPS.length]!;
    }
    const p = $('jr-tip');
    p.innerHTML = keys(t(text));
    p.animate(
      [
        {opacity: 0, translate: '0 8px'},
        {opacity: 1, translate: '0 0'},
      ],
      {duration: 350, easing: 'ease-out'},
    );
  }

  private sheet(id: string) {
    const c = $(id) as HTMLCanvasElement,
      d = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * d;
    c.height = innerHeight * d;
    const x = c.getContext('2d')!;
    x.scale(d, d);
    x.lineCap = x.lineJoin = 'round';
    return x;
  }

  /** All stops of the way in view above the text, and the way bent from each to the next like on the map of the world. */
  private async map(stops: Stop[]) {
    const W = innerWidth,
      H = innerHeight,
      at: Point[] = [];
    for (const s of stops) {
      // always the short way round, even if that leads over the edge of the map
      const last = at.at(-1)?.[0] ?? s.lon;
      at.push([
        last + ((((s.lon - last + 180) % 360) + 360) % 360) - 180,
        up(s.lat),
      ]);
    }
    const xs = at.map(p => p[0]),
      ys = at.map(p => p[1]),
      [x0, x1, y0, y1] = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...ys),
        Math.max(...ys),
      ],
      k = Math.min(
        stops.length > 1 ? 230 : 34,
        (W * 0.56) / Math.max(1, x1 - x0),
        (H * 0.32) / Math.max(0.5, y1 - y0),
      ),
      mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2;
    const X = (x: number) => (x - mx) * k + W / 2,
      Y = (y: number) => (y - my) * k + H * 0.29,
      c = this.sheet('jr-map');
    c.fillStyle = '#0e3048';
    c.fillRect(0, 0, W, H);
    const pins = at.map((p): Point => [X(p[0]), Y(p[1])]),
      nodes = pins.map((p, i): Node => [...p, t(stops[i]!.name)]);
    this.travel(
      pins.length > 1,
      pins.length > 1
        ? pins
            .slice(1)
            .flatMap((b, i) => this.bend(pins[i]!, b).slice(i ? 1 : 0))
        : pins,
      nodes,
    );
    const land = (await import('./world.json')).default as number[][],
      path = new Path2D();
    for (const r of land) {
      let x = 0,
        y = 0;
      for (let i = 0; i < r.length; i += 2) {
        x += r[i]!;
        y += r[i + 1]!;
        const v = up(Math.max(-84, Math.min(84, y / 1000)));
        if (i) path.lineTo(x / 1000, v);
        else path.moveTo(x / 1000, v);
      }
      path.closePath();
    }
    for (
      let o = Math.ceil((mx - W / 2 / k - 180) / 360) * 360;
      o < mx + W / 2 / k + 180;
      o += 360
    ) {
      c.save();
      c.translate(X(o), Y(0));
      c.scale(k, k);
      c.strokeStyle = 'rgba(111,177,201,.2)';
      c.lineWidth = 9 / k;
      c.stroke(path);
      c.fillStyle = '#b4aa93';
      c.fill(path);
      c.strokeStyle = '#6fb1c9';
      c.lineWidth = 1.2 / k;
      c.stroke(path);
      c.restore();
    }
  }
  private bend(a: Point, b: Point): Point[] {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      s = dx < 0 ? -0.16 : 0.16,
      cx = (a[0] + b[0]) / 2 + dy * s,
      cy = (a[1] + b[1]) / 2 - dx * s;
    const n = Math.max(6, Math.round(40 / this.legs));
    return Array.from({length: n + 1}, (_, i) => {
      const u = i / n,
        v = 1 - u;
      return [
        v * v * a[0] + 2 * u * v * cx + u * u * b[0],
        v * v * a[1] + 2 * u * v * cy + u * u * b[1],
      ] as const;
    });
  }

  private stars(c: CanvasRenderingContext2D, high: number) {
    let q = 7;
    const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(255,${235 + rnd() * 20},${215 + rnd() * 40},${0.25 + rnd() * 0.7})`;
      c.beginPath();
      c.arc(rnd() * innerWidth, rnd() * high, 0.4 + rnd() * 1.1, 0, 7);
      c.fill();
    }
  }
  private ball(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    tones: [string, string, string],
  ) {
    const g = c.createRadialGradient(
      x - r * 0.4,
      y - r * 0.4,
      r * 0.1,
      x,
      y,
      r,
    );
    g.addColorStop(0, tones[0]);
    g.addColorStop(0.6, tones[1]);
    g.addColorStop(1, tones[2]);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  /** From one world to the other. */
  private space(out: boolean): Point[] {
    const W = innerWidth,
      H = innerHeight,
      c = this.sheet('jr-map'),
      u = Math.min(W, H);
    c.fillStyle = '#070b16';
    c.fillRect(0, 0, W, H);
    this.stars(c, H);
    const earth: Point = [W * 0.16, H * 0.38],
      theirs: Point = [W * 0.84, H * 0.26];
    this.ball(c, ...earth, u * 0.1, ['#9fd4ee', '#2f78ad', '#0b2238']);
    this.ball(c, ...theirs, u * 0.14, ['#ffd0b0', '#a4527c', '#2a1236']);
    c.strokeStyle = 'rgba(255,214,170,.55)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(...theirs, u * 0.23, u * 0.045, -0.35, -0.35, Math.PI + 0.35);
    c.stroke();
    const line = this.bend(
      [earth[0] + u * 0.13, earth[1] - u * 0.03],
      [theirs[0] - u * 0.25, theirs[1] + u * 0.04],
    );
    return out ? line : line.reverse();
  }
  /** Along the road on their world, under its two suns. */
  private ground(): Point[] {
    const W = innerWidth,
      H = innerHeight,
      c = this.sheet('jr-map'),
      g = c.createLinearGradient(0, 0, 0, H * 0.6);
    g.addColorStop(0, '#0a4a66');
    g.addColorStop(0.65, '#b0688a');
    g.addColorStop(1, '#f0a58c');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    this.stars(c, H * 0.22);
    this.ball(c, W * 0.7, H * 0.24, H * 0.06, [
      '#fff6e0',
      '#ffe2ae',
      '#ffcf90',
    ]);
    this.ball(c, W * 0.79, H * 0.33, H * 0.026, ['#fff', '#ffd9d0', '#ffb8a8']);
    let q = 11;
    const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (const [tone, base, tall] of [
      ['#7d4a6e', 0.48, 0.2],
      ['#43284c', 0.505, 0.13],
    ] as const) {
      c.fillStyle = tone;
      for (let x = -20; x < W + 20;) {
        const w = H * (0.02 + rnd() * 0.045),
          h = H * tall * (0.25 + rnd() * 0.75);
        c.beginPath();
        c.moveTo(x, H * base);
        c.lineTo(x, H * base - h + w / 2);
        c.arc(x + w / 2, H * base - h + w / 2, w / 2, Math.PI, 0);
        c.lineTo(x + w, H * base);
        c.fill();
        x += w * (1 + rnd() * 0.7);
      }
      c.fillRect(0, H * base - 1, W, H * 0.05);
    }
    c.fillStyle = '#1b1426';
    c.fillRect(0, H * 0.505, W, H);
    return Array.from(
      {length: 41},
      (_, i) => [W * (0.14 + (0.72 * i) / 40), H * 0.52] as const,
    );
  }

  /** The dotted way, the stops with their names, and the craft with its trail. The trail is laid down in short pieces: one that grows as a whole would stand still with the page. */
  private travel(go: boolean, way: Point[], nodes: Node[] = []) {
    const c = this.sheet('jr-way'),
      end = way.at(-1)!;
    if (go) {
      c.strokeStyle = nodes.length
        ? 'rgba(10,18,30,.75)'
        : 'rgba(247,239,223,.6)';
      c.lineWidth = 3;
      c.setLineDash([1, 9]);
      c.beginPath();
      for (const [i, p] of way.entries())
        if (i) c.lineTo(p[0], p[1]);
        else c.moveTo(p[0], p[1]);
      c.stroke();
      c.setLineDash([]);
    }
    this.names(c, nodes);
    $('jr-ring').style.translate = `${end[0]}px ${end[1]}px`;
    if (!go) return;
    const long = way.map((p, i) =>
        i ? Math.hypot(p[0] - way[i - 1]![0], p[1] - way[i - 1]![1]) : 0,
      ),
      all = long.reduce((a, b) => a + b, 0) || 1,
      how: KeyframeAnimationOptions = {
        duration: TRIP,
        easing: 'cubic-bezier(.14, .5, .3, 1)',
        fill: 'both',
      };
    let turn = 0,
      gone = 0;
    const craft: Keyframe[] = [],
      trail = $('jr-trail');
    trail.replaceChildren();
    this.moves = [];
    for (const [i, p] of way.entries()) {
      const u = way[Math.max(0, i - 1)]!,
        v = way[Math.min(way.length - 1, i + 1)]!,
        raw = Math.atan2(v[1] - u[1], v[0] - u[0]),
        from = gone / all;
      turn = i
        ? turn + Math.atan2(Math.sin(raw - turn), Math.cos(raw - turn))
        : raw;
      gone += long[i]!;
      const to = Math.min(1, gone / all);
      craft.push({
        offset: to,
        transform: `translate(${p[0]}px, ${p[1]}px) rotate(${turn}rad)`,
      });
      if (!long[i]) continue;
      const piece = document.createElement('i'),
        lie = `translate(${u[0]}px, ${u[1]}px) rotate(${Math.atan2(p[1] - u[1], p[0] - u[0])}rad)`;
      piece.style.width = `${long[i]! + 1.5}px`;
      trail.append(piece);
      this.moves.push(
        piece.animate(
          [
            {offset: 0, transform: `${lie} scaleX(0)`},
            {offset: from, transform: `${lie} scaleX(0)`},
            {offset: to, transform: `${lie} scaleX(1)`},
            {offset: 1, transform: `${lie} scaleX(1)`},
          ],
          how,
        ),
      );
    }
    craft.at(-1)!.offset = 1;
    this.moves.push($('jr-craft').animate(craft, how));
  }
  /** The stops: both ends first, and the names of the others where there is room for them. */
  private names(c: CanvasRenderingContext2D, nodes: Node[]) {
    const taken: number[][] = [],
      last = nodes.length - 1;
    c.textBaseline = 'middle';
    for (const [i, [x, y]] of nodes.entries()) {
      const end = i === 0 || i === last;
      c.beginPath();
      c.arc(x, y, end ? 6.5 : 4.5, 0, 7);
      c.fillStyle = i === last ? '#ffc83d' : '#f7efdf';
      c.fill();
      c.strokeStyle = '#0a121e';
      c.lineWidth = 2.5;
      c.stroke();
      taken.push([x - 7, y - 7, x + 7, y + 7, i]);
    }
    const order = [...nodes.keys()].sort(
      (a, b) => Number(b % last === 0) - Number(a % last === 0),
    );
    for (const i of last ? order : []) {
      const [x, y, name] = nodes[i]!,
        end = i % last === 0;
      c.font = `600 ${end ? 17 : 14}px ${getComputedStyle(document.body).fontFamily}`;
      const w = c.measureText(name).width;
      for (const [tx, ty] of [
        [x + 13, y],
        [x - 13 - w, y],
        [x - w / 2, y - 20],
        [x - w / 2, y + 20],
      ] as const) {
        const box = [tx - 3, ty - 9, tx + w + 3, ty + 9];
        if (
          taken.some(
            q =>
              q[4] !== i &&
              q[0]! < box[2]! &&
              q[2]! > box[0]! &&
              q[1]! < box[3]! &&
              q[3]! > box[1]!,
          )
        )
          continue;
        taken.push(box);
        c.strokeStyle = 'rgba(10,18,30,.88)';
        c.lineWidth = 5;
        c.strokeText(name, tx, ty);
        c.fillStyle = '#f7efdf';
        c.fillText(name, tx, ty);
        break;
      }
    }
  }
}
