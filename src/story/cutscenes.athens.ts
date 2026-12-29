import * as THREE from 'three';
import { SERGEANT, SOLDIERS } from '../core/assets.ts';
import { smoothstep } from '../core/math.ts';
import { PIER } from '../world/ferry.ts';
import { SHIP } from '../world/mothership.ts';
import { ARRIVE } from './missions.athens.ts';
import type { Cutscene, Scenes, Shot } from './scenes.ts';
import { ease, glide, portrait } from './shots.ts';

const v = new THREE.Vector3(), w = new THREE.Vector3(), X = SHIP.x, Z = SHIP.z;

/** The way to Athens, and what happens there. */
export const JOURNEY: Record<'ferry' | 'athens' | 'lights' | 'freed', (s: Scenes) => Cutscene> = {
  /** First light at the harbour of Chora. Everyone comes to see them off. */
  ferry(s) {
    const g = s.game, me = g.player, you = g.partner, x = PIER.x - 9, z = PIER.from - 14, y = g.world.height(x, z), boat = g.world.harbour!.boat, home = boat.position.clone(), van = g.assets.model('van'), sky = g.world.sky; let dora: ReturnType<Scenes['extra']>, boss: ReturnType<Scenes['extra']>;
    const talk = (say: Shot['say'], who: () => { pos: THREE.Vector3; yaw: number }, sec: number, side: number): Shot => ({ s: sec, say: say!, begin: () => { const p = who(); dora.clip = p === dora.npc ? 'Talk' : 'Idle'; boss.clip = p === boss.npc ? 'Talk' : 'Idle'; }, run: t => portrait(s, who(), 2.15, side, 1.6, 36)(t) });
    return { shots: [
      s.leave(1.4),
      { s: 5.4, begin: () => { g.aliens.clear(); g.squad.clear(); g.combat.clear(); sky.hour = 6.5; sky.fill = 1.1; g.score('farewell'); for (const o of [...g.vehicles.list]) if (Math.hypot(o.s.x - x, o.s.z - z) < 40) g.vehicles.remove(o); me.teleport(x - 0.8, z, 0); you.teleport(x + 0.8, z + 0.3, 0); dora = s.extra('ped_suit_f', x - 0.7, z + 2.5, Math.PI, 'dora'); boss = s.extra(SERGEANT, x + 1.3, z + 2.7, Math.PI - 0.2, 'sgt');
        boat.add(van); van.position.set(0, 4.95, 7); van.rotation.y = 0; for (let i = 0; i < 4; i++) s.extra(SOLDIERS[i % 3]!, x - 5 - (i % 2) * 1.5, z - 2 + i * 1.8, 1.2); }, run: t => { glide(s, [x - 95, 24, z + 20], [x - 34, 8, z + 4], [PIER.x + 6, 6, PIER.from + 40], [PIER.x, 5, PIER.from + 24])(t); g.renderer.set('fade', 1 - smoothstep(0, 0.2, t)); } },
      talk('fw_1', () => dora.npc, 4.6, 0.5), talk('fw_2', () => me, 2.6, -0.5), talk('fw_3', () => dora.npc, 3.2, 0.5), talk('fw_4', () => boss.npc, 3.4, -0.55), talk('fw_5', () => you, 3, 0.5),
      { s: 5, begin: () => { dora.clip = boss.clip = 'Idle'; me.teleport(PIER.x - 1, PIER.from - 9, 0); you.teleport(PIER.x + 0.6, PIER.from - 9.6, 0); s.walk(me, 1.3); s.walk(you, 1.3); }, run: t => glide(s, [PIER.x - 2, y + 2, PIER.from - 17], [PIER.x - 1.4, y + 2.6, PIER.from - 15.5], [PIER.x + 3, 6, PIER.from + 40], undefined, 44)(t) },
      { s: 9.5, card: ['Next stop: Athens', 'If somebody opens the wall.'], begin: () => { me.teleport(x, z - 60, 0); you.teleport(x + 2, z - 60, 0); g.audio.play('horn', { vol: 0.6, rate: 0.32 }); }, run: t => { const k = t * t; boat.position.set(home.x + k * 60, 0.2 + Math.sin(t * 7) * 0.12, home.z + 20 + k * 260); boat.rotation.y = k * 0.25; s.look(v.set(PIER.x - 42 + t * 14, 11 + t * 7, PIER.to - 8), w.set(boat.position.x, 6, boat.position.z + 8), 46); g.world.prewarmAt(v); g.renderer.set('fade', smoothstep(0.86, 1, t)); } },
    ], end: () => { van.removeFromParent(); boat.position.copy(home); boat.rotation.y = 0; boat.visible = false; g.placeCouple(PIER.x, PIER.from - 40, 0); } };
  },

  /** The city from the south-west, the ship over the Acropolis, and one orange van. */
  athens(s) {
    const g = s.game, [x, z] = ARRIVE, start = { x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw };
    return { shots: [
      { s: 9, say: 'at_1', begin: () => { s.haze(0.55); g.world.prewarm(v.set(-1500, 0, 1900)); }, run: t => { glide(s, [-2300, 620, 2500], [-1500, 330, 1650], [X, 330, Z], [X, 260, Z], 50)(t); g.renderer.set('fade', 1 - smoothstep(0, 0.2, t)); } },
      { s: 7, say: 'at_2', begin: () => { s.haze(0.7); g.audio.play('mothership', { vol: 0.6 }); }, run: t => { const a = 2.35 + ease(t) * 0.7; s.look(v.set(X + Math.cos(a) * 430, 215 + t * 25, Z + Math.sin(a) * 400), w.set(X - 60, 200, Z), 56); g.world.prewarmAt(v); } },
      { s: 7.4, say: 'at_3', card: ['Athens', 'Episode 2'], begin: () => { s.haze(1); const o = g.vehicles.byTag('van'), y = g.world.height(x, z); g.placeCouple(x, z, 0.4); if (o) { const r = g.world.roads.nearestPoint(x, z); Object.assign(o.s, { x: r.x, z: r.z, yaw: r.yaw, y: g.world.height(r.x, r.z), vx: 0, vz: 0 }); o.sync(0); } g.world.prewarm(v.set(x, y, z)); }, run: t => { const p = g.player.pos, a = g.player.yaw + 0.5 - t * 0.25; s.look(v.set(p.x + Math.sin(a) * (7.5 - t * 1.5), p.y + 1.9, p.z + Math.cos(a) * (7.5 - t * 1.5)), w.set(p.x + 0.8, p.y + 1.35, p.z), 46); g.renderer.set('fade', smoothstep(0.92, 1, t)); } },
    ], end: () => g.placeCouple(start.x, start.z, start.yaw) };
  },

  /** The spires are down. From Lycabettus the couple watch the city light up, street by street. */
  lights(s) {
    const g = s.game, me = g.player, you = g.partner, x = 936, z = -628, y = g.world.height(x, z), yaw = Math.atan2(X - x, Z - z), S = Math.sin(yaw), C = Math.cos(yaw), power = (k: number) => { g.world.city.power.value = 0.05 + 0.95 * k; g.world.terrain.power.value = 0.04 + 0.96 * k; };
    return { shots: [
      s.leave(1.4),
      { s: 5, begin: () => { g.aliens.clear(); g.squad.clear(); g.combat.clear(); g.world.sky.hour = 20.7; g.world.sky.fill = 1.2; g.score('athens'); me.teleport(x + C * 0.7, z - S * 0.7, yaw); you.teleport(x - C * 0.7, z + S * 0.7, yaw); g.world.prewarm(me.pos); s.haze(0.6); power(0); }, run: t => { s.look(v.set(x - S * (5 - t) + C * 1.4, y + 2.3, z - C * (5 - t) - S * 1.4), w.set(x + S * 200, y - 22, z + C * 200), 50); g.renderer.set('fade', 1 - smoothstep(0, 0.25, t)); } },
      { s: 8, begin: () => { g.audio.play('beam', { vol: 0.35 }); }, run: t => { power(ease(Math.min(1, t * 1.25)) * (t < 0.5 && Math.sin(t * 90) > 0.6 ? 0.6 : 1)); g.world.scatter.lamps(t > 0.3); s.look(v.set(x + S * (60 + t * 160), y + 40 + t * 40, z + C * (60 + t * 160)), w.set(X, 150, Z), 54); g.world.prewarmAt(v); } },
      { s: 4.4, say: 'at_4', run: portrait(s, me, 2.5, 0.8, 1.55, 40) },
      { s: 1.4, run: t => { portrait(s, me, 2.2, 0.9, 1.55, 40)(1); g.renderer.set('fade', t); } },
    ], end: () => { g.world.blackout(false); const r = g.world.roads.nearestPoint(1053, -783); g.placeCouple(r.x, r.z, r.yaw + Math.PI); g.callVehicle('van'); } };
  },

  /** The ship is gone, and Athens has its sky back. */
  freed(s) {
    const g = s.game, me = g.player, you = g.partner, x = -760, z = 477, crowd: [number, number][] = [[-2.6, -2], [-4, 0.5], [2.8, -1.6], [4.2, 0.4], [-1.4, -3.6], [1.6, -3.4], [-5.4, -1.4], [5.6, -1.2]], people = ['ped_hoodie_f', 'ped_worker_m', 'ped_tee_f', 'ped_denim_m', 'ped_green_f', 'ped_tweed_m', 'ped_suit_f', 'ped_jacket_m']; let irini: ReturnType<Scenes['extra']>;
    return { shots: [
      { s: 9.5, say: 'ae_1', begin: () => { s.haze(0.4); g.war.set(false); g.world.blackout(false); s.beam.visible = false; if (s.root) s.root.visible = false; s.ship.visible = false; }, run: t => { g.world.sky.invasion = 1 - ease(t); s.look(v.set(-1250, 330 + t * 40, 1500), w.set(X, 260 + t * 90, Z), 60); g.world.prewarmAt(v); g.renderer.set('fade', 1 - smoothstep(0, 0.2, t)); } },
      { s: 5.4, say: 'ae_2', begin: () => { s.haze(0.8); s.ship.visible = false; g.world.sky.hour = 9.4; g.world.sky.fill = 1; me.teleport(x - 0.7, z, -1.4); you.teleport(x + 0.1, z + 1.3, -1.4); irini = s.extra('ped_hoodie_f', x - 2.5, z + 0.9, 1.6, 'irini'); irini.clip = 'Talk'; for (const [i, [a, b]] of crowd.entries()) s.extra(people[i]!, x + 3 + Math.abs(a) * 0.7, z + b * 1.5 + a * 0.5, -1.4); g.world.prewarm(me.pos); }, run: t => portrait(s, irini.npc, 2.2, -0.5, 1.6, 36)(t) },
      { s: 3.2, say: 'ae_3', begin: () => { irini.clip = 'Idle'; }, run: t => portrait(s, you, 2.4, 0.5, 0.95, 36)(t) },
      { s: 7.5, card: ['End of Episode 2', 'Athens is free. Thessaloniki is next.'], run: t => { const y = g.world.height(x, z); glide(s, [x - 9, y + 2.5, z + 3], [x - 60, y + 34, z + 46], [x, y + 2, z], [X, 158, Z], 50)(t); g.renderer.set('fade', smoothstep(0.86, 1, t)); } },
    ], end: () => { g.flags.add('shipdown'); s.beam.visible = false; if (s.root) s.root.visible = false; s.ship.visible = false; s.ship.rotation.z = 0; s.ship.position.set(SHIP.x, SHIP.y, SHIP.z); g.placeCouple(x - 40, z + 3, -1.4); g.callVehicle('van'); } };
  },
};
