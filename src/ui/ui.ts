import {DifficultyId, HeroId, RegionId, ScreenId} from '../core/enums.ts';
import {GIFTS, perks, received} from '../story/gifts.ts';
import {LASER_FROM, laserFor} from '../combat/lasers.ts';
import {FullScreen} from './fullscreen.ts';
import {STRIP, onStrip} from '../world/strip.ts';
import {
  CITY,
  GAME_TITLE,
  HEROES,
  REGION,
  REGIONS,
  STORY,
  STUDIO,
  VERSION,
  WAR,
  regionOf,
  THEIRS,
} from '../config.ts';
import {DIFFICULTY, DIFFICULTY_IDS} from '../core/difficulty.ts';
import {
  DEFAULT_SETTINGS,
  saves,
  type SaveData,
  type Settings,
} from '../core/save.ts';
import {UPGRADES, type Game, type UiPort} from '../game.ts';
import {LANGUAGES, euros, t} from '../i18n/i18n.ts';
import {MAILBOXES} from '../world/layout.ts';
import {PLACE, depart} from '../story/borders.ts';
import {ALL_MISSIONS, phases, practice} from '../story/missions.ts';
import {ELSEWHERE, ROUTE, type Stop, stranded} from '../world/route.ts';
import {about, credits} from './about.ts';
import {WorldMap} from './world.ts';

const $ = (id: string) => document.getElementById(id)!;
export interface UiHooks {
  play(hero: HeroId, save: SaveData | null, trial?: boolean): void;
  quit(): void;
  settingsChanged(): void;
  sound(n: 'ui_move' | 'ui_ok'): void;
  focus(on: boolean): void;
}

/** Every full-screen menu. The game sees only the small UiPort interface. */
export class Ui implements UiPort {
  private readonly full: FullScreen;
  screen: ScreenId | null = ScreenId.Logo;
  private back: ScreenId = ScreenId.Main;
  private hooks: UiHooks;
  private settings: Settings;
  game: Game | null = null;
  private box = MAILBOXES[0]!;
  private world: WorldMap | null = null;
  private padT = 0;
  private padWas = 0;
  constructor(settings: Settings, hooks: UiHooks) {
    this.settings = settings;
    this.hooks = hooks;
    $('studio-name').textContent = STUDIO;
    this.full = new FullScreen(() => {
      for (const b of document.querySelectorAll('[data-act=full]'))
        b.textContent = t(this.full.label);
    });
    document.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button');
      if (b && !b.disabled) {
        this.hooks.sound('ui_ok');
        this.act(b.dataset);
      }
    });
    document.addEventListener('pointerover', e => {
      const b = (e.target as HTMLElement).closest('button');
      if (b && !b.contains(e.relatedTarget as Node))
        this.hooks.sound('ui_move');
    });
    addEventListener('keydown', e => this.key(e), true);
    /* before the game sees the key */ $('settings').addEventListener(
      'input',
      e => this.change(e.target as HTMLInputElement),
    );
    $('settings').addEventListener('submit', e => e.preventDefault());
    this.translate();
  }
  /** Fills in everything that is written once per language. */
  translate() {
    document.title = `${t(GAME_TITLE)} | ${STUDIO}`;
    $('main-foot').textContent =
      `${STUDIO}  /  v${VERSION}  /  ${t('Headphones recommended')}`;
    $('about').innerHTML = about();
    $('credits').innerHTML = credits();
    this.form();
    this.levels();
    $('heroes').innerHTML = (Object.keys(HEROES) as HeroId[])
      .map(
        h =>
          `<button data-hero="${h}"><b>${t(HEROES[h].name)}</b>${t(HEROES[h].blurb)}</button>`,
      )
      .join('');
  }
  private levels() {
    const now = this.settings.difficulty;
    $('levels').innerHTML = DIFFICULTY_IDS.map(
      d =>
        `<button data-level="${d}" aria-pressed="${d === now}"${d === now ? ' class="sel"' : ''}>${t(DIFFICULTY[d].name)}</button>`,
    ).join('');
    $('level-text').textContent = t(DIFFICULTY[now].text);
  }
  get open() {
    return this.screen !== null;
  }
  show(s: ScreenId | null) {
    for (const e of document.querySelectorAll('.screen'))
      e.classList.remove('on');
    this.screen = s;
    this.hooks.focus(s === null);
    document.body.classList.toggle('menu', s !== null);
    if (!s) return;
    if (s === ScreenId.Main) this.mainNav();
    if (s === ScreenId.Hero) this.levels();
    if (s === ScreenId.Settings) this.form();
    if (s === ScreenId.Missions) this.missionList();
    if (s === ScreenId.Gifts) this.giftList();
    if (s === ScreenId.Pause) this.pauseNav();
    if (s === ScreenId.Map) this.game?.hud.map.whole();
    if (s === ScreenId.Shop) this.shopList();
    $(`s-${s}`).classList.add('on');
    if (s === ScreenId.World) {
      this.globe.open();
      this.stops();
    }
  }
  progress(f: number, text: string) {
    for (const e of document.querySelectorAll<HTMLElement>('.load-bar'))
      e.style.width = `${f * 100}%`;
    for (const e of document.querySelectorAll('.load-text'))
      e.textContent = text;
  }
  error(msg: string) {
    $('err').textContent = msg;
    this.show(ScreenId.Error);
  }
  failed(why: string) {
    const down = why === 'down';
    $('fail-t').textContent = t(down ? 'Undeliverable' : 'Returned');
    $('fail-s').textContent = down
      ? t('Both couriers are down. Pelekanos Express regrets the delay.')
      : why;
    setTimeout(() => this.show(ScreenId.Fail), 1300);
  }
  shop(box: (typeof MAILBOXES)[number]) {
    this.box = box;
    this.show(ScreenId.Shop);
  }
  credits() {
    this.show(ScreenId.Credits);
  }

  private act(d: DOMStringMap) {
    if (d.go) {
      this.show(d.go as ScreenId);
      return;
    }
    if (d.level) {
      this.settings.difficulty = d.level as DifficultyId;
      saves.writeSettings(this.settings);
      this.levels();
      document.querySelector<HTMLElement>(`[data-level=${d.level}]`)?.focus();
      return;
    }
    if (d.hero) {
      const h = d.hero as HeroId;
      this.begin(h, RegionId.Island, null);
      return;
    }
    if (d.mission) {
      const pick = d.mission.split(':').map(Number) as [number, number?],
        who = this.game?.player.id ?? HeroId.Danae;
      this.begin(
        who,
        (d.region as RegionId | undefined) ?? regionOf(pick[0]),
        null,
        pick,
      );
      return;
    }
    switch (d.act) {
      case 'continue': {
        const s = saves.load();
        if (s) this.begin(s.hero, s.region ?? RegionId.Island, s);
        break;
      }
      case 'settings':
      case 'about':
      case 'gifts':
      case 'missions':
        this.back =
          this.screen === ScreenId.Pause ? ScreenId.Pause : ScreenId.Main;
        this.show(d.act as ScreenId);
        break;
      case 'back':
        saves.writeSettings(this.settings);
        this.show(this.back);
        break;
      case 'resume':
        this.show(null);
        break;
      case 'zoomin':
        this.game?.hud.map.zoom(1.6);
        break;
      case 'zoomout':
        this.game?.hud.map.zoom(1 / 1.6);
        break;
      case 'map':
      case 'citymap':
        this.show(ScreenId.Map);
        break;
      case 'world':
        this.show(ScreenId.World);
        break;
      case 'stop':
        this.globe.choose(d.id!);
        break;
      case 'depart': {
        const w = this.globe,
          to = w.pick.region && w.visit(w.pick).id;
        if (!to || w.barred(w.pick)) {
          this.stops();
          break;
        }
        this.show(null);
        this.game!.borders.travel(to);
        break;
      }
      case 'fly': {
        this.show(null);
        const g = this.game!,
          p = g.player.pos;
        if (g.air.dropping) g.air.tour(p.x, p.z, g.cam.yaw);
        else
          void g
            .playScene('departure')
            .then(() => g.air.tour(...onStrip(STRIP.half), STRIP.yaw, 150));
        break;
      }
      case 'quit':
        this.show(ScreenId.Main);
        this.hooks.quit();
        break;
      case 'full':
        this.full.toggle();
        break;
      case 'retry':
        this.show(null);
        this.game?.retry();
        break;
      case 'buy':
        this.buy(d.id!);
        break;
      case 'travel':
        this.travel(d.id!);
        break;
      case 'job':
        this.show(null);
        this.game!.hud.toast(this.game!.missions.offerJob());
        break;
      case 'van':
        this.show(null);
        this.game!.callVehicle('van');
        this.game!.hud.toast(t('Your van is on the road beside you'), 'good');
        break;
      default:
    }
  }
  /** Starts a game wherever it takes place. Another region needs its own page. */
  private begin(
    hero: HeroId,
    to: RegionId,
    save: SaveData | null,
    pick?: [story: number, step?: number],
  ) {
    if (to !== REGION)
      depart({from: null, to, trial: !!pick, hero, gear: save, pick});
    else
      this.hooks.play(
        hero,
        pick ? practice(pick[0], hero, pick[1]) : save,
        !!pick,
      );
  }
  private mainNav() {
    const s = saves.load(),
      m = s && ALL_MISSIONS[s.mission];
    $('main-nav').innerHTML =
      `${s ? `<button data-act="continue">${t('Continue')}<small>${t(PLACE[s.region ?? 'island'])}: ${t(m ? m.title : 'Free roam')}, ${euros(s.cash)}</small></button>` : ''}<button data-go="hero">${t('New game')}</button><button data-act="missions">${t('Missions')}</button><button data-act="settings">${t('Settings')}</button>${this.full.possible ? `<button data-act="full">${t(this.full.label)}</button>` : ''}<button data-act="about">${t('About')}</button>`;
  }
  /** Every mission, open from the start, so any of them can be tried at once. */
  /** What friends all over the world have given them. */
  private giftList() {
    const story = this.game?.story ?? 0,
      have = received(story),
      laser = laserFor(story);
    $('gift-n').textContent = t(
      '{n} of {of}. Every free city gives you something.',
      {n: have.length, of: GIFTS.length},
    );
    $('gifts').innerHTML =
      (story > LASER_FROM
        ? `<div><b>${t(laser.name)}</b><span>${t('On the jet')}</span><p>${t('Laser damage: {n}%', {n: Math.round(laser.power * 100)})}</p></div>`
        : '') +
      [...have]
        .reverse()
        .map(
          g =>
            `<div><b>${t(g.name)}</b><span>${t(g.who)}, ${t(PLACE[g.from])}</span><p>${t(g.text)}</p></div>`,
        )
        .join('');
  }
  private missionList() {
    const item = (id: string, r: RegionId, name: string, text: string) =>
      `<button data-mission="${id}" data-region="${r}">${name}<small>${text}</small></button>`;
    $('missions').innerHTML =
      REGIONS.map(
        r =>
          `<h3>${t(PLACE[r])}</h3>${ALL_MISSIONS.map((m, i) =>
            regionOf(i) !== r
              ? ''
              : item(`${i}`, r, `${i + 1}. ${t(m.title)}`, t(m.brief)) +
                phases(m)
                  .map((p, k) =>
                    item(
                      `${i}:${p.step}`,
                      r,
                      `${i + 1}${'bcdefghij'[k]}. ${t(p.name)}`,
                      t(m.title),
                    ),
                  )
                  .join(''),
          ).join('')}`,
      ).join('') +
      `<h3>${t('Free roam')}</h3>${REGIONS.map(r => item(`${STORY}`, r, t(PLACE[r]), t('After the story, jet included'))).join('')}`;
  }
  private get globe() {
    return (this.world ??= new WorldMap(
      this.game!,
      $('worldmap') as HTMLCanvasElement,
      () => this.stops(),
    ));
  }
  /** The stops beside the map of the world, and what can be done with the chosen one. */
  private stops() {
    const w = this.globe,
      why = w.barred(w.pick),
      go = $('stop-go') as HTMLButtonElement,
      focus = (document.activeElement as HTMLElement | null)?.dataset.id,
      list = $('stops'),
      top = list.scrollTop;
    const item = (s: Stop) =>
      `<button data-act="stop" data-id="${s.id}" aria-pressed="${s === w.pick}" class="${s === w.pick ? 'sel' : ''}${s.front || w.isOpen(s) ? '' : ' shut'}">${t(s.name)}<small>${w.state(s)}</small></button>`;
    list.innerHTML = `${ROUTE.map(item).join('')}<h3>${t('Other fronts')}</h3>${ELSEWHERE.map(item).join('')}`;
    go.textContent = t(
      stranded(this.game?.story ?? 0) ? 'Drive to {place}' : 'Fly to {place}',
      {place: t(w.pick.name)},
    );
    go.disabled = !!why;
    go.hidden = !!w.pick.front;
    $('stop-why').textContent = why;
    list.scrollTop = top;
    list.querySelector('.sel')?.scrollIntoView({block: 'nearest'});
    if (focus) list.querySelector<HTMLElement>(`[data-id=${focus}]`)?.focus();
  }
  private pauseNav() {
    $('pause-obj').textContent = this.game?.missions.objective ?? '';
    $('pause-nav').innerHTML = [
      ['resume', 'Resume'],
      ['map', 'Map'],
      ['world', 'World map'],
      ...((CITY || (this.game?.missions.index ?? 0) >= WAR.gate) &&
      !stranded(this.game?.story ?? 0) &&
      !this.game?.air.flying &&
      !this.game?.deck.on
        ? [['fly', THEIRS ? 'Take the flyer' : 'Back to the jet']]
        : []),
      ...((this.game?.story ?? 0) > LASER_FROM ? [['gifts', 'Gifts']] : []),
      ['missions', 'Missions'],
      ['settings', 'Settings'],
      ...(this.full.possible ? [['full', this.full.label]] : []),
      ['about', 'About'],
      ['quit', 'Quit to menu'],
    ]
      .map(([a, n]) =>
        a === 'fly' && this.game?.missions.active
          ? `<button data-act="fly" disabled>${t(n!)}<small>${t('Finish the current mission first')}</small></button>`
          : `<button data-act="${a}">${t(n!)}</button>`,
      )
      .join('');
  }

  private shopList() {
    const g = this.game!,
      row = (
        attrs: string,
        name: string,
        text: string,
        price: string,
        off = false,
      ) =>
        `<button ${attrs}${off ? ' disabled' : ''}>${name}<b>${price}</b><small>${text}</small></button>`,
      head = (s: string) => `<h3>${t(s)}</h3>`;
    $('shop-name').textContent = t(this.box.name);
    $('shop-cash').textContent = t('You have {cash}.', {cash: euros(g.cash)});
    let h = head('Work');
    h +=
      row(
        'data-act="job"',
        t('Take a side job'),
        t(
          g.missions.active
            ? 'Finish the current mission first'
            : 'Timed delivery, paid by distance and condition',
        ),
        '',
        g.missions.active,
      ) +
      row(
        'data-act="van"',
        t('Call the van'),
        t('Parked on the nearest road'),
        t('Free'),
      );
    if (!g.arsenal.unarmed)
      h +=
        head('Supplies') +
        row(
          'data-act="buy" data-id="ammo"',
          t('Ammo, all weapons'),
          t('Refills every gun you own'),
          euros(80),
          g.cash < 80,
        ) +
        row(
          'data-act="buy" data-id="nades"',
          t('Grenades'),
          t('You carry {n} of {max}', {
            n: g.arsenal.grenades,
            max: perks.pockets,
          }),
          euros(60),
          g.cash < 60 || g.arsenal.grenades >= perks.pockets,
        ) +
        row(
          'data-act="buy" data-id="armor"',
          t('Body armor'),
          t('Full plate for the hero you control'),
          euros(120),
          g.cash < 120 || g.player.armor >= 100,
        );
    h += head('Upgrades');
    for (const [id, u] of Object.entries(UPGRADES)) {
      const lv = g.upgrades[id] ?? 0,
        c = u.cost[lv];
      h += row(
        `data-act="buy" data-id="${id}"`,
        `${t(u.name)} ${lv}/${u.cost.length}`,
        t(u.text),
        c ? euros(c) : t('Max'),
        !c || g.cash < c,
      );
    }
    const seen = MAILBOXES.filter(
      m => g.visited.has(m.id) && m.id !== this.box.id,
    );
    h += head('Fast travel');
    h += seen.length
      ? seen
          .map(m =>
            row(
              `data-act="travel" data-id="${m.id}"`,
              t(m.name),
              t('Ship yourselves there, van included'),
              t('Free'),
              g.missions.active ||
                g.aliens.list.some(
                  a => a.alive && a.pos.distanceTo(g.player.pos) < 90,
                ),
            ),
          )
          .join('')
      : `<p>${t('Visit more drop boxes to travel between them.')}</p>`;
    $('shop').innerHTML = h;
  }
  private buy(id: string) {
    const g = this.game!,
      a = g.arsenal,
      pay = (n: number) => {
        if (g.cash < n) return false;
        g.cash -= n;
        g.audio.play('cash');
        return true;
      };
    if (id === 'ammo') {
      if (pay(80)) a.refill(1);
    } else if (id === 'nades') {
      if (pay(60)) a.grenades = Math.min(perks.pockets, a.grenades + 4);
    } else if (id === 'armor') {
      if (pay(120)) g.player.armor = 100;
    } else {
      const lv = g.upgrades[id] ?? 0,
        c = UPGRADES[id]?.cost[lv];
      if (c && pay(c)) {
        g.upgrades[id] = lv + 1;
        g.applyHealth();
      }
    }
    g.save();
    this.shopList();
  }
  private travel(id: string) {
    const g = this.game!,
      m = MAILBOXES.find(b => b.id === id)!;
    this.show(null);
    g.aliens.clear();
    g.placeCouple(m.x + 1.5, m.z + 2.4, 0);
    g.callVehicle('van');
  }

  private form() {
    const s = this.settings,
      f = $('settings') as HTMLFormElement,
      range = (k: keyof Settings, n: string, a: number, b: number) =>
        `<label>${t(n)}<input type="range" name="${k}" min="${a}" max="${b}" step="0.05" value="${s[k] as number}"></label>`,
      pick = (k: keyof Settings, n: string, o: [string, string][]) =>
        `<label>${t(n)}<select name="${k}">${o.map(([v, x]) => `<option value="${v}"${s[k] === v ? ' selected' : ''}>${t(x)}</option>`).join('')}</select></label>`,
      check = (k: keyof Settings, n: string) =>
        `<label>${t(n)}<input type="checkbox" name="${k}"${s[k] ? ' checked' : ''}></label>`;
    f.innerHTML =
      pick('language', 'Language', LANGUAGES) +
      range('master', 'Master volume', 0, 1) +
      range('music', 'Music', 0, 1) +
      range('voice', 'Voices', 0, 1) +
      range('sfx', 'Effects', 0, 1) +
      range('sens', 'Look sensitivity', 0.2, 3) +
      check('invertY', 'Invert vertical look') +
      check('subtitles', 'Subtitles') +
      pick(
        'difficulty',
        'Difficulty',
        DIFFICULTY_IDS.map(d => [d, DIFFICULTY[d].name]),
      ) +
      pick('quality', 'Graphics (applies after reload)', [
        ['low', 'Low'],
        ['medium', 'Medium'],
        ['high', 'High'],
      ]) +
      `<h3>${t('Cheats')}</h3>` +
      check('cheatHealth', 'Infinite health') +
      check('cheatAmmo', 'Infinite ammo, grenades, rockets and laser') +
      check('cheatBoost', 'Infinite afterburner and hyper speed in the jet') +
      check('cheatNitro', 'No damage while nitro burns') +
      check('cheatSpeed', 'Super speed on foot') +
      check('cheatDamage', 'Ten times the damage') +
      check('cheatBond', 'Bond is always full');
  }
  private change(i: HTMLInputElement) {
    const s = this.settings,
      k = i.name as keyof Settings,
      d = DEFAULT_SETTINGS[k];
    (s as unknown as Record<string, unknown>)[k] =
      typeof d === 'boolean'
        ? i.checked
        : typeof d === 'number'
          ? Number(i.value)
          : i.value;
    saves.writeSettings(s);
    this.hooks.settingsChanged();
  }

  private key(e: KeyboardEvent) {
    if (
      !this.screen ||
      this.screen === ScreenId.Logo ||
      this.screen === ScreenId.Journey
    )
      return;
    if (
      e.code === 'Escape' ||
      (e.code === 'KeyP' &&
        (this.screen === ScreenId.Pause ||
          this.screen === ScreenId.Map ||
          this.screen === ScreenId.World)) ||
      (e.code === 'KeyM' &&
        (this.screen === ScreenId.Map || this.screen === ScreenId.World))
    ) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!e.repeat) this.cancel();
      return;
    }
    if (this.screen === ScreenId.Map && this.steer(e.code)) {
      e.preventDefault();
      return;
    }
    const dir = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0;
    if (!dir || (e.target as HTMLElement).matches('select, input')) return;
    e.preventDefault();
    this.move(dir);
  }
  /** Keys of the map: arrows move it, plus and minus zoom. */
  private steer(code: string): boolean {
    const m = this.game?.hud.map;
    if (!m) return false;
    switch (code) {
      case 'ArrowLeft':
        m.pan(-0.12, 0);
        return true;
      case 'ArrowRight':
        m.pan(0.12, 0);
        return true;
      case 'ArrowUp':
        m.pan(0, -0.12);
        return true;
      case 'ArrowDown':
        m.pan(0, 0.12);
        return true;
      case 'Equal':
      case 'NumpadAdd':
        m.zoom(1.35);
        return true;
      case 'Minus':
      case 'NumpadSubtract':
        m.zoom(1 / 1.35);
        return true;
      default:
        return false;
    }
  }
  private cancel() {
    if (
      this.screen === ScreenId.Pause ||
      this.screen === ScreenId.Map ||
      this.screen === ScreenId.World ||
      this.screen === ScreenId.Shop
    )
      this.show(null);
    else if (
      this.screen === ScreenId.Settings ||
      this.screen === ScreenId.About ||
      this.screen === ScreenId.Gifts ||
      this.screen === ScreenId.Missions
    )
      this.show(this.back);
    else if (this.screen === ScreenId.Hero) this.show(ScreenId.Main);
  }
  private move(dir: number) {
    const all = [
        ...document.querySelectorAll<HTMLElement>(
          `#s-${this.screen} button:not([disabled]), #s-${this.screen} input, #s-${this.screen} select`,
        ),
      ],
      i = all.indexOf(document.activeElement as HTMLElement);
    all[(i + dir + all.length) % all.length]?.focus();
    this.hooks.sound('ui_move');
  }
  /** Gamepad menu navigation. */
  pollPad(dt: number) {
    this.padT -= dt;
    const p = navigator
      .getGamepads?.()
      .find(g => g?.connected && g.mapping === 'standard');
    const now =
        (p?.buttons[9]?.pressed ? 1 : 0) | (p?.buttons[8]?.pressed ? 2 : 0),
      fresh = now & ~this.padWas;
    this.padWas = now;
    if (
      (fresh & 1 &&
        (this.screen === ScreenId.Pause ||
          this.screen === ScreenId.Map ||
          this.screen === ScreenId.World)) ||
      (fresh & 2 &&
        (this.screen === ScreenId.Map || this.screen === ScreenId.World))
    ) {
      this.cancel();
      return;
    }
    if (p && this.screen === ScreenId.Map) {
      const m = this.game?.hud.map,
        q = (v = 0) => (Math.abs(v) > 0.2 ? v * dt * 0.9 : 0),
        x = q(p.axes[0]),
        z = q(p.axes[1]),
        k = (p.buttons[5]?.pressed ? 1 : 0) - (p.buttons[4]?.pressed ? 1 : 0);
      if (x || z) m?.pan(x, z);
      if (k) m?.zoom(Math.exp(k * dt * 1.8));
    }
    if (!p || !this.screen || this.padT > 0) return;
    const y = this.screen === ScreenId.Map ? 0 : (p.axes[1] ?? 0),
      d =
        p.buttons[13]?.pressed || y > 0.6
          ? 1
          : p.buttons[12]?.pressed || y < -0.6
            ? -1
            : 0;
    if (d) {
      this.move(d);
      this.padT = 0.2;
    } else if (p.buttons[0]?.pressed) {
      (document.activeElement as HTMLElement | null)?.click();
      this.padT = 0.35;
    } else if (p.buttons[1]?.pressed) {
      this.cancel();
      this.padT = 0.35;
    }
  }
}
