import {WeaponId} from '../core/enums.ts';
import weapons from '../config/weapons.json' with {type: 'json'};
type P3 = readonly [number, number, number];
/** Where a weapon is held, in its own space (+Z barrel, +Y up): palm points for each hand, magazine, muzzle, and stock end as [y, z]. */
export interface GunHold {
  kind: 'long' | 'pistol';
  grip: P3;
  fore: P3;
  mag: P3;
  muzzle: P3;
  butt: readonly [number, number];
}
export interface WeaponSpec {
  id: WeaponId;
  name: string;
  model: string;
  scale: number;
  turn: number;
  hold: GunHold;
  damage: number;
  rate: number;
  mag: number;
  maxAmmo: number;
  spread: number;
  pellets: number;
  range: number;
  auto: boolean;
  reload: number;
  recoil: number;
  sound: string;
  color: number;
}
type WeaponFile = Record<
  WeaponId,
  Omit<WeaponSpec, 'id' | 'color'> & {color: string}
>;
/** `turn` rotates the source model so its barrel points along +Z. The file gives it in degrees. */
export const WEAPONS = Object.fromEntries(
  Object.entries(weapons as unknown as WeaponFile).map(([id, w]) => [
    id,
    {
      id,
      ...w,
      turn: (w.turn * Math.PI) / 180,
      color: parseInt(w.color.slice(1), 16),
    },
  ]),
) as Record<WeaponId, WeaponSpec>;
export const WEAPON_ORDER: WeaponId[] = [
  WeaponId.Pistol,
  WeaponId.Rifle,
  WeaponId.Shotgun,
  WeaponId.Launcher,
  WeaponId.Arc,
];

/** Ammo, magazines and cooldowns for one couple; both heroes share the bag. */
export class Arsenal {
  owned: WeaponId[] = [WeaponId.Pistol];
  current: WeaponId = WeaponId.Pistol;
  grenades = 0;
  unarmed = true;
  reserve: Record<string, number> = {pistol: 60};
  loaded: Record<string, number> = {pistol: 15};
  cooldown = 0;
  reloading = 0;
  get spec() {
    return WEAPONS[this.current];
  }
  give(id: WeaponId, ammo = WEAPONS[id].mag * 3) {
    if (!this.owned.includes(id)) {
      this.owned.push(id);
      this.loaded[id] = WEAPONS[id].mag;
    }
    this.reserve[id] = Math.min(
      WEAPONS[id].maxAmmo,
      (this.reserve[id] ?? 0) + ammo,
    );
    this.unarmed = false;
  }
  refill(fraction: number) {
    for (const id of this.owned)
      this.reserve[id] = Math.min(
        WEAPONS[id].maxAmmo,
        (this.reserve[id] ?? 0) + Math.ceil(WEAPONS[id].maxAmmo * fraction),
      );
  }
  select(id: WeaponId): boolean {
    if (this.unarmed || !this.owned.includes(id) || id === this.current)
      return false;
    this.current = id;
    this.reloading = 0;
    this.cooldown = 0.25;
    return true;
  }
  cycle(dir: 1 | -1): boolean {
    const own = WEAPON_ORDER.filter(w => this.owned.includes(w));
    return this.select(
      own[(own.indexOf(this.current) + dir + own.length) % own.length]!,
    );
  }
  startReload(): boolean {
    const w = this.spec;
    if (
      this.reloading > 0 ||
      this.unarmed ||
      (this.loaded[w.id] ?? 0) >= w.mag ||
      !(this.reserve[w.id]! > 0)
    )
      return false;
    this.reloading = w.reload;
    return true;
  }
  /** Returns true when a shot leaves the barrel. */
  tryFire(free = false): boolean {
    if (this.unarmed || this.cooldown > 0 || this.reloading > 0) return false;
    if (!free && !(this.loaded[this.current]! > 0)) return false;
    if (!free) this.loaded[this.current]!--;
    this.cooldown = 1 / this.spec.rate;
    return true;
  }
  update(dt: number) {
    this.cooldown -= dt;
    if (this.reloading > 0 && (this.reloading -= dt) <= 0) {
      const w = this.spec,
        n = Math.min(w.mag - (this.loaded[w.id] ?? 0), this.reserve[w.id] ?? 0);
      this.loaded[w.id] = (this.loaded[w.id] ?? 0) + n;
      this.reserve[w.id]! -= n;
    }
  }
}
