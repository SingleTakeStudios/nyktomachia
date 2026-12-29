import './ui/style.css';
import * as THREE from 'three';
import { Audio } from './audio/audio.ts';
import type { HeroId } from './config.ts';
import { Assets } from './core/assets.ts';
import { Input } from './core/input.ts';
import { Renderer } from './core/renderer.ts';
import { loadSettings, type SaveData } from './core/save.ts';
import { Game } from './game.ts';
import { language, setLanguage, t } from './i18n/i18n.ts';
import { Ui } from './ui/ui.ts';
import { QUALITY, World } from './world/world.ts';
import type { WorldData } from './world/worldgen.ts';
import WorldWorker from './world/worldgen.worker.ts?worker&inline';

const settings = loadSettings(), canvas = document.getElementById('view') as HTMLCanvasElement, input = new Input(canvas), audio = new Audio();
audio.apply(settings); setLanguage(settings.language);
let mode: 'boot' | 'menu' | 'play' = 'boot', game: Game | null = null, orbit = 0;

const ui = new Ui(settings, {
  play: (hero, save, trial) => startGame(hero, save, trial), quit: () => enterMenu(), settingsChanged: () => { audio.apply(settings); if (language() !== settings.language) { setLanguage(settings.language); ui.translate(); } }, sound: n => audio.play(n, { vol: 0.5 }),
  focus: playing => { input.enabled = playing && mode === 'play'; input.flush(); if (input.enabled) input.lock(); else input.unlock(); },
});

function makeWorld(progress: (f: number) => void): Promise<WorldData> {
  return new Promise((resolve, reject) => {
    const w = new WorldWorker(); w.onerror = e => reject(new Error(e.message || 'World generation failed'));
    w.onmessage = (e: MessageEvent<{ progress?: number; data?: WorldData }>) => { if (e.data.data) { resolve(e.data.data); w.terminate(); } else progress(e.data.progress ?? 0); };
  });
}
function enterMenu() { mode = 'menu'; const g = game!; g.pauseAudio(); g.start('danae', null); g.scenes.abort(); g.missions.reset(); g.hud.reset(); g.voice.clear(); g.hud.show(false); stage(g); audio.playMusic('menu'); ui.show('main'); }
/** Menu backdrop: moonlight at Golden Beach, and something enormous on the horizon. */
function stage(g: Game) { g.arsenal.unarmed = true; g.world.sky.hour = 4.35; g.world.sky.invasion = g.world.sky.invasionTarget = 0.3; g.world.sky.fill = 0.5; g.world.sky.running = false; g.placeCouple(-3166, 1660, -1.45); g.partner.teleport(-3166.2, 1661.05, -1.75); g.player.rig.play('Idle', 0); g.partner.rig.play('Look', 0); g.partner.rig.gaze = -0.5; const v = g.callVehicle('van'); Object.assign(v.s, { x: -3169, z: 1653.6, yaw: -2.2, y: g.world.height(-3169, 1653.6), pitch: 0, roll: 0 }); v.sync(0); g.vehicles.headlights(v, 9); const ship = g.scenes.ship; ship.visible = true; ship.position.set(-9300, 1150, -900); }
function startGame(hero: HeroId, save: SaveData | null, trial = false) { const g = game!; mode = 'play'; g.world.sky.running = true; g.start(hero, save, trial); g.hud.show(true); ui.show(null); }

async function boot() {
  ui.show('logo'); const started = performance.now(), part = { assets: 0, world: 0 }, tick = () => ui.progress(part.assets * 0.6 + part.world * 0.4, t(part.world < 1 ? 'Raising the island from the sea' : 'Loading parcels'));
  const q = QUALITY[settings.quality], scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.3, 11000), renderer = new Renderer(canvas, scene, camera, q), assets = new Assets();
  const [data] = await Promise.all([makeWorld(f => { part.world = f; tick(); }), assets.load(f => { part.assets = f; tick(); }), document.fonts?.ready]);
  ui.progress(1, t('Whitewashing the houses')); await new Promise(r => setTimeout(r, 30));
  const world = new World(scene, assets, data, q); game = new Game({ scene, camera, renderer, assets, world, input, audio, settings, ui }); ui.game = game;
  enterMenu(); ui.show('logo'); renderer.gl.compile(scene, camera); requestAnimationFrame(frame); setTimeout(() => { if (mode === 'menu') ui.show('main'); }, Math.max(300, 2600 - (performance.now() - started)));
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { __game: game, __ui: ui, __input: input, __start: startGame });
}

let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(real, 0.05); last = now; const g = game!;
  if (dt <= 0) return;
  input.update(dt, settings.sens, settings.invertY); ui.pollPad(dt);
  if (mode === 'menu') {
    orbit += dt; const a = Math.sin(orbit * 0.09) * 0.32, y = g.world.height(-3166, 1660); g.camera.position.set(-3158.6 + Math.sin(a) * 2, y + 1.75 + Math.sin(orbit * 0.13) * 0.25, 1657.2 + a * 4); g.camera.lookAt(-3171, y + 1.35, 1658.9 + a * 1.5); g.camera.fov = 52; g.camera.updateProjectionMatrix();
    for (const h of [g.player, g.partner]) h.rig.update(dt); g.fx.update(dt, 800); g.world.update(dt, g.camera.position, g.player.pos); g.renderer.set('hurt', 0); g.renderer.set('over', 0);
  } else if (mode === 'play') {
    if (!ui.open) { if (input.pressed('pause')) { ui.show('pause'); g.pauseAudio(); } else if (input.pressed('map') && !g.cinematic) { ui.show('map'); g.pauseAudio(); } else g.update(dt); }
  }
  g.renderer.adapt(real); g.renderer.render();
}
boot().catch((e: unknown) => { console.error(e); ui.error(e instanceof Error && /WebGL/i.test(e.message) ? t('This game needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload.') : `${t('The game failed to load. Reload the page to try again.')} (${e instanceof Error ? e.message : String(e)})`); });
