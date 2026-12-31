import {HeroId} from '../core/enums.ts';
import * as THREE from 'three';
import {MACH} from '../entities/flight.ts';
import type {Game} from '../game.ts';
import {euros, keys, t} from '../i18n/i18n.ts';
import {placeName} from '../world/layout.ts';
import {streetAt, streetName, type Street} from '../world/streets.ts';
import {MapView} from './map.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** In-game overlay. Reads game state every frame and only touches the DOM when a value changed. */
export class Hud {
  readonly map: MapView;
  private game: Game;
  private cache = new Map<string, string>();
  private hintT = 0;
  private placeT = 0;
  private place = '';
  private street: Street | null = null;
  private bannerT = 0;
  private hitT = 0;
  private v = new THREE.Vector3();
  private warnT = 0;
  private promoT = 0;
  constructor(game: Game) {
    this.game = game;
    this.map = new MapView(
      game,
      $<HTMLCanvasElement>('radar'),
      $<HTMLCanvasElement>('bigmap'),
    );
    game.events.on('toast', e => this.toast(e.text, e.tone));
    game.events.on('checkpoint', () =>
      this.toast(t('Checkpoint reached'), 'info'),
    );
  }
  show(on: boolean) {
    $('hud').classList.toggle('on', on);
  }
  private set(
    id: string,
    prop: 'text' | 'html' | 'width' | 'class' | 'transform',
    val: string,
  ) {
    const k = id + prop;
    if (this.cache.get(k) === val) return;
    this.cache.set(k, val);
    const e = $(id);
    if (prop === 'text') e.textContent = val;
    else if (prop === 'html') e.innerHTML = val;
    else if (prop === 'width') e.style.width = val;
    else if (prop === 'class') e.className = val;
    else e.style.transform = val;
  }

  /** Clears transient messages so nothing leaks from one session into the next. */
  reset() {
    this.hintT = this.bannerT = this.warnT = this.promoT = 0;
    $('promo').className = '';
    $('hint').classList.remove('on');
    $('banner').className = '';
    $('toasts').replaceChildren();
    this.map.waypoint = null;
  }

  subtitle(who: string, text: string, tone: HeroId | 'radio' = 'radio') {
    const on = this.game.settings.subtitles && text;
    $('subs').className = on ? `on ${tone}` : '';
    if (on) {
      $('subs-who').textContent = who;
      $('subs-text').textContent = text;
    }
  }
  /** Name card over a cutscene; empty text hides it. */
  card(title: string, sub: string) {
    $('card').classList.toggle('on', title !== '');
    if (title) {
      $('card-t').textContent = title;
      $('card-s').textContent = sub;
    }
  }
  hint(text: string) {
    this.set('hint', 'html', keys(text));
    $('hint').classList.add('on');
    this.hintT = 11;
  }
  toast(text: string, tone: 'good' | 'bad' | 'info' = 'info') {
    const d = document.createElement('div');
    d.className = `toast ${tone}`;
    d.textContent = text;
    $('toasts').append(d);
    setTimeout(() => d.classList.add('out'), 3400);
    setTimeout(() => d.remove(), 3900);
    while ($('toasts').childElementCount > 4)
      $('toasts').firstElementChild!.remove();
  }
  banner(title: string, sub: string) {
    $('banner-t').textContent = title;
    $('banner-s').textContent = sub;
    $('banner').className = 'on';
    this.bannerT = 4.6;
  }
  /** A mission title is on screen. */
  get titled() {
    return this.bannerT > 0;
  }
  /** Their new rank, and what experience is worth to them by now. */
  promotion() {
    const c = this.game.career;
    $('promo-i').innerHTML = c.army.insignia(c.now.level);
    $('promo-w').textContent = t(c.now.level > 1 ? 'Promoted' : 'Enlisted');
    $('promo-n').textContent = t(c.now.rank);
    $('promo-t').textContent = t(
      '{army}, level {n}. Both of you: +{h} health, +{d}% gun damage',
      {
        army: t(c.army.name),
        n: c.level,
        h: c.health,
        d: Math.round((c.power - 1) * 100),
      },
    );
    $('promo').className = 'on';
    this.promoT = 5.2;
  }
  complete(title: string, cash: number) {
    this.toast(
      cash
        ? t('{title} complete: {pay}', {title, pay: euros(cash)})
        : t('{title} complete', {title}),
      'good',
    );
  }
  warn(text: string) {
    this.set('warn', 'text', text);
    this.warnT = 0.3;
  }
  hitmarker(kill: boolean) {
    this.hitT = 0.14;
    this.set('cross-hit', 'class', kill ? 'on kill' : 'on');
  }

  update(dt: number) {
    const g = this.game,
      p = g.player,
      a = g.arsenal,
      ms = g.missions,
      v = p.vehicle;
    this.map.update(dt);
    if ((this.hintT -= dt) < 0) $('hint').classList.remove('on');
    if ((this.bannerT -= dt) < 0) $('banner').className = '';
    if ((this.hitT -= dt) < 0) this.set('cross-hit', 'class', '');
    if ((this.warnT -= dt) < 0) this.set('warn', 'text', '');
    if ((this.placeT -= dt) < 0) {
      this.placeT = 0.5;
      this.street =
        g.deck.on || g.air.flying || p.canopy
          ? null
          : streetAt(this.map.streets, p.pos.x, p.pos.z, this.street);
      this.set(
        'street',
        'text',
        this.street && !g.wordless ? streetName(this.street) : '',
      );
      const n = g.deck.on
        ? t('Mothership')
        : g.orbit?.on
          ? t('Space')
          : g.wordless
            ? '· · ·'
            : t(placeName(p.pos.x, p.pos.z));
      if (n !== this.place) {
        this.place = n;
        this.set('place', 'text', n);
        const e = $('place');
        e.classList.remove('pop');
        void e.offsetWidth;
        e.classList.add('pop');
      }
    }
    this.set('hp', 'width', `${(p.health / p.maxHealth) * 100}%`);
    this.set('ar', 'width', `${p.armor}%`);
    this.set('hpbox', 'class', p.health < 30 ? 'low' : '');
    this.set('me-name', 'text', p.name);
    const c = g.career;
    if ((this.promoT -= dt) < 0) $('promo').className = '';
    this.set('rank', 'class', c.enlisted ? 'on' : '');
    if (c.enlisted) {
      const w = c.now;
      this.set('rank-i', 'html', c.army.insignia(w.level));
      this.set('rank-n', 'text', t(w.rank));
      this.set(
        'rank-l',
        'text',
        `${t('Level {n}', {n: c.level})}${w.need ? `, ${w.into}/${w.need} XP` : ''}`,
      );
      this.set(
        'rank-h',
        'text',
        c.recruited
          ? t('UN Army. In Greece: {rank}', {rank: t(c.home.rank)})
          : '',
      );
      this.set('rank-x', 'text', c.recent ? `+${c.recent}` : '');
      this.set('rank-p', 'width', `${w.need ? (w.into / w.need) * 100 : 100}%`);
    }
    this.set(
      'mate-name',
      'text',
      g.partner.down
        ? t('{name} is down', {name: g.partner.name})
        : g.partner.name,
    );
    this.set(
      'mate-hp',
      'width',
      `${(g.partner.health / g.partner.maxHealth) * 100}%`,
    );
    this.set('mate', 'class', g.partner.down ? 'down' : '');
    this.set('bond', 'width', `${g.bond}%`);
    this.set(
      'bondbox',
      'class',
      g.bond >= 100 ? 'full' : g.overdrive > 0 ? 'burn' : '',
    );
    this.set('cash', 'text', euros(g.cash));
    const h = g.world.sky.hour;
    this.set(
      'clock',
      'text',
      `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`,
    );
    this.set(
      'threat',
      'html',
      g.invaded
        ? Array.from(
            {length: 5},
            (_, i) =>
              `<i class="${i < Math.round(g.aliens.threat) ? 'on' : ''}"></i>`,
          ).join('')
        : '',
    );
    this.set('gun', 'class', a.unarmed ? 'off' : '');
    if (!a.unarmed) {
      this.set('gun-name', 'text', t(a.spec.name));
      this.set(
        'gun-ammo',
        'html',
        a.reloading > 0
          ? t('reloading')
          : g.overdrive > 0
            ? t('free')
            : g.settings.cheatAmmo
              ? '∞'
              : `${a.loaded[a.current]}<small>${a.reserve[a.current]}</small>`,
      );
      this.set(
        'nades',
        'text',
        a.grenades ? `${t('Grenades')} ${a.grenades}` : '',
      );
    }
    this.set('speed', 'class', v ? 'on' : '');
    if (v) {
      this.set('speed-n', 'text', String(Math.round(Math.abs(v.speed) * 3.6)));
      this.set(
        'speed-v',
        'text',
        v.spec.air && v.speed > MACH
          ? t('Mach {n}', {n: (v.speed / MACH).toFixed(1)})
          : t(v.spec.name),
      );
      this.set(
        'speed-hp',
        'width',
        `${Math.max(0, (v.health / v.spec.health) * 100)}%`,
      );
      this.set('nitro-n', 'width', `${v.nitro.tank * 100}%`);
      this.set(
        'nitro',
        'class',
        v.nitro.on ? 'on' : v.nitro.tank < 0.08 ? 'dry' : '',
      );
    }
    const o = ms.objective,
      way = v?.spec.air ? this.map.waypoint : null,
      on = way || !g.air.flying || ms.goal ? null : g.borders.onward,
      goal = way ? {x: way[0], z: way[1], r: 0} : on ? {...on, r: 0} : ms.goal,
      d = goal
        ? Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) * (g.reach?.far ?? 1)
        : 0;
    this.set('obj', 'text', g.memory?.fade(o) ?? o);
    this.set(
      'obj-d',
      'text',
      goal && d > 6 && !g.memory?.lost
        ? d > 950
          ? `${(d / 1000).toFixed(1)} ${t('km')}`
          : `${Math.round(d / 5) * 5} ${t('m')}`
        : '',
    );
    this.set(
      'timer',
      'text',
      ms.timer > 0
        ? `${Math.floor(ms.timer / 60)}:${String(Math.floor(ms.timer % 60)).padStart(2, '0')}`
        : '',
    );
    this.set('timer', 'class', ms.timer > 0 && ms.timer < 15 ? 'hot' : '');
    this.set(
      'noise',
      'class',
      ms.listening
        ? `on ${ms.listening} ${ms.listening === 'hush' ? (ms.noise > 66 ? 'hot' : '') : ms.noise < 30 ? 'hot' : ''}`
        : '',
    );
    if (ms.listening) {
      this.set(
        'noise-t',
        'text',
        t(ms.listening === 'hush' ? 'Noise' : 'Music'),
      );
      this.set('noise-n', 'width', `${ms.noise}%`);
    }
    this.set(
      'cond',
      'text',
      ms.showCondition ? `${t('Parcel')} ${Math.round(ms.condition)}%` : '',
    );
    this.set(
      'cross',
      'class',
      !a.unarmed && !p.down && (p.aiming || !v)
        ? p.aiming
          ? 'on aim'
          : 'on'
        : '',
    );
    this.set('prompt', 'html', keys(g.prompt));
    const boss = g.aliens.boss;
    this.set('boss', 'class', boss ? 'on' : '');
    if (boss)
      this.set(
        'boss-hp',
        'width',
        `${(boss.health / (boss.spec.health * g.difficulty.alienHealth)) * 100}%`,
      );
    const st = g.aliens.structures.find(
      s => s.pos.distanceTo(p.pos) < (g.deck.on ? 30 : 90),
    );
    if (!boss && st) {
      this.set('boss', 'class', 'on spire');
      this.set('boss-hp', 'width', `${(st.health / st.max) * 100}%`);
    }
    this.set(
      'boss-n',
      'text',
      t(
        boss
          ? boss.spec.boss!
          : g.deck.on
            ? 'Backup generator'
            : st?.id.startsWith('clamp')
              ? 'Clamp'
              : 'Terraforming spire',
      ),
    );
    this.set('downed', 'class', p.down ? 'on' : '');
    if (p.down)
      this.set(
        'downed-t',
        'text',
        g.partner.down || g.parted?.apart
          ? ''
          : t('{name} is coming. Hang on.', {name: g.partner.name}),
      );
    this.pointer(
      g.memory?.lost
        ? null
        : goal && g.compass?.on
          ? {...goal, ...g.compass.lie(goal), y: undefined}
          : goal,
      d,
    );
    this.cockpit();
  }
  /** Flying: where the nose points, and a box around whatever the missiles are locked on. */
  private cockpit() {
    const g = this.game,
      j = g.air.jet,
      put = (id: string, p: THREE.Vector3 | null, cls: string) => {
        const e = $(id);
        if (p) p.project(g.camera);
        if (!p || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) {
          e.className = '';
          return;
        }
        e.className = cls;
        e.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px)`;
      };
    put(
      'nose',
      j && !j.s.grounded ? j.root.localToWorld(this.v.set(0, 1, 900)) : null,
      'on',
    );
    const l = j ? g.air.lock : null;
    put('lock', l ? this.v.copy(l.pos) : null, g.air.ready ? 'on' : 'on dry');
    if (!j) return;
    this.set('gun', 'class', '');
    this.set(
      'gun-name',
      'text',
      `${g.air.weapons.indexOf(g.air.weapon) + 1}/${g.air.weapons.length}  ${t(g.air.weapon === 'Laser' ? g.air.tier.name : g.air.weapon)}`,
    );
    this.set(
      'gun-ammo',
      'html',
      g.air.weapon === 'Cannon'
        ? '∞'
        : g.air.weapon === 'Rockets'
          ? g.settings.cheatAmmo
            ? '∞'
            : String(g.air.missiles)
          : `${Math.round(g.air.charge * 100)}%`,
    );
    this.set(
      'nades',
      'text',
      t('Altitude {n} m', {
        n: Math.max(
          0,
          Math.round((j.s.y - Math.max(0, g.world.height(j.s.x, j.s.z))) / 5) *
            5,
        ),
      }),
    );
    this.set('cross', 'class', j.s.grounded ? '' : 'on aim');
    const b = g.air.boss;
    if (b) {
      this.set('boss', 'class', 'on');
      this.set('boss-hp', 'width', `${b.part * 100}%`);
      this.set('boss-n', 'text', t(b.name));
    }
  }
  /** Floating objective arrow, clamped to the screen edge when the goal is behind the camera. */
  private pointer(
    goal: {x: number; y?: number | undefined; z: number; r: number} | null,
    d: number,
  ) {
    const e = $('ptr'),
      g = this.game;
    if (!goal || g.cinematic || d < 5) {
      e.style.opacity = '0';
      return;
    }
    this.v
      .set(goal.x, goal.y ?? g.world.height(goal.x, goal.z) + 2.6, goal.z)
      .project(g.camera);
    let {x, y} = this.v;
    const behind = this.v.z > 1;
    if (behind) {
      x = -x;
      y = -1;
    }
    const m = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.8);
    if (m > 1 || behind) {
      x /= Math.max(m, 0.01);
      y /= Math.max(m, 0.01);
    }
    e.style.opacity = '1';
    e.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(-y * 0.5 + 0.5) * innerHeight}px)`;
  }
}
