import {
  Action,
  AlienKind,
  DeckPlace,
  MarkerKind,
  Source,
  Supply,
} from '../core/enums.ts';
import {label} from '../world/livery.ts';
import {ERRANDS, errandKey, gpuBox, type Errand} from './errands.ts';
import {perks} from './gifts.ts';
import {PLATFORM} from '../world/dubai/layout.ts';
import * as THREE from 'three';
import {LANDFALL, RAMP} from '../world/shanghai/layout.ts';
import {SPEC, ATHENS, CITY, FIRST, HEROES, REGION, STORY} from '../config.ts';
import {
  MAILBOXES,
  RUNWAY,
  TOWNS,
  doorstep,
  runwayDistance,
  site,
} from '../world/layout.ts';
import {clamp} from '../core/math.ts';
import type {Game} from '../game.ts';
import {ALIENS} from '../entities/aliens.ts';
import {euros, t} from '../i18n/i18n.ts';
import type {SaveData} from '../core/save.ts';
import type {Recipient} from '../entities/customers.ts';
import type {SquadOrder} from '../entities/squad.ts';
import {PAD} from '../world/hullPad.ts';
import {DECK} from '../world/shipDeck.ts';
import {
  MISSIONS,
  type LineId,
  type Mission,
  type Step,
  type Wave,
} from './missions.ts';

const PEACE: Recipient[] = [
  {model: 'ped_green_f', role: 'civ_f', line: 'd_village', hello: 'g_f2'},
  {model: 'ped_tee_f', role: 'civ_f', line: 'd_village', hello: 'g_f1'},
  {model: 'ped_denim_m', role: 'civ_m', line: 'c_thanks2', hello: 'g_m1'},
  {model: 'ped_worker_m', role: 'civ_m', line: 'c_ped2', hello: 'g_m2'},
];
const WAR: Recipient[] = [
  {model: 'ped_hoodie_f', role: 'civ_f', line: 'c_thanks', hello: 'g_wf'},
  {model: 'ped_jacket_m', role: 'civ_m', line: 'd_redzone', hello: 'g_wm'},
];
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
export interface Marker {
  x: number;
  z: number;
  /** Height above the sea; on the ground without it. */ y?: number;
  r: number;
  kind: MarkerKind;
}
interface Job {
  x: number;
  z: number;
  pay: number;
  left: number;
  to: Recipient;
  errand?: Errand;
  met?: boolean;
}
const S = site('landing');

/** Seconds before Lali says it plainly. */
const ASK = 80;
const TITAN_GAP = 52; // it lands up to 7 m off centre
/** Interprets mission data. State is just (mission, step, progress), which makes checkpoints and saves trivial. */
export class MissionRunner {
  index = 0;
  step = -1;
  active = false;
  markers: Marker[] = [];
  condition = 100;
  timer = 0;
  failures = 0;
  job: Job | null = null;
  private game: Game;
  private t = 0;
  private wave = 0;
  private lineSaid = false;
  private ambushed = false;
  private guarded = new Set<string>();
  private check = {step: 0, x: 0, z: 0, yaw: 0, phase: false};
  private carried: THREE.Object3D | null = null;
  private destroyed = 0;
  private seq = 0;
  constructor(game: Game) {
    this.game = game;
    game.events.on('shotFired', e => {
      if (e.by === Source.Player) this.loud(9 * e.loud);
    });
    game.events.on('explosion', e => {
      if (e.pos.distanceTo(game.player.pos) < 70) this.loud(30);
    });
    game.events.on('vehicleCrash', e => this.loud(e.impact * 3));
    game.events.on('objectDestroyed', e => {
      const s = this.current;
      if (s?.do === 'sabotage' && s.ids.includes(e.id)) {
        game.flags.add(e.id);
        const n = s.ids.filter(i => game.flags.has(i)).length;
        game.events.emit('toast', {
          text: t('Backup generator destroyed ({n}/3)', {n}),
          tone: 'good',
        });
        const w = s.waves[n];
        if (w && n < s.ids.length) this.spawnWave(w, ...s.at, 'hall');
      }
      if (s?.do === 'destroy' && s.ids.includes(e.id)) {
        game.voice.say([s.lines[this.destroyed]!]);
        this.destroyed++;
        game.flags.add(e.id);
        game.events.emit('toast', {
          text: t('Spire destroyed ({n}/3)', {n: this.destroyed}),
          tone: 'good',
        });
      }
    });
  }
  get mission(): Mission | undefined {
    return MISSIONS[this.index];
  }
  get current(): Step | undefined {
    return this.active ? this.mission?.steps[this.step] : undefined;
  }
  /** How loud the couple have been, from 0 to 100, on a stretch where someone is listening. */
  noise = 0;
  private heard = 0;
  get listening(): 'hush' | 'din' | null {
    const s = this.current;
    return s?.do !== 'goto' ? null : s.hush ? 'hush' : s.din ? 'din' : null;
  }
  /** Looking for a place without a map: whether the last steps led closer, or away. After a while somebody says it plainly. */
  asking: 'warm' | 'cold' | null = null;
  private asked = 0;
  private far = 0;
  private told = false;
  private ask(
    dt: number,
    s: {at: readonly [number, number]; ask?: LineId},
  ): boolean {
    if (!s.ask || this.told) {
      this.asking = null;
      return false;
    }
    const g = this.game,
      p = g.player.pos,
      d = Math.hypot(p.x - s.at[0], p.z - s.at[1]);
    if (d < 45) {
      this.asking = null;
      return false;
    }
    if (this.t > ASK && !g.voice.talking) {
      this.told = true;
      this.asking = null;
      g.voice.say([s.ask]);
      return false;
    }
    if ((this.asked -= dt) < 0) {
      this.asked = 1.5;
      if (Math.abs(d - this.far) > 6) {
        this.asking = d < this.far ? 'warm' : 'cold';
        this.far = d;
      }
    }
    return true;
  }
  private loud(n: number) {
    if (this.listening) this.noise = clamp(this.noise + n, 0, 100);
  }
  private listen(dt: number, s: Extract<Step, {do: 'goto'}>) {
    const g = this.game,
      p = g.player,
      v = p.vehicle,
      pace = v ? Math.abs(v.speed) : Math.hypot(p.vel.x, p.vel.z);
    if (s.din) {
      this.loud(dt * (!v ? -9 : v.nitro.on ? 30 : pace > 9 ? 13 : -7));
      if (this.noise <= 0)
        this.fail(t('The music stopped, and they lost interest'));
      return;
    }
    this.heard -= dt;
    const over = v
      ? v.nitro.on
        ? 34
        : pace > 16.7
          ? 5 + (pace - 16.7) * 2.2
          : 0
      : pace > 4.6
        ? 21
        : 0;
    if (this.noise < 100) {
      this.loud(dt * (over || (this.heard > 0 ? -6 : -15)));
      if (this.noise < 100) return;
    }
    this.noise = 40;
    this.heard = 8;
    const id = `h${this.seq}`;
    g.audio.play('alien_call', {vol: 0.9});
    g.hud.toast(t('They heard you'), 'bad');
    if (g.aliens.waveAlive(id) > 7) return;
    const a = v ? v.s.yaw : g.cam.yaw,
      d = v ? 95 : 42;
    this.spawnWave(
      s.hush!,
      p.pos.x + Math.sin(a) * d,
      p.pos.z + Math.cos(a) * d,
      id,
    );
  }
  /** True while a mission is running, so ambient chatter stays out of the way. */
  get scripted() {
    return this.active;
  }

  /** Forgets everything about the running mission: used when a session starts or ends. */
  reset() {
    this.pending = undefined;
    this.dropItem();
    this.active = false;
    this.step = -1;
    this.job = null;
    this.timer = 0;
    this.markers = [];
    this.guarded.clear();
    this.condition = 100;
  }

  /** Puts the story at mission `i`, waiting at its start marker (or starting immediately). */
  prepare(i: number) {
    this.index = i;
    this.game.story = Math.max(this.game.story, FIRST[REGION] + i);
    this.failures = 0;
    this.active = false;
    this.step = -1;
    this.destroyed = 0;
    if (this.mission && !this.mission.start && !this.hold) this.begin();
  }
  /** Someone who flies in hears nothing of the story until they stand on the ground. */
  hold = false;
  private pending: SaveData['at'];
  get waiting() {
    return (
      this.hold && (!!this.pending || (!!this.mission && !this.mission.start))
    );
  }
  release() {
    if (!this.hold) return;
    const go = this.waiting,
      at = this.pending;
    this.hold = false;
    this.pending = undefined;
    if (!go) return;
    if (at) this.resume(at);
    else this.begin();
  }
  /** Continues a mission from one of its saved checkpoints. */
  resume(at: NonNullable<SaveData['at']>) {
    if (this.hold) {
      this.pending = at;
      return;
    }
    const s = this.mission?.steps[at.step];
    if (s?.do !== 'checkpoint') return;
    this.active = true;
    this.check = {
      step: at.step,
      x: s.at?.[0] ?? at.x,
      z: s.at?.[1] ?? at.z,
      yaw: s.yaw ?? at.yaw,
      phase: true,
    };
    this.tries = 0;
    this.rewind();
    const song = this.mission!.steps.slice(0, at.step).findLast(
      q => q.do === 'music',
    );
    if (song?.do === 'music') this.game.score(song.song);
  }
  /** Where to continue from if the game is closed now. */
  get place(): SaveData['at'] {
    return this.pending
      ? {...this.pending}
      : this.active && this.check.phase
        ? {
            step: this.check.step,
            x: this.check.x,
            z: this.check.z,
            yaw: this.check.yaw,
            flags: [...this.game.flags],
          }
        : undefined;
  }
  private begin() {
    this.check.phase = false;
    this.active = true;
    this.job = null;
    this.dropItem();
    this.game.events.emit('missionStart', {id: this.mission!.id});
    this.next();
    if (!this.game.cinematic) this.title();
  }
  /** Shows the mission's name; one that opens with a cutscene shows it afterwards. */
  private title() {
    this.game.hud.banner(t(this.mission!.title), t(this.mission!.brief));
  }
  private next() {
    const m = this.mission!;
    this.step++;
    this.t = 0;
    this.wave = 0;
    this.lineSaid = false;
    this.ambushed = false;
    this.seq++;
    this.markers = [];
    this.heard = 0;
    if (this.step >= m.steps.length) {
      this.active = false;
      this.game.addCash(m.reward);
      this.game.audio.play('mission', {vol: 0.8});
      this.game.hud.complete(t(m.title), m.reward);
      this.game.events.emit('missionDone', {id: m.id});
      this.prepare(this.index + 1);
      if (!m.onward) this.game.thank();
      this.game.save();
      if (this.game.story >= STORY) this.game.finished();
      else if (m.onward) this.game.borders.travel(m.onward);
      return;
    }
    this.enter(this.current!);
  }

  private enter(s: Step) {
    const g = this.game;
    this.told = false;
    this.asking = null;
    this.asked = 0;
    this.far = 1e6;
    if ('hint' in s && s.hint) g.hud.hint(t(s.hint));
    switch (s.do) {
      case 'say':
        g.voice.say(s.lines);
        this.next();
        break;
      case 'time':
        g.world.sky.hour = s.hour;
        this.next();
        break;
      case 'invasion':
        g.setInvasion(s.level > 0, s.patrols ?? false);
        this.next();
        break;
      case 'music':
        g.score(s.song);
        this.next();
        break;
      case 'still':
        g.standstill(s.id, ...s.at, s.r);
        this.spawnWave(s.wave, ...s.at, s.id, false);
        this.next();
        break;
      case 'spawn':
        if (!g.vehicles.byTag(s.tag)) {
          const v = g.vehicles.spawn(s.vehicle, s.at[0], s.at[1], s.yaw, s.tag);
          if (s.tag === 'band') v.root.add(loudspeakers());
        }
        this.next();
        break;
      case 'pickup':
        for (const [k, x, z] of s.items) g.pickups.drop(k, x, z);
        this.next();
        break;
      case 'give':
        if (s.weapon) {
          g.arsenal.give(s.weapon);
          g.events.emit('toast', {
            text: t('New weapon: {name}', {
              name: t(g.combat.specs[s.weapon].name),
            }),
            tone: 'good',
          });
        }
        if (s.grenades)
          g.arsenal.grenades = Math.min(
            perks.pockets,
            g.arsenal.grenades + s.grenades,
          );
        if (s.cash) g.addCash(s.cash);
        this.next();
        break;
      case 'checkpoint':
        this.check = {
          step: this.step,
          x: s.at?.[0] ?? g.player.pos.x,
          z: s.at?.[1] ?? g.player.pos.z,
          yaw: s.yaw ?? g.player.yaw,
          phase: this.check.phase || !!s.phase,
        };
        this.tries = 0;
        if (s.phase) {
          g.save();
          g.hud.banner(t(s.phase), t(this.mission!.title));
        }
        g.events.emit('checkpoint', null);
        this.next();
        break;
      case 'scene':
        void g.playScene(s.id).then(() => {
          if (s.id === 'intro') this.title();
          this.next();
        });
        break;
      case 'escape':
        this.timer = s.seconds;
        break;
      case 'defend':
        this.timer = s.seconds;
        this.t = s.every - 2;
        if (s.squad) this.muster(s.squad);
        break;
      case 'airstrike':
        g.air.begin(s.stage, s.lines, s.far);
        break;
      case 'wall':
        g.borders.breakOpen();
        this.next();
        break;
      case 'aboard':
        g.deck.go(s.place);
        if (s.place) {
          if (s.place === DeckPlace.Hull) g.placeCouple(...PAD.exit, Math.PI);
          else g.placeCouple(...DECK.arrive, 0);
          for (const h of [g.player, g.partner]) {
            if (h.down) h.revive(h.maxHealth);
            h.health = h.maxHealth;
          }
        }
        this.next();
        break;
      case 'other':
        g.parted?.turn(...s.at, s.yaw);
        g.hud.banner(t(HEROES[g.player.id].name), t(s.text));
        this.next();
        break;
      case 'drop':
        g.air.drop(...s.at, s.yaw, s.up);
        break;
      case 'land':
        if (!g.air.flying) g.air.launch('home');
        break;
      case 'sabotage':
        this.spawnWave(
          s.waves[
            Math.min(
              s.waves.length - 1,
              s.ids.filter(i => g.flags.has(i)).length,
            )
          ]!,
          ...s.at,
          'hall',
        );
        break;
      case 'enter':
        for (const r of s.raid ?? []) this.spawnWave(r.wave, ...r.at, 'raid');
        break;
      case 'goto':
      case 'deliver':
        {
          const was = this.mission!.steps[this.step - 1];
          this.noise =
            s.do === 'goto' && s.din
              ? was?.do === 'goto' && was.din
                ? Math.max(this.noise, 45)
                : 70
              : 0;
        }
        this.timer = s.timer ?? 0;
        if (s.do === 'deliver') this.condition = 100;
        else
          for (const r of s.raid ?? []) this.spawnWave(r.wave, ...r.at, 'raid');
        break;
      case 'waves':
        if (s.squad) this.muster(s.squad);
        break;
      case 'climb':
        this.stop = 0;
        g.heights?.lift.start();
        g.heights!.lift.to = s.stops[0]![0];
        break;
      case 'train':
        g.heights?.train.start();
        break;
      case 'leap':
        g.drift!.flight = null;
        break;
      case 'orbit':
        g.orbit?.set(s.on);
        this.next();
        break;
      case 'light':
        g.stars!.begin(s.from, s.to);
        break;
      default:
        break;
    }
  }

  update(dt: number) {
    this.jobs(dt);
    const m = this.mission;
    if (!this.active) {
      const met = this.game.encounters.markers;
      if (met.length) {
        this.markers = met;
        return;
      }
      const side = this.errand;
      if (side) this.offer(dt, side);
      if (m && !m.start) return;
      this.markers = [
        ...(m
          ? [
              {
                x: m.start!.at[0],
                z: m.start!.at[1],
                r: 5,
                kind: MarkerKind.Start,
              },
            ]
          : []),
        ...(side
          ? [{x: side.from[0], z: side.from[1], r: 5, kind: MarkerKind.Job}]
          : []),
      ];
      if (!m) return;
      if (
        !this.job &&
        this.near(m.start!.at, 6) &&
        !this.game.cinematic &&
        !this.game.player.down &&
        !this.game.ui.open
      )
        this.begin();
      return;
    }
    const s = this.current!,
      g = this.game;
    this.t += dt;
    if (this.timer > 0 && (this.timer -= dt) <= 0 && s.do !== 'defend') {
      this.fail(
        t(
          s.do === 'escape'
            ? 'Caught in the blast'
            : 'Too late. The parcel is cold.',
        ),
      );
      return;
    }
    if (
      'lines' in s &&
      s.lines &&
      !this.lineSaid &&
      s.do !== 'destroy' &&
      s.do !== 'airstrike' &&
      this.t > (s.do === 'waves' ? 5 : 4)
    ) {
      this.lineSaid = true;
      g.voice.say(s.lines);
    }
    switch (s.do) {
      case 'wait':
        if (this.t > s.s && !g.voice.talking) this.next();
        break;
      case 'enter': {
        const v = g.vehicles.byTag(s.tag) ?? g.callVehicle(s.tag);
        this.markers = [{x: v.s.x, z: v.s.z, r: 0, kind: MarkerKind.Goal}];
        if (g.player.vehicle === v) this.next();
        break;
      }
      case 'goto':
        if (this.listening) {
          this.listen(dt, s);
          if (this.current !== s || g.ui.open) break;
        }
        this.markers = this.ask(dt, s)
          ? []
          : [{x: s.at[0], z: s.at[1], r: s.r, kind: MarkerKind.Goal}];
        if (
          s.ambush &&
          !this.ambushed &&
          this.t > 14 &&
          g.player.vehicle &&
          g.player.vehicle.speed > 12
        ) {
          this.ambushed = true;
          const h = g.player.vehicle.s.yaw;
          this.spawnWave(
            s.ambush,
            g.player.pos.x + Math.sin(h) * 110,
            g.player.pos.z + Math.cos(h) * 110,
            '',
          );
        }
        if (this.near(s.at, s.r) && (!s.onFoot || !g.player.vehicle)) {
          if (s.rope) {
            g.drift?.rope(s.rope);
            g.audio.play('deliver');
          }
          this.next();
        }
        break;
      case 'deliver':
        this.markers = this.ask(dt, s)
          ? []
          : [{x: s.at[0], z: s.at[1], r: 1.6, kind: MarkerKind.Goal}];
        this.carry(
          s.item ?? 'parcel',
          !g.player.vehicle && !g.player.down && this.near(s.at, 70),
        );
        if (s.to && this.near(s.at, 150))
          g.customers.expect(
            s.to,
            ...s.at,
            s.item === 'beacon' ? 0 : Math.PI,
            s.item === 'beacon',
          );
        if (
          this.near(s.at, g.customers.waiting(...s.at) ? 6 : 2) &&
          !g.player.vehicle &&
          g.customers.reach(...s.at)
        ) {
          this.handOver(...s.at);
          if (s.tip) {
            const tip = Math.round(
              s.tip * (0.3 + 0.7 * (this.condition / 100)),
            );
            g.addCash(tip);
            g.events.emit('delivery', {tip});
            g.hud.toast(
              t('Delivered in {n}% condition: {pay}', {
                n: Math.round(this.condition),
                pay: euros(tip),
              }),
              'good',
            );
          }
          g.audio.play('deliver');
          g.player.rig.once('Interact', 1.4, 0.7);
          this.next();
        }
        break;
      case 'waves': {
        const id = `w${this.seq}`;
        if (this.wave === 0 || (g.aliens.waveAlive(id) === 0 && this.t > 2)) {
          if (this.wave >= s.list.length) {
            this.next();
            break;
          }
          this.spawnWave(s.list[this.wave++]!, s.at[0], s.at[1], id);
          this.t = Math.min(this.t, 1);
        }
        this.markers = g.aliens.list
          .filter(a => a.alive && a.wave === id && !a.hidden)
          .map(a => ({
            x: a.pos.x,
            z: a.pos.z,
            r: 0,
            kind: MarkerKind.Danger as const,
          }));
        break;
      }
      case 'defend': {
        const id = `d${this.seq}`;
        this.markers = [
          {x: s.at[0], z: s.at[1], r: s.r, kind: MarkerKind.Goal},
        ];
        if (this.t >= s.every && this.timer > 6 && g.aliens.waveAlive(id) < 8) {
          this.t = 0;
          const a = Math.random() * 6.28;
          this.spawnWave(
            s.wave,
            s.at[0] + Math.sin(a) * s.r,
            s.at[1] + Math.cos(a) * s.r,
            id,
          );
        }
        if (!this.near(s.at, s.r * 1.6)) g.hud.warn(t('Get back to the area'));
        if (this.timer <= 0) {
          for (const a of g.aliens.list)
            if (a.wave === id) g.aliens.damage(a, 1e4, Source.None);
          this.next();
        }
        break;
      }
      case 'destroy': {
        const left = s.ids.filter(i => !g.flags.has(i));
        this.markers = left.map(i => ({
          x: site(i).x,
          z: site(i).z,
          r: 0,
          kind: MarkerKind.Danger as const,
        }));
        for (const i of left) {
          const p = site(i);
          if (!this.guarded.has(i) && this.near([p.x, p.z], 150)) {
            this.guarded.add(i);
            this.spawnWave(s.guard, p.x, p.z, 'guard');
            this.muster(s.squad, p);
            g.pickups.drop(Supply.Ammo, p.x + 22, p.z + 6);
            g.pickups.drop(Supply.Medkit, p.x + 24, p.z + 2);
          }
        }
        if (!left.length) this.next();
        break;
      }
      case 'unwind': {
        const left = g.aliens.structures.filter(
            x => x.health > 0 && s.ids.includes(x.id),
          ),
          wild = g.aliens.list.filter(a => a.alive && s.ids.includes(a.wave));
        this.markers = (left.length ? left : wild.filter(a => !a.hidden)).map(
          x => ({
            x: x.pos.x,
            z: x.pos.z,
            r: 0,
            kind: MarkerKind.Danger as const,
          }),
        );
        if (!left.length && !wild.length && this.t > 1) this.next();
        break;
      }
      case 'airstrike':
        this.markers = g.air.goals.map(x => ({
          x: x.pos.x,
          y: x.pos.y,
          z: x.pos.z,
          r: 0,
          kind: MarkerKind.Danger as const,
        }));
        if (g.air.won) this.next();
        else if (!g.air.jet) this.fail(t('The jet was lost'));
        break;
      case 'sabotage': {
        const left = g.aliens.structures.filter(
          x => x.health > 0 && s.ids.includes(x.id),
        );
        this.markers = left.map(x => ({
          x: x.pos.x,
          z: x.pos.z,
          r: 0,
          kind: MarkerKind.Danger as const,
        }));
        if (s.ids.every(i => g.flags.has(i))) this.next();
        break;
      }
      case 'drop':
        this.markers = [{x: s.at[0], z: s.at[1], r: 0, kind: MarkerKind.Goal}];
        if (
          this.t > 1 &&
          !g.air.dropping &&
          g.player.grounded &&
          !g.voice.talking
        )
          this.next();
        break;
      case 'take':
        this.markers = [
          {x: s.at[0], z: s.at[1], r: 1.6, kind: MarkerKind.Goal},
        ];
        if (this.offers) {
          g.prompt = t(s.prompt);
          if (g.input.pressed(Action.Use)) {
            g.flags.add(s.flag);
            g.player.rig.once('Interact', 1.4, 0.7);
            g.audio.play('pickup');
            g.audio.play('alien_call', {vol: 0.7});
            this.next();
          }
        }
        break;
      case 'land': {
        const j = g.vehicles.byTag('jet');
        if (!j) {
          this.fail(t('The jet was lost'));
          break;
        }
        const down = j.s.grounded;
        this.markers = [
          down && runwayDistance(j.s.x, j.s.z) > 0 && !g.player.vehicle
            ? {x: j.s.x, z: j.s.z, r: 0, kind: MarkerKind.Goal}
            : {x: RUNWAY.x, z: RUNWAY.z, r: 0, kind: MarkerKind.Goal},
        ];
        if (
          down &&
          g.air.jet &&
          Math.abs(j.s.z - RUNWAY.z) < 60 &&
          Math.abs(j.s.x - RUNWAY.x) < RUNWAY.half + 40 &&
          j.flight.speed < 22
        )
          this.next();
        break;
      }
      case 'climb': {
        // up to a stop, a fight there, and on
        const l = g.heights!.lift,
          id = `c${this.seq}-${this.stop}`;
        this.markers = g.aliens.list
          .filter(a => a.alive && a.wave === id && !a.hidden)
          .map(a => ({
            x: a.pos.x,
            z: a.pos.z,
            r: 0,
            kind: MarkerKind.Danger as const,
          }));
        if (l.moving) {
          this.wave = 0;
          break;
        }
        if (this.wave === 0) {
          this.wave = 1;
          this.t = 0;
          this.board(s.stops[this.stop]![1], id);
          if (this.stop)
            g.pickups.drop(Supply.Medkit, PLATFORM.x + 8, PLATFORM.z + 3);
          g.pickups.drop(Supply.Ammo, PLATFORM.x - 8, PLATFORM.z + 3);
          break;
        }
        if (g.aliens.waveAlive(id) === 0 && this.t > 2.5) {
          this.stop++;
          if (this.stop >= s.stops.length) this.next();
          else {
            l.to = s.stops[this.stop]![0];
            g.pickups.clear();
          }
        }
        break;
      }
      case 'train': {
        const r = g.heights!.train,
          id = `t${this.seq}`,
          p = r.beside;
        this.markers = [{x: p.x, z: p.z, r: 0, kind: MarkerKind.Danger}];
        if (
          this.wave === 0 ||
          (this.timer <= 0 && this.t >= s.every && g.aliens.waveAlive(id) < 4)
        ) {
          this.wave++;
          this.t = 0;
          this.spawnWave(s.wave, p.x, p.z, id, false);
        }
        if (r.lost) {
          this.fail(t('The train ran out of rails'));
          break;
        }
        if (!r.left.length && r.stopped) {
          for (const a of g.aliens.list)
            if (a.wave === id) g.aliens.damage(a, 1e4, Source.None);
          this.next();
        }
        break;
      }
      case 'leap': {
        const d = g.drift!,
          up = !!d.flight;
        this.markers = up
          ? [{x: LANDFALL[0], z: LANDFALL[1], r: 12, kind: MarkerKind.Goal}]
          : [{x: RAMP.x, z: RAMP.z, r: 7, kind: MarkerKind.Goal}];
        if (up && this.wave === 0) {
          this.wave = 1;
          g.voice.say(['h4_air']);
        }
        if (!up) this.wave = 0;
        if (d.across && this.t > 1) this.next();
        break;
      }
      case 'light': {
        const l = g.stars!,
          id = `l${this.seq}`,
          near = l.near;
        this.markers = [
          ...(l.held < 0
            ? [{x: near.x, z: near.z, r: 2.2, kind: MarkerKind.Goal as const}]
            : []),
          {
            x: l.target.x,
            y: l.target.y,
            z: l.target.z,
            r: 0,
            kind: MarkerKind.Danger as const,
          },
        ];
        if (
          this.t >= s.every &&
          g.aliens.waveAlive(id) < 5 &&
          this.near([near.x, near.z], 45)
        ) {
          this.t = 0;
          const a =
            Math.atan2(l.target.x - near.x, l.target.z - near.z) +
            (Math.random() - 0.5) * 1.4;
          this.spawnWave(
            s.wave,
            near.x + Math.sin(a) * 38,
            near.z + Math.cos(a) * 38,
            id,
          );
        }
        if (l.done) {
          for (const a of g.aliens.list)
            if (a.wave === id) g.aliens.damage(a, 1e4, Source.None);
          this.next();
        }
        break;
      }
      case 'escape':
        this.markers = [];
        if (!this.near(s.from, s.r)) {
          this.timer = 0;
          this.next();
        }
        break;
      default:
        break;
    }
  }

  get objective(): string {
    if (this.job)
      return t(this.job.errand?.text ?? 'Side job: deliver the parcel');
    const m = this.mission;
    if (
      !this.active &&
      !this.waiting &&
      this.errand &&
      this.goal?.kind === MarkerKind.Job
    )
      return t(this.errand.wait);
    if (!this.active)
      return this.waiting
        ? t('Jump out where you want to land')
        : this.game.encounters.objective ||
            t(
              !m && this.game.won
                ? 'The sun is back. The unofficial army still holds the walls: shoot down its motherships, or take jobs at the drop boxes.'
                : m
                  ? (m.start?.text ?? '')
                  : (!this.game.borders.fleet.door && SPEC.text.open) ||
                    SPEC.text.shut,
            );
    if (!m) return '';
    const s = this.current;
    return s && 'text' in s
      ? this.asking && 'ask' in s
        ? `${t(s.text)}  ${t(this.asking === 'warm' ? 'Warmer' : 'Colder')}`
        : s.do === 'deliver' && !this.game.player.vehicle && this.carried
          ? `${t(s.text)} ${t('(walk it to the door)')}`
          : s.do === 'destroy'
            ? `${t(s.text)} (${this.destroyed}/3)`
            : s.do === 'sabotage'
              ? `${t(s.text)} (${s.ids.filter(i => this.game.flags.has(i)).length}/3)`
              : s.do === 'airstrike'
                ? `${t(s.text)}${this.game.air.tally}`
                : t(s.text)
      : '';
  }
  get goal(): Marker | null {
    if (this.job)
      return {x: this.job.x, z: this.job.z, r: 2, kind: MarkerKind.Job};
    const p = this.game.player.pos;
    let b: Marker | null = null,
      bd = Infinity;
    for (const m of this.markers) {
      const near = Math.hypot(m.x - p.x, m.z - p.z),
        d = m.kind === MarkerKind.Job && near > 90 ? near + 1e6 : near;
      if (d < bd) {
        bd = d;
        b = m;
      }
    }
    return b;
  }
  /** Scripted fights bring their own enemies, so roaming patrols stay out of them. */
  get setPiece() {
    const d = this.current?.do;
    return (
      this.active &&
      (d === 'waves' ||
        d === 'defend' ||
        d === 'airstrike' ||
        d === 'land' ||
        this.game.deck.on)
    );
  }
  get showCondition() {
    return (
      this.job !== null ||
      (this.current?.do === 'deliver' && (this.current.tip ?? 0) > 0)
    );
  }
  bumpParcel(amount: number) {
    if (!this.showCondition) return;
    this.condition = clamp(
      this.condition - amount * 0.45 * perks.bumps,
      0,
      100,
    );
  }

  fail(why: string) {
    this.game.failed(why);
  }
  /** Rewinds to the last checkpoint after a failure. */
  retry() {
    const g = this.game;
    this.failures++;
    this.dropItem();
    this.timer = 0;
    this.guarded.clear();
    g.encounters.clear();
    g.customers.clear();
    g.aliens.clear();
    g.squad.clear();
    g.aliens.calm();
    g.combat.clear();
    g.air.clear();
    g.voice.clear();
    if (++this.tries > 1) g.player.armor = Math.max(g.player.armor, 60); // struggling here: a little help
    if (!this.active) {
      const b = nearestMailbox(g.player.pos.x, g.player.pos.z);
      g.placeCouple(b.x + 2, b.z + 3, 0);
      this.job = null;
      return;
    }
    g.thaw();
    this.rewind();
  }
  /** Puts the world back to how it was at the checkpoint, and carries on from there. */
  private rewind() {
    const g = this.game,
      done = this.mission!.steps.slice(0, this.check.step),
      door = done.findLastIndex(s => s.do === 'aboard'),
      gate = done[door];
    g.deck.go(gate?.do === 'aboard' ? gate.place : null);
    const sky = done.findLast(s => s.do === 'orbit');
    g.orbit?.set(sky?.do === 'orbit' && sky.on);
    g.heights?.reset();
    g.pickups.clear();
    g.placeCouple(this.check.x, this.check.z, this.check.yaw);
    for (const s of done.slice(door + 1)) {
      if (s.do === 'pickup')
        for (const [k, x, z] of s.items) g.pickups.drop(k, x, z);
      if (
        s.do === 'still' &&
        !done.some(q => q.do === 'unwind' && q.ids.includes(s.id))
      ) {
        g.standstill(s.id, ...s.at, s.r);
        this.spawnWave(s.wave, ...s.at, s.id, false);
      }
      if (s.do === 'spawn') {
        const v = g.vehicles.byTag(s.tag);
        if (s.tag === 'jet' || s.tag === 'racer' || s.tag === 'band') {
          if (v) g.vehicles.remove(v);
          const n = g.vehicles.spawn(s.vehicle, ...s.at, s.yaw, s.tag);
          if (s.tag === 'band') n.root.add(loudspeakers());
        } else if (!v) g.callVehicle(s.tag);
      }
    }
    const later = this.mission!.steps.slice(this.check.step);
    if (
      !this.mission!.steps.some(s => s.do === 'aboard') &&
      later.some(s => s.do === 'enter' || s.do === 'goto')
    ) {
      const tag = this.mission!.id === 'm2' ? 'bike' : 'van',
        v = g.vehicles.byTag(tag);
      if (!v || Math.hypot(v.s.x - this.check.x, v.s.z - this.check.z) > 60) {
        if (v) g.vehicles.remove(v);
        g.callVehicle(tag);
      }
    }
    this.step = this.check.step;
    this.next();
  }

  // ---------- side jobs ----------
  offerJob(): string {
    const g = this.game;
    if (this.active) return t('Finish the current mission first.');
    const p = g.player.pos;
    let spot: [number, number] = [0, 0],
      d = 0;
    for (let i = 0; i < 40; i++) {
      const t = TOWNS[Math.floor(Math.random() * TOWNS.length)]!;
      spot = doorstep(
        t.id,
        Math.floor(Math.random() * t.cols),
        Math.floor(Math.random() * t.rows),
      );
      d = Math.hypot(spot[0] - p.x, spot[1] - p.z);
      if (d > 350 && d < 3800) break;
    }
    this.job = {
      x: spot[0],
      z: spot[1],
      pay: Math.round(40 + d * 0.06) * (g.invaded ? 2 : 1),
      left: 50 + d / 15,
      to: pick(g.invaded ? WAR : PEACE),
    };
    this.condition = 100;
    if (!g.vehicles.byTag('van')) g.callVehicle('van');
    return t('Job accepted: {pay} for a delivery {km} km away.', {
      pay: euros(this.job.pay),
      km: (d / 1000).toFixed(1),
    });
  }
  /** The side delivery that waits in this city, if there is one left. */
  get errand(): Errand | undefined {
    return this.job || this.active || this.hold
      ? undefined
      : ERRANDS.find(
          e =>
            e.region === REGION &&
            this.index >= e.after &&
            !this.game.stats[errandKey(e)],
        );
  }
  private called = new Set<string>();
  private calm = 0;
  /** Tells the couple about it once, in a quiet moment, and starts it when they come for the parcel. */
  private offer(dt: number, e: Errand) {
    const g = this.game;
    if (g.cinematic || g.player.down || g.ui.open) return;
    if (!this.called.has(e.id)) {
      this.calm = g.voice.talking || g.air.flying ? 0 : this.calm + dt;
      if (this.calm > 6) {
        this.called.add(e.id);
        g.voice.say([e.call]);
        g.hud.toast(t(e.wait), 'good');
      }
    }
    if (!this.near(e.from, 6)) return;
    this.called.add(e.id);
    g.voice.drop(e.call);
    this.job = {
      x: e.to[0],
      z: e.to[1],
      pay: e.pay,
      left: e.seconds,
      to: e.who,
      errand: e,
    };
    this.condition = 100;
    if (!g.vehicles.byTag('van')) g.callVehicle('van');
    g.hud.banner(t(e.title), t(e.brief));
    g.voice.say(e.start);
  }
  private jobs(dt: number) {
    const j = this.job,
      g = this.game;
    if (!j) return;
    j.left -= dt;
    if (this.near([j.x, j.z], 150)) g.customers.expect(j.to, j.x, j.z, Math.PI);
    this.timer = Math.max(0, j.left);
    this.carry(
      j.errand?.item ?? 'parcel',
      !g.player.vehicle && !g.player.down && this.near([j.x, j.z], 70),
    );
    if (j.errand && !j.met && this.near([j.x, j.z], 260)) {
      j.met = true;
      if (g.invaded) {
        const p = g.player.pos,
          d = Math.hypot(j.x - p.x, j.z - p.z) || 1,
          k = Math.min(70, d) / d;
        this.spawnWave(
          j.errand.ambush.wave,
          p.x + (j.x - p.x) * k,
          p.z + (j.z - p.z) * k,
          'errand',
        );
        g.voice.say([j.errand.ambush.line]);
      }
    }
    if (j.left <= 0) {
      this.job = null;
      this.dropItem();
      this.timer = 0;
      g.audio.play('fail', {vol: 0.6});
      g.hud.toast(t('Job expired'), 'bad');
      return;
    }
    if (
      this.near([j.x, j.z], 2) &&
      !g.player.vehicle &&
      g.customers.reach(j.x, j.z)
    ) {
      const pay = Math.round(
        j.pay *
          (0.3 + 0.7 * (this.condition / 100)) *
          (1 + Math.min(0.5, j.left / 120)),
      );
      this.job = null;
      this.timer = 0;
      if (j.errand) {
        g.voice.drop(...j.errand.start, j.errand.ambush.line);
        g.stats[errandKey(j.errand)] = 1;
      }
      this.handOver(j.x, j.z);
      if (j.errand) g.voice.say(j.errand.end);
      g.addCash(pay);
      g.audio.play('deliver');
      g.player.rig.once('Interact', 1.4, 0.7);
      g.hud.toast(t('Side job done: {pay}', {pay: euros(pay)}), 'good');
      g.events.emit('delivery', {tip: pay});
      g.save();
    }
  }

  /** Flying over a place is not being there. */
  /** Something the mission wants them to take is within reach. */
  get offers(): boolean {
    const s = this.current,
      p = this.game.player;
    return s?.do === 'take' && this.near(s.at, 2.4) && !p.down && !p.vehicle;
  }
  private near(p: readonly [number, number], r: number) {
    if (this.game.air.flying) return false;
    const q = this.game.player.pos,
      C = this.game.world.collision;
    if (C.roofs && r < 60) {
      const top = C.perch(p[0], p[1]);
      if (top > C.height(p[0], p[1]) + 3 && Math.abs(q.y - top) > 3.5)
        return false;
    }
    /* on a roof means on the roof */ return (
      Math.hypot(q.x - p[0], q.z - p[1]) < r
    );
  }
  private tries = 0;
  private calls = 0;
  /** Brings allied fighters in behind the player, or on the player's side of a target. */
  private muster(o: SquadOrder, target?: {x: number; z: number}) {
    const g = this.game,
      p = g.player.pos,
      yaw = target ? Math.atan2(target.x - p.x, target.z - p.z) : g.cam.yaw,
      from = target ?? {x: p.x, z: p.z},
      back = target ? 44 : 9;
    g.squad.clear();
    g.squad.deploy(
      o,
      from.x - Math.sin(yaw) * back + Math.cos(yaw) * (target ? 9 : 0),
      from.z - Math.cos(yaw) * back - Math.sin(yaw) * (target ? 9 : 0),
      yaw,
    );
    g.hud.toast(
      t(
        o.who === 'army'
          ? 'Reinforcements: {n} soldiers with you'
          : o.who === 'kin'
            ? "Reinforcements: {n} of Eldri's people with you"
            : ATHENS
              ? 'Reinforcements: {n} Athenians with you'
              : CITY
                ? 'Reinforcements: {n} locals with you'
                : 'Reinforcements: {n} islanders with you',
        {n: o.n},
      ),
      'good',
    );
    g.voice.say([
      `${o.who === 'kin' ? 'wk' : 'al'}_${(this.calls++ % 3) + 1}` as LineId,
    ]);
  }
  spawnWave(
    w: Wave,
    x: number,
    z: number,
    id: string,
    pods = !this.game.deck.on,
  ) {
    const p = this.game.player.pos,
      gap = Math.hypot(x - p.x, z - p.z);
    if (
      (w.titan || w.colossus || w.kaiju) &&
      gap < (w.kaiju ? 140 : TITAN_GAP)
    ) {
      const a = gap > 1 ? Math.atan2(x - p.x, z - p.z) : 0,
        far = w.kaiju ? 140 : TITAN_GAP;
      x = p.x + Math.sin(a) * far;
      z = p.z + Math.cos(a) * far;
    } // never land it on the player
    const more = this.game.difficulty.numbers;
    w = Object.fromEntries(
      Object.entries(w).map(([k, c]) => [
        k,
        k === 'titan' || k === 'colossus' || k === 'kaiju'
          ? c
          : Math.max(1, Math.round(c * more)),
      ]),
    ) as Wave;
    let i = 0;
    const n = Object.values(w).reduce((a, b) => a + b, 0);
    for (const [k, c] of Object.entries(w))
      for (let j = 0; j < c; j++, i++) {
        const a = (i / n) * 6.28,
          r = 7 + (i % 3) * 5;
        this.game.aliens.spawn(
          k as AlienKind,
          x + Math.sin(a) * r,
          z + Math.cos(a) * r,
          id,
          i % 2 === 0 && pods,
        );
      }
    this.game.audio.play('alien_call', {vol: 0.5});
  }
  /** Puts a wave on the planks of the lift; those who fly come in from the side. */
  private board(w: Wave, id: string) {
    let i = 0;
    for (const [k, c] of Object.entries(w))
      for (let j = 0; j < c; j++, i++) {
        const fly = ALIENS[k as AlienKind].fly > 0,
          a = (i * 2.4) % 6.28;
        this.game.aliens.spawn(
          k as AlienKind,
          PLATFORM.x +
            (fly ? Math.sin(a) * 20 : (i % 2 ? 1 : -1) * (6 + (i % 3) * 2)),
          PLATFORM.z + (fly ? 12 + (i % 3) * 5 : (i % 3) * 2.4 - 2.4),
          id,
          false,
        );
      }
    this.game.audio.play('alien_call', {vol: 0.5});
  }
  private stop = 0;
  carry(item: string, on: boolean) {
    const r = this.game.player.rig;
    if (on && this.carried?.parent !== r.root) {
      this.dropItem();
      this.carried =
        item === 'letter'
          ? envelope()
          : item === 'gpu'
            ? gpuBox()
            : item === 'parcel'
              ? label(this.game.assets.model(item))
              : this.game.assets.model(item);
      this.carried.position.set(0, 0.92, 0.42);
      this.carried.scale.setScalar(
        item === 'beacon'
          ? 0.62
          : item === 'letter' || item === 'gpu'
            ? 1
            : 0.7,
      );
      r.load =
        new THREE.Box3()
          .setFromObject(this.carried)
          .getSize(new THREE.Vector3()).x / 2;
      r.root.add(this.carried);
      r.carrying = true;
    } else if (!on && this.carried) this.dropItem();
  }
  /** Gives whatever is being carried to the person at the door. */
  private handOver(x: number, z: number) {
    const i = this.carried;
    this.carried = null;
    this.dropItem();
    this.game.customers.deliver(i, x, z);
  }
  private dropItem() {
    this.carried?.removeFromParent();
    this.carried = null;
    this.game.player.rig.carrying = this.game.partner.rig.carrying = false;
  }
}
/** What the band van carries on its roof: four horns and a row of lamps. */
export function loudspeakers(): THREE.Object3D {
  const g = new THREE.Group(),
    brass = new THREE.MeshStandardMaterial({
      color: 0xc89a3a,
      metalness: 0.7,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
    y = 1.93;
  for (const [x, z, turn] of [
    [-0.55, 0.9, 0],
    [0.55, 0.9, 0],
    [-0.55, -1.2, Math.PI],
    [0.55, -1.2, Math.PI],
  ] as const) {
    const h = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.07, 0.85, 20, 1, true).rotateX(
        Math.PI / 2,
      ),
      brass,
    );
    h.position.set(x, y + 0.4, z);
    h.rotation.y = turn;
    h.castShadow = true;
    g.add(h);
  }
  [0xff4d4d, 0xffc83d, 0x4fd6ff, 0x7be36b, 0xff7ad9].forEach((c, i) => {
    const l = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(1.6),
      }),
    );
    l.position.set((i - 2) * 0.34, y + 0.12, 1.45);
    g.add(l);
  });
  return g;
}
/** A white envelope with a stamp, held flat. */
function envelope(): THREE.Object3D {
  const g = new THREE.Group(),
    part = (
      w: number,
      d: number,
      y: number,
      x: number,
      z: number,
      c: number,
    ) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.006, d),
        new THREE.MeshStandardMaterial({color: c, roughness: 0.9}),
      );
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
    };
  part(0.26, 0.17, 0.1, 0, 0, 0xf3ead6);
  part(0.035, 0.045, 0.105, 0.1, -0.05, 0xb8432f);
  part(0.12, 0.012, 0.105, -0.02, 0.02, 0x4a5a78);
  g.rotation.x = 0.45;
  return g;
}
export const nearestMailbox = (x: number, z: number) =>
  MAILBOXES.reduce((a, b) =>
    Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b,
  );
export const LANDING = S;
