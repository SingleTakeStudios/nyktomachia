// Measures how well the partner drives: fifty-nine trips in different places, vehicles and traffic, two at a time, with seeded randomness.
// Usage: node tests/e2e/autodrive.mjs ["part of a trip name|another" or ""] [seed]      Fails if any trip does not arrive or drives badly.
import {launch} from './browser.mjs';
const TRIPS = {
  // from, to, vehicle, start yaw, invaded
  'HQ to downtown': [[-290, 2460], [300, 2540], 'van', 1.57, 0],
  'HQ, facing the wrong way': [[-290, 2460], [300, 2540], 'van', -1.57, 0],
  'across the city grid': [[-250, 2150], [850, 2850], 'suv', 0, 0],
  'city to Coral Beach': [[-250, 2453], [-2652, 1910], 'van', -1.57, 0],
  'city to observatory': [[-120, 2150], [-1130, 405], 'van', 3.14, 0],
  'mountain road': [[-1130, 420], [-3070, 690], 'pickup', 1.57, 0],
  'west coast': [[-2900, 1700], [-2902, -1035], 'coupe', 3.14, 0],
  'east coast': [[2650, 460], [900, 2450], 'sport', 0, 0],
  'invasion, valley': [[420, 1650], [2650, 350], 'van', 3.14, 1],
  'Livadi to Marathi': [[1900, 1810], [3580, -355], 'coupe', 0, 0],
  'Skala to Ampelos': [[1650, -3040], [2100, -1060], 'suv', 1.57, 0],
  'Kalami to Kampos': [[-1350, 2780], [-2350, 920], 'van', 0, 0],
  'Athens, Koukaki to Syntagma': [[-767, 1478], [123, 58], 'van', 0, 0],
  'Athens, Syntagma to Exarcheia': [[143, 113], [200, -1200], 'van', 3.14, 0],
  'Athens, Omonia to Pagrati': [[-450, -930], [1300, 900], 'coupe', 0, 0],
  'Athens, up Lycabettus': [[800, -250], [1053, -783], 'suv', 0, 0],
  'Thessaloniki, White Tower to Vardaris': [
    [54, 772],
    [-1073, -789],
    'van',
    0,
    0,
  ],
  'Thessaloniki, up to the Kastra': [
    [-137, -614],
    [868, -1027],
    'suv',
    1.57,
    0,
  ],
  'Thessaloniki, Toumba to Aristotelous': [
    [2184, 1944],
    [-647, 47],
    'coupe',
    3.14,
    0,
  ],
  'Serres, station to Eleftherias Square': [
    [-272, 1530],
    [905, -345],
    'van',
    0,
    0,
  ],
  'Serres, up to the citadel': [[900, -560], [1055, -1056], 'suv', 0, 0],
  'Serres, race track to the station': [
    [-1800, 1690],
    [-272, 1530],
    'coupe',
    0,
    0,
  ],
  'Xanthi, station to the clock tower': [[465, 1415], [107, -265], 'van', 0, 0],
  'Xanthi, up through Samakov': [[76, -233], [412, -797], 'suv', 0, 0],
  'Xanthi, Chrysa to Chinar': [[-1423, 623], [521, -339], 'coupe', 3.14, 0],
  'motorbike north': [[1180, 760], [1050, -2800], 'bike', 3.14, 1],
  'Istanbul, Sirkeci to Galata over the bridge': [
    [-251, 402],
    [-256, -750],
    'van',
    0,
    0,
  ],
  'Istanbul, Taksim to Karaköy': [[600, -1950], [-150, -330], 'coupe', 0, 0],
  'Istanbul, Beyazıt to Fener': [[-1120, 972], [-2300, -1150], 'suv', 0, 0],
  'Moscow, trip 1': [[498, -53], [382, -1024], 'van', 0, 0],
  'Moscow, trip 2': [[498, -53], [1168, 2129], 'coupe', 0, 0],
  'Tbilisi, trip 1': [[125, 85], [-315, -1651], 'van', 0, 0],
  'Tbilisi, trip 2': [[125, 85], [854, 922], 'coupe', 0, 0],
  'Dubai, trip 1': [[-627, -999], [508, -884], 'van', 0, 0],
  'Dubai, trip 2': [[-627, -999], [-1454, 1119], 'coupe', 0, 0],
  'Mumbai, trip 1': [[571, 1946], [-519, 1421], 'van', 0, 0],
  'Mumbai, trip 2': [[571, 1946], [73, 527], 'coupe', 0, 0],
  'Shanghai, trip 1': [[-839, 1], [-1199, -1149], 'van', 0, 0],
  'Shanghai, trip 2': [[-839, 1], [-1037, 815], 'coupe', 0, 0],
  'Tokyo, trip 1': [[-2060, 559], [-1302, -2194], 'van', 0, 0],
  'Tokyo, trip 2': [[-2060, 559], [-959, 2315], 'coupe', 0, 0],
  'Sydney, trip 1': [[-12, 90], [-215, -1891], 'van', 0, 0],
  'Sydney, trip 2': [[-12, 90], [1600, 1400], 'coupe', 0, 0],
  'Rio, trip 1': [[1331, -59], [851, -2149], 'van', 0, 0],
  'Rio, trip 2': [[1331, -59], [1421, 688], 'coupe', 0, 0],
  'San Francisco, trip 1': [[421, 61], [2060, -202], 'van', 0, 0],
  'San Francisco, trip 2': [[421, 61], [2207, 1397], 'coupe', 0, 0],
  'New York, trip 1': [[156, -409], [641, -1879], 'van', 0, 0],
  'New York, trip 2': [[156, -409], [-469, 1561], 'coupe', 0, 0],
  'London, trip 1': [[-1298, -239], [-479, -1219], 'van', 0, 0],
  'London, trip 2': [[-1298, -239], [1513, 693], 'coupe', 0, 0],
  'Paris, trip 1': [[61, -539], [-734, -2206], 'van', 0, 0],
  'Paris, trip 2': [[61, -539], [1402, 1532], 'coupe', 0, 0],
  'Cape Town, trip 1': [[595, -357], [947, -1006], 'van', 0, 0],
  'Cape Town, trip 2': [[595, -357], [-434, 1001], 'coupe', 0, 0],
  'Nairobi, trip 1': [[405, -259], [521, -1419], 'van', 0, 0],
  'Nairobi, trip 2': [[405, -259], [-633, 796], 'coupe', 0, 0],
  'Cairo, trip 1': [[-1179, -192], [-671, -273], 'van', 0, 0],
  'Cairo, trip 2': [[-1179, -192], [-259, 1936], 'coupe', 0, 0],
};
const b = await launch(),
  rows = [],
  names = Object.keys(TRIPS).filter(
    n =>
      !process.argv[2] || process.argv[2].split('|').some(q => n.includes(q)),
  );
let bad = 0;
const seed = +(process.argv[3] ?? 7),
  trip = async ([from, to, kind, yaw, invaded, seed]) => {
    let q = seed;
    Math.random = () => {
      q = (q * 1664525 + 1013904223) >>> 0;
      return q / 4294967296;
    }; // same traffic every run
    const g = window.__game,
      step = Object.getPrototypeOf(g).update.bind(g);
    g.update = () => {};
    window.__start('danae', {
      v: 2,
      hero: 'nikos',
      mission: /athens/.test(location.search)
        ? 20
        : /thess/.test(location.search)
          ? 26
          : /serres/.test(location.search)
            ? 32
            : /xanthi/.test(location.search)
              ? 38
              : /cairo/.test(location.search)
                ? 111
                : /nairobi/.test(location.search)
                  ? 105
                  : /capetown/.test(location.search)
                    ? 102
                    : /paris/.test(location.search)
                      ? 99
                      : /london/.test(location.search)
                        ? 93
                        : /newyork/.test(location.search)
                          ? 90
                          : /sanfrancisco/.test(location.search)
                            ? 84
                            : /rio/.test(location.search)
                              ? 81
                              : /antarctica/.test(location.search)
                                ? 78
                                : /sydney/.test(location.search)
                                  ? 77
                                  : /tokyo/.test(location.search)
                                    ? 74
                                    : /shanghai/.test(location.search)
                                      ? 68
                                      : /mumbai/.test(location.search)
                                        ? 62
                                        : /dubai/.test(location.search)
                                          ? 59
                                          : /tbilisi/.test(location.search)
                                            ? 53
                                            : /moscow/.test(location.search)
                                              ? 50
                                              : /istanbul/.test(location.search)
                                                ? 44
                                                : 14,
      x: from[0],
      z: from[1],
      hour: 11,
      cash: 0,
      health: 100,
      armor: 0,
      ammo: {rifle: 200},
      weapons: ['pistol', 'rifle'],
      grenades: 0,
      upgrades: {},
      visited: ['hq'],
      stats: {},
      savedAt: 1,
    });
    if (window.__game.air.flying) {
      const g = window.__game;
      g.player.leaveSeat();
      g.partner.leaveSeat();
      g.vehicles.remove(g.vehicles.byTag('jet'));
      g.missions.hold = false;
      g.placeCouple(from[0], from[1], 0);
    }
    g.encounters.next = Infinity;
    /* only the driving is measured */ if (invaded) g.invaded = true;
    const r = g.world.roads,
      near = r.nearestPoint(...from),
      v = g.vehicles.spawn(kind, near.x, near.z, yaw, 'trip');
    g.player.enter(v, 'driver');
    g.partner.enter(v, 'passenger');
    g.swapHero();
    if (/region=/.test(location.search)) {
      let best = 1e9,
        goal = to;
      const at = {x: 0, z: 0, dx: 0, dz: 0};
      for (const e of r.edges)
        if (!e.walk)
          for (let d = 0; d < e.len; d += 5) {
            r.sample(e, e.a, d, at);
            const q = Math.hypot(at.x - to[0], at.z - to[1]);
            if (q < best) {
              best = q;
              goal = [at.x, at.z];
            }
          }
      to = goal;
    }
    /* to the nearest street, not into a park */ g.hud.map.waypoint = to;
    const m = {
      crashes: 0,
      worst: 0,
      stuck: 0,
      off: 0,
      wrong: 0,
      reverse: 0,
      jerk: 0,
      jumps: 0,
    };
    const hits = [],
      crashed = g.vehicles.crashed.bind(g.vehicles);
    g.vehicles.crashed = (c, impact) => {
      if (c === v) {
        hits.push([
          Math.round(t),
          +v.s.x.toFixed(1),
          +v.s.z.toFixed(1),
          +impact.toFixed(1),
          'shift ' + g.brain.driver.shift.toFixed(1),
          'me ' + v.speed.toFixed(1),
          ...g.vehicles.list
            .filter(
              o => o !== v && Math.hypot(o.s.x - v.s.x, o.s.z - v.s.z) < 7,
            )
            .map(
              o =>
                `${o.spec.id} yaw ${(o.s.yaw - v.s.yaw).toFixed(1)} v ${Math.hypot(o.s.vx, o.s.vz).toFixed(0)}`,
            ),
        ]);
        m.crashes++;
        m.worst = Math.max(m.worst, impact);
      }
      crashed(c, impact);
    };
    let t = 0,
      dist = 0,
      steer = 0,
      px = v.s.x,
      pz = v.s.z,
      end = null;
    const log = [],
      DT = 1 / 30;
    for (; t < 450; t += DT) {
      step(DT);
      const d = Math.hypot(v.s.x - px, v.s.z - pz),
        sp = v.speed;
      if (d > 4) {
        m.jumps++;
      } else dist += d;
      px = v.s.x;
      pz = v.s.z;
      const n = r.nearestPoint(v.s.x, v.s.z),
        side =
          (v.s.x - n.x) * Math.cos(v.s.yaw) - (v.s.z - n.z) * Math.sin(v.s.yaw);
      if (Math.abs(sp) < 1) m.stuck += DT;
      if (sp < -0.5) m.reverse += DT;
      if (n.dist > n.edge.half + 0.5) m.off += DT;
      if (side > 1.2 && Math.abs(Math.sin(v.s.yaw - n.yaw)) < 0.4) {
        m.wrong += DT;
        if (log.at(-1)?.[3] !== 'L')
          log.push([v.s.x | 0, v.s.z | 0, Math.round(sp), 'L']);
      }
      m.jerk += Math.abs(v.input.steer - steer);
      steer = v.input.steer;
      if (g.hud.map.waypoint === null) {
        end ??= t;
        if (Math.abs(sp) < 0.6 || t > end + 8) break;
      }
      if (Math.round(t * 30) % 60 === 0) {
        log.push([v.s.x | 0, v.s.z | 0, Math.round(sp)]);
        await new Promise(f => setTimeout(f));
      }
    }
    const why =
      end === null || m.crashes > 0
        ? JSON.stringify({
            driver: {...g.brain.driver, game: 0, path: 0, car: 0},
            input: v.input,
            near: g.vehicles.list
              .filter(o => Math.hypot(o.s.x - v.s.x, o.s.z - v.s.z) < 25)
              .map(o => [
                o === v ? 'ME' : o.spec.id,
                +o.s.x.toFixed(1),
                +o.s.z.toFixed(1),
                +o.s.yaw.toFixed(2),
                o.lane ? o.lane.speed.toFixed(1) : 'loose',
              ]),
            hits,
          })
        : '';
    return {
      why,
      time: Math.round(end ?? -1),
      km: +(dist / 1000).toFixed(2),
      kmh: Math.round((dist / t) * 3.6),
      ...Object.fromEntries(
        Object.entries(m).map(([k, x]) => [k, Math.round(x)]),
      ),
      wobble: +(m.jerk / t).toFixed(2),
      stopped: Math.round(Math.hypot(v.s.x - to[0], v.s.z - to[1])),
      hp: Math.round((v.health / v.spec.health) * 100),
      log,
    };
  };
const worker = async () => {
  for (let n = names.shift(); n; n = names.shift()) {
    const {
      page,
      errors: all,
      close,
    } = await b.player(
      n.includes(',') && !/^(HQ|invasion)/.test(n)
        ? `/?region=${n.split(',')[0].toLowerCase().replaceAll(' ', '')}`
        : '/',
      {viewport: {width: 480, height: 270}, settings: {quality: 'low'}},
    );
    try {
      await page.waitForSelector('#s-main.on', {timeout: 45000});
      await page.waitForTimeout(600);
      const r = await page.evaluate(trip, [...TRIPS[n], seed]),
        log = r.log;
      delete r.log;
      if (r.why) console.log(n, r.why);
      delete r.why;
      const errors = all.filter(e => !/Audio/.test(e));
      const ok =
        r.time > 0 &&
        r.crashes <= 1 &&
        r.stuck < 12 &&
        r.off < 5 &&
        r.jumps === 0 &&
        r.hp > 80 &&
        !errors.length;
      if (!ok) bad++;
      rows.push({trip: n, ok, ...r});
      if (process.argv[2]) console.log(JSON.stringify(log));
      if (errors.length) console.log(errors[0]);
    } catch (e) {
      bad++;
      console.log('ERR', n, String(e).slice(0, 300));
    }
    await close();
  }
};
await Promise.all(Array.from({length: +(process.env.AT_ONCE ?? 2)}, worker));
console.table(rows);
await b.close();
process.exit(bad ? 1 : 0);
