export type WeaponId = 'pistol' | 'rifle' | 'shotgun' | 'launcher' | 'arc';
type P3 = readonly [number, number, number];
/** Where a weapon is held, in its own space (+Z barrel, +Y up): palm points for each hand, magazine, muzzle, and stock end as [y, z]. */
export interface GunHold { kind: 'long' | 'pistol'; grip: P3; fore: P3; mag: P3; muzzle: P3; butt: readonly [number, number] }
export interface WeaponSpec {
  id: WeaponId; name: string; model: string; scale: number; turn: number; hold: GunHold;
  damage: number; rate: number; mag: number; maxAmmo: number; spread: number; pellets: number; range: number; auto: boolean; reload: number; recoil: number; sound: string; color: number;
}
/** `turn` rotates the source model so its barrel points along +Z. */
export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  pistol: { id: 'pistol', name: 'Patrol 9', model: 'gun_pistol', scale: 0.13, turn: -Math.PI / 2, hold: { kind: 'pistol', grip: [0, 0, -0.005], fore: [0.012, -0.02, 0.012], mag: [0, -0.07, -0.01], muzzle: [0, 0.075, 0.19], butt: [0, 0] }, damage: 26, rate: 4.5, mag: 15, maxAmmo: 150, spread: 0.012, pellets: 1, range: 120, auto: false, reload: 1.5, recoil: 0.012, sound: 'pistol', color: 0xffd9a0 },
  rifle: { id: 'rifle', name: 'Guard AR', model: 'gun_rifle', scale: 0.44, turn: -Math.PI / 2, hold: { kind: 'long', grip: [0, 0.0, -0.1], fore: [0, 0.028, 0.24], mag: [0, -0.06, 0.12], muzzle: [0, 0.137, 0.4], butt: [0.06, -0.39] }, damage: 21, rate: 10, mag: 36, maxAmmo: 324, spread: 0.016, pellets: 1, range: 190, auto: true, reload: 2, recoil: 0.008, sound: 'rifle', color: 0xffcf80 },
  shotgun: { id: 'shotgun', name: 'Farm Pump', model: 'shotgun', scale: 1, turn: 0, hold: { kind: 'long', grip: [0, 0.012, -0.1], fore: [0, 0.018, 0.33], mag: [0, 0.01, 0.06], muzzle: [0, 0.072, 0.73], butt: [-0.02, -0.42] }, damage: 15, rate: 1.35, mag: 7, maxAmmo: 56, spread: 0.055, pellets: 9, range: 45, auto: false, reload: 2.6, recoil: 0.04, sound: 'shotgun', color: 0xffc070 },
  launcher: { id: 'launcher', name: 'Loud Parcel', model: 'gun_launcher', scale: 0.5, turn: Math.PI / 2, hold: { kind: 'long', grip: [0, -0.07, -0.19], fore: [0, -0.06, 0.24], mag: [0, -0.1, 0.05], muzzle: [0, 0.042, 0.35], butt: [0.0, -0.3] }, damage: 150, rate: 1.1, mag: 6, maxAmmo: 24, spread: 0.01, pellets: 1, range: 150, auto: false, reload: 2.9, recoil: 0.05, sound: 'launcher', color: 0xff8a30 },
  arc: { id: 'arc', name: 'Arc Caster', model: 'arcgun', scale: 1, turn: 0, hold: { kind: 'long', grip: [0, -0.07, -0.108], fore: [0, 0, 0.2], mag: [0, -0.02, 0.05], muzzle: [0, 0.07, 0.75], butt: [0.03, -0.4] }, damage: 34, rate: 5.5, mag: 24, maxAmmo: 144, spread: 0.01, pellets: 1, range: 90, auto: true, reload: 1.8, recoil: 0.006, sound: 'arc', color: 0x3df5e6 },
};
export const WEAPON_ORDER: WeaponId[] = ['pistol', 'rifle', 'shotgun', 'launcher', 'arc'];

/** Ammo, magazines and cooldowns for one couple; both heroes share the bag. */
export class Arsenal {
  owned: WeaponId[] = ['pistol']; current: WeaponId = 'pistol'; grenades = 0; unarmed = true;
  reserve: Record<string, number> = { pistol: 60 }; loaded: Record<string, number> = { pistol: 15 };
  cooldown = 0; reloading = 0;
  get spec() { return WEAPONS[this.current]; }
  give(id: WeaponId, ammo = WEAPONS[id].mag * 3) {
    if (!this.owned.includes(id)) { this.owned.push(id); this.loaded[id] = WEAPONS[id].mag; }
    this.reserve[id] = Math.min(WEAPONS[id].maxAmmo, (this.reserve[id] ?? 0) + ammo); this.unarmed = false;
  }
  refill(fraction: number) { for (const id of this.owned) this.reserve[id] = Math.min(WEAPONS[id].maxAmmo, (this.reserve[id] ?? 0) + Math.ceil(WEAPONS[id].maxAmmo * fraction)); }
  select(id: WeaponId): boolean { if (this.unarmed || !this.owned.includes(id) || id === this.current) return false; this.current = id; this.reloading = 0; this.cooldown = 0.25; return true; }
  cycle(dir: 1 | -1): boolean { const own = WEAPON_ORDER.filter(w => this.owned.includes(w)); return this.select(own[(own.indexOf(this.current) + dir + own.length) % own.length]!); }
  startReload(): boolean {
    const w = this.spec;
    if (this.reloading > 0 || this.unarmed || (this.loaded[w.id] ?? 0) >= w.mag || !(this.reserve[w.id]! > 0)) return false;
    this.reloading = w.reload; return true;
  }
  /** Returns true when a shot leaves the barrel. */
  tryFire(free = false): boolean {
    if (this.unarmed || this.cooldown > 0 || this.reloading > 0) return false;
    if (!free && !(this.loaded[this.current]! > 0)) return false;
    if (!free) this.loaded[this.current]!--;
    this.cooldown = 1 / this.spec.rate; return true;
  }
  update(dt: number) {
    this.cooldown -= dt;
    if (this.reloading > 0 && (this.reloading -= dt) <= 0) {
      const w = this.spec, n = Math.min(w.mag - (this.loaded[w.id] ?? 0), this.reserve[w.id] ?? 0);
      this.loaded[w.id] = (this.loaded[w.id] ?? 0) + n; this.reserve[w.id]! -= n;
    }
  }
}
