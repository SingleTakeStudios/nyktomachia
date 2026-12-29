import { FLIGHT, JET, TOP, newFlight, stepFlight, type FlightInput } from '../../src/entities/flight.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CollisionWorld } from '../../src/world/collision.ts';
import { NITRO, VEHICLES, newVehicleState, stepNitro, stepVehicle } from '../../src/entities/vehiclePhysics.ts';
import { ATHENS_MISSIONS } from '../../src/story/missions.athens.ts';
import { THESSALONIKI_MISSIONS } from '../../src/story/missions.thessaloniki.ts';
import { ATHENS_LAYOUT, ATHENS_SITES } from '../../src/world/athens/layout.ts';
import { THESSALONIKI_LAYOUT, THESSALONIKI_SITES } from '../../src/world/thessaloniki/layout.ts';
import { MISSIONS as ISLAND, flagsBefore, phases } from '../../src/story/missions.ts';
import { joinSaves, parseSave } from '../../src/core/save.ts';
import { FIRST, STORY, local, regionOf } from '../../src/config.ts';
import { MISSION_XP, expectedXp } from '../../src/core/ranks.ts';
import { Arsenal } from '../../src/combat/weapons.ts';
import { HEROES } from '../../src/config.ts';
import { RANKS, TOP_LEVEL, insignia, standing, stepXp } from '../../src/core/ranks.ts';
import { DIFFICULTY } from '../../src/core/difficulty.ts';
import { WEAPONS } from '../../src/combat/weapons.ts';
import { setLanguage, t } from '../../src/i18n/i18n.ts';
import { MAILBOXES, SITES, TOWNS, placeName } from '../../src/world/layout.ts';

const MISSIONS = [...ISLAND, ...ATHENS_MISSIONS, ...THESSALONIKI_MISSIONS];
const lines = JSON.parse(readFileSync('src/story/lines.json', 'utf8')) as Record<string, [string, string]>;
const flat = new CollisionWorld(() => 0), DT = 1 / 80;
const drive = (id: string, s: number, throttle: number, steer = 0, world = flat, st = newVehicleState(0, 0, 0, 0), handbrake = false) => { for (let i = 0; i < s / DT; i++) stepVehicle(st, VEHICLES[id]!, { throttle, steer, handbrake }, DT, world); return st; };

test('every vehicle accelerates, respects its top speed and brakes to a stop', () => {
  for (const v of Object.values(VEHICLES)) {
    const s = drive(v.id, 20, 1), top = Math.hypot(s.vx, s.vz);
    assert.ok(top > v.top * 0.8 && top <= v.top * 1.02, `${v.id} reached ${top.toFixed(1)} of ${v.top}`);
    let t = 0; while (s.vz > 0.5 && t < 8) { stepVehicle(s, v, { throttle: -1, steer: 0, handbrake: false }, DT, flat); t += DT; }
    assert.ok(t < 4, `${v.id} took ${t.toFixed(1)}s to stop`);
  }
});
test('brakes are strong: 100 km/h stops within 12 m, 500 km/h within 200 m, and the handbrake helps', () => {
  const stop = (v: string, kmh: number, throttle: number, hand = false) => { const s = newVehicleState(0, 0, 0, 0); s.vz = kmh / 3.6; for (let t = 0; s.vz > 0.3 && t < 20; t += DT) stepVehicle(s, VEHICLES[v]!, { throttle, steer: 0, handbrake: hand }, DT, flat); return s.z; };
  for (const v of ['van', 'coupe', 'bike']) { assert.ok(stop(v, 100, -1) < 12, `${v} ${stop(v, 100, -1)}`); assert.ok(stop(v, 500, -1) < 200, `${v} ${stop(v, 500, -1)}`); assert.ok(stop(v, 100, 0, true) < 25, `${v} hand ${stop(v, 100, 0, true)}`); }
});
test('steering right turns right, and handbrake increases slip', () => {
  const s = drive('coupe', 1.5, 1); drive('coupe', 1, 1, 1, flat, s); assert.ok(s.x < -1 && s.yaw < 0, 'forward is +z, so right is -x');
  const a = drive('coupe', 3, 1), b = structuredClone(a); drive('coupe', 0.8, 1, 1, flat, a); drive('coupe', 0.8, 1, 1, flat, b, true); assert.ok(b.slip > a.slip);
});
test('cars stop at walls instead of tunnelling, even at top speed', () => {
  const w = new CollisionWorld(() => 0); w.addBox(0, 200, 60, 4, 0, -1, 10); const s = drive('sport', 9, 1, 0, w); assert.ok(s.z < 198, `ended at z=${s.z}`);
});
test('ramps launch cars and they land again', () => {
  const w = new CollisionWorld((_x, z) => (z > 60 && z < 80 ? (z - 60) * 0.3 : 0)); const s = newVehicleState(0, 0, 0, 0); let air = 0; for (let i = 0; i < 700; i++) { stepVehicle(s, VEHICLES.bike!, { throttle: 1, steer: 0, handbrake: false }, DT, w); air = Math.max(air, s.air); } assert.ok(air > 0.4 && s.grounded);
});
test('the jet takes off, goes where the pilot looks, pulls up before the ground, lands, and falls without a pilot', () => {
  const ground = (x: number) => (Math.abs(x) < 400 ? 20 : 20 + Math.max(0, Math.abs(x) - 900) * 0.4), s = newVehicleState(0, 20, 0, 0), f = newFlight(); let t = 0; const go = (sec: number, i: Partial<FlightInput> | null, each?: () => void) => { let r = { crash: 0, landed: false, tookOff: false }; for (let k = 0; k < sec / DT; k++) { const o = stepFlight(s, f, i && { yaw: 0, pitch: 0, throttle: 0, steer: 0, boost: false, ...i }, DT, ground); r = { crash: Math.max(r.crash, o.crash), landed: r.landed || o.landed, tookOff: r.tookOff || o.tookOff }; each?.(); if (r.crash || r.landed) break; } return r; };
  do { stepFlight(s, f, { yaw: 0, pitch: 0.1, throttle: 1, steer: 0, boost: false }, DT, ground); t += DT; } while (s.grounded && t < 20); assert.ok(t < 6 && s.z < 300, `took off after ${t.toFixed(1)} s and ${s.z.toFixed(0)} m`);
  go(8, { pitch: 0.4 }); assert.ok(s.y > 300); go(6, { yaw: 1.5 }); assert.ok(Math.abs(s.yaw - 1.5) < 0.05 && Math.abs(s.pitch) < 0.05); go(12, { yaw: 1.5, boost: true }); assert.ok(f.speed > 400); go(20, { yaw: 1.5 }); assert.ok(f.speed < 190);
  s.x = 0; s.z = 0; s.y = 400; let low = 1e9; const dive = go(30, { yaw: 0, pitch: -1.2 }, () => { low = Math.min(low, s.y - ground(s.x)); }); assert.ok(!dive.crash && !dive.landed && low > 4, `lowest ${low.toFixed(0)} m`); // the pilot wants to hit the ground, the jet does not
  s.y = 60; const down = go(40, { throttle: -1, pitch: -0.07 }); assert.ok(down.landed && !down.crash && s.grounded); go(12, { throttle: -1 }); assert.equal(f.speed, 0);
  Object.assign(s, { y: 500, grounded: false, pitch: 0 }); f.speed = 200; assert.ok(go(30, null).crash > 30);
  Object.assign(s, { x: 0, z: 11400, y: 800, grounded: false, pitch: 0, yaw: 0 }); f.speed = 175; go(30, { yaw: 0 }); assert.ok(s.z < 11300, 'turned back at the edge of the map');
});
test('raycasts hit rotated boxes and the ground', () => {
  const w = new CollisionWorld(() => 0); w.addBox(0, 50, 10, 10, Math.PI / 4, 0, 10); const h = w.raycast(0, 2, 0, 0, 0, 1, 100)!; assert.ok(h.kind === 'solid' && Math.abs(h.t - (50 - Math.SQRT2 * 5)) < 0.1);
  const g = w.raycast(0, 10, 0, 0, -1, 0, 50)!; assert.ok(g.kind === 'ground' && Math.abs(g.t - 10) < 0.1); assert.equal(w.raycast(0, 20, 0, 0, 0, 1, 100), null);
});
test('missions only reference real lines, voice clips and sites', () => {
  for (const m of MISSIONS) for (const s of m.steps) { if ('lines' in s) for (const l of Object.values(s.lines ?? {}) as string[]) assert.ok(lines[l], `${m.id}: ${l}`); if (s.do === 'destroy') for (const i of s.ids) assert.ok((m.id[0] === 'a' ? ATHENS_SITES : m.id[0] === 't' ? THESSALONIKI_SITES : SITES).some(v => v.id === i)); }
  for (const [id, [role]] of Object.entries(lines)) for (const w of role === 'lead' || role === 'partner' ? ['danae', 'nikos'] : [role]) for (const l of ['', 'el/']) assert.ok(existsSync(`public/audio/voice/${l}${id}.${w}.mp3`), `missing voice ${l}${id}.${w}`);
});
test('missions that can be failed have a checkpoint first', () => { for (const m of MISSIONS) { const c = m.steps.findIndex(s => s.do === 'checkpoint'), f = m.steps.findIndex(s => ['goto', 'deliver', 'waves', 'defend', 'destroy', 'takeoff', 'airstrike'].includes(s.do)); assert.ok(c >= 0 && c < f, m.id); } });
test('drop boxes stand on their own ground, not inside a site', () => { for (const b of MAILBOXES) assert.ok(SITES.every(s => !s.model || Math.hypot(s.x - b.x, s.z - b.z) > 15), b.id); });
test('corrupt or foreign saves are rejected, good ones load', () => {
  for (const bad of [null, '', '{', '{}', '{"v":3}', '{"v":2,"hero":"bob"}', '{"v":1,"hero":"mara"}']) assert.equal(parseSave(bad), null);
  const ok = { v: 2, hero: 'danae', mission: 2, x: 1, z: 2, hour: 9, cash: 5, health: 80, armor: 0, ammo: {}, weapons: ['pistol'], grenades: 0, upgrades: {}, visited: [], stats: {}, savedAt: 0 }; assert.deepEqual(parseSave(JSON.stringify(ok)), ok); assert.equal(parseSave(JSON.stringify({ ...ok, x: null })), null);
});
test('ammo is conserved across firing and reloading', () => {
  const a = new Arsenal(); a.give('rifle', 72); a.select('rifle'); a.update(1); let shots = 0;
  for (let i = 0; i < 4000; i++) { a.update(0.05); if (a.tryFire()) shots++; else a.startReload(); } assert.equal(shots, 36 + 72); assert.equal(a.loaded.rifle! + a.reserve.rifle!, 0);
});

test('every text on screen and every spoken line has a Greek version', () => {
  const need = new Set<string>(), el = JSON.parse(readFileSync('src/i18n/el.json', 'utf8')) as Record<string, string>, subs = JSON.parse(readFileSync('src/story/lines.el.json', 'utf8')) as Record<string, string>;
  // literals passed to t() and to the small helpers around it, anywhere in the source
  for (const f of readdirSync('src', { recursive: true }) as string[]) if (f.endsWith('.ts')) for (const m of readFileSync(`src/${f}`, 'utf8').matchAll(/\b(?:t|tr|h|head)\(((?:[^()'"]|'(?:[^'\\]|\\.)*')*)/g)) for (const q of m[1]!.matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/^[A-Z[{(+\d]/.test(q[1]!) && q[1]!.length > 2) need.add(q[1]!.replace(/\\'/g, "'"));
  for (const m of readFileSync('index.html', 'utf8').matchAll(/data-(?:t|athens|thessaloniki)="([^"]+)"/g)) need.add(m[1]!);
  for (const m of readFileSync('src/ui/ui.ts', 'utf8').matchAll(/(?:island|athens|thessaloniki): \['([^']+)', '([^']+)'\]/g)) { need.add(m[1]!); need.add(m[2]!); }
  for (const m of readFileSync('src/ui/ui.ts', 'utf8').matchAll(/(?:range|check|pick)\('\w+', '([^']+)'/g)) need.add(m[1]!);
  for (const m of (readFileSync('src/story/cutscenes.ts', 'utf8') + readFileSync('src/story/cutscenes.athens.ts', 'utf8') + readFileSync('src/story/cutscenes.thessaloniki.ts', 'utf8')).matchAll(/card: \['([^']+)', '([^']+)'\]/g)) { need.add(m[1]!); need.add(m[2]!); }
  for (const m of readFileSync('src/story/encounters.ts', 'utf8').matchAll(/(?:title|text): '([^']+)'/g)) need.add(m[1]!); for (const p of MISSIONS.flatMap(phases)) need.add(p.name); for (const s of MISSIONS.flatMap(m => m.steps)) if (s.do === 'take') need.add(s.prompt);
  for (const m of MISSIONS) for (const s of [m.title, m.brief, m.start?.text, ...m.steps.flatMap(s => ['text' in s ? s.text : '', 'hint' in s ? s.hint : ''])]) if (s) need.add(s);
  for (const v of [...RANKS, ...Object.values(HEROES).flatMap(h => [h.name, h.blurb]), ...Object.values(DIFFICULTY).flatMap(d => [d.name, d.text]), ...[...Object.values(VEHICLES), JET].map(x => x.name), ...Object.values(WEAPONS).map(w => w.name), ...[...TOWNS, ...SITES, ...MAILBOXES, ...ATHENS_SITES, ...THESSALONIKI_SITES, ...[ATHENS_LAYOUT, THESSALONIKI_LAYOUT].flatMap(l => [...l.towns, ...l.boxes])].map(p => p.name), ...ATHENS_LAYOUT.names, ...THESSALONIKI_LAYOUT.names]) need.add(v);
  for (let x = -5000; x <= 5000; x += 250) for (let z = -5000; z <= 5000; z += 250) need.add(placeName(x, z));
  assert.deepEqual([...need].filter(k => !el[k]), []); assert.deepEqual(Object.keys(lines).filter(k => !subs[k]), []);
  const values = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort(), marks = (s: string) => (s.match(/\[[^\]]+\]/g) ?? []).length;
  for (const [k, v] of Object.entries(el)) { assert.deepEqual(values(v), values(k), k); assert.equal(marks(v), marks(k), k); }
  setLanguage('el'); assert.equal(t('Spire destroyed ({n}/3)', { n: 2 }), 'Ο πύργος καταστράφηκε (2/3)'); setLanguage('en'); assert.equal(t('Chora'), 'Chora');
});
test('the couple can only be recruited after the first fight, and get help wherever something must be destroyed', () => {
  const m4 = MISSIONS[3]!.steps.map(s => (s.do === 'scene' ? s.id : s.do)); assert.ok(m4.indexOf('waves') < m4.indexOf('recruit') && m4.indexOf('recruit') < m4.indexOf('training'));
  assert.deepEqual(MISSIONS.flatMap(m => m.steps.flatMap(s => (s.do === 'scene' ? [`${m.id}:${s.id}`] : []))), ['m1:intro', 'm2:signal', 'm3:arrival', 'm4:recruit', 'm4:training', 'm8:breach', 'm9:landing', 'm9:lift', 'm9:launch', 'm9:shipfall', 'm9:debrief', 'm13:ferry', 'a1:athens', 'a2:lights', 'a5:severed', ...['scramble', 'landing', 'lift', 'launch', 'shipfall', 'freed'].map(s => `a6:${s}`), 't1:gulf', 't5:severed', ...['scramble', 'landing', 'lift', 'launch', 'shipfall', 'horns'].map(s => `t6:${s}`)]);
  for (const m of MISSIONS) for (const s of m.steps) if (s.do === 'destroy') assert.ok(s.squad.n >= 3, m.id);
});
test('XP climbs one rank per level, up to the top and no further', () => {
  let xp = 0; for (let l = 1; l < TOP_LEVEL; l++) { assert.deepEqual([standing(xp).level, standing(xp).rank], [l, RANKS[l - 1]]); assert.equal(standing(xp + stepXp(l) - 1).level, l); xp += stepXp(l); }
  assert.deepEqual(standing(xp), { level: TOP_LEVEL, rank: 'Colonel', into: 0, need: 0 }); assert.equal(standing(1e9).level, TOP_LEVEL); assert.equal(new Set(RANKS.map((_, i) => insignia(i + 1))).size, TOP_LEVEL);
});
test('nitro makes every vehicle much faster, runs dry, refills and wears off', () => {
  for (const v of Object.values(VEHICLES)) {
    const s = drive(v.id, 20, 1); for (let i = 0; i < 12 / DT; i++) stepVehicle(s, v, { throttle: 1, steer: 0, handbrake: false, nitro: true }, DT, flat); assert.equal(Math.round(s.vz * 3.6), 500, v.id); drive(v.id, 12, 1, 0, flat, s);
    const n = { tank: 1, on: false, spent: false }, before = s.vz; let t = 0; do { stepNitro(n, true, DT, false); stepVehicle(s, v, { throttle: 1, steer: 0, handbrake: false, nitro: n.on }, DT, flat); t += DT; } while (n.on);
    assert.ok(s.vz > before * 1.35 && s.vz <= NITRO.speed + 0.01, `${v.id}: ${before.toFixed(0)} to ${s.vz.toFixed(0)}`); assert.ok(Math.abs(t - NITRO.burn) < 0.1);
    for (let i = 0; i < 80; i++) stepNitro(n, true, DT, false); assert.ok(!n.on, 'holding the key must not stutter'); stepNitro(n, false, DT, false); stepNitro(n, true, DT, false); assert.ok(n.on);
    const e = { tank: 1, on: false, spent: false }; for (let i = 0; i < 1600; i++) stepNitro(e, true, DT, true); assert.ok(e.on && e.tank === 1);
    drive(v.id, 12, 1, 0, flat, s); assert.ok(s.vz < v.top * 1.06, `${v.id} still at ${s.vz.toFixed(0)}`);
  }
});

test('one story: the regions follow each other without gaps, and ranks grow with it', () => {
  assert.deepEqual([FIRST.athens, FIRST.thessaloniki, STORY], [ISLAND.length, ISLAND.length + ATHENS_MISSIONS.length, MISSIONS.length]); assert.equal(MISSION_XP.length, STORY);
  assert.deepEqual([0, 13, 14, 19, 20, 26].map(regionOf), ['island', 'island', 'athens', 'athens', 'thessaloniki', 'thessaloniki']); assert.deepEqual([local(20, 'athens'), local(3, 'athens'), local(26, 'island'), local(22, 'thessaloniki')], [6, 0, 14, 2]);
  assert.equal(standing(expectedXp(4)).level, 1); for (let i = 1; i <= STORY; i++) assert.ok(expectedXp(i) >= expectedXp(i - 1)); assert.equal(standing(expectedXp(20)).level, TOP_LEVEL);
});
test('saves from when every region had its own are joined, once', () => {
  const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }, sv = (mission: number, more = {}) => JSON.stringify({ v: 2, hero: 'danae', mission, x: 1, z: 2, hour: 9, cash: 5, health: 80, armor: 0, ammo: {}, weapons: ['pistol'], grenades: 0, upgrades: {}, visited: [], stats: {}, savedAt: 0, ...more });
  m.set('nyktomachia.save', sv(5, { cash: 700, upgrades: { a: 2 } })); joinSaves(store); assert.equal(m.get('nyktomachia.save'), sv(5, { cash: 700, upgrades: { a: 2 } }));
  m.set('nyktomachia.save.athens', sv(3, { at: { step: 2, x: 0, z: 0, yaw: 0, flags: [] } })); joinSaves(store); const s = parseSave(m.get('nyktomachia.save')!)!; assert.deepEqual([m.size, s.mission, s.region, s.cash, s.upgrades.a, s.at?.step, s.xp], [1, 17, 'athens', 700, 2, 2, expectedXp(17)]);
});

test('the jet climbs to its top height, stays level there, and pulls out of the dive back', () => {
  for (const hyper of [false, true]) {
    const s = { ...newVehicleState(0, 900, 0, 0), grounded: false, air: 9 }, f = newFlight(300), fly = (pitch: number, secs: number, low = false) => { let lowest = 1e9, highest = 0; for (let i = 0; i < secs * 50; i++) { const r = stepFlight(s, f, { yaw: 0.5, pitch, throttle: 0, steer: 0, boost: true, hyper, low }, 0.02, () => 250); assert.equal(r.crash, 0); lowest = Math.min(lowest, s.y); highest = Math.max(highest, s.y); s.x = s.z = 0; } return [lowest, highest] as const; };
    const up = fly(1.2, 40); assert.ok(up[1] > TOP - 100 && up[1] <= TOP, `${up[1]}`); assert.ok(fly(1.2, 20)[0] > TOP - 100); const down = fly(-1.2, 40); assert.ok(down[0] > 260 && s.y < 1500, `${down[0]} ${s.y}`);
    s.y = 1500; assert.ok(fly(1.2, 30, true)[1] < TOP - 300); assert.ok(s.y < FLIGHT.ceiling + 600);
  }
});
