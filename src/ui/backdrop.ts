import {ATHENS, CITY, MAP, byCity} from '../config.ts';
import {Region} from '../core/region.ts';
import type {Game} from '../game.ts';
import {SLOPE} from '../world/antarctica/layout.ts';
import {DUNES} from '../world/cairo/layout.ts';
import {HILLSIDE} from '../world/capetown/layout.ts';
import {TERRACE} from '../world/dubai/layout.ts';
import {QUAYSIDE} from '../world/istanbul/layout.ts';
import {HALFWAY} from '../world/london/layout.ts';
import {RED_SQUARE} from '../world/moscow/layout.ts';
import {QUAY} from '../world/mumbai/layout.ts';
import {HILLTOP} from '../world/nairobi/layout.ts';
import {PIER} from '../world/newyork/layout.ts';
import {CHAILLOT} from '../world/paris/layout.ts';
import {SAND} from '../world/rio/layout.ts';
import {BLUFF} from '../world/sanfrancisco/layout.ts';
import {PLATEIA} from '../world/serres/layout.ts';
import {RAILING} from '../world/shanghai/layout.ts';
import {POINT} from '../world/sydney/layout.ts';
import {GARDEN} from '../world/tbilisi/layout.ts';
import {VIEWS} from '../world/theirs/layout.ts';
import {PROMENADE} from '../world/thessaloniki/layout.ts';
import {CROSSING} from '../world/tokyo/layout.ts';
import {CLOCK_SQUARE} from '../world/xanthi/layout.ts';

/** Where the couple stand behind the menu, and which way they look: in every city at the view it is known for. The hour is `menuHour` in config/regions.json. */
const LOOKOUT = byCity({
  athens: {x: -925, z: 868, yaw: 2.37},
  thessaloniki: PROMENADE,
  serres: PLATEIA,
  xanthi: CLOCK_SQUARE,
  istanbul: QUAYSIDE,
  moscow: RED_SQUARE,
  tbilisi: GARDEN,
  dubai: TERRACE,
  mumbai: QUAY,
  shanghai: RAILING,
  tokyo: CROSSING,
  sydney: POINT,
  antarctica: SLOPE,
  rio: SAND,
  sanfrancisco: BLUFF,
  newyork: PIER,
  london: HALFWAY,
  paris: CHAILLOT,
  capetown: HILLSIDE,
  nairobi: HILLTOP,
  cairo: DUNES,
  harbour: VIEWS.harbour,
  factory: VIEWS.factory,
  capital: VIEWS.capital,
});
/** Golden Beach, on the island. */
const BEACH = {x: -3166, z: 1660};

/** The scene behind the menu, and the camera that drifts about in it. */
export class Backdrop {
  private readonly game: Game;
  private time = 0;
  constructor(game: Game) {
    this.game = game;
  }

  /** Puts everybody in their places. */
  stage(): void {
    const g = this.game,
      sky = g.world.sky;
    g.arsenal.unarmed = true;
    sky.running = false;
    if (CITY) this.stageCity();
    else this.stageIsland();
  }
  update(dt: number): void {
    const g = this.game,
      camera = g.camera;
    this.time += dt;
    const sway = Math.sin(this.time * 0.09) * 0.32,
      bob = Math.sin(this.time * 0.13);
    if (CITY) {
      const {x, z, yaw} = LOOKOUT,
        S = Math.sin(yaw),
        C = Math.cos(yaw),
        y = g.world.height(x, z);
      camera.position.set(
        x - S * 4.6 - C * (2.2 + sway),
        y + 1.95 + bob * 0.2,
        z - C * 4.6 + S * (2.2 + sway),
      );
      camera.lookAt(x + S * 60 + C * 10, y + 9, z + C * 60 - S * 10);
      camera.fov = 40;
    } else {
      const y = g.world.height(BEACH.x, BEACH.z);
      camera.position.set(
        -3158.6 + Math.sin(sway) * 2,
        y + 1.75 + bob * 0.25,
        1657.2 + sway * 4,
      );
      camera.lookAt(-3171, y + 1.35, 1658.9 + sway * 1.5);
      camera.fov = 52;
    }
    camera.updateProjectionMatrix();
    for (const h of [g.player, g.partner]) h.rig.update(dt);
    g.fx.update(dt, 800);
    g.world.update(dt, camera.position, g.player.pos);
    g.renderer.set('hurt', 0);
    g.renderer.set('over', 0);
  }

  /** Moonlight at Golden Beach, and something enormous on the horizon. */
  private stageIsland(): void {
    const g = this.game,
      sky = g.world.sky;
    sky.hour = 4.35;
    sky.invasion = sky.invasionTarget = 0.3;
    sky.fill = 0.5;
    g.placeCouple(BEACH.x, BEACH.z, -1.45);
    g.partner.teleport(-3166.2, 1661.05, -1.75);
    g.player.rig.play('Idle', 0);
    g.partner.rig.play('Look', 0);
    g.partner.rig.gaze = -0.5;
    const van = g.callVehicle('van');
    Object.assign(van.s, {
      x: -3169,
      z: 1653.6,
      yaw: -2.2,
      y: g.world.height(-3169, 1653.6),
      pitch: 0,
      roll: 0,
    });
    van.sync(0);
    g.vehicles.headlights(van, 9);
    const ship = g.scenes.ship;
    ship.visible = true;
    ship.position.set(-9300, 1150, -900);
  }
  private stageCity(): void {
    const g = this.game,
      sky = g.world.sky,
      {x, z, yaw} = LOOKOUT;
    sky.hour = Region.of(MAP).spec.menuHour!;
    sky.invasion = sky.invasionTarget = ATHENS ? 0.6 : 0.45;
    sky.fill = 0.6;
    g.placeCouple(x, z, yaw);
    g.partner.teleport(x + 0.95, z + 0.75, yaw - 0.35);
    g.player.rig.play('Idle', 0);
    g.partner.rig.play('Look', 0);
    g.scenes.setOccupied(true);
    g.scenes.settle();
    g.world.prewarm(g.player.pos);
  }
}
