import './ui/style.css';
import * as THREE from 'three';
import { Audio } from './audio/audio.ts';
import { ATHENS, CITY, REGION, THESSALONIKI, WAR, local, type HeroId } from './config.ts';
import { Assets } from './core/assets.ts';
import { Input } from './core/input.ts';
import { Renderer } from './core/renderer.ts';
import { loadSettings, type SaveData } from './core/save.ts';
import { Game } from './game.ts';
import { language, setLanguage, t } from './i18n/i18n.ts';
import { crossing, type Crossing } from './story/borders.ts';
import { landed, practice } from './story/missions.ts';
import { Ui } from './ui/ui.ts';
import { QUALITY, World } from './world/world.ts';
import { site } from './world/layout.ts';
import { PROMENADE } from './world/thessaloniki/layout.ts';
import { openCityMap, unpack } from './world/realcity/map.ts';
import type { WorldData } from './world/worldgen.ts';
import WorldWorker from './world/worldgen.worker.ts?worker&inline';

const settings = loadSettings(), canvas = document.getElementById('view') as HTMLCanvasElement, input = new Input(canvas), audio = new Audio();
audio.apply(settings);
let mode: 'boot' | 'menu' | 'play' = 'boot', game: Game | null = null, orbit = 0;

const ui = new Ui(settings, {
  play: (hero, save, trial) => startGame(hero, save, trial), quit: () => enterMenu(), settingsChanged: () => { audio.apply(settings); if (language() !== settings.language) { setLanguage(settings.language); ui.translate(); } }, sound: n => audio.play(n, { vol: 0.5 }),
  focus: playing => { input.enabled = playing && mode === 'play'; input.flush(); if (input.enabled) input.lock(); else input.unlock(); },
});

setLanguage(settings.language); ui.translate(); // after the menus have been made

/** The streets of a real city, read by the page and by the world worker. */
async function loadMap(): Promise<ArrayBuffer> { const r = await fetch(`maps/${REGION}.map`); if (!r.ok) throw new Error(`Map: ${r.status}`); return unpack(await r.arrayBuffer()); }
async function makeWorld(progress: (f: number) => void): Promise<WorldData> {
  const map = CITY ? await loadMap() : null; if (map) openCityMap(map);
  return new Promise((resolve, reject) => {
    const w = new WorldWorker({ name: REGION }); if (map) w.postMessage(map); w.onerror = e => reject(new Error(e.message || 'World generation failed'));
    w.onmessage = (e: MessageEvent<{ progress?: number; data?: WorldData }>) => { if (e.data.data) { resolve(e.data.data); w.terminate(); } else progress(e.data.progress ?? 0); };
  });
}
function enterMenu() { mode = 'menu'; const g = game!; g.pauseAudio(); g.missions.hold = false; g.start('danae', null); g.scenes.abort(); g.missions.reset(); g.hud.reset(); g.voice.clear(); g.hud.show(false); g.borders.hide(); stage(g); audio.playMusic('menu'); ui.show('main'); }
/** Menu backdrop: moonlight at Golden Beach, and something enormous on the horizon. */
function stage(g: Game) {
  if (CITY) { stageCity(g); return; }
  g.arsenal.unarmed = true; g.world.sky.hour = 4.35; g.world.sky.invasion = g.world.sky.invasionTarget = 0.3; g.world.sky.fill = 0.5; g.world.sky.running = false; g.placeCouple(-3166, 1660, -1.45); g.partner.teleport(-3166.2, 1661.05, -1.75); g.player.rig.play('Idle', 0); g.partner.rig.play('Look', 0); g.partner.rig.gaze = -0.5; const v = g.callVehicle('van'); Object.assign(v.s, { x: -3169, z: 1653.6, yaw: -2.2, y: g.world.height(-3169, 1653.6), pitch: 0, roll: 0 }); v.sync(0); g.vehicles.headlights(v, 9); const ship = g.scenes.ship; ship.visible = true; ship.position.set(-9300, 1150, -900); }
/** The other backdrops: Philopappou hill before dawn, with the Acropolis across the valley and the ship above it, and the promenade of Thessaloniki at sunset. */
const LOOKOUT = ATHENS ? { x: -925, z: 868, yaw: 2.37 } : PROMENADE;
function stageCity(g: Game) { const { x, z, yaw } = LOOKOUT; g.arsenal.unarmed = true; g.world.sky.hour = ATHENS ? 5.1 : 18.7; g.world.sky.invasion = g.world.sky.invasionTarget = ATHENS ? 0.6 : 0.45; g.world.sky.fill = 0.6; g.world.sky.running = false; g.placeCouple(x, z, yaw); g.partner.teleport(x + 0.95, z + 0.75, yaw - 0.35); g.player.rig.play('Idle', 0); g.partner.rig.play('Look', 0); g.scenes.setOccupied(true); g.world.prewarm(g.player.pos); }
function startGame(hero: HeroId, save: SaveData | null, trial = false, flight: Crossing | null = null) { const g = game!; mode = 'play'; const at = local(save?.mission ?? 0), aloft = !flight && THESSALONIKI && !save?.at && (at >= WAR.gate || (!trial && at === 0)); g.missions.hold = !!flight || aloft; g.world.sky.running = true; g.start(hero, save, trial); g.hud.show(true); ui.show(null); if (flight?.from) { g.borders.arrive(flight.from); g.save(); } else if (aloft) firstFlight(g); }
/** Whoever has not landed in Thessaloniki yet, and free roam there, start in the air: over the gulf with the White Tower ahead, or above the place where the game was saved. */
function firstFlight(g: Game) { const { x, z } = g.player.pos, home = site('depot'), fresh = Math.hypot(x - home.x, z - home.z) < 80, [fx, fz] = fresh ? [-560, 1560] : [x, z]; g.air.tour(fx, fz, Math.atan2(32 - fx, 797 - fz)); }

async function boot() {
  ui.show('logo'); const started = performance.now(), part = { assets: 0, world: 0 }, tick = () => ui.progress(part.assets * 0.6 + part.world * 0.4, t(part.world < 1 ? (ATHENS ? 'Counting the balconies of Athens' : CITY ? 'Laying out the streets of Thessaloniki' : 'Raising the island from the sea') : 'Loading parcels'));
  const q = QUALITY[settings.quality], scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.3, 30000), renderer = new Renderer(canvas, scene, camera, q), assets = new Assets();
  const [data] = await Promise.all([makeWorld(f => { part.world = f; tick(); }), assets.load(f => { part.assets = f; tick(); }), document.fonts?.ready]);
  ui.progress(1, t('Whitewashing the houses')); await new Promise(r => setTimeout(r, 30));
  const world = new World(scene, assets, data, q); game = new Game({ scene, camera, renderer, assets, world, input, audio, settings, ui }); ui.game = game;
  enterMenu(); ui.show('logo'); renderer.gl.compile(scene, camera); requestAnimationFrame(frame); const c = crossing(); if (c?.from && c.gear) startGame(c.hero, landed(c.gear), c.trial, c); else if (c) { startGame(c.hero, c.pick ? practice(c.pick[0], c.hero, c.pick[1]) : c.gear, c.trial); game.borders.fresh = true; } else setTimeout(() => { if (mode === 'menu') ui.show('main'); }, Math.max(300, 2600 - (performance.now() - started)));
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { __game: game, __ui: ui, __input: input, __start: startGame });
}

let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(real, 0.05); last = now; const g = game!;
  if (dt <= 0) return;
  input.update(dt, settings.sens, settings.invertY); ui.pollPad(dt);
  if (mode === 'menu') {
    orbit += dt; const a = Math.sin(orbit * 0.09) * 0.32; if (CITY) { const { x, z, yaw } = LOOKOUT, S = Math.sin(yaw), C = Math.cos(yaw), y = g.world.height(x, z); g.camera.position.set(x - S * 4.6 - C * (2.2 + a), y + 1.95 + Math.sin(orbit * 0.13) * 0.2, z - C * 4.6 + S * (2.2 + a)); g.camera.lookAt(x + S * 60 + C * 10, y + 9, z + C * 60 - S * 10); } else { const y = g.world.height(-3166, 1660); g.camera.position.set(-3158.6 + Math.sin(a) * 2, y + 1.75 + Math.sin(orbit * 0.13) * 0.25, 1657.2 + a * 4); g.camera.lookAt(-3171, y + 1.35, 1658.9 + a * 1.5); } g.camera.fov = CITY ? 40 : 52; g.camera.updateProjectionMatrix();
    for (const h of [g.player, g.partner]) h.rig.update(dt); g.fx.update(dt, 800); g.world.update(dt, g.camera.position, g.player.pos); g.renderer.set('hurt', 0); g.renderer.set('over', 0);
  } else if (mode === 'play') {
    if (!ui.open) { if (input.pressed('pause')) { ui.show('pause'); g.pauseAudio(); } else if (input.pressed('map') && !g.cinematic) { ui.show('map'); g.pauseAudio(); } else g.update(dt); }
  }
  g.renderer.adapt(real); g.renderer.render();
}
boot().catch((e: unknown) => { console.error(e); ui.error(e instanceof Error && /WebGL/i.test(e.message) ? t('This game needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload.') : `${t('The game failed to load. Reload the page to try again.')} (${e instanceof Error ? e.message : String(e)})`); });
