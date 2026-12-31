import * as THREE from 'three';
import {SPEC, THEIRS, CITY} from '../config.ts';
import {SERGEANT, SOLDIERS} from '../core/assets.ts';
import {clamp, lerp, smoothstep} from '../core/math.ts';
import {STRIP, onStrip} from '../world/strip.ts';
import lines from './lines.json';
import type {LineId} from './missions.ts';
import type {Cutscene, Scenes, Shot} from './scenes.ts';
import {ease, portrait} from './shots.ts';

const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  J = STRIP.jet,
  PARK = J + 24,
  LANE = -21,
  OUT = STRIP.yaw,
  IN = STRIP.yaw + Math.PI;

/** What the scenes on the runway share: where things stand, the jet that flies, and the take-off. */
function runway(s: Scenes, jet: THREE.Object3D) {
  const g = s.game,
    me = g.player,
    you = g.partner,
    gear = jet.getObjectByName('Gear');
  let next = 0;
  const fire = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 7, 14, 1, true)
      .rotateX(-Math.PI / 2)
      .translate(0, THEIRS ? 1.9 : 1.97, THEIRS ? -7.8 : -11),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.25, 1.1, 4.2),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  jet.add(fire);
  const y = (a: number, b: number) => {
      const [x, z] = onStrip(a, b);
      return g.world.height(x, z);
    },
    at = (
      o: THREE.Vector3,
      a: number,
      b: number,
      up: number,
      floor = y(a, b),
    ) => {
      const [x, z] = onStrip(a, b);
      return o.set(x, floor + up, z);
    };
  const stand = (
      h: {teleport(x: number, z: number, yaw: number): void},
      a: number,
      b: number,
      yaw: number,
    ) => h.teleport(...onStrip(a, b), yaw),
    show = (on: boolean) => {
      for (const h of [me, you]) h.rig.root.visible = on;
    };
  const fly = (a: number, up: number, pitch: number, power: number) => {
    at(jet.position, a, 0, up, y(clamp(a, -STRIP.half, STRIP.half), 0));
    jet.rotation.set(-pitch, OUT, 0, 'YXZ');
    fire.visible = power > 0;
    const pilot = jet.getObjectByName('Pilot');
    if (pilot) pilot.visible = power > 0 || up > 1;
    fire.scale.set(
      0.6 + power * 0.4,
      0.6 + power * 0.4,
      power * (0.9 + Math.random() * 0.2),
    );
  };
  const takeOff = (
    begin: () => void,
    say: {go?: LineId; climb?: LineId},
  ): Shot[] => [
    {
      s: 3.4,
      ...(say.go ? {say: say.go} : {}),
      begin: () => {
        begin();
        stand(me, PARK - 4, LANE + 4, OUT);
        stand(you, PARK - 4, LANE + 5, OUT);
        g.audio.play('door');
        g.audio.play('missile', {vol: 0.9, rate: 0.5});
        next = 0;
      },
      run: (t, dt) => {
        fly(J + t ** 3 * 9, 0.02, 0, smoothstep(0.15, 0.8, t) * 0.9 + 0.05);
        at(v, J + 13 - t * 3, 7.5, 1.5);
        at(w, J - 1, 0, 1.7);
        s.look(v, w, 46);
        g.fx.shake = t * 0.25;
        if ((next -= dt) < 0 && dt && t > 0.4) {
          next = 0.09;
          g.fx.dust(
            at(new THREE.Vector3(), J - 13, (Math.random() - 0.5) * 4, 0.3),
          );
        }
      },
    },
    {
      s: 3.6,
      begin: () => {
        g.audio.play('missile', {vol: 0.8, rate: 0.65});
        g.audio.play('flyby', {vol: 1});
      },
      run: t => {
        const a = J + 9 + t * 60 + t * t * 160,
          up = Math.max(0, t - 0.62) ** 2 * 95;
        if (gear) gear.visible = up < 4;
        fly(a, 0.02 + up, smoothstep(0.5, 0.95, t) * 0.24, 1.1);
        at(v, J + 112, STRIP.width + 6, 1.5);
        at(w, a + 2, 0, 1.6 + up);
        s.look(v, w, 50);
        g.world.prewarmAt(v);
        g.fx.shake = 0.5 * Math.max(0, 1 - Math.abs(a - J - 112) / 60);
      },
    },
    {
      s: say.climb ? 5.4 : 4.4,
      ...(say.climb ? {say: say.climb, flow: true} : {}),
      begin: () => {
        if (gear) gear.visible = false;
        next = 0;
      },
      run: (t, dt) => {
        const a = J + 75 + t * 270,
          up = 5 + t * 24 + t * t * 105;
        fly(a, up, 0.24 + t * 0.2, 1.8);
        if (dt) {
          const p = at(new THREE.Vector3(), a - 9, 0, up + 0.4),
            still = new THREE.Vector3();
          g.fx.emit(p, still, {
            life: 0.12,
            s0: 7,
            s1: 4,
            color: 0x8fd0ff,
            power: 3,
          });
          if ((next -= dt) < 0) {
            next = 0.03;
            g.fx.emit(p, still, {
              life: 1.6,
              s0: 2.2,
              s1: 6,
              color: 0xb9c6e6,
              power: 0.5,
            });
          }
        }
        at(v, J - 8 - t * 1.5, -25, 2.2);
        at(w, a, 0, up);
        w.lerp(at(new THREE.Vector3(), PARK + 30, -14, 5), 0.3);
        s.look(v, w, 50);
        g.renderer.set('fade', smoothstep(0.84, 1, t));
      },
    },
  ];
  return {gear, at, y, stand, show, fly, takeOff};
}
export const AIRFIELD: Record<'departure' | 'refit', (s: Scenes) => Cutscene> =
  {
    /** The couple drive onto the airfield, leave the van, board the fighter and take off. Before a mission somebody has something to say; on a free flight nobody does. */
    departure(s) {
      const g = s.game,
        me = g.player,
        you = g.partner,
        id = g.missions.active ? g.missions.mission?.id : undefined,
        from = {x: me.pos.x, z: me.pos.z, yaw: me.yaw},
        jet = g.air.outfit(g.assets.model(THEIRS ? 'flyer' : 'jet'));
      const talk: LineId[] = !id
        ? []
        : id === 'm9'
          ? ['m9_sgt']
          : id === 'm14'
            ? ['m14_sgt', 'm14_lead']
            : [SPEC.departure as LineId];
      const {gear, at, y, stand, show, fly, takeOff} = runway(s, jet);
      const van = g.vehicles.byTag('van') ?? g.callVehicle('van');
      /** Puts the van `a` metres along the strip, rolling at `speed`. */
      const roll = (a: number, speed: number) => {
        const [x, z] = onStrip(a, LANE);
        Object.assign(van.s, {
          x,
          z,
          y: g.world.height(x, z),
          yaw: IN,
          vx: Math.sin(IN) * speed,
          vz: Math.cos(IN) * speed,
          steer: 0,
        });
        van.sync(1 / 60);
      };
      const speaker = (l: LineId): {pos: THREE.Vector3; yaw: number} => {
        const r = (lines[l] as [string, string])[0];
        return r === 'lead' ? me : r === 'partner' ? you : boss!.npc;
      };
      let boss: ReturnType<Scenes['extra']> | null = null;
      const said = talk.map((l, i): Shot => ({
        s: 3,
        say: l,
        begin: () => {
          if (boss) boss.clip = speaker(l) === boss.npc ? 'Talk' : 'Idle';
          if (CITY && !i) {
            s.walk(me, 1.15);
            s.walk(you, 1.15);
          }
        },
        run: t =>
          portrait(
            s,
            speaker(l),
            CITY ? 3 : 2.15,
            i % 2 ? -0.5 : 0.55,
            1.6,
            CITY ? 40 : 36,
          )(t),
      }));
      return {
        shots: [
          s.leave(1.2),
          {
            s: 4.2,
            begin: () => {
              g.aliens.clear();
              g.squad.clear();
              g.combat.clear();
              g.air.clear();
              s.haze(0.8);
              g.world.sky.fill = 0.9;
              const old = g.vehicles.byTag('jet'),
                [cx, cz] = onStrip(J + 40, 0);
              if (old) g.vehicles.remove(old);
              for (const o of [...g.vehicles.list])
                if (o !== van && Math.hypot(o.s.x - cx, o.s.z - cz) < 160)
                  g.vehicles.remove(o);
              stand(me, PARK + 40, LANE, IN);
              stand(you, PARK + 42, LANE, IN);
              g.world.prewarm(me.pos);
              van.health = van.spec.health;
              van.burn = 0;
              s.add(jet);
              fly(J, 0.02, 0, 0);
              if (gear) gear.visible = true;
              if (!CITY) {
                boss = s.extra(SERGEANT, ...onStrip(J + 13, -13), OUT, 'sgt');
                for (const [i, a] of [6, 9].entries())
                  s.extra(
                    SOLDIERS[i]!,
                    ...onStrip(J + a, -17 - i * 2),
                    OUT + 0.4,
                  ).npc.arm(g.combat.specs.rifle);
              } else if (!THEIRS)
                for (const [i, m] of [
                  'ped_worker_m',
                  'ped_hoodie_f',
                  'ped_denim_m',
                ].entries())
                  s.extra(
                    m,
                    ...onStrip(J + 2 + i * 3.4, -29 + (i % 2) * 1.8),
                    OUT + 0.5 + i * 0.3,
                  );
              me.enter(van, 'driver');
              you.enter(van, 'passenger');
              roll(PARK + 105, 21);
              g.audio.play('horn', {vol: 0.4});
            },
            run: t => {
              roll(PARK + 105 - t * 78, 21);
              at(
                v,
                lerp(J - 24, J - 17, ease(t)),
                lerp(9, 5, ease(t)),
                lerp(9, 4.4, ease(t)),
                y(J, 0),
              );
              at(w, lerp(J + 52, PARK + 14, ease(t)), LANE * 0.75, 1.4);
              s.look(v, w, 50);
              g.renderer.set('fade', 1 - smoothstep(0, 0.22, t));
            },
          },
          {
            s: 3,
            run: t => {
              const k = Math.min(1, t * 1.25),
                left = (1 - k) ** 2 * 27;
              roll(PARK + left, (1 - k) * 18);
              at(v, PARK - 8.5 + t * 0.8, LANE + 6.8, 1.35);
              at(w, PARK + left * 0.6, LANE, 1.2);
              s.look(v, w, 46);
            },
          },
          {
            s: talk.length ? 2.4 : 3,
            begin: () => {
              roll(PARK, 0);
              g.audio.play('door');
              show(true);
              stand(me, PARK - 2.2, LANE + 2.6, IN - 0.55);
              stand(you, PARK - 1.5, LANE + 3.8, IN - 0.55);
              s.walk(me, 1.5);
              s.walk(you, 1.5);
            },
            run: t => {
              at(v, J + 11.5 - t * 1.2, LANE + 10.5, 1.9);
              at(w, PARK - 2, LANE + 3.2, 1.25);
              s.look(v, w, 46);
            },
          },
          ...(CITY || !talk.length
            ? []
            : [
                {
                  s: 0.05,
                  begin: () => {
                    stand(me, J + 15.4, -13.6, IN);
                    stand(you, J + 15.5, -12.2, IN);
                  },
                  run: () => {},
                } satisfies Shot,
              ]),
          ...said,
          ...takeOff(
            () => {
              if (boss) boss.clip = 'Idle';
              show(false);
            },
            id === 'm9' ? {go: 'm9_go', climb: 'm9_dora'} : {},
          ),
        ],
        end: () => {
          jet.removeFromParent();
          show(true);
          roll(PARK, 0);
          van.sync(0);
          if (CITY) g.placeCouple(from.x, from.z, from.yaw);
          else g.placeCouple(...onStrip(J + 10, -20), OUT);
        },
      };
    },
    /** The first attack has failed. Two lasers go under the wings, and the couple take off again. */
    refit(s) {
      const g = s.game,
        me = g.player,
        you = g.partner,
        jet = g.air.outfit(g.assets.model('jet'), true),
        {gear, at, y, stand, show, fly, takeOff} = runway(s, jet);
      const crew: ReturnType<Scenes['extra']>[] = [];
      let boss: ReturnType<Scenes['extra']> | null = null,
        spark = 0;
      /** One of the soldiers is still welding. */
      const weld = (dt: number, side: number) => {
        if (!dt || (spark -= dt) > 0) return;
        spark = 0.05 + Math.random() * 0.12;
        const p = jet.localToWorld(new THREE.Vector3(side * 3.4, 0.86, -0.9));
        g.fx.flash(p, 0xbfe4ff, 6);
        for (let i = 0; i < 4; i++)
          g.fx.emit(
            p,
            new THREE.Vector3(
              (Math.random() - 0.5) * 3,
              Math.random() * 2.4,
              (Math.random() - 0.5) * 3,
            ),
            {life: 0.35, s0: 0.07, s1: 0.02, color: 0xffd9a0, power: 3},
          );
        g.audio.play('arc', {vol: 0.12, rate: 2, gap: 0.2});
      };
      const face = (
        say: LineId,
        who: () => {pos: THREE.Vector3; yaw: number},
        side: number,
      ): Shot => ({
        s: 3,
        say,
        begin: () => {
          if (boss) boss.clip = who() === boss.npc ? 'Talk' : 'Idle';
        },
        run: (t, dt) => {
          weld(dt, -1);
          portrait(s, who(), 2.15, side, 1.6, 36)(t);
        },
      });
      return {
        shots: [
          s.leave(1.2),
          {
            s: 3.6,
            begin: () => {
              g.aliens.clear();
              g.squad.clear();
              g.combat.clear();
              g.air.clear();
              s.haze(0.8);
              g.world.sky.fill = 0.9;
              const old = g.vehicles.byTag('jet'),
                [cx, cz] = onStrip(J + 10, 0);
              if (old) g.vehicles.remove(old);
              for (const o of [...g.vehicles.list])
                if (Math.hypot(o.s.x - cx, o.s.z - cz) < 60)
                  g.vehicles.remove(o);
              stand(me, J + 15.4, -13.6, IN);
              stand(you, J + 15.5, -12.2, IN);
              show(true);
              g.world.prewarm(me.pos);
              s.add(jet);
              fly(J, 0.02, 0, 0);
              if (gear) gear.visible = true;
              boss = s.extra(SERGEANT, ...onStrip(J + 13, -13), OUT, 'sgt');
              for (const [i, b] of [-5, 5].entries())
                crew.push(
                  s.extra(
                    SOLDIERS[i]!,
                    ...onStrip(J - 1, b),
                    OUT + (b < 0 ? Math.PI / 2 : -Math.PI / 2),
                  ),
                );
              for (const c of crew) c.clip = 'Look';
            },
            run: (t, dt) => {
              weld(dt, 1);
              at(v, J + 11 - t * 2.5, lerp(10, 6.5, ease(t)), 2.1 - t * 0.5);
              at(w, J, lerp(1.5, 3, ease(t)), 1.1);
              s.look(v, w, 46);
              g.renderer.set('fade', 1 - smoothstep(0, 0.22, t));
            },
          },
          face('lz_sgt', () => boss!.npc, -0.5),
          {
            s: 5,
            say: 'm9_prof',
            begin: () => {
              if (boss) boss.clip = 'Idle';
            },
            run: (t, dt) => {
              weld(dt, 1);
              at(v, J + 5.2 - t * 1.6, lerp(6.4, 4.6, ease(t)), 0.95);
              at(w, J + 0.6, 3.4, 0.72, y(J, 0));
              s.look(v, w, 40);
            },
          },
          face('m9_return', () => me, 0.55),
          ...takeOff(
            () => {
              show(false);
              // clear of the wings
              for (const [i, c] of crew.entries()) {
                const [x, z] = onStrip(J + 6 + i * 2, -18);
                c.npc.pos.set(x, g.world.height(x, z), z);
              }
            },
            {go: 'm9_again'},
          ),
        ],
        end: () => {
          jet.removeFromParent();
          show(true);
          g.placeCouple(...onStrip(J + 10, -20), OUT);
        },
      };
    },
  };
