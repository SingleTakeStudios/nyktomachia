import {Action, AppMode, HeroId, ScreenId} from './core/enums.ts';
import * as THREE from 'three';
import {Audio} from './audio/audio.ts';
import {
  ATHENS,
  CITY,
  MAP,
  PARTY,
  REGION,
  SPEC,
  THEIRS,
  WAR,
  local,
} from './config.ts';
import {Assets} from './core/assets.ts';
import {Input} from './core/input.ts';
import {Renderer} from './core/renderer.ts';
import {saves, type SaveData} from './core/save.ts';
import {Game} from './game.ts';
import {language, setLanguage, t} from './i18n/i18n.ts';
import {Region} from './core/region.ts';
import {crossing, type Crossing} from './story/borders.ts';
import {landed, practice} from './story/missions.ts';
import {Backdrop} from './ui/backdrop.ts';
import {Journey} from './ui/journey.ts';
import {Ui} from './ui/ui.ts';
import {site} from './world/layout.ts';
import {openCityMap, unpack} from './world/realcity/map.ts';
import {standing} from './world/route.ts';
import {openStreets, type StreetFile} from './world/streets.ts';
import {QUALITY, World} from './world/world.ts';
import type {WorldData} from './world/worldgen.ts';
import WorldWorker from './world/worldgen.worker.ts?worker&inline';

/** Nobody flies in there: the story puts them on the ground. */

/** The page: loads the world, then switches between the menu and the game. */
export class App {
  private readonly settings = saves.loadSettings();
  private readonly canvas = document.getElementById(
    'view',
  ) as HTMLCanvasElement;
  private readonly input = new Input(this.canvas);
  private readonly audio = new Audio();
  private readonly ui: Ui;
  private mode = AppMode.Boot;
  private last = performance.now();
  /** Both exist once the world has been made. */
  private game!: Game;
  private backdrop!: Backdrop;

  constructor() {
    const {audio, input, settings} = this;
    audio.apply(settings);
    this.ui = new Ui(settings, {
      play: (hero, save, trial) => this.play(hero, save, trial),
      quit: () => this.menu(),
      sound: n => audio.play(n, {vol: 0.5}),
      settingsChanged: () => {
        audio.apply(settings);
        if (language() !== settings.language) {
          setLanguage(settings.language);
          this.ui.translate();
        }
      },
      focus: playing => {
        input.enabled = playing && this.mode === AppMode.Play;
        input.flush();
        if (input.enabled) input.lock();
        else input.unlock();
      },
    });
    setLanguage(settings.language);
    this.ui.translate(); // after the menus have been made
    /* a hidden page draws no frames, so the game stands still there too; the next frame lets the voice go on */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio.hold(true);
    });
  }

  async start(): Promise<void> {
    try {
      await this.boot();
    } catch (e) {
      console.error(e);
      this.ui.error(
        e instanceof Error && /WebGL/i.test(e.message)
          ? t(
              'This game needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload.',
            )
          : `${t('The game failed to load. Reload the page to try again.')} (${e instanceof Error ? e.message : String(e)})`,
      );
    }
  }

  // ---------- loading ----------
  private async boot(): Promise<void> {
    const {ui, input, audio, settings, canvas} = this,
      bound = crossing(false),
      story = bound?.pick?.[0] ?? bound?.gear?.mission ?? 0;
    const way = bound
      ? new Journey(
          bound.from,
          bound.to,
          !standing(bound.to, story).free,
          story,
          id => !!bound.gear?.stats[`down_${id}`],
        )
      : null;
    ui.show(way ? ScreenId.Journey : ScreenId.Logo);
    const started = performance.now(),
      part = {assets: 0, world: 0},
      tick = () =>
        ui.progress(
          part.assets * 0.6 + part.world * 0.4,
          t(part.world < 1 ? SPEC.text.loading : 'Loading parcels'),
        );
    const q = QUALITY[settings.quality],
      scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(62, 1, 0.3, 90000),
      renderer = new Renderer(canvas, scene, camera, q),
      assets = new Assets();
    const [data] = await Promise.all([
      this.makeWorld(f => {
        part.world = f;
        tick();
      }),
      assets.load(f => {
        part.assets = f;
        tick();
      }),
      document.fonts?.ready,
    ]);
    ui.progress(1, t('Whitewashing the houses'));
    await new Promise(r => setTimeout(r, 30));

    const world = new World(scene, assets, data, q);
    this.game = new Game({
      scene,
      camera,
      renderer,
      assets,
      world,
      input,
      audio,
      settings,
      ui,
    });
    this.backdrop = new Backdrop(this.game);
    ui.game = this.game;
    this.menu(false);
    renderer.gl.compile(scene, camera);
    requestAnimationFrame(this.frame);
    await way?.arrive();
    this.enter(crossing(true), started);
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('test'))
      Object.assign(window, {
        __game: this.game,
        __ui: ui,
        __input: input,
        __start: this.play,
      });
  }
  /** Goes on with the flight or the mission this page was loaded for, or shows the menu. */
  private enter(c: Crossing | null, started: number): void {
    if (c?.from && c.gear) this.play(c.hero, landed(c.gear), c.trial, c);
    else if (c) {
      this.play(
        c.hero,
        c.pick ? practice(c.pick[0], c.hero, c.pick[1]) : c.gear,
        c.trial,
      );
      this.game.borders.fresh = true;
    } else
      setTimeout(
        () => {
          if (this.mode === AppMode.Menu) this.ui.show(ScreenId.Main);
        },
        Math.max(300, 2600 - (performance.now() - started)),
      );
  }
  /** The streets of a real city, read by the page and by the world worker. */
  private async loadMap(): Promise<ArrayBuffer> {
    const r = await fetch(`maps/${MAP}.map`);
    if (!r.ok) throw new Error(`Map: ${r.status}`);
    return unpack(await r.arrayBuffer());
  }
  /** Names of the streets. The game also works without them. */
  private async loadStreets(): Promise<void> {
    try {
      const r = await fetch(`maps/${MAP}.streets`);
      if (!r.ok) throw new Error(`${r.status}`);
      openStreets(
        JSON.parse(
          new TextDecoder().decode(await unpack(await r.arrayBuffer())),
        ) as StreetFile,
      );
    } catch (e) {
      console.warn('No street names', e);
    }
  }
  private async makeWorld(progress: (f: number) => void): Promise<WorldData> {
    const [map] = CITY
      ? await Promise.all([this.loadMap(), this.loadStreets()])
      : [null];
    if (map) openCityMap(map);
    return new Promise((resolve, reject) => {
      const w = new WorldWorker({name: REGION});
      if (map) w.postMessage(map);
      w.onerror = e =>
        reject(new Error(e.message || 'World generation failed'));
      w.onmessage = (
        e: MessageEvent<{progress?: number; data?: WorldData}>,
      ) => {
        if (e.data.data) {
          resolve(e.data.data);
          w.terminate();
        } else progress(e.data.progress ?? 0);
      };
    });
  }

  // ---------- menu and game ----------
  private menu(show = true): void {
    this.mode = AppMode.Menu;
    const g = this.game;
    g.pauseAudio();
    g.missions.hold = false;
    g.start(HeroId.Danae, null);
    g.scenes.abort();
    g.missions.reset();
    g.hud.reset();
    g.voice.clear();
    g.hud.show(false);
    g.borders.hide();
    this.backdrop.stage();
    this.audio.playMusic('menu');
    if (show) this.ui.show(ScreenId.Main);
  }
  /** `trial` games come from the mission list, `flight` is set for whoever has just crossed the wall. */
  private readonly play = (
    hero: HeroId,
    save: SaveData | null,
    trial = false,
    flight: Crossing | null = null,
  ): void => {
    const g = this.game;
    this.mode = AppMode.Play;
    const at = local(save?.mission ?? 0),
      aloft =
        !flight &&
        CITY &&
        !ATHENS &&
        !THEIRS &&
        !save?.at &&
        (at >= WAR.gate || (!trial && at === 0));
    /* on their world nobody flies in, and the way home from there ends on foot, in the story */
    const grounded =
      THEIRS ||
      (PARTY &&
        at === 0 &&
        !!flight?.from &&
        !!Region.of(flight.from).spec.theirs);
    g.missions.hold = (!!flight && !grounded) || aloft;
    g.world.sky.running = true;
    g.start(hero, save, trial);
    g.hud.show(true);
    this.ui.show(null);
    if (flight?.from && !grounded) {
      g.borders.arrive(flight.from);
      g.save();
    } else if (aloft) this.firstFlight();
  };
  /** Whoever has not landed in a city yet, or has it to themselves by now, starts in the air: with the best view of it ahead (`arrival` in config/regions.json), or above the place where the game was saved. */
  private firstFlight(): void {
    const g = this.game,
      {x, z} = g.player.pos,
      home = site('depot'),
      {
        from,
        toward: [tx, tz],
      } = SPEC.arrival!,
      [fx, fz] = Math.hypot(x - home.x, z - home.z) < 80 ? from : [x, z];
    g.air.tour(fx, fz, Math.atan2(tx - fx, tz - fz));
  }

  // ---------- frame ----------
  private resting = false;
  /** A menu over the game stops the engines and holds the dialogue, whichever menu it is. */
  private rest(on: boolean): void {
    this.audio.hold(on);
    if (on && !this.resting) this.game.pauseAudio();
    this.resting = on;
  }
  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const real = (now - this.last) / 1000,
      dt = Math.min(real, 0.05);
    this.last = now;
    const {game: g, ui, input, settings} = this;
    if (dt <= 0) return;
    input.update(dt, settings.sens, settings.invertY);
    ui.pollPad(dt);
    if (this.mode === AppMode.Menu) this.backdrop.update(dt);
    else if (this.mode === AppMode.Play && !ui.open) {
      if (input.pressed(Action.Pause)) {
        ui.show(ScreenId.Pause);
      } else if (input.pressed(Action.Map) && !g.cinematic) {
        ui.show(ScreenId.Map);
      } else g.update(dt);
    }
    this.rest(this.mode === AppMode.Play && ui.open);
    g.renderer.adapt(real);
    g.renderer.render();
  };
}
