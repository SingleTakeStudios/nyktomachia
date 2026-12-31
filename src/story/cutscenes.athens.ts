import {HeroId} from '../core/enums.ts';
import * as THREE from 'three';
import {SERGEANT, SOLDIERS} from '../core/assets.ts';
import {smoothstep} from '../core/math.ts';
import {PIER} from '../world/ferry.ts';
import {RING} from '../world/links.ts';
import {SHIP} from '../world/mothership.ts';
import {ARRIVE} from './missions.athens.ts';
import type {Cutscene, Scenes, Shot} from './scenes.ts';
import {ease, glide, hero, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  X = SHIP.x,
  Z = SHIP.z;

/** The way to Athens, and what happens there. */
export const JOURNEY: Record<
  'ferry' | 'athens' | 'lights' | 'freed',
  (s: Scenes) => Cutscene
> = {
  /** First light at the harbour of Chora. Everyone comes to see them off, the plasma wall stops the boat, and it brings them back. */
  ferry(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = PIER.x - 9,
      z = PIER.from - 14,
      y = g.world.height(x, z),
      boat = g.world.harbour!.boat,
      home = boat.position.clone(),
      van = g.assets.model('van'),
      sky = g.world.sky;
    let dora: ReturnType<Scenes['extra']>, boss: ReturnType<Scenes['extra']>;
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
        dora.clip = p === dora.npc ? 'Talk' : 'Idle';
        boss.clip = p === boss.npc ? 'Talk' : 'Idle';
      },
      run: t => portrait(s, who(), 2.15, side, 1.6, 36)(t),
    });
    // far out, where the boat meets the plasma wall: its bow touches when the boat is 31 m short of it
    const END = Math.sqrt(RING ** 2 - home.x ** 2),
      DECK = 5.22,
      bow = END - 31 + 14.6;
    let hit = false,
      spray = 0;
    const sail = (
      bx: number,
      bz: number,
      yaw: number,
      roll: number,
      dt: number,
    ) => {
      boat.position.set(bx, 0.2 + Math.sin(roll) * 0.12, bz);
      boat.rotation.y = yaw;
      if (dt && (spray -= dt) < 0) {
        spray = 0.05;
        const S = Math.sin(yaw),
          C = Math.cos(yaw);
        for (const [along, side] of [
          [24, 4],
          [24, -4],
          [-28, 3],
          [-28, -3],
        ] as const)
          g.fx.emit(
            new THREE.Vector3(
              bx + S * along + C * side,
              0.5,
              bz + C * along - S * side,
            ),
            new THREE.Vector3(C * side * 0.6, 1.2, -S * side * 0.6),
            {life: 1.3, s0: 0.8, s1: 3.4, color: 0xc9d8e8, power: 0.35},
          );
      }
    };
    /** They stand on the foredeck, looking at the wall. */
    const board = () => {
        g.world.deck = {
          x0: home.x - 6,
          x1: home.x + 6,
          z0: bow - 30,
          z1: bow + 10,
          y: DECK,
        };
        me.teleport(home.x - 0.8, bow, 0);
        you.teleport(home.x + 0.8, bow + 0.3, 0);
      },
      ashore = () => {
        me.teleport(x, z - 60, 0);
        you.teleport(x + 2, z - 60, 0);
      };
    /** Where the bow touches the wall it burns. */
    const burn = (dt: number) => {
      if (!dt || (spray -= dt) > 0) return;
      spray = 0.05;
      if (Math.random() < 0.08)
        g.borders.wall.strike({x: home.x, y: 6, z: END});
      for (let i = 0; i < 6; i++)
        g.fx.emit(
          new THREE.Vector3(
            home.x + (Math.random() - 0.5) * 5,
            5 + Math.random() * 3,
            END - 2,
          ),
          new THREE.Vector3(
            (Math.random() - 0.5) * 16,
            3 + Math.random() * 9,
            -4 - Math.random() * 12,
          ),
          {
            life: 0.7,
            s0: 0.35,
            s1: 0.06,
            color: i % 2 ? 0xb45cff : 0x6fe8ff,
            power: 3,
          },
        );
    };
    const facing = (
      say: NonNullable<Shot['say']>,
      id: HeroId,
      sec: number,
      side: number,
      hot = false,
    ): Shot => ({
      s: sec,
      say,
      begin: () => {
        sail(home.x, END - 31, 0, 0, 0);
        board();
      },
      run: (t, dt) => {
        if (hot) burn(dt);
        g.fx.shake = hot ? 0.4 : 0.05;
        portrait(s, hero(s, id), 2.2, side, 1.6, 38)(t);
      },
    });
    return {
      shots: [
        s.leave(1.4),
        {
          s: 5.4,
          begin: () => {
            g.aliens.clear();
            g.squad.clear();
            g.combat.clear();
            sky.hour = 6.5;
            sky.fill = 1.1;
            g.score('farewell');
            for (const o of [...g.vehicles.list])
              if (Math.hypot(o.s.x - x, o.s.z - z) < 40) g.vehicles.remove(o);
            me.teleport(x - 0.8, z, 0);
            you.teleport(x + 0.8, z + 0.3, 0);
            dora = s.extra('ped_suit_f', x - 0.7, z + 2.5, Math.PI, 'dora');
            boss = s.extra(SERGEANT, x + 1.3, z + 2.7, Math.PI - 0.2, 'sgt');
            boat.add(van);
            van.position.set(0, 4.95, 7);
            van.rotation.y = 0;
            for (let i = 0; i < 4; i++)
              s.extra(
                SOLDIERS[i % 3]!,
                x - 5 - (i % 2) * 1.5,
                z - 2 + i * 1.8,
                1.2,
              );
          },
          run: t => {
            glide(
              s,
              [x - 95, 24, z + 20],
              [x - 34, 8, z + 4],
              [PIER.x + 6, 6, PIER.from + 40],
              [PIER.x, 5, PIER.from + 24],
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        talk('fw_1', () => dora.npc, 4.6, 0.5),
        talk('fw_2', () => me, 2.6, -0.5),
        talk('fw_3', () => dora.npc, 3.2, 0.5),
        talk('fw_4', () => boss.npc, 3.4, -0.55),
        talk('fw_5', () => you, 3, 0.5),
        {
          s: 5,
          begin: () => {
            dora.clip = boss.clip = 'Idle';
            me.teleport(PIER.x - 1, PIER.from - 9, 0);
            you.teleport(PIER.x + 0.6, PIER.from - 9.6, 0);
            s.walk(me, 1.3);
            s.walk(you, 1.3);
          },
          run: t =>
            glide(
              s,
              [PIER.x - 2, y + 2, PIER.from - 17],
              [PIER.x - 1.4, y + 2.6, PIER.from - 15.5],
              [PIER.x + 3, 6, PIER.from + 40],
              undefined,
              44,
            )(t),
        },
        {
          s: 7,
          begin: () => {
            me.teleport(x, z - 60, 0);
            you.teleport(x + 2, z - 60, 0);
            g.audio.play('horn', {vol: 0.6, rate: 0.32});
          },
          run: (t, dt) => {
            const k = t * t;
            sail(home.x + k * 60, home.z + 20 + k * 260, k * 0.25, t * 7, dt);
            s.look(
              v.set(PIER.x - 42 + t * 14, 11 + t * 7, PIER.to - 8),
              w.set(boat.position.x, 6, boat.position.z + 8),
              46,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', smoothstep(0.84, 1, t));
          },
        },
        {
          s: 6.4,
          say: 'fw_6',
          begin: () => {
            sky.hour = 7.6;
            s.haze(0.45);
            g.score('dread');
            g.audio.play('mothership', {vol: 0.35, rate: 0.8});
          },
          run: (t, dt) => {
            sail(home.x, END - 150 + t * 105, 0, t * 6, dt);
            s.look(
              v.set(home.x - 44 + t * 8, 7 + t * 3, END - 235 + t * 75),
              w.set(home.x + 10, 34 + t * 16, END),
              58,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 3.4,
          begin: () => {
            sail(home.x, END - 31, 0, 0, 0);
            board();
            hit = false;
          },
          run: (t, dt) => {
            sail(home.x, END - 31, 0, t * 4, 0);
            if (t > 0.4 && !hit) {
              hit = true;
              g.audio.play('arc', {vol: 1, rate: 0.5});
              g.audio.play('explosion', {vol: 0.7, rate: 1.2});
            }
            if (hit) burn(dt);
            g.fx.shake = t > 0.4 ? 1.2 * (1 - t) + 0.25 : 0;
            const k = g.fx.shake * 0.05;
            s.look(
              v.set(
                home.x + 3 - t * 0.4 + Math.random() * k,
                DECK + 2 + Math.random() * k,
                bow - 3.6 + t * 0.4,
              ),
              w.set(home.x - 1.5, DECK + 2.4, bow + 9),
              56,
            );
          },
        },
        facing('fw_7', HeroId.Danae, 2.6, -0.45, true),
        facing('fw_8', HeroId.Nikos, 4.6, 0.5),
        facing('fw_9', HeroId.Danae, 4.6, -0.5),
        {
          s: 6.4,
          card: ['No way out', 'Nothing gets through the wall of plasma.'],
          begin: () => {
            g.world.deck = null;
            ashore();
            g.audio.play('horn', {vol: 0.45, rate: 0.3});
          },
          run: (t, dt) => {
            const a = ease(t) * 2.5,
              r = 60;
            sail(
              home.x + r * (1 - Math.cos(a)),
              END - 48 - r * 0.6 + Math.sin(a) * r - t * 60,
              a,
              t * 6,
              dt,
            );
            s.look(
              v.set(home.x - 90 + t * 20, 46 + t * 12, END - 210 - t * 30),
              w.set(boat.position.x, 14, boat.position.z + 30),
              54,
            );
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
        {
          s: 5.6,
          begin: () => {
            g.world.deck = {
              x0: PIER.x - 4.5,
              x1: PIER.x + 4.5,
              z0: PIER.from + 8,
              z1: PIER.to,
              y: PIER.y,
            };
            sky.hour = 9;
            s.haze(1);
            g.score('farewell');
            dora.npc.pos.set(PIER.x - 2.4, PIER.y, PIER.from + 26);
            dora.npc.yaw = 0.35;
            dora.clip = 'Idle';
          },
          run: (t, dt) => {
            const k = (1 - t) ** 2;
            sail(home.x + k * 14, home.z + k * 95, k * -0.12, t * 5, dt);
            s.look(
              v.set(
                PIER.x - 6.5 + t * 1.5,
                PIER.y + 3.1,
                PIER.from + 15 + t * 3,
              ),
              w.set(PIER.x + 6, 5.6, home.z + k * 40),
              52,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', 1 - smoothstep(0, 0.22, t));
          },
        },
        {
          s: 3.2,
          say: 'fw_10',
          begin: () => {
            sail(home.x, home.z, 0, 0, 0);
            me.teleport(PIER.x - 0.9, PIER.from + 28.6, Math.PI + 0.35);
            you.teleport(PIER.x + 0.3, PIER.from + 29.2, Math.PI + 0.45);
            dora.clip = 'Talk';
          },
          run: t => portrait(s, dora.npc, 2.15, 0.5, 1.6, 36)(t),
        },
        {
          s: 3,
          say: 'fw_11',
          begin: () => {
            dora.clip = 'Idle';
          },
          run: t => portrait(s, hero(s, HeroId.Nikos), 2.15, -0.5, 1.6, 36)(t),
        },
        {
          s: 1.4,
          run: t => {
            portrait(s, dora.npc, 2.4, 0.4, 1.6, 36)(0.4 + t * 0.4);
            g.renderer.set('fade', smoothstep(0, 0.95, t));
          },
        },
      ],
      end: () => {
        g.world.deck = null;
        van.removeFromParent();
        boat.position.copy(home);
        boat.rotation.y = 0;
        g.placeCouple(PIER.x, PIER.from - 40, 0);
      },
    };
  },

  /** The city from the south-west, the ship over the Acropolis, and one orange van. */
  athens(s) {
    const g = s.game,
      [x, z] = ARRIVE,
      start = {x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw};
    return {
      shots: [
        {
          s: 9,
          say: 'at_1',
          begin: () => {
            s.haze(0.55);
            g.world.prewarm(v.set(-1500, 0, 1900));
          },
          run: t => {
            glide(
              s,
              [-2300, 620, 2500],
              [-1500, 330, 1650],
              [X, 330, Z],
              [X, 260, Z],
              50,
            )(t);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 7,
          say: 'at_2',
          begin: () => {
            s.haze(0.7);
            g.audio.play('mothership', {vol: 0.6});
          },
          run: t => {
            const a = 2.35 + ease(t) * 0.7;
            s.look(
              v.set(X + Math.cos(a) * 430, 215 + t * 25, Z + Math.sin(a) * 400),
              w.set(X - 60, 200, Z),
              56,
            );
            g.world.prewarmAt(v);
          },
        },
        {
          s: 7.4,
          say: 'at_3',
          card: ['Athens', 'Under the ship'],
          begin: () => {
            s.haze(1);
            const o = g.vehicles.byTag('van'),
              y = g.world.height(x, z);
            g.placeCouple(x, z, 0.4);
            if (o) {
              const r = g.world.roads.nearestPoint(x, z);
              Object.assign(o.s, {
                x: r.x,
                z: r.z,
                yaw: r.yaw,
                y: g.world.height(r.x, r.z),
                vx: 0,
                vz: 0,
              });
              o.sync(0);
            }
            g.world.prewarm(v.set(x, y, z));
          },
          run: t => {
            const p = g.player.pos,
              a = g.player.yaw + 0.5 - t * 0.25;
            s.look(
              v.set(
                p.x + Math.sin(a) * (7.5 - t * 1.5),
                p.y + 1.9,
                p.z + Math.cos(a) * (7.5 - t * 1.5),
              ),
              w.set(p.x + 0.8, p.y + 1.35, p.z),
              46,
            );
            g.renderer.set('fade', smoothstep(0.92, 1, t));
          },
        },
      ],
      end: () => g.placeCouple(start.x, start.z, start.yaw),
    };
  },

  /** The spires are down. From Lycabettus the couple watch the city light up, street by street. */
  lights(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = 936,
      z = -628,
      y = g.world.height(x, z),
      yaw = Math.atan2(X - x, Z - z),
      S = Math.sin(yaw),
      C = Math.cos(yaw),
      power = (k: number) => {
        g.world.city.power.value = 0.05 + 0.95 * k;
        g.world.terrain.power.value = 0.04 + 0.96 * k;
      };
    return {
      shots: [
        s.leave(1.4),
        {
          s: 5,
          begin: () => {
            g.aliens.clear();
            g.squad.clear();
            g.combat.clear();
            g.world.sky.hour = 20.7;
            g.world.sky.fill = 1.2;
            g.score('athens');
            me.teleport(x + C * 0.7, z - S * 0.7, yaw);
            you.teleport(x - C * 0.7, z + S * 0.7, yaw);
            g.world.prewarm(me.pos);
            s.haze(0.6);
            power(0);
          },
          run: t => {
            s.look(
              v.set(
                x - S * (5 - t) + C * 1.4,
                y + 2.3,
                z - C * (5 - t) - S * 1.4,
              ),
              w.set(x + S * 200, y - 22, z + C * 200),
              50,
            );
            g.renderer.set('fade', 1 - smoothstep(0, 0.25, t));
          },
        },
        {
          s: 8,
          begin: () => {
            g.audio.play('beam', {vol: 0.35});
          },
          run: t => {
            power(
              ease(Math.min(1, t * 1.25)) *
                (t < 0.5 && Math.sin(t * 90) > 0.6 ? 0.6 : 1),
            );
            g.world.scatter.lamps(t > 0.3);
            s.look(
              v.set(
                x + S * (60 + t * 160),
                y + 40 + t * 40,
                z + C * (60 + t * 160),
              ),
              w.set(X, 150, Z),
              54,
            );
            g.world.prewarmAt(v);
          },
        },
        {s: 4.4, say: 'at_4', run: portrait(s, me, 2.5, 0.8, 1.55, 40)},
        {
          s: 1.4,
          run: t => {
            portrait(s, me, 2.2, 0.9, 1.55, 40)(1);
            g.renderer.set('fade', t);
          },
        },
      ],
      end: () => {
        g.world.blackout(false);
        const r = g.world.roads.nearestPoint(1053, -783);
        g.placeCouple(r.x, r.z, r.yaw + Math.PI);
        g.callVehicle('van');
      },
    };
  },

  /** The ship is gone, and Athens has its sky back. */
  freed(s) {
    const g = s.game,
      me = g.player,
      you = g.partner,
      x = -760,
      z = 477,
      crowd: [number, number][] = [
        [-2.6, -2],
        [-4, 0.5],
        [2.8, -1.6],
        [4.2, 0.4],
        [-1.4, -3.6],
        [1.6, -3.4],
        [-5.4, -1.4],
        [5.6, -1.2],
      ],
      people = [
        'ped_hoodie_f',
        'ped_worker_m',
        'ped_tee_f',
        'ped_denim_m',
        'ped_green_f',
        'ped_tweed_m',
        'ped_suit_f',
        'ped_jacket_m',
      ];
    let irini: ReturnType<Scenes['extra']>;
    return {
      shots: [
        {
          s: 9.5,
          say: 'ae_1',
          begin: () => {
            s.haze(0.4);
            g.war.set(false);
            g.world.blackout(false);
            s.beam.visible = false;
            if (s.root) s.root.visible = false;
            s.ship.visible = false;
          },
          run: t => {
            g.world.sky.invasion = 1 - ease(t);
            s.look(
              v.set(-1250, 330 + t * 40, 1500),
              w.set(X, 260 + t * 90, Z),
              60,
            );
            g.world.prewarmAt(v);
            g.renderer.set('fade', 1 - smoothstep(0, 0.2, t));
          },
        },
        {
          s: 5.4,
          say: 'ae_2',
          begin: () => {
            s.haze(0.8);
            s.ship.visible = false;
            g.world.sky.hour = 9.4;
            g.world.sky.fill = 1;
            me.teleport(x - 0.7, z, -1.4);
            you.teleport(x + 0.1, z + 1.3, -1.4);
            irini = s.extra('ped_hoodie_f', x - 2.5, z + 0.9, 1.6, 'irini');
            irini.clip = 'Talk';
            for (const [i, [a, b]] of crowd.entries())
              s.extra(
                people[i]!,
                x + 3 + Math.abs(a) * 0.7,
                z + b * 1.5 + a * 0.5,
                -1.4,
              );
            g.world.prewarm(me.pos);
          },
          run: t => portrait(s, irini.npc, 2.2, -0.5, 1.6, 36)(t),
        },
        {
          s: 3.2,
          say: 'ae_3',
          begin: () => {
            irini.clip = 'Idle';
          },
          run: t => portrait(s, you, 2.4, 0.5, 0.95, 36)(t),
        },
        {
          s: 7.5,
          card: ['Athens is free', 'Thessaloniki is next.'],
          run: t => {
            const y = g.world.height(x, z);
            glide(
              s,
              [x - 9, y + 2.5, z + 3],
              [x - 60, y + 34, z + 46],
              [x, y + 2, z],
              [X, 158, Z],
              50,
            )(t);
            g.renderer.set('fade', smoothstep(0.86, 1, t));
          },
        },
      ],
      end: () => {
        g.flags.add('shipdown');
        s.beam.visible = false;
        if (s.root) s.root.visible = false;
        s.ship.visible = false;
        s.ship.rotation.z = 0;
        s.ship.position.set(SHIP.x, SHIP.y, SHIP.z);
        g.placeCouple(x - 40, z + 3, -1.4);
        g.callVehicle('van');
      },
    };
  },
};
