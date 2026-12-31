import {DeckPlace, HeroId} from '../core/enums.ts';
import * as THREE from 'three';
import {CITY, HEROES} from '../config.ts';
import {SERGEANT, SOLDIERS} from '../core/assets.ts';
import {lerp, smoothstep} from '../core/math.ts';
import type {Hero} from '../entities/hero.ts';
import {RUNWAY, site} from '../world/layout.ts';
import {PAD} from '../world/hullPad.ts';
import {DECK, ShipDeck} from '../world/shipDeck.ts';
import {Downfall} from '../combat/downfall.ts';
import {SHIP, hullBelow, hullTop} from '../world/mothership.ts';
import {type Cutscene, type Scenes, type Shot} from './scenes.ts';
import {AIRFIELD} from './cutscenes.airfield.ts';
import {JOURNEY} from './cutscenes.athens.ts';
import {PLAIN} from './cutscenes.serres.ts';
import {CARNIVAL} from './cutscenes.xanthi.ts';
import {ENLISTED} from './cutscenes.army.ts';
import {DOORSTEP} from './cutscenes.door.ts';
import {BOSPHORUS} from './cutscenes.istanbul.ts';
import {STARLIT} from './cutscenes.cairo.ts';
import {WAKING} from './cutscenes.nairobi.ts';
import {WINDLESS} from './cutscenes.capetown.ts';
import {RENDEZVOUS} from './cutscenes.paris.ts';
import {OVERHEARD} from './cutscenes.london.ts';
import {LIDDED} from './cutscenes.newyork.ts';
import {FARAWAY} from './cutscenes.sanfrancisco.ts';
import {MASKED} from './cutscenes.rio.ts';
import {BENEATH} from './cutscenes.antarctica.ts';
import {ASTRAY} from './cutscenes.sydney.ts';
import {FORGOTTEN} from './cutscenes.tokyo.ts';
import {AFLOAT} from './cutscenes.shanghai.ts';
import {FLOODED} from './cutscenes.mumbai.ts';
import {DUST} from './cutscenes.dubai.ts';
import {HOMEWARD} from './cutscenes.finale.ts';
import {LETTERS} from './cutscenes.tbilisi.ts';
import {WINTER} from './cutscenes.moscow.ts';
import {NORTH} from './cutscenes.thessaloniki.ts';
import {ease, glide, hero, portrait} from './shots.ts';
import {THALASSINI, onEarth} from './space.ts';

export type SceneId =
  | 'intro'
  | 'signal'
  | 'arrival'
  | 'recruit'
  | 'training'
  | 'breach'
  | 'landing'
  | 'lift'
  | 'launch'
  | 'shipfall'
  | 'debrief'
  | keyof typeof JOURNEY
  | keyof typeof NORTH
  | keyof typeof PLAIN
  | keyof typeof CARNIVAL
  | keyof typeof ENLISTED
  | keyof typeof DOORSTEP
  | keyof typeof BOSPHORUS
  | keyof typeof WINTER
  | keyof typeof LETTERS
  | keyof typeof DUST
  | keyof typeof FLOODED
  | keyof typeof AFLOAT
  | keyof typeof FORGOTTEN
  | keyof typeof ASTRAY
  | keyof typeof BENEATH
  | keyof typeof MASKED
  | keyof typeof FARAWAY
  | keyof typeof LIDDED
  | keyof typeof OVERHEARD
  | keyof typeof RENDEZVOUS
  | keyof typeof WINDLESS
  | keyof typeof WAKING
  | keyof typeof STARLIT
  | keyof typeof HOMEWARD
  | keyof typeof AIRFIELD;
const LAND = site('landing'),
  OBS = site('observatory'),
  DEPOT = site('depot'),
  FORT = site('fort'),
  v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
const BELLY = hullBelow(0) - 20,
  /** The ships over the cities are smaller, so the camera stays closer. */ K =
    SHIP.r / 2920;

export const CUTSCENES: Record<SceneId, (s: Scenes) => Cutscene> = {
  ...JOURNEY,
  ...NORTH,
  ...PLAIN,
  ...CARNIVAL,
  ...ENLISTED,
  ...DOORSTEP,
  ...BOSPHORUS,
  ...WINTER,
  ...LETTERS,
  ...DUST,
  ...FLOODED,
  ...AFLOAT,
  ...FORGOTTEN,
  ...ASTRAY,
  ...BENEATH,
  ...MASKED,
  ...FARAWAY,
  ...LIDDED,
  ...OVERHEARD,
  ...RENDEZVOUS,
  ...WINDLESS,
  ...WAKING,
  ...STARLIT,
  ...HOMEWARD,
  ...AIRFIELD,
  /** From space, through the clouds, over the island, down to the couple. */
  intro(s) {
    const g = s.game,
      home = onEarth(THALASSINI.lat, THALASSINI.lon),
      side = new THREE.Vector3().crossVectors(UP, home).normalize(),
      gy = g.world.height(DEPOT.x, DEPOT.z + 30),
      start = {x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw},
      danae = hero(s, HeroId.Danae),
      nikos = hero(s, HeroId.Nikos);
    const orbit = (
      dist: number,
      swing: number,
      lift: number,
      look: number,
      fov = 40,
    ) => {
      v.copy(home)
        .addScaledVector(side, swing)
        .addScaledVector(UP, lift)
        .normalize()
        .multiplyScalar(dist);
      s.look(v, w.copy(home).multiplyScalar(look), fov);
    };
    const stand = (h: Hero, x: number, z: number, yaw: number) =>
        h.teleport(x, z, yaw),
      card = (h: Hero): [string, string] => [
        HEROES[h.id].name,
        HEROES[h.id].blurb,
      ];
    return {
      shots: [
        {
          s: 6.6,
          say: 'in_earth',
          begin: () => {
            s.setSpace(true);
            s.space.daylight(onEarth(28, 62));
            g.score('menu');
          },
          run: t => {
            const k = ease(t);
            orbit(
              lerp(430, 235, k),
              lerp(-1.5, -0.42, k),
              lerp(-0.25, 0.05, k),
              lerp(0, 40, k),
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.16, t));
          },
        },
        {
          s: 4.2,
          run: t => {
            const k = t * t * (1.6 - 0.6 * t);
            orbit(
              lerp(235, 103.2, k),
              lerp(-0.42, -0.02, ease(t)),
              lerp(0.05, -0.06, ease(t)),
              lerp(40, 100, ease(t)),
            );
            g.renderer.set('veil', smoothstep(0.72, 1, t));
          },
        },
        {
          s: 8.4,
          say: 'in_isle',
          begin: () => {
            s.setSpace(false);
            s.haze(0.42);
            g.score('radio_sunny');
            g.world.prewarm(v.set(0, 0, 3000));
          },
          run: t => {
            const k = ease(t);
            s.look(
              v.set(
                lerp(-300, 900, k),
                lerp(6400, 1250, k),
                lerp(700, 5700, k),
              ),
              w.set(lerp(-250, -200, k), 0, lerp(-150, 700, k)),
              52,
            );
            g.world.prewarmAt(v);
            g.renderer.set('veil', 1 - smoothstep(0, 0.22, t));
          },
        },
        {
          s: 5,
          begin: () => s.haze(0.7),
          run: glide(
            s,
            [1250, 105, 3350],
            [-90, 26, 2590],
            [350, 30, 2500],
            [DEPOT.x, gy + 6, DEPOT.z],
          ),
        },
        {
          s: 5.4,
          say: 'in_danae',
          card: card(danae),
          begin: () => {
            s.haze(1);
            stand(nikos, DEPOT.x + 18, DEPOT.z + 27, -Math.PI / 2);
            stand(danae, DEPOT.x + 9, DEPOT.z + 29.5, 0.35);
          },
          run: portrait(s, danae, 2.5, -0.75, 1.5),
        },
        {
          s: 5,
          say: 'in_nikos',
          card: card(nikos),
          begin: () => {
            stand(danae, DEPOT.x - 9, DEPOT.z + 30, 0.4);
            stand(nikos, DEPOT.x + 3, DEPOT.z + 29.8, -0.3);
          },
          run: portrait(s, nikos, 2.5, 0.75, 1.55),
        },
        {
          s: 6,
          say: 'in_both',
          begin: () => {
            stand(danae, DEPOT.x + 7.4, DEPOT.z + 29, -1.57);
            stand(nikos, DEPOT.x + 7.7, DEPOT.z + 30.2, -1.57);
            s.walk(danae, 1.35);
            s.walk(nikos, 1.35);
          },
          run: t => {
            glide(
              s,
              [DEPOT.x - 3.5, gy + 1.2, DEPOT.z + 33.5],
              [DEPOT.x - 1, gy + 3.2, DEPOT.z + 39],
              [DEPOT.x + 3, gy + 1.2, DEPOT.z + 29],
            )(t);
            g.renderer.set('fade', smoothstep(0.93, 1, t));
          },
        },
      ],
      end: () => g.placeCouple(start.x, start.z, start.yaw),
    };
  },

  /** Deep space: something large has heard the crate, and turns. */
  signal(s) {
    const g = s.game,
      sp = s.space,
      home = onEarth(THALASSINI.lat, THALASSINI.lon),
      away = onEarth(12, 62),
      side = new THREE.Vector3().crossVectors(UP, away).normalize(),
      at = new THREE.Vector3(),
      aim = () => {
        sp.fleet.position.copy(at);
        sp.fleet.lookAt(0, 0, 0);
      };
    return {
      shots: [
        s.leave(1.9),
        {
          s: 8,
          say: 'sp_one',
          begin: () => {
            g.customers.clear();
            s.setSpace(true);
            sp.fleet.visible = true;
            sp.daylight(onEarth(20, -30));
            g.score('dread');
            g.audio.play('mothership', {vol: 0.7});
          },
          run: t => {
            at.copy(away)
              .multiplyScalar(lerp(1010, 905, t))
              .addScaledVector(UP, lerp(26, 15, t));
            aim();
            s.look(
              v.copy(away).multiplyScalar(960).addScaledVector(side, 9),
              w.set(0, 12, 0),
              38,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.34, t));
          },
        },
        {
          s: 7.6,
          say: 'sp_two',
          begin: () => sp.daylight(onEarth(38, 200)),
          run: t => {
            at.copy(away).multiplyScalar(lerp(575, 520, t));
            aim();
            s.look(
              v
                .copy(away)
                .multiplyScalar(462)
                .addScaledVector(side, lerp(-26, -8, t))
                .addScaledVector(UP, lerp(-10, -3, t)),
              w.copy(at).addScaledVector(UP, 2),
              46,
            );
          },
        },
        {
          s: 5,
          begin: () => {
            sp.daylight(onEarth(30, 80));
            g.audio.play('beam', {vol: 0.5});
          },
          run: t => {
            at.copy(home).multiplyScalar(lerp(176, 150, ease(t)));
            aim();
            s.look(
              v
                .copy(home)
                .multiplyScalar(238)
                .addScaledVector(side, 52)
                .addScaledVector(UP, 26),
              w.copy(home).multiplyScalar(118),
              44,
            );
            g.renderer.set('fade', smoothstep(0.7, 1, t));
          },
        },
        s.back(2.2, () => {
          s.setSpace(false);
          g.score('radio_sunny');
          const p = g.player,
            a = p.yaw;
          g.partner.teleport(
            p.pos.x + Math.cos(a) * 1.3,
            p.pos.z - Math.sin(a) * 1.3,
            a,
          );
        }),
      ],
    };
  },

  arrival(s) {
    const g = s.game,
      me = g.player,
      base = new THREE.Vector3(
        OBS.x + 12,
        g.world.height(OBS.x + 12, OBS.z + 32),
        OBS.z + 32,
      ),
      toShip = new THREE.Vector3(LAND.x - OBS.x, 0, LAND.z - OBS.z).normalize();
    return {
      shots: [
        {
          s: 4.5,
          begin: () => {
            g.setInvasion(true, false);
            g.war.set(false);
            s.beam.visible = false;
            s.ship.position.y = SHIP.y + 9000;
            g.audio.play('mothership', {vol: 1.3});
            g.score('dread');
            g.partner.teleport(me.pos.x + 1.4, me.pos.z + 0.6);
            me.yaw = g.partner.yaw = Math.atan2(toShip.x, toShip.z);
          },
          run: t => {
            g.fx.shake = 0.35 * t;
            const e = me.pos;
            s.look(
              v.set(
                e.x + toShip.x * (3.4 - t * 0.7),
                e.y + 1.5,
                e.z + toShip.z * (3.4 - t * 0.7),
              ),
              w.set(e.x + 0.6, e.y + 1.55 + t * 0.1, e.z + 0.3),
              56,
            );
          },
        },
        {
          s: 8.5,
          run: t => {
            s.ship.position.y = lerp(SHIP.y + 9000, SHIP.y + 2500, ease(t));
            g.fx.shake = 0.25 + t * 0.35;
            s.look(
              v
                .copy(base)
                .addScaledVector(toShip, -9)
                .add(new THREE.Vector3(0, 2.2 + t, 0)),
              w.set(
                LAND.x,
                base.y +
                  (s.ship.position.y - base.y) *
                    lerp(0.1, 1, ease(Math.min(1, t * 2.2))),
                LAND.z,
              ),
              lerp(62, 40, ease(t)),
            );
          },
        },
        {
          s: 7,
          begin: () => {
            s.haze(0.34);
          },
          run: t => {
            s.ship.position.y = lerp(SHIP.y + 2500, SHIP.y, ease(t));
            s.look(
              v.set(
                LAND.x - 7200 + t * 900,
                SHIP.y + 3600 - t * 900,
                LAND.z + 7600 - t * 900,
              ),
              w.set(LAND.x, SHIP.y - 900, LAND.z),
              52,
            );
            g.world.prewarmAt(v);
          },
        }, // half the island goes under it
        {
          s: 5,
          begin: () => {
            s.haze(0.7);
            s.ship.position.y = SHIP.y;
            s.beam.visible = true;
            g.audio.play('beam', {vol: 0.9});
            g.fx.shake = 1;
          },
          run: t => {
            const a = 2.3 + t * 0.25,
              r = 3800;
            s.look(
              v.set(LAND.x + Math.cos(a) * r, 250, LAND.z + Math.sin(a) * r),
              w.set(
                LAND.x,
                lerp(900, 7200, ease(Math.min(1, t * 1.5))),
                LAND.z,
              ),
              66,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
        {
          s: 0.6,
          begin: () => s.haze(1),
          run: t => {
            s.ship.position.y = SHIP.y;
            g.renderer.set('fade', 1 - t);
            g.cam.yaw = me.yaw;
          },
        },
      ],
    };
  },

  /** After the first fight, Sergeant Drakos drives up and signs them on. */
  recruit(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      sky = g.world.sky,
      P = {x: OBS.x + 22, z: OBS.z + 74},
      dir = new THREE.Vector3(0.31, 0, 0.95).normalize(),
      left = new THREE.Vector3(dir.z, 0, -dir.x),
      yaw = Math.atan2(dir.x, dir.z),
      car = g.vehicles.spawn(
        'suv',
        P.x + dir.x * 60,
        P.z + dir.z * 60,
        yaw + Math.PI,
        'staff',
        '#4d5636',
      );
    const spot = (ahead: number, l: number) => ({
        x: P.x + dir.x * ahead + left.x * l,
        z: P.z + dir.z * ahead + left.z * l,
      }),
      park = (d: number) => {
        const q = spot(d, 2.6);
        Object.assign(car.s, {
          x: q.x,
          z: q.z,
          y: g.world.height(q.x, q.z),
          vx: 0,
          vz: 0,
        });
        car.sync(0);
      };
    let boss: ReturnType<Scenes['extra']> | null = null;
    const crew = () => {
      const q = spot(4.3, 0);
      boss = s.extra(SERGEANT, q.x, q.z, yaw + Math.PI, 'sgt');
      for (const [i, l] of [
        [0, -2.1],
        [1, 2],
      ] as const) {
        const o = spot(5.6, l),
          e = s.extra(SOLDIERS[i]!, o.x, o.z, yaw + Math.PI + l * 0.35);
        e.npc.arm(g.combat.specs.rifle);
      }
    };
    const talk = (
      say: Shot['say'],
      who: () => {pos: THREE.Vector3; yaw: number},
      sec: number,
      side: number,
    ): Shot => ({
      s: sec,
      say: say!,
      begin: () => {
        if (boss) boss.clip = who() === boss.npc ? 'Talk' : 'Idle';
      },
      run: t => portrait(s, who(), 2.15, side, 1.6, 36)(t),
    });
    return {
      shots: [
        s.leave(1.1),
        {
          s: 3.2,
          begin: () => {
            g.aliens.clear();
            sky.fill = 0.9;
            if (sky.hour < 8 || sky.hour > 17) sky.hour = 17;
            g.score('dread');
            me.teleport(P.x + left.x * 0.65, P.z + left.z * 0.65, yaw);
            you.teleport(P.x - left.x * 0.65, P.z - left.z * 0.65, yaw);
            me.rig.aiming = 0;
            g.audio.play('horn', {vol: 0.5});
          },
          run: t => {
            park(lerp(62, 10, 1 - (1 - t) ** 2));
            const y = g.world.height(P.x, P.z);
            s.look(
              v.set(
                P.x - dir.x * 3.4 + left.x * 1.9,
                y + 1.9,
                P.z - dir.z * 3.4 + left.z * 1.9,
              ),
              w.set(P.x + dir.x * 14, y + 1.1, P.z + dir.z * 14),
              48,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.15, t));
          },
        },
        {
          s: 5.8,
          say: 'rc_1',
          begin: () => {
            sky.fill = 1.5;
            park(10);
            crew();
            boss!.clip = 'Talk';
            g.audio.play('door');
          },
          run: t => {
            const y = g.world.height(P.x, P.z),
              k = ease(t);
            s.look(
              v.set(
                P.x - dir.x * (2.6 - k * 0.4) + left.x * 1.7,
                y + 1.75,
                P.z - dir.z * (2.6 - k * 0.4) + left.z * 1.7,
              ),
              w.set(P.x + dir.x * 4.3, y + 1.4, P.z + dir.z * 4.3),
              42,
            );
          },
        },
        talk('rc_2', () => me, 2.8, 0.5),
        talk('rc_3', () => boss!.npc, 6.9, -0.6),
        talk('rc_4', () => you, 2.7, -0.5),
        talk('rc_5', () => boss!.npc, 9, 0.55),
      ],
      end: () => {
        park(10);
        car.tag = '';
        g.placeCouple(P.x, P.z, yaw);
        g.squad.deploy(
          {n: 3, who: 'army', lead: true},
          spot(6, -3).x,
          spot(6, -3).z,
          yaw + Math.PI,
        );
      },
    };
  },

  /** The sun is caged while the Earth looks on. Then, six months later, in uniform, at Fort Kastro. */
  training(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      gy = g.world.height(FORT.x, FORT.z + 40),
      X = FORT.x,
      Z = FORT.z + 34,
      line = (h: Hero, i: number) => h.teleport(X + i, Z, 0);
    const sp = s.space,
      star = sp.star;
    let boss: ReturnType<Scenes['extra']> | null = null,
      shot = 0;
    const eye = new THREE.Vector3(),
      round = (a: number, d: number, up: number) =>
        eye.set(
          star.at.x + Math.sin(a) * d,
          star.at.y + up,
          star.at.z - Math.cos(a) * d,
        );
    const rank = () => {
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 6; i++) {
          const x = X + (i - 2.5) * 1.7;
          if (r === 1 && (i === 2 || i === 3)) continue;
          s.extra(SOLDIERS[(i + r) % 3]!, x, Z - 1.8 + r * 1.8, 0).npc.arm(
            g.combat.specs.rifle,
          );
        }
    };
    return {
      shots: [
        s.leave(1.2),
        {
          s: 7,
          card: [
            'They came for the sun',
            'They build a cage around it, and take its light.',
          ],
          begin: () => {
            s.setSpace(true);
            star.group.visible = true;
            star.build(0);
            g.score('dread');
            g.audio.play('mothership', {vol: 0.8});
          },
          run: t => {
            star.build(t * 0.5);
            s.look(
              round(0.9 + t * 0.35, 760 - t * 120, 120 - t * 60),
              star.at,
              42,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.16, t));
          },
        },
        {
          s: 6,
          begin: () => {
            sp.fleet.visible = true;
            sp.fleet.position.copy(round(2.35, 245, 34));
            sp.fleet.lookAt(star.at);
            g.audio.play('beam', {vol: 0.5});
          },
          run: t => {
            star.build(0.5 + t * 0.5);
            s.look(
              round(2.15 + t * 0.1, 335 - t * 30, 58),
              w.copy(star.at).add(v.set(0, 18, 0)),
              50,
            );
          },
        },
        {
          s: 5.5,
          begin: () => {
            sp.fleet.visible = false;
            star.group.visible = false;
            sp.occupation.visible = true;
            sp.shipOver('Thalassini', true);
            sp.daylight(onEarth(20, -4));
          },
          run: t => {
            sp.warmth.value = 1 - smoothstep(0.1, 0.75, t);
            s.look(
              onEarth(26, 22, v).multiplyScalar(262 - t * 14),
              w.set(0, 0, 0),
              44,
            );
            g.renderer.set('fade', smoothstep(0.8, 1, t));
          },
        },
        {
          s: 3.4,
          say: 'tr_nar',
          flow: true,
          card: ['Six months later', 'Fort Kastro, northern Thalassini'],
          begin: () => {
            s.setSpace(false);
            g.setInvasion(true, true, true);
            g.aliens.clear();
            g.squad.clear();
            g.pedestrians.clear();
            me.dress(true);
            you.dress(true);
            g.world.sky.hour = 7.6;
            g.world.sky.fill = 1.1;
            g.score('finale');
            line(me, 0.85);
            line(you, -0.85);
            g.world.prewarm(me.pos);
            rank();
            boss = s.extra(SERGEANT, X, Z + 5.2, Math.PI, 'sgt');
          },
          run: () => {
            s.look(v.set(X, gy + 20, Z + 60), w.set(X, gy, Z));
            g.renderer.set('fade', 1);
          },
        },
        {
          s: 10.8,
          begin: () => {
            g.renderer.set('fade', 0);
          },
          run: t => {
            glide(
              s,
              [X + 62, gy + 30, Z + 58],
              [X + 9, gy + 2.6, Z + 12],
              [X, gy + 3, Z - 14],
              [X - 1, gy + 1.2, Z],
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.14, t));
          },
        },
        {
          s: 5.4,
          say: 'tr_1',
          begin: () => {
            s.drill = true;
            line(me, 0.95);
            line(you, -0.95);
            boss!.npc.pos.set(X + 2.9, gy, Z - 1.3);
            boss!.npc.yaw = -0.4;
            for (const x of [-4, 0, 4]) s.prop('barrier', X + x, Z + 24);
          },
          run: (t, dt) => {
            s.look(
              v.set(X + 4.4 - t * 0.8, gy + 1.75, Z + 4 + t * 0.4),
              w.set(X + 0.4, gy + 1.3, Z - 0.6),
              44,
            );
            if ((shot -= dt) < 0 && dt && t > 0.12) {
              shot = 0.11 + Math.random() * 0.12;
              const h = Math.random() < 0.5 ? me : you,
                m = h.rig.muzzle(new THREE.Vector3()),
                d = new THREE.Vector3(
                  (Math.random() - 0.5) * 0.04,
                  0,
                  1,
                ).normalize();
              h.rig.recoil(0.5);
              g.fx.muzzle(m, d, 0xffcf80);
              g.fx.tracer(
                m,
                m.clone().addScaledVector(d, 60),
                0xffcf80,
                0.02,
                0.05,
              );
              g.audio.play('rifle', {vol: 0.35, gap: 0.05});
            }
          },
        },
        {
          s: 3,
          say: 'tr_2',
          begin: () => {
            s.drill = false;
            line(me, 0.85);
            line(you, -0.85);
            boss!.npc.pos.set(X, gy, Z + 5.2);
            boss!.npc.yaw = Math.PI;
          },
          run: portrait(s, me, 1.95, 0.55, 1.6),
        },
        {s: 2.6, say: 'tr_3', run: portrait(s, you, 1.95, -0.55, 1.6)},
        {
          s: 5.6,
          say: 'tr_4',
          begin: () => {
            boss!.clip = 'Talk';
          },
          run: t => {
            glide(
              s,
              [X - 3.4, gy + 1.7, Z - 3.6],
              [X - 2.4, gy + 1.75, Z - 3],
              [X + 0.6, gy + 1.35, Z + 5.2],
              undefined,
              40,
            )(t);
          },
        },
        {
          s: 4,
          begin: () => {
            boss!.clip = 'Idle';
            s.walk(me, 1.4);
            s.walk(you, 1.4);
            boss!.npc.pos.x += 3;
          },
          run: t => {
            glide(
              s,
              [X, gy + 0.9, Z + 9.5],
              [X, gy + 1.6, Z + 12],
              [X, gy + 1.25, Z],
            )(t);
            g.renderer.set('fade', smoothstep(0.85, 1, t));
          },
        },
      ],
      end: () => {
        g.placeCouple(FORT.x - 60, FORT.z - 34, -1.2);
        g.callVehicle('van');
      },
    };
  },

  /** The bomb goes up the beam. It takes the shield with it, but not the ship. */
  breach(s) {
    const g = s.game,
      gy = g.world.height(LAND.x, LAND.z),
      crate = g.assets.model('beacon'),
      swarm: THREE.Object3D[] = [];
    let next = 0;
    crate.scale.setScalar(2.4);
    return {
      shots: [
        {
          s: 4.5,
          begin: () => {
            g.aliens.clear();
            g.squad.clear();
            s.add(crate);
            g.audio.play('beam');
          },
          run: t => {
            crate.position.set(LAND.x, gy + 2 + t * t * 620, LAND.z);
            crate.rotation.y = t * 9;
            s.look(
              v.set(LAND.x + 58, gy + 4, LAND.z + 46),
              w.set(LAND.x, gy + 6 + t * t * 580, LAND.z),
              60,
            );
          },
        },
        {
          s: 6,
          say: 'br_1',
          begin: () => {
            crate.removeFromParent();
            s.beam.visible = false;
            g.fx.explosion(v.set(LAND.x, BELLY, LAND.z).clone(), 420, true);
            g.fx.explosion(v.clone(), 220);
            g.audio.play('explosion', {vol: 1.3, rate: 0.5});
            next = 0;
          },
          run: (t, dt) => {
            const a = 0.7 + t * 0.1;
            s.look(
              v.set(
                LAND.x + Math.cos(a) * 3600,
                260,
                LAND.z + Math.sin(a) * 3600,
              ),
              w.set(LAND.x, lerp(8600, 7400, t), LAND.z),
              56,
            );
            g.world.prewarmAt(v);
            s.ship.rotation.z = Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.02;
            if ((next -= dt) < 0 && dt && t < 0.6) {
              next = 0.3;
              const p = w
                .set(
                  LAND.x + (Math.random() - 0.5) * 1700,
                  BELLY + 60,
                  LAND.z + (Math.random() - 0.5) * 1700,
                )
                .clone();
              g.fx.explosion(p, 260 + Math.random() * 320, true);
              g.audio.play('explosion', {vol: 0.5, gap: 0.2, rate: 0.7});
            }
          },
        },
        {
          s: 5.5,
          say: 'br_2',
          begin: () => {
            s.ship.rotation.z = 0;
            for (let i = 0; i < 9; i++) {
              const m = g.assets.model('saucer');
              s.add(m);
              swarm.push(m);
            }
            g.audio.play('mothership', {vol: 0.8});
          },
          run: t => {
            s.look(
              v.set(LAND.x + 620, BELLY - 430, LAND.z + 420),
              w.set(LAND.x, BELLY - 40 - t * 120, LAND.z),
              62,
            );
            g.world.prewarmAt(v);
            swarm.forEach((m, i) => {
              const k = ease(Math.max(0, t * 1.5 - i * 0.05)),
                a = i * 2.4;
              m.position.set(
                LAND.x + Math.sin(a) * 120 + k * (640 + i * 24),
                BELLY - 10 - k * (420 + (i % 4) * 40),
                LAND.z + Math.cos(a) * 120 + k * (330 + (i % 3) * 90),
              );
              m.rotation.y = t * 9 + i;
              m.rotation.z = -0.3 * k;
            });
          },
        },
        {
          s: 0.1,
          begin: () => {
            for (const m of swarm) m.removeFromParent();
          },
          run: () => {},
        },
        s.back(1.4, () => {
          const x = LAND.x + 118,
            z = LAND.z + 24;
          g.placeCouple(x, z, Math.atan2(LAND.x - x, LAND.z - z));
          g.cam.pitch = 0.3;
          const van = g.vehicles.byTag('van') ?? g.callVehicle('van');
          Object.assign(van.s, {
            x: x + 9,
            z: z + 5,
            yaw: Math.PI / 2,
            vx: 0,
            vz: 0,
            y: g.world.height(x + 9, z + 5),
          });
          van.sync(0);
        }),
      ],
      end: () => {
        crate.removeFromParent();
        for (const m of swarm) m.removeFromParent();
        s.beam.visible = false;
        s.ship.rotation.z = 0;
      },
    };
  },
  /** The shield falls, but the core stays shut: the couple set the jet down on the hull and take the lift in. */
  landing(s) {
    const g = s.game,
      jet = g.air.outfit(g.assets.model('jet')),
      gear = jet.getObjectByName('Gear')!,
      {x: X, y: Y, z: Z} = PAD,
      [jx, jz] = PAD.jet,
      me = g.player,
      you = g.partner;
    let next = 0;
    return {
      shots: [
        {
          s: 5,
          say: CITY ? 'bs_land' : 'ml_1',
          begin: () => {
            const j = g.vehicles.byTag('jet');
            if (j) g.vehicles.remove(j);
            g.combat.clear();
            g.air.shield.flash(3);
            g.audio.play('explosion', {vol: 1.1, rate: 0.5});
            next = 0;
          },
          run: (t, dt) => {
            s.haze(0.4);
            const a = 2.6 + t * 0.12;
            s.look(
              v.set(
                SHIP.x + Math.sin(a) * 4600 * K,
                SHIP.y + 1200 * K,
                SHIP.z - Math.cos(a) * 4600 * K,
              ),
              w.set(SHIP.x, SHIP.y + 80, SHIP.z),
              50,
            );
            g.world.prewarmAt(v);
            if ((next -= dt) < 0 && dt) {
              next = 0.35;
              const b = (Math.floor(Math.random() * 4) / 4) * Math.PI * 2 + 0.4;
              g.fx.explosion(
                new THREE.Vector3(
                  SHIP.x + Math.sin(b) * 2380 * K,
                  hullTop(2380 * K) + 40,
                  SHIP.z + Math.cos(b) * 2380 * K,
                ),
                170 * K,
                true,
              );
            }
          },
        },
        {
          s: 4.6,
          say: CITY ? 'bs_park' : 'ml_2',
          begin: () => {
            s.haze(0.7);
            s.add(jet);
            gear.visible = true;
            g.deck.pad.set(true);
          },
          run: t => {
            const k = 1 - (1 - t) ** 2;
            jet.position.set(
              jx - 420 * (1 - k),
              Y + 150 * (1 - k) ** 1.3 + 0.05,
              jz - 520 * (1 - k),
            );
            jet.rotation.set(
              -0.14 * (1 - k),
              lerp(Math.atan2(420, 520), PAD.out, smoothstep(0.45, 1, t)),
              0,
              'YXZ',
            );
            s.look(
              v.set(X + 46, Y + 15 - t * 4, Z - 32),
              w.copy(jet.position).add(new THREE.Vector3(0, 2, 0)),
              46,
            );
            g.fx.shake = 0.3 * k;
          },
        },
        {
          s: 5.4,
          begin: () => {
            s.haze(1);
            g.audio.play('door');
            g.world.sky.fill = 0.8;
            g.deck.go(DeckPlace.Hull);
            jet.position.set(jx, Y + 0.05, jz);
            jet.rotation.set(0, PAD.out, 0);
            me.teleport(X + 1.1, Z + 6, 0);
            you.teleport(X - 1.1, Z + 5.2, 0);
            s.walk(me, 2.3);
            s.walk(you, 2.3);
          },
          run: t => {
            g.deck.pad.open(smoothstep(0.35, 0.75, t));
            s.look(
              v.set(X + 7 - t * 3, Y + 1.7 + t * 0.8, Z - 1 + t * 4),
              w.set(X - 0.5, Y + 1.7, Z + 14),
              52,
            );
            g.renderer.set('fade', smoothstep(0.84, 1, t));
          },
        },
      ],
      end: () => {
        jet.removeFromParent();
        g.air.clear();
        g.deck.go(DeckPlace.Inside);
        g.placeCouple(...DECK.arrive, 0);
      },
    };
  },
  /** Back up the way they came: into the lift, and out on the hull, where the jet still stands. */
  lift(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      jet = g.air.outfit(g.assets.model('jet')),
      [x, z] = DECK.lift,
      y = ShipDeck.origin.y,
      {x: X, y: Y, z: Z} = PAD;
    return {
      shots: [
        {
          s: 2.6,
          begin: () => {
            g.aliens.clear();
            g.combat.clear();
            me.teleport(x + 0.8, z + 3.2, Math.PI);
            you.teleport(x - 0.8, z + 4, Math.PI);
            s.walk(me, 2.2);
            s.walk(you, 2.2);
            g.audio.play('door');
          },
          run: t => {
            s.look(
              v.set(x + 5, y + 2.4, z + 9 - t * 2),
              w.set(x, y + 1.7, z - 2),
              52,
            );
            g.renderer.set('fade', smoothstep(0.7, 1, t));
          },
        },
        {
          s: 4,
          begin: () => {
            g.deck.go(DeckPlace.Hull);
            s.add(jet);
            jet.position.set(PAD.jet[0], Y + 0.05, PAD.jet[1]);
            jet.rotation.y = PAD.out;
            s.haze(1);
            g.world.sky.fill = 0.8;
            g.audio.play('door');
            me.teleport(X + 0.8, Z + 16.2, Math.PI);
            you.teleport(X - 0.8, Z + 15.6, Math.PI);
            s.walk(me, 2.4);
            s.walk(you, 2.4);
          },
          run: t => {
            g.deck.pad.open(1 - smoothstep(0.55, 0.9, t));
            s.look(
              v.set(X + 4.5 + t * 2, Y + 2.6 + t, Z + 15.5 + t * 1.2),
              w.set(X - 5, Y + 1.4, Z + 3),
              58,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
      ],
      end: () => {
        jet.removeFromParent();
        g.deck.go(DeckPlace.Hull);
        g.placeCouple(...PAD.exit, Math.PI);
      },
    };
  },
  /** Straight up from the pad and over the rim of the ship. */
  launch(s) {
    const g = s.game,
      jet = g.air.outfit(g.assets.model('jet')),
      gear = jet.getObjectByName('Gear')!,
      fire = new THREE.Mesh(
        new THREE.ConeGeometry(0.5, 7, 14, 1, true)
          .rotateX(-Math.PI / 2)
          .translate(0, 1.97, -11),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.25, 1.1, 4.2),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      [x, z] = PAD.jet,
      y = PAD.y,
      ox = Math.sin(PAD.out),
      oz = Math.cos(PAD.out);
    jet.add(fire);
    let next = 0;
    return {
      shots: [
        {
          s: 3,
          begin: () => {
            const j = g.vehicles.byTag('jet');
            if (j) g.vehicles.remove(j);
            g.aliens.clear();
            g.combat.clear();
            g.deck.go(DeckPlace.Hull);
            g.placeCouple(PAD.x + 16, PAD.z + 18, 0);
            s.add(jet);
            s.haze(1);
            g.world.sky.fill = 0.8;
            g.audio.play('missile', {vol: 1.2, rate: 0.6});
          },
          run: t => {
            const up = smoothstep(0, 0.45, t) * 5 + t ** 3 * 22,
              d = Math.max(0, t - 0.25) ** 2 * 260;
            jet.position.set(x + ox * d, y + 0.05 + up, z + oz * d);
            jet.rotation.set(-0.3 * smoothstep(0.2, 0.7, t), PAD.out, 0, 'YXZ');
            fire.scale.setScalar(0.4 + t * 1.2);
            s.look(
              v.set(PAD.x + 6, y + 2.6, PAD.z + 10),
              w.copy(jet.position).setY(jet.position.y + 1.5),
              58,
            );
            g.fx.shake = 0.4 + t * 0.6;
          },
        },
        {
          s: 4.2,
          begin: () => {
            g.deck.go(null);
            gear.visible = false;
            s.haze(0.6);
            next = 0;
            g.audio.play('explosion', {vol: 0.8, rate: 0.7});
          },
          run: (t, dt) => {
            const d = SHIP.r - 420 + t * 1050,
              h = SHIP.y + 150 - t * t * 330;
            jet.position.set(SHIP.x + ox * d, h, SHIP.z + oz * d);
            jet.rotation.set(t * 0.4, PAD.out, Math.sin(t * 4) * 0.5, 'YXZ');
            s.look(
              v.set(
                SHIP.x + ox * (SHIP.r + 560) + 70,
                SHIP.y + 30 - t * 170,
                SHIP.z + oz * (SHIP.r + 560),
              ),
              w.copy(jet.position),
              52,
            );
            g.world.prewarmAt(v);
            if ((next -= dt) < 0 && dt) {
              next = 0.22;
              g.fx.explosion(
                new THREE.Vector3(
                  SHIP.x + ox * SHIP.r + (Math.random() - 0.5) * 300,
                  SHIP.y + (Math.random() - 0.5) * 50,
                  SHIP.z + oz * SHIP.r,
                ),
                60,
                true,
              );
            }
            g.renderer.set('fade', smoothstep(0.88, 1, t));
          },
        },
      ],
      end: () => {
        jet.removeFromParent();
        g.deck.go(null);
        if (CITY) {
          const at = g.air.refuge;
          g.placeCouple(at.x, at.z, 0);
        } else g.placeCouple(RUNWAY.x, RUNWAY.z, 0);
      },
    }; // the air battle that follows puts them in the jet
  },
  /** The core is hit and the jet outruns the blast. The ship is gone; the shell round the sun is not. */
  shipfall(s) {
    const g = s.game,
      jet = g.air.outfit(g.assets.model('jet')),
      gear = jet.getObjectByName('Gear'),
      end = new Downfall(s.ship, SHIP);
    let next = 0,
      open = false;
    if (gear) gear.visible = false;
    const blast = (t: number, dt: number, size: number) => {
      if ((next -= dt) > 0 || !dt) return;
      next = 0.11;
      const a = Math.random() * 6.283,
        r = Math.sqrt(Math.random()) * SHIP.r * 0.95,
        p = w
          .set(
            LAND.x + Math.sin(a) * r,
            s.ship.position.y + (Math.random() - 0.4) * 160,
            LAND.z + Math.cos(a) * r,
          )
          .clone();
      g.fx.explosion(
        p,
        (380 + Math.random() * size * t * 4) * K,
        Math.random() < 0.3,
      );
      g.audio.play('explosion', {vol: 0.7, gap: 0.2, rate: 0.6});
    };
    return {
      shots: [
        {
          s: 4.6,
          say: CITY ? 'bs_win' : 'm9_win',
          begin: () => {
            g.air.clear();
            g.aliens.clear();
            g.combat.clear();
            s.beam.visible = false;
            const j = g.vehicles.byTag('jet');
            if (j) g.vehicles.remove(j);
            s.add(jet);
            next = 0;
          },
          run: (t, dt) => {
            const d = (1500 + t * 900) * K,
              y = BELLY - 110 - t * 60;
            jet.position.set(LAND.x + d, y, LAND.z + d * 0.35);
            jet.rotation.set(
              0.05,
              Math.atan2(1, 0.35),
              Math.sin(t * 5) * 0.25,
              'YXZ',
            );
            s.look(
              v.set(
                LAND.x + d + 34 - t * 6,
                y + 4,
                LAND.z + d * 0.35 + 22 + t * 6,
              ),
              w.set(LAND.x + d - 60, y + 30, LAND.z + d * 0.35 - 22),
              58,
            );
            g.world.prewarmAt(v);
            blast(0.3 + t, dt, 90);
            g.fx.shake = 0.6;
          },
        },
        {
          s: 13,
          begin: () => {
            jet.removeFromParent();
            s.add(end.group);
            next = 0;
            g.borders.veiled = CITY;
          },
          run: (t, dt) => {
            // four kilometres down, and then into itself
            end.at(t);
            const a = 0.7 + t * 0.35,
              far = (7000 - 2300 * smoothstep(0.42, 0.62, t)) * K;
            s.haze(0.4);
            s.look(
              v.set(
                LAND.x + Math.cos(a) * far,
                end.y + (1300 - 500 * t) * K,
                LAND.z + Math.sin(a) * far,
              ),
              w.set(LAND.x, end.y, LAND.z),
              54,
            );
            g.world.prewarmAt(v);
            if (t < 0.52) blast(t, dt, 230);
            g.fx.shake =
              t < 0.5
                ? t
                : Downfall.sucks(t)
                  ? 0.35
                  : t > 0.93
                    ? (1.4 * (1 - t)) / 0.07
                    : 0;
            if (t > 0.5 && !open) {
              open = true;
              g.audio.play('mothership', {vol: 1.2, rate: 0.45});
            }
            if (t > 0.93 && t - dt / 13 <= 0.93)
              g.audio.play('explosion', {vol: 1.5, rate: 0.35, gap: 0});
          },
        },
        {
          s: 6.5,
          say: 'bh_1',
          begin: () => {
            end.dispose();
            s.ship.visible = false;
            g.borders.veiled = false;
          },
          run: t => {
            s.haze(0.5);
            const d = g.world.sky.sunDir;
            s.look(
              v.set(
                LAND.x - d.x * 2600 * K,
                520 + t * 60,
                LAND.z - d.z * 2600 * K,
              ),
              w
                .copy(v)
                .addScaledVector(d, 900)
                .setY(v.y + d.y * 780),
              50,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', Math.max(1 - t * 5, smoothstep(0.86, 1, t)));
          },
        }, // the sky is empty again, but for the cage
      ],
      end: () => {
        jet.removeFromParent();
        end.dispose();
        g.fx.shake = 0;
        g.borders.veiled = false;
        g.flags.add('shipdown');
        g.setInvasion(true, true);
      },
    };
  },
  /** On the apron at Kastro: the island is free, and the world is not. */
  debrief(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      X = 2292,
      Z = -1974,
      gy = g.world.height(X, Z),
      sky = g.world.sky,
      sp = s.space,
      jet = g.air.outfit(g.assets.model('jet'));
    let boss: ReturnType<Scenes['extra']>, envoy: ReturnType<Scenes['extra']>;
    const suv = g.vehicles.spawn('suv', X + 9, Z - 6.5, 1.9, 'un', '#eef1f4');
    const stops: [number, number][] = [
        [38, 23.7],
        [41.9, 12.5],
        [48.9, 2.3],
        [40.7, -74],
        [35.7, -220.3],
      ],
      orbit = (lat: number, lon: number, far: number) => {
        onEarth(lat, lon, v).multiplyScalar(far);
        sp.daylight(onEarth(lat + 14, lon - 38, w));
        s.look(v, w.set(0, 0, 0), 42);
      };
    const talk = (
      say: Shot['say'],
      who: () => {pos: THREE.Vector3; yaw: number},
      sec: number,
      side: number,
    ): Shot => ({
      s: sec,
      say: say!,
      begin: () => {
        const p = who();
        boss.clip = p === boss.npc ? 'Talk' : 'Idle';
        envoy.clip = p === envoy.npc ? 'Talk' : 'Idle';
      },
      run: t => portrait(s, who(), 2.15, side, 1.6, 36)(t),
    });
    return {
      shots: [
        s.leave(1.2),
        {
          s: 4.6,
          begin: () => {
            const j = g.vehicles.byTag('jet');
            if (j) g.vehicles.remove(j);
            g.air.clear();
            g.aliens.clear();
            g.squad.clear();
            g.setInvasion(false, false, true);
            s.ship.visible = false;
            sky.hour = 17.3;
            sky.fill = 1.2;
            g.score('finale');
            s.add(jet);
            jet.position.set(X - 6, gy + 0.05, RUNWAY.z + 3);
            jet.rotation.y = 1.2;
            me.dress(true);
            you.dress(true);
            me.teleport(X - 1.6, Z + 0.75, Math.PI / 2);
            you.teleport(X - 1.6, Z - 0.75, Math.PI / 2);
            boss = s.extra(SERGEANT, X + 1.5, Z + 0.6, -Math.PI / 2, 'sgt');
            envoy = s.extra(
              'ped_suit_f',
              X + 1.7,
              Z - 0.8,
              -Math.PI / 2,
              'envoy',
            );
            for (let i = 0; i < 6; i++)
              s.extra(
                SOLDIERS[i % 3]!,
                X + 4.6 + (i % 2) * 1.4,
                Z - 3 + Math.floor(i / 2) * 2.6,
                -Math.PI / 2,
              ).npc.arm(g.combat.specs.rifle);
          },
          run: t => {
            glide(
              s,
              [X - 24, gy + 7, Z + 21],
              [X - 9, gy + 2.6, Z + 10],
              [X, gy + 2, Z],
              [X + 0.4, gy + 1.3, Z],
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        talk('un_1', () => boss.npc, 4.5, -0.55),
        {...talk('un_2', () => envoy.npc, 3.4, 0.5), flow: true},
        {
          s: 13.5,
          begin: () => {
            s.setSpace(true);
            sp.occupation.visible = true;
            sp.shipOver('Thalassini', false); // it has fallen by now
            sp.warmth.value = 0.5;
          },
          run: t => {
            const k = [0, 0.2, 0.36, 0.52, 0.72, 1];
            let i = 0;
            while (i < 4 && t > k[i + 1]!) i++;
            const u = ease((t - k[i]!) / (k[i + 1]! - k[i]!)),
              a = stops[i]!,
              b = stops[Math.min(4, i + 1)]!;
            orbit(
              lerp(a[0], b[0], u) - 7,
              lerp(a[1], b[1], u),
              150 + smoothstep(0, 0.6, t) * 75,
            );
            g.renderer.set(
              'fade',
              Math.max(1 - t * 12, smoothstep(0.95, 1, t)),
            );
          },
        },
        {
          ...talk('un_3', () => me, 2.8, 0.5),
          begin: () => {
            s.setSpace(false);
            g.renderer.set('fade', 0);
            boss.clip = envoy.clip = 'Idle';
          },
        },
        talk('un_4', () => envoy.npc, 7, -0.5),
        talk('un_5', () => you, 1.8, -0.5),
        talk('un_6', () => envoy.npc, 6, 0.5),
        talk('un_7', () => boss.npc, 6, 0.55),
        talk('un_8', () => me, 2.6, -0.5),
        {
          s: 6.5,
          card: ['The island is free', 'The world is not.'],
          begin: () => {
            me.teleport(X - 3, Z + 9, 0.6);
            you.teleport(X - 1.6, Z + 8.4, 0.6);
            s.walk(me, 1.3);
            s.walk(you, 1.3);
            s.haze(0.7);
          },
          run: t => {
            const d = sky.sunDir,
              y = gy + 2.4;
            s.look(
              v.set(X - 2.4 - d.x * 11, y, Z + 11 - d.z * 11),
              w.set(X - 2.4 + d.x * 20, y + 5 + t * 3, Z + 11 + d.z * 20),
              58,
            );
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        jet.removeFromParent();
        suv.tag = '';
        g.setInvasion(false, false, true);
        g.placeCouple(X - 4, Z + 2, 0.6);
        const van = g.callVehicle('van');
        Object.assign(van.s, {
          x: X - 12,
          z: Z + 1,
          yaw: Math.PI / 2,
          vx: 0,
          vz: 0,
          y: g.world.height(X - 12, Z + 1),
        });
        van.sync(0);
        g.air.deliverJet();
      },
    };
  },
};
