import {Supply, WeaponId} from '../core/enums.ts';
import {perks} from '../story/gifts.ts';
import * as THREE from 'three';
import type {Game} from '../game.ts';

export type PickupKind = Supply | WeaponId;
interface Pickup {
  kind: PickupKind;
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
  life: number;
}

/** A ring of light under each, so that a dark gun or box is seen at night too. */
const HALO = new THREE.RingGeometry(0.4, 0.46, 36).rotateX(-Math.PI / 2),
  SHINE: Partial<Record<PickupKind, number>> = {
    medkit: 0x4dff88,
    ammo: 0xffc83d,
    armor: 0x4fc3ff,
    grenade: 0xff7a2f,
  },
  halos: Partial<Record<PickupKind, THREE.Material>> = {};
/** Floating pickups: placed by missions, dropped by aliens. */
export class Pickups {
  private list: Pickup[] = [];
  private game: Game;
  constructor(game: Game) {
    this.game = game;
    game.events.on('alienKilled', e => {
      const r = Math.random() / game.difficulty.drops,
        hurt = game.player.health < 50;
      if (r < (hurt ? 0.3 : 0.12))
        this.drop(Supply.Medkit, e.pos.x, e.pos.z, 45);
      else if (r < 0.48) this.drop(Supply.Ammo, e.pos.x, e.pos.z, 45);
      else if (r < 0.56) this.drop(Supply.Grenade, e.pos.x, e.pos.z, 45);
      else if (r < 0.61) this.drop(Supply.Armor, e.pos.x, e.pos.z, 45);
    });
  }
  drop(kind: PickupKind, x: number, z: number, life = Infinity) {
    const g = this.game,
      w = kind in g.combat.specs ? g.combat.specs[kind as WeaponId] : null,
      inner = g.assets.model(w ? w.model : kind),
      mesh = new THREE.Group();
    inner.scale.multiplyScalar(
      w ? w.scale * 1.5 : kind === Supply.Grenade ? 2.4 : 1.1,
    );
    mesh.add(inner);
    const ring = new THREE.Mesh(
      HALO,
      (halos[kind] ??= new THREE.MeshBasicMaterial({
        color: new THREE.Color(SHINE[kind] ?? 0xf4efe4).multiplyScalar(1.5),
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
      })),
    );
    ring.position.y = -0.08;
    mesh.add(ring);
    const pos = new THREE.Vector3(x, g.world.height(x, z) + 0.35, z);
    mesh.position.copy(pos);
    g.scene.add(mesh);
    this.list.push({kind, mesh, pos, life});
  }
  clear() {
    for (const p of this.list) p.mesh.removeFromParent();
    this.list = [];
  }
  update(dt: number) {
    const g = this.game,
      me = g.player;
    this.list = this.list.filter(p => {
      p.life -= dt;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = p.pos.y + Math.sin(g.time * 2.6 + p.pos.x) * 0.12;
      p.mesh.visible = p.life > 6 || Math.sin(p.life * 12) > 0;
      const d = Math.hypot(me.pos.x - p.pos.x, me.pos.z - p.pos.z);
      if (
        p.life > 0 &&
        (me.down || d > (me.vehicle ? 2.8 : 1.5) || !this.take(p.kind))
      )
        return true;
      if (p.life > 0) {
        g.audio.play('pickup');
        g.events.emit('pickup', {kind: p.kind});
      }
      p.mesh.removeFromParent();
      return false;
    });
  }
  private take(kind: PickupKind): boolean {
    const g = this.game,
      me = g.player,
      a = g.arsenal;
    if (kind === Supply.Medkit) {
      if (me.health >= me.maxHealth && g.partner.health >= g.partner.maxHealth)
        return false;
      me.health = Math.min(me.maxHealth, me.health + 45);
      if (!g.partner.down)
        g.partner.health = Math.min(g.partner.maxHealth, g.partner.health + 45);
      return true;
    }
    if (kind === Supply.Armor) {
      if (me.armor >= 100) return false;
      me.armor = Math.min(100, me.armor + 50);
      return true;
    }
    if (kind === Supply.Ammo) {
      if (a.unarmed) return false;
      a.refill(0.22);
      return true;
    }
    if (kind === Supply.Grenade) {
      if (a.grenades >= perks.pockets) return false;
      a.grenades = Math.min(perks.pockets, a.grenades + 2);
      return true;
    }
    a.give(kind);
    a.select(kind);
    return true;
  }
}
