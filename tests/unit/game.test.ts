import {
  LASERS,
  LASER_FROM,
  laserAt,
  laserFor,
} from '../../src/combat/lasers.ts';
import {REGIONS} from '../../src/config.ts';
import {PLACE_TIPS, TIPS} from '../../src/ui/tips.ts';
import {
  FLIGHT,
  JET,
  TOP,
  newFlight,
  stepFlight,
  type FlightInput,
} from '../../src/entities/flight.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {source} from '../source.ts';
import {CollisionWorld} from '../../src/world/collision.ts';
import {
  NITRO,
  VEHICLES,
  newVehicleState,
  stepNitro,
  stepVehicle,
} from '../../src/entities/vehiclePhysics.ts';
import {ERRANDS} from '../../src/story/errands.ts';
import {ALL_MISSIONS} from '../../src/story/missions.ts';
import {ATHENS_MISSIONS} from '../../src/story/missions.athens.ts';
import {SERRES_MISSIONS} from '../../src/story/missions.serres.ts';
import {ISTANBUL_MISSIONS} from '../../src/story/missions.istanbul.ts';
import {
  CAPITAL_MISSIONS,
  FACTORY_MISSIONS,
  HARBOUR_MISSIONS,
  HOME_MISSIONS,
  LIFTOFF_MISSIONS,
} from '../../src/story/missions.finale.ts';
import {
  CAPITAL_LAYOUT,
  CAPITAL_SITES,
  FACTORY_LAYOUT,
  FACTORY_SITES,
  HARBOUR_LAYOUT,
  HARBOUR_SITES,
} from '../../src/world/theirs/layout.ts';
import {CAIRO_MISSIONS} from '../../src/story/missions.cairo.ts';
import {NAIROBI_MISSIONS} from '../../src/story/missions.nairobi.ts';
import {CAPETOWN_MISSIONS} from '../../src/story/missions.capetown.ts';
import {PARIS_MISSIONS} from '../../src/story/missions.paris.ts';
import {LONDON_MISSIONS} from '../../src/story/missions.london.ts';
import {NEWYORK_MISSIONS} from '../../src/story/missions.newyork.ts';
import {SANFRANCISCO_MISSIONS} from '../../src/story/missions.sanfrancisco.ts';
import {RIO_MISSIONS} from '../../src/story/missions.rio.ts';
import {ANTARCTICA_MISSIONS} from '../../src/story/missions.antarctica.ts';
import {SYDNEY_MISSIONS} from '../../src/story/missions.sydney.ts';
import {TOKYO_MISSIONS} from '../../src/story/missions.tokyo.ts';
import {SHANGHAI_MISSIONS} from '../../src/story/missions.shanghai.ts';
import {MUMBAI_MISSIONS} from '../../src/story/missions.mumbai.ts';
import {DUBAI_MISSIONS} from '../../src/story/missions.dubai.ts';
import {TBILISI_MISSIONS} from '../../src/story/missions.tbilisi.ts';
import {MOSCOW_MISSIONS} from '../../src/story/missions.moscow.ts';
import {XANTHI_MISSIONS} from '../../src/story/missions.xanthi.ts';
import {THESSALONIKI_MISSIONS} from '../../src/story/missions.thessaloniki.ts';
import {ATHENS_LAYOUT, ATHENS_SITES} from '../../src/world/athens/layout.ts';
import {SERRES_LAYOUT, SERRES_SITES} from '../../src/world/serres/layout.ts';
import {
  ISTANBUL_LAYOUT,
  ISTANBUL_SITES,
} from '../../src/world/istanbul/layout.ts';
import {CAIRO_LAYOUT, CAIRO_SITES} from '../../src/world/cairo/layout.ts';
import {NAIROBI_LAYOUT, NAIROBI_SITES} from '../../src/world/nairobi/layout.ts';
import {
  CAPETOWN_LAYOUT,
  CAPETOWN_SITES,
} from '../../src/world/capetown/layout.ts';
import {PARIS_LAYOUT, PARIS_SITES} from '../../src/world/paris/layout.ts';
import {LONDON_LAYOUT, LONDON_SITES} from '../../src/world/london/layout.ts';
import {NEWYORK_LAYOUT, NEWYORK_SITES} from '../../src/world/newyork/layout.ts';
import {
  SANFRANCISCO_LAYOUT,
  SANFRANCISCO_SITES,
} from '../../src/world/sanfrancisco/layout.ts';
import {RIO_LAYOUT, RIO_SITES} from '../../src/world/rio/layout.ts';
import {
  ANTARCTICA_LAYOUT,
  ANTARCTICA_SITES,
} from '../../src/world/antarctica/layout.ts';
import {SYDNEY_LAYOUT, SYDNEY_SITES} from '../../src/world/sydney/layout.ts';
import {TOKYO_LAYOUT, TOKYO_SITES} from '../../src/world/tokyo/layout.ts';
import {
  SHANGHAI_LAYOUT,
  SHANGHAI_SITES,
} from '../../src/world/shanghai/layout.ts';
import {MUMBAI_LAYOUT, MUMBAI_SITES} from '../../src/world/mumbai/layout.ts';
import {DUBAI_LAYOUT, DUBAI_SITES} from '../../src/world/dubai/layout.ts';
import {TBILISI_LAYOUT, TBILISI_SITES} from '../../src/world/tbilisi/layout.ts';
import {MOSCOW_LAYOUT, MOSCOW_SITES} from '../../src/world/moscow/layout.ts';
import {ROUTE, kilometres} from '../../src/world/route.ts';
import {XANTHI_LAYOUT, XANTHI_SITES} from '../../src/world/xanthi/layout.ts';
import {
  THESSALONIKI_LAYOUT,
  THESSALONIKI_SITES,
} from '../../src/world/thessaloniki/layout.ts';
import {
  MISSIONS as ISLAND,
  flagsBefore,
  phases,
} from '../../src/story/missions.ts';
import {CHEATS, DEFAULT_SETTINGS, SaveStore} from '../../src/core/save.ts';
import {BRANDS, FIRST, STORY, local, regionOf} from '../../src/config.ts';
import {Arsenal} from '../../src/combat/weapons.ts';
import {HEROES} from '../../src/config.ts';
import {
  Army,
  MISSION_XP,
  RECRUITED,
  SIGNED,
  expected,
} from '../../src/core/ranks.ts';
import {Region} from '../../src/core/region.ts';
import {DIFFICULTY} from '../../src/core/difficulty.ts';
import {WEAPONS} from '../../src/combat/weapons.ts';
import {setLanguage, t} from '../../src/i18n/i18n.ts';
import {MAILBOXES, SITES, TOWNS, placeName} from '../../src/world/layout.ts';

const FINALE = [
  ...LIFTOFF_MISSIONS,
  ...HARBOUR_MISSIONS,
  ...FACTORY_MISSIONS,
  ...CAPITAL_MISSIONS,
  ...HOME_MISSIONS,
];
const MISSIONS = [
  ...ISLAND,
  ...ATHENS_MISSIONS,
  ...THESSALONIKI_MISSIONS,
  ...SERRES_MISSIONS,
  ...XANTHI_MISSIONS,
  ...ISTANBUL_MISSIONS,
  ...MOSCOW_MISSIONS,
  ...TBILISI_MISSIONS,
  ...DUBAI_MISSIONS,
  ...MUMBAI_MISSIONS,
  ...SHANGHAI_MISSIONS,
  ...TOKYO_MISSIONS,
  ...SYDNEY_MISSIONS,
  ...ANTARCTICA_MISSIONS,
  ...RIO_MISSIONS,
  ...SANFRANCISCO_MISSIONS,
  ...NEWYORK_MISSIONS,
  ...LONDON_MISSIONS,
  ...PARIS_MISSIONS,
  ...CAPETOWN_MISSIONS,
  ...NAIROBI_MISSIONS,
  ...CAIRO_MISSIONS,
  ...FINALE,
];
const lines = JSON.parse(
  readFileSync('src/story/lines.json', 'utf8'),
) as Record<string, [string, string]>;
const flat = new CollisionWorld(() => 0),
  DT = 1 / 80;
const drive = (
  id: string,
  s: number,
  throttle: number,
  steer = 0,
  world = flat,
  st = newVehicleState(0, 0, 0, 0),
  handbrake = false,
) => {
  for (let i = 0; i < s / DT; i++)
    stepVehicle(st, VEHICLES[id]!, {throttle, steer, handbrake}, DT, world);
  return st;
};

test('every vehicle accelerates, respects its top speed and brakes to a stop', () => {
  for (const v of Object.values(VEHICLES)) {
    const s = drive(v.id, 20, 1),
      top = Math.hypot(s.vx, s.vz);
    assert.ok(
      top > v.top * 0.8 && top <= v.top * 1.02,
      `${v.id} reached ${top.toFixed(1)} of ${v.top}`,
    );
    let t = 0;
    while (s.vz > 0.5 && t < 8) {
      stepVehicle(s, v, {throttle: -1, steer: 0, handbrake: false}, DT, flat);
      t += DT;
    }
    assert.ok(t < 4, `${v.id} took ${t.toFixed(1)}s to stop`);
  }
});
test('brakes are strong: 100 km/h stops within 12 m, 500 km/h within 200 m, and the handbrake helps', () => {
  const stop = (v: string, kmh: number, throttle: number, hand = false) => {
    const s = newVehicleState(0, 0, 0, 0);
    s.vz = kmh / 3.6;
    for (let t = 0; s.vz > 0.3 && t < 20; t += DT)
      stepVehicle(
        s,
        VEHICLES[v]!,
        {throttle, steer: 0, handbrake: hand},
        DT,
        flat,
      );
    return s.z;
  };
  for (const v of ['van', 'coupe', 'bike']) {
    assert.ok(stop(v, 100, -1) < 12, `${v} ${stop(v, 100, -1)}`);
    assert.ok(stop(v, 500, -1) < 200, `${v} ${stop(v, 500, -1)}`);
    assert.ok(stop(v, 100, 0, true) < 25, `${v} hand ${stop(v, 100, 0, true)}`);
  }
});
test('steering right turns right, and handbrake increases slip', () => {
  const s = drive('coupe', 1.5, 1);
  drive('coupe', 1, 1, 1, flat, s);
  assert.ok(s.x < -1 && s.yaw < 0, 'forward is +z, so right is -x');
  const a = drive('coupe', 3, 1),
    b = structuredClone(a);
  drive('coupe', 0.8, 1, 1, flat, a);
  drive('coupe', 0.8, 1, 1, flat, b, true);
  assert.ok(b.slip > a.slip);
});
test('cars stop at walls instead of tunnelling, even at top speed', () => {
  const w = new CollisionWorld(() => 0);
  w.addBox(0, 200, 60, 4, 0, -1, 10);
  const s = drive('sport', 9, 1, 0, w);
  assert.ok(s.z < 198, `ended at z=${s.z}`);
});
test('ramps launch cars and they land again', () => {
  const w = new CollisionWorld((_x, z) =>
    z > 60 && z < 80 ? (z - 60) * 0.3 : 0,
  );
  const s = newVehicleState(0, 0, 0, 0);
  let air = 0;
  for (let i = 0; i < 700; i++) {
    stepVehicle(
      s,
      VEHICLES.bike!,
      {throttle: 1, steer: 0, handbrake: false},
      DT,
      w,
    );
    air = Math.max(air, s.air);
  }
  assert.ok(air > 0.4 && s.grounded);
});
test('the jet takes off, goes where the pilot looks, pulls up before the ground, lands, and falls without a pilot', () => {
  const ground = (x: number) =>
      Math.abs(x) < 400 ? 20 : 20 + Math.max(0, Math.abs(x) - 900) * 0.4,
    s = newVehicleState(0, 20, 0, 0),
    f = newFlight();
  let t = 0;
  const go = (
    sec: number,
    i: Partial<FlightInput> | null,
    each?: () => void,
  ) => {
    let r = {crash: 0, landed: false, tookOff: false};
    for (let k = 0; k < sec / DT; k++) {
      const o = stepFlight(
        s,
        f,
        i && {yaw: 0, pitch: 0, throttle: 0, steer: 0, boost: false, ...i},
        DT,
        ground,
      );
      r = {
        crash: Math.max(r.crash, o.crash),
        landed: r.landed || o.landed,
        tookOff: r.tookOff || o.tookOff,
      };
      each?.();
      if (r.crash || r.landed) break;
    }
    return r;
  };
  do {
    stepFlight(
      s,
      f,
      {yaw: 0, pitch: 0.1, throttle: 1, steer: 0, boost: false},
      DT,
      ground,
    );
    t += DT;
  } while (s.grounded && t < 20);
  assert.ok(
    t < 6 && s.z < 300,
    `took off after ${t.toFixed(1)} s and ${s.z.toFixed(0)} m`,
  );
  go(8, {pitch: 0.4});
  assert.ok(s.y > 300);
  go(6, {yaw: 1.5});
  assert.ok(Math.abs(s.yaw - 1.5) < 0.05 && Math.abs(s.pitch) < 0.05);
  go(12, {yaw: 1.5, boost: true});
  assert.ok(f.speed > 400);
  go(20, {yaw: 1.5});
  assert.ok(f.speed < 190);
  s.x = 0;
  s.z = 0;
  s.y = 400;
  let low = 1e9;
  const dive = go(30, {yaw: 0, pitch: -1.2}, () => {
    low = Math.min(low, s.y - ground(s.x));
  });
  assert.ok(
    !dive.crash && !dive.landed && low > 4,
    `lowest ${low.toFixed(0)} m`,
  ); // the pilot wants to hit the ground, the jet does not
  s.y = 60;
  const down = go(40, {throttle: -1, pitch: -0.07});
  assert.ok(down.landed && !down.crash && s.grounded);
  go(12, {throttle: -1});
  assert.equal(f.speed, 0);
  Object.assign(s, {y: 500, grounded: false, pitch: 0});
  f.speed = 200;
  assert.ok(go(30, null).crash > 30);
  Object.assign(s, {x: 0, z: 11400, y: 800, grounded: false, pitch: 0, yaw: 0});
  f.speed = 175;
  go(30, {yaw: 0});
  assert.ok(s.z < 11300, 'turned back at the edge of the map');
});
test('raycasts hit rotated boxes and the ground', () => {
  const w = new CollisionWorld(() => 0);
  w.addBox(0, 50, 10, 10, Math.PI / 4, 0, 10);
  const h = w.raycast(0, 2, 0, 0, 0, 1, 100)!;
  assert.ok(h.kind === 'solid' && Math.abs(h.t - (50 - Math.SQRT2 * 5)) < 0.1);
  const g = w.raycast(0, 10, 0, 0, -1, 0, 50)!;
  assert.ok(g.kind === 'ground' && Math.abs(g.t - 10) < 0.1);
  assert.equal(w.raycast(0, 20, 0, 0, 0, 1, 100), null);
});
test('missions only reference real lines, voice clips and sites', () => {
  for (const m of MISSIONS)
    for (const s of m.steps) {
      if ('lines' in s)
        for (const l of Object.values(s.lines ?? {}) as string[])
          assert.ok(lines[l], `${m.id}: ${l}`);
      if (s.do === 'destroy')
        for (const i of s.ids)
          assert.ok(
            (m.id[0] === 'a'
              ? ATHENS_SITES
              : m.id[0] === 't'
                ? THESSALONIKI_SITES
                : m.id[0] === 's'
                  ? SERRES_SITES
                  : m.id[0] === 'x'
                    ? XANTHI_SITES
                    : m.id[0] === 'i'
                      ? ISTANBUL_SITES
                      : m.id[0] === 'k'
                        ? MOSCOW_SITES
                        : m.id[0] === 'g'
                          ? TBILISI_SITES
                          : m.id[0] === 'd'
                            ? DUBAI_SITES
                            : m.id[0] === 'b'
                              ? MUMBAI_SITES
                              : m.id[0] === 'h'
                                ? SHANGHAI_SITES
                                : m.id[0] === 'j'
                                  ? TOKYO_SITES
                                  : m.id[0] === 'y'
                                    ? SYDNEY_SITES
                                    : m.id[0] === 'u'
                                      ? ANTARCTICA_SITES
                                      : m.id[0] === 'r'
                                        ? RIO_SITES
                                        : m.id[0] === 'f'
                                          ? SANFRANCISCO_SITES
                                          : m.id[0] === 'n'
                                            ? NEWYORK_SITES
                                            : m.id[0] === 'l'
                                              ? LONDON_SITES
                                              : m.id[0] === 'p'
                                                ? PARIS_SITES
                                                : m.id[0] === 'c'
                                                  ? CAPETOWN_SITES
                                                  : m.id[0] === 'w'
                                                    ? NAIROBI_SITES
                                                    : m.id[0] === 'e'
                                                      ? CAIRO_SITES
                                                      : m.id[0] === 'q'
                                                        ? HARBOUR_SITES
                                                        : m.id[0] === 'z'
                                                          ? FACTORY_SITES
                                                          : m.id[0] === 'o'
                                                            ? CAPITAL_SITES
                                                            : SITES
            ).some(v => v.id === i),
          );
    }
  for (const [id, [role]] of Object.entries(lines))
    for (const w of role === 'lead' || role === 'partner'
      ? ['danae', 'nikos']
      : [role])
      for (const l of ['', 'el/'])
        assert.ok(
          existsSync(`public/audio/voice/${l}${id}.${w}.mp3`),
          `missing voice ${l}${id}.${w}`,
        );
});
test('missions that can be failed have a checkpoint first', () => {
  for (const m of MISSIONS) {
    const c = m.steps.findIndex(s => s.do === 'checkpoint'),
      f = m.steps.findIndex(s =>
        [
          'goto',
          'deliver',
          'waves',
          'defend',
          'destroy',
          'airstrike',
          'climb',
          'train',
        ].includes(s.do),
      );
    assert.ok(c >= 0 && c < f, m.id);
  }
});
test('drop boxes stand on their own ground, not inside a site', () => {
  for (const b of MAILBOXES)
    assert.ok(
      SITES.every(s => !s.model || Math.hypot(s.x - b.x, s.z - b.z) > 15),
      b.id,
    );
});
test('corrupt or foreign saves are rejected, good ones load', () => {
  for (const bad of [
    null,
    '',
    '{',
    '{}',
    '{"v":3}',
    '{"v":2,"hero":"bob"}',
    '{"v":1,"hero":"mara"}',
  ])
    assert.equal(SaveStore.parse(bad), null);
  const ok = {
    v: 2,
    hero: 'danae',
    mission: 2,
    x: 1,
    z: 2,
    hour: 9,
    cash: 5,
    health: 80,
    armor: 0,
    ammo: {},
    weapons: ['pistol'],
    grenades: 0,
    upgrades: {},
    visited: [],
    stats: {},
    savedAt: 0,
  };
  assert.deepEqual(SaveStore.parse(JSON.stringify(ok)), ok);
  assert.equal(SaveStore.parse(JSON.stringify({...ok, x: null})), null);
});
test('ammo is conserved across firing and reloading', () => {
  const a = new Arsenal();
  a.give('rifle', 72);
  a.select('rifle');
  a.update(1);
  let shots = 0;
  for (let i = 0; i < 4000; i++) {
    a.update(0.05);
    if (a.tryFire()) shots++;
    else a.startReload();
  }
  assert.equal(shots, 36 + 72);
  assert.equal(a.loaded.rifle! + a.reserve.rifle!, 0);
});

test('every text on screen and every spoken line has a Greek version', () => {
  const need = new Set<string>(),
    el = JSON.parse(readFileSync('src/i18n/el.json', 'utf8')) as Record<
      string,
      string
    >,
    subs = JSON.parse(
      readFileSync('src/story/lines.el.json', 'utf8'),
    ) as Record<string, string>;
  // literals passed to t() and to the small helpers around it, anywhere in the source
  for (const f of readdirSync('src', {recursive: true}) as string[])
    if (f.endsWith('.ts'))
      for (const m of source(`src/${f}`).matchAll(
        /\b(?:t|tr|h|head)\(((?:[^()'"]|'(?:[^'\\]|\\.)*')*)/g,
      ))
        for (const q of m[1]!.matchAll(/'((?:[^'\\]|\\.)*)'/g))
          if (/^[A-Z[{(+\d]/.test(q[1]!) && q[1]!.length > 2)
            need.add(q[1]!.replace(/\\'/g, "'"));
  for (const m of readFileSync('index.html', 'utf8').matchAll(
    /data-(?:t|athens|thessaloniki|serres|xanthi|istanbul|moscow|tbilisi|dubai|mumbai|shanghai|tokyo|sydney|antarctica|rio|sanfrancisco|newyork|london|paris|capetown|nairobi|cairo|athens2|harbour|factory|capital|home)="([^"]+)"/g,
  ))
    need.add(m[1]!);
  for (const m of source('src/ui/ui.ts').matchAll(
    /(?:island|athens|thessaloniki): \['([^']+)', '([^']+)'\]/g,
  )) {
    need.add(m[1]!);
    need.add(m[2]!);
  }
  for (const m of source('src/ui/ui.ts').matchAll(
    /(?:range|check|pick)\('\w+', '([^']+)'/g,
  ))
    need.add(m[1]!);
  for (const m of (
    source('src/story/cutscenes.ts') +
    source('src/story/cutscenes.athens.ts') +
    source('src/story/cutscenes.thessaloniki.ts') +
    source('src/story/cutscenes.serres.ts') +
    source('src/story/cutscenes.xanthi.ts') +
    source('src/story/cutscenes.istanbul.ts') +
    source('src/story/cutscenes.moscow.ts') +
    source('src/story/cutscenes.tbilisi.ts') +
    source('src/story/cutscenes.dubai.ts') +
    source('src/story/cutscenes.mumbai.ts') +
    source('src/story/cutscenes.shanghai.ts') +
    source('src/story/cutscenes.tokyo.ts') +
    source('src/story/cutscenes.sydney.ts') +
    source('src/story/cutscenes.antarctica.ts') +
    source('src/story/cutscenes.rio.ts') +
    source('src/story/cutscenes.sanfrancisco.ts') +
    source('src/story/cutscenes.newyork.ts') +
    source('src/story/cutscenes.london.ts') +
    source('src/story/cutscenes.paris.ts') +
    source('src/story/cutscenes.capetown.ts') +
    source('src/story/cutscenes.nairobi.ts') +
    source('src/story/cutscenes.cairo.ts') +
    source('src/story/cutscenes.finale.ts')
  ).matchAll(/card: \['([^']+)', '([^']+)'\]/g)) {
    need.add(m[1]!);
    need.add(m[2]!);
  }
  // texts that are settings
  const config = (f: string) =>
    JSON.parse(readFileSync(`src/config/${f}.json`, 'utf8'));
  for (const r of config('regions'))
    for (const s of [r.name, ...Object.values(r.text)]) need.add(s as string);
  for (const f of ['difficulty', 'upgrades', 'encounters'])
    for (const o of Object.values<any>(config(f)))
      for (const s of [o.name, o.title, o.text]) if (s) need.add(s);
  for (const o of config('music').stations) need.add(o.name);
  for (const s of TIPS) need.add(s);
  for (const e of ERRANDS)
    for (const s of [e.title, e.brief, e.wait, e.text]) need.add(s);
  for (const p of MISSIONS.flatMap(phases)) need.add(p.name);
  for (const s of MISSIONS.flatMap(m => m.steps))
    if (s.do === 'take') need.add(s.prompt);
  for (const m of MISSIONS)
    for (const s of [
      m.title,
      m.brief,
      m.start?.text,
      ...m.steps.flatMap(s => [
        'text' in s ? s.text : '',
        'hint' in s ? s.hint : '',
      ]),
    ])
      if (s) need.add(s);
  for (const v of [
    ...Army.Greece.ranks,
    ...Army.World.ranks,
    Army.Greece.name,
    Army.World.name,
    ...Object.values(HEROES).flatMap(h => [h.name, h.blurb]),
    ...Object.values(DIFFICULTY).flatMap(d => [d.name, d.text]),
    ...[...Object.values(VEHICLES), JET].map(x => x.name),
    ...Object.values(BRANDS).map(b => b.van),
    'Makeshift Airfield',
    ...Object.values(WEAPONS).map(w => w.name),
    ...[
      ...TOWNS,
      ...SITES,
      ...MAILBOXES,
      ...ATHENS_SITES,
      ...THESSALONIKI_SITES,
      ...SERRES_SITES,
      ...XANTHI_SITES,
      ...ISTANBUL_SITES,
      ...MOSCOW_SITES,
      ...TBILISI_SITES,
      ...DUBAI_SITES,
      ...MUMBAI_SITES,
      ...SHANGHAI_SITES,
      ...TOKYO_SITES,
      ...SYDNEY_SITES,
      ...ANTARCTICA_SITES,
      ...RIO_SITES,
      ...SANFRANCISCO_SITES,
      ...NEWYORK_SITES,
      ...LONDON_SITES,
      ...PARIS_SITES,
      ...CAPETOWN_SITES,
      ...NAIROBI_SITES,
      ...CAIRO_SITES,
      ...HARBOUR_SITES,
      ...FACTORY_SITES,
      ...CAPITAL_SITES,
      ...ROUTE,
      ...[
        ATHENS_LAYOUT,
        THESSALONIKI_LAYOUT,
        SERRES_LAYOUT,
        XANTHI_LAYOUT,
        ISTANBUL_LAYOUT,
        MOSCOW_LAYOUT,
        HARBOUR_LAYOUT,
        FACTORY_LAYOUT,
        CAPITAL_LAYOUT,
      ].flatMap(l => [...l.towns, ...l.boxes]),
    ].map(p => p.name),
    ...ATHENS_LAYOUT.names,
    ...THESSALONIKI_LAYOUT.names,
    ...SERRES_LAYOUT.names,
    ...ISTANBUL_LAYOUT.names,
    ...MOSCOW_LAYOUT.names,
  ])
    need.add(v);
  for (let x = -5000; x <= 5000; x += 250)
    for (let z = -5000; z <= 5000; z += 250) need.add(placeName(x, z));
  assert.deepEqual(
    [...need].filter(k => !el[k]),
    [],
  );
  assert.deepEqual(
    Object.keys(lines).filter(k => !subs[k]),
    [],
  );
  const values = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort(),
    marks = (s: string) => (s.match(/\[[^\]]+\]/g) ?? []).length;
  for (const [k, v] of Object.entries(el)) {
    assert.deepEqual(values(v), values(k), k);
    assert.equal(marks(v), marks(k), k);
  }
  setLanguage('el');
  assert.equal(
    t('Spire destroyed ({n}/3)', {n: 2}),
    'Ο πύργος καταστράφηκε (2/3)',
  );
  setLanguage('en');
  assert.equal(t('Chora'), 'Chora');
});
test('the couple can only be recruited after the first fight, and get help wherever something must be destroyed', () => {
  const m4 = MISSIONS[3]!.steps.map(s => (s.do === 'scene' ? s.id : s.do));
  assert.ok(
    m4.indexOf('waves') < m4.indexOf('recruit') &&
      m4.indexOf('recruit') < m4.indexOf('training'),
  );
  assert.deepEqual(
    MISSIONS.flatMap(m =>
      m.steps.flatMap(s => (s.do === 'scene' ? [`${m.id}:${s.id}`] : [])),
    ),
    [
      'm1:intro',
      'm2:signal',
      'm3:arrival',
      'm4:recruit',
      'm4:training',
      'm8:breach',
      'm9:departure',
      'm9:refit',
      'm9:landing',
      'm9:lift',
      'm9:launch',
      'm9:shipfall',
      'm9:debrief',
      'm13:ferry',
      'm14:departure',
      'a1:athens',
      'a2:lights',
      'a5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'freed'].map(
        s => `a6:${s}`,
      ),
      't1:gulf',
      't5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'horns'].map(
        s => `t6:${s}`,
      ),
      's1:frost',
      's5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'thaw'].map(
        s => `s6:${s}`,
      ),
      'x1:hush',
      'x5:severed',
      ...[
        'departure',
        'landing',
        'lift',
        'launch',
        'shipfall',
        'encore',
        'recruits',
      ].map(s => `x6:${s}`),
      'i1:fogbound',
      'i5:severed',
      ...[
        'departure',
        'landing',
        'lift',
        'launch',
        'shipfall',
        'bothshores',
      ].map(s => `i6:${s}`),
      'k1:frozen',
      'k5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'twelve'].map(
        s => `k6:${s}`,
      ),
      'g1:blank',
      'g2:cablecar',
      'g2:mercy',
      'g2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'signed'].map(
        s => `g3:${s}`,
      ),
      'd1:upstairs',
      'd3:beacon',
      'd5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'dust'].map(
        s => `d6:${s}`,
      ),
      'b1:monsoon',
      'b2:lasttrain',
      'b2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'ebb'].map(
        s => `b3:${s}`,
      ),
      'h1:weightless',
      'h3:crossing',
      'h5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'landed'].map(
        s => `h6:${s}`,
      ),
      'j1:nobody',
      'j3:wall',
      'j5:asks',
      'j5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'recalled'].map(
        s => `j6:${s}`,
      ),
      'y1:nonorth',
      'y2:fireworks',
      'y2:severed',
      ...[
        'departure',
        'landing',
        'lift',
        'launch',
        'shipfall',
        'southward',
      ].map(s => `y3:${s}`),
      'u1:white',
      'u1:shaft',
      'u1:elders',
      'u1:daylight',
      'u1:icebreak',
      'r1:faceless',
      'r2:parade',
      'r2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'mirrors'].map(
        s => `r3:${s}`,
      ),
      'f1:vertigo',
      'f2:onestep',
      'f2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'corner'].map(
        s => `f3:${s}`,
      ),
      'n1:ceiling',
      'n5:heave',
      'n5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'blue'].map(
        s => `n6:${s}`,
      ),
      'l1:please',
      'l2:bell',
      'l2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'queue'].map(
        s => `l3:${s}`,
      ),
      'p1:lonely',
      'p1:apart',
      'p4:again',
      'p5:lamps',
      'p5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'toast'].map(
        s => `p6:${s}`,
      ),
      'c1:becalmed',
      'c2:doctor',
      'c2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'kites'].map(
        s => `c3:${s}`,
      ),
      'w1:ranks',
      'w1:visitors',
      'w2:stampede',
      'w2:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'frogs'].map(
        s => `w3:${s}`,
      ),
      'e1:starless',
      'e1:sirius',
      'e2:riddle',
      'e3:belt',
      'e5:lance',
      'e5:severed',
      ...['departure', 'landing', 'lift', 'launch', 'shipfall', 'galaxy'].map(
        s => `e6:${s}`,
      ),
      'v1:summons',
      'v1:lightspeed',
      'v1:touchdown',
      'q1:strangers',
      'q1:lanterns',
      'q2:boats',
      'q3:catch',
      'q3:adrift',
      'q3:weather',
      'z1:belts',
      'z1:whistle',
      'z3:boarding',
      'z3:scrap',
      'o1:rings',
      'o2:unspoken',
      'o3:doorstep',
      'o3:signature',
      'o3:gifts',
      'fin:sunrise',
      'fin:party',
    ],
  );
  for (const m of MISSIONS)
    for (const s of m.steps)
      if (s.do === 'destroy') assert.ok(s.squad.n >= 3, m.id);
});
test('XP climbs one rank per level, and only the story gives the highest', () => {
  for (const army of [Army.Greece, Army.World]) {
    let xp = 0;
    for (let l = 1; l < army.top - 1; l++) {
      assert.deepEqual(
        [army.standing(xp).level, army.standing(xp).rank],
        [l, army.ranks[l - 1]],
      );
      assert.equal(army.standing(xp + army.step(l) - 1).level, l);
      xp += army.step(l);
    }
    assert.equal(army.standing(1e9).level, army.top - 1);
    assert.equal(army.standing(0, true).level, army.top);
    assert.equal(
      new Set(army.ranks.map((_, i) => army.insignia(i + 1))).size,
      army.top,
    );
  }
  assert.equal(Army.Greece.standing(0, true).rank, 'General');
  assert.equal(Army.World.standing(0, true).rank, 'Force Commander');
});
test('the ranks last as long as the story: generals after Xanthi, and then all over again', () => {
  const greek = (story: number) =>
      Army.Greece.standing(expected(story).xp, story >= RECRUITED),
    world = (story: number) =>
      Army.World.standing(expected(story).un, story >= SIGNED);
  assert.equal(RECRUITED, FIRST.xanthi + 6);
  assert.equal(greek(FIRST.athens).rank, 'Second Lieutenant');
  assert.equal(greek(RECRUITED - 1).rank, 'Lieutenant General');
  assert.equal(greek(RECRUITED).rank, 'General');
  assert.equal(world(RECRUITED).rank, 'Private');
  assert.equal(world(SIGNED - 1).rank, 'General');
  assert.equal(world(SIGNED).rank, 'Force Commander');
  // from anywhere on, nobody waits longer than two regions for the next rank
  for (const r of Region.all) {
    const end = r.next?.end;
    if (!end || end > SIGNED || (r.first < RECRUITED && end > RECRUITED))
      continue;
    const of = end <= RECRUITED ? greek : world;
    assert.ok(of(end).level > of(r.first).level, r.id);
  }
});
test('nitro makes every vehicle much faster, runs dry, refills and wears off', () => {
  for (const v of Object.values(VEHICLES)) {
    const s = drive(v.id, 20, 1);
    for (let i = 0; i < 12 / DT; i++)
      stepVehicle(
        s,
        v,
        {throttle: 1, steer: 0, handbrake: false, nitro: true},
        DT,
        flat,
      );
    assert.equal(Math.round(s.vz * 3.6), 500, v.id);
    drive(v.id, 12, 1, 0, flat, s);
    const n = {tank: 1, on: false, spent: false},
      before = s.vz;
    let t = 0;
    do {
      stepNitro(n, true, DT, NITRO);
      stepVehicle(
        s,
        v,
        {throttle: 1, steer: 0, handbrake: false, nitro: n.on},
        DT,
        flat,
      );
      t += DT;
    } while (n.on);
    assert.ok(
      s.vz > before * 1.35 && s.vz <= NITRO.speed + 0.01,
      `${v.id}: ${before.toFixed(0)} to ${s.vz.toFixed(0)}`,
    );
    assert.ok(Math.abs(t - NITRO.burn) < 0.1);
    for (let i = 0; i < 80; i++) stepNitro(n, true, DT, NITRO);
    assert.ok(!n.on, 'holding the key must not stutter');
    stepNitro(n, false, DT, NITRO);
    stepNitro(n, true, DT, NITRO);
    assert.ok(n.on);
    const e = {tank: 1, on: false, spent: false};
    for (let i = 0; i < 1600; i++) stepNitro(e, true, DT, null);
    assert.ok(e.on && e.tank === 1);
    drive(v.id, 12, 1, 0, flat, s);
    assert.ok(s.vz < v.top * 1.06, `${v.id} still at ${s.vz.toFixed(0)}`);
  }
});

test('one story: the regions follow each other without gaps, and ranks grow with it', () => {
  assert.deepEqual(
    [
      FIRST.athens,
      FIRST.thessaloniki,
      FIRST.serres,
      FIRST.xanthi,
      FIRST.istanbul,
      FIRST.moscow,
      FIRST.tbilisi,
      FIRST.dubai,
      FIRST.mumbai,
      FIRST.shanghai,
      FIRST.tokyo,
      FIRST.sydney,
      FIRST.antarctica,
      FIRST.rio,
      FIRST.sanfrancisco,
      FIRST.newyork,
      FIRST.london,
      FIRST.paris,
      FIRST.capetown,
      FIRST.nairobi,
      FIRST.cairo,
      FIRST.athens2,
      FIRST.harbour,
      FIRST.factory,
      FIRST.capital,
      FIRST.home,
      STORY,
    ],
    [
      ISLAND.length,
      ISLAND.length + ATHENS_MISSIONS.length,
      ISLAND.length + ATHENS_MISSIONS.length + THESSALONIKI_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length -
        MUMBAI_MISSIONS.length -
        DUBAI_MISSIONS.length -
        TBILISI_MISSIONS.length -
        MOSCOW_MISSIONS.length -
        ISTANBUL_MISSIONS.length -
        XANTHI_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length -
        MUMBAI_MISSIONS.length -
        DUBAI_MISSIONS.length -
        TBILISI_MISSIONS.length -
        MOSCOW_MISSIONS.length -
        ISTANBUL_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length -
        MUMBAI_MISSIONS.length -
        DUBAI_MISSIONS.length -
        TBILISI_MISSIONS.length -
        MOSCOW_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length -
        MUMBAI_MISSIONS.length -
        DUBAI_MISSIONS.length -
        TBILISI_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length -
        MUMBAI_MISSIONS.length -
        DUBAI_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length -
        MUMBAI_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length -
        SHANGHAI_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length -
        TOKYO_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length -
        SYDNEY_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length -
        ANTARCTICA_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length -
        RIO_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length -
        SANFRANCISCO_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length -
        NEWYORK_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length -
        LONDON_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length -
        PARIS_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length -
        CAPETOWN_MISSIONS.length,
      MISSIONS.length -
        FINALE.length -
        CAIRO_MISSIONS.length -
        NAIROBI_MISSIONS.length,
      MISSIONS.length - FINALE.length - CAIRO_MISSIONS.length,
      MISSIONS.length - FINALE.length,
      MISSIONS.length - 10,
      MISSIONS.length - 7,
      MISSIONS.length - 4,
      MISSIONS.length - 1,
      MISSIONS.length,
    ],
  );
  assert.equal(MISSION_XP.length, STORY);
  assert.deepEqual(
    [
      0, 13, 14, 19, 20, 25, 26, 31, 32, 37, 38, 43, 44, 49, 50, 52, 53, 58, 59,
      61, 62, 67, 68, 73, 74, 76, 77, 77, 78, 80, 81, 83, 84, 89, 90, 92, 93,
      98, 99, 101, 102, 104, 105, 110, 111, 112, 114, 115, 117, 118, 120, 121,
      122,
    ].map(regionOf),
    [
      'island',
      'island',
      'athens',
      'athens',
      'thessaloniki',
      'thessaloniki',
      'serres',
      'serres',
      'xanthi',
      'xanthi',
      'istanbul',
      'istanbul',
      'moscow',
      'moscow',
      'tbilisi',
      'tbilisi',
      'dubai',
      'dubai',
      'mumbai',
      'mumbai',
      'shanghai',
      'shanghai',
      'tokyo',
      'tokyo',
      'sydney',
      'sydney',
      'antarctica',
      'antarctica',
      'rio',
      'rio',
      'sanfrancisco',
      'sanfrancisco',
      'newyork',
      'newyork',
      'london',
      'london',
      'paris',
      'paris',
      'capetown',
      'capetown',
      'nairobi',
      'nairobi',
      'cairo',
      'cairo',
      'athens2',
      'harbour',
      'harbour',
      'factory',
      'factory',
      'capital',
      'capital',
      'home',
      'home',
    ],
  );
  assert.deepEqual(
    [
      local(20, 'athens'),
      local(3, 'athens'),
      local(26, 'island'),
      local(22, 'thessaloniki'),
    ],
    [6, 0, 14, 2],
  );
  assert.equal(Army.Greece.standing(expected(4).xp).level, 1);
  for (let i = 1; i <= STORY; i++)
    assert.ok(expected(i).xp >= expected(i - 1).xp);
});
test('saves from when every region had its own are joined, once', () => {
  const m = new Map<string, string>(),
    store = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    },
    sv = (mission: number, more = {}) =>
      JSON.stringify({
        v: 2,
        hero: 'danae',
        mission,
        x: 1,
        z: 2,
        hour: 9,
        cash: 5,
        health: 80,
        armor: 0,
        ammo: {},
        weapons: ['pistol'],
        grenades: 0,
        upgrades: {},
        visited: [],
        stats: {},
        savedAt: 0,
        ...more,
      });
  m.set('nyktomachia.save', sv(5, {cash: 700, upgrades: {a: 2}}));
  new SaveStore(store);
  assert.equal(m.get('nyktomachia.save'), sv(5, {cash: 700, upgrades: {a: 2}}));
  m.set(
    'nyktomachia.save.athens',
    sv(3, {at: {step: 2, x: 0, z: 0, yaw: 0, flags: []}}),
  );
  new SaveStore(store);
  const s = SaveStore.parse(m.get('nyktomachia.save')!)!;
  assert.deepEqual(
    [m.size, s.mission, s.region, s.cash, s.upgrades.a, s.at?.step, s.xp],
    [1, 17, 'athens', 700, 2, 2, expected(17).xp],
  );
});

test('the laser gets a new colour and more power along the way, and starts where the story fits it', () => {
  assert.equal(
    ALL_MISSIONS.findIndex(m =>
      m.steps.some(s => s.do === 'scene' && s.id === 'refit'),
    ),
    LASER_FROM,
  );
  assert.equal(new Set(LASERS.map(l => l.color.join())).size, LASERS.length);
  LASERS.forEach((l, i) => {
    const from = l.after ? Region.of(l.after).end : 0;
    assert.equal(laserFor(from), l);
    if (!i) return;
    assert.equal(laserAt(from), l);
    assert.equal(laserFor(from - 1), LASERS[i - 1]);
    assert.ok(l.power > LASERS[i - 1]!.power, l.name);
  });
});
test('cheats are off until somebody turns them on', () => {
  for (const k of Object.keys(CHEATS) as (keyof typeof CHEATS)[])
    assert.equal(DEFAULT_SETTINGS[k], false, k);
});
test('the jet climbs to its top height, stays level there, and pulls out of the dive back', () => {
  for (const hyper of [false, true]) {
    const s = {...newVehicleState(0, 900, 0, 0), grounded: false, air: 9},
      f = newFlight(300),
      fly = (pitch: number, secs: number, low = Infinity) => {
        let lowest = 1e9,
          highest = 0;
        for (let i = 0; i < secs * 50; i++) {
          const r = stepFlight(
            s,
            f,
            {yaw: 0.5, pitch, throttle: 0, steer: 0, boost: true, hyper, low},
            0.02,
            () => 250,
          );
          assert.equal(r.crash, 0);
          lowest = Math.min(lowest, s.y);
          highest = Math.max(highest, s.y);
          s.x = s.z = 0;
        }
        return [lowest, highest] as const;
      };
    const up = fly(1.2, 160);
    assert.ok(up[1] > TOP - 100 && up[1] <= TOP, `${up[1]}`);
    assert.ok(fly(1.2, 20)[0] > TOP - 100);
    const down = fly(-1.2, 160);
    assert.ok(down[0] > 260 && s.y < 1500, `${down[0]} ${s.y}`);
    const roof = 10000 + FLIGHT.ceiling;
    s.y = 9000;
    const over = fly(1.2, 60, roof)[1];
    assert.ok(over < roof + 600, `${over} ${roof}`);
    assert.equal(TOP, 20000);
  }
});

test('everybody in a scene has the clip they are told to play', () => {
  const clips = (f: string) => {
      const b = readFileSync(`public/models/people/${f}.glb`);
      return (
        JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as {
          animations: {name: string}[];
        }
      ).animations.map(a => a.name);
    },
    both = clips('anim_f').filter(c => clips('anim_m').includes(c)),
    known = new Set([
      ...both,
      'Cheer' /* made in assets.ts */,
      'Rest' /* friendly aliens only */,
    ]);
  for (const f of readdirSync('src/story').filter(f => /^cutscenes/.test(f)))
    for (const m of source(`src/story/${f}`).matchAll(/\.clip = ([^;]+);/g))
      for (const c of m[1]!.matchAll(/'([A-Z]\w*)'/g))
        assert.ok(known.has(c[1]!), `${f}: ${c[1]}`);
});
test('every sound that is played exists', () => {
  const root = new URL('../../', import.meta.url),
    have = new Set(
      readdirSync(new URL('public/audio/sfx/', root)).map(f =>
        f.replace(/\.\w+$/, ''),
      ),
    ),
    lost: string[] = [];
  for (const f of readdirSync(new URL('src/', root), {
    recursive: true,
  }) as string[])
    if (f.endsWith('.ts'))
      for (const m of source(new URL(`src/${f}`, root)).matchAll(
        /audio\??\.play\('(\w+)'/g,
      ))
        if (!have.has(m[1]!)) lost.push(`${f}: ${m[1]}`);
  assert.deepEqual(lost, []);
});
test('the way to the next place: a tip for each of them, all in Greek too, and true distances', () => {
  const el = JSON.parse(readFileSync('src/i18n/el.json', 'utf8')) as Record<
      string,
      string
    >,
    all = [...TIPS, ...Object.values(PLACE_TIPS)];
  assert.deepEqual(
    all.filter(s => !el[s]),
    [],
  );
  assert.equal(new Set(all).size, all.length);
  assert.ok(
    all.every(s => s.length < 150 && el[s]!.length < 160),
    all.filter(s => s.length >= 150 || el[s]!.length >= 160).join('\n'),
  );
  assert.deepEqual(
    REGIONS.filter(r => !PLACE_TIPS[r]),
    ['athens2', 'home'],
  );
  for (const [a, b, km] of [
    ['athens', 'thessaloniki', 300],
    ['tokyo', 'sydney', 7800],
    ['antarctica', 'rio', 8650],
    ['london', 'paris', 344],
  ] as const)
    assert.ok(
      Math.abs(kilometres(a, b) - km) < km * 0.03,
      `${a} ${b} ${kilometres(a, b)}`,
    );
});
