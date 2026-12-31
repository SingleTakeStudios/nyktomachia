import {Action, AlienKind, HeroId, Source, WeaponId} from './core/enums.ts';
import upgrades from './config/upgrades.json' with {type: 'json'};
import music from './config/music.json' with {type: 'json'};
import {givenAt, outfit, perks} from './story/gifts.ts';
import {laserAt} from './combat/lasers.ts';
import {Drift} from './world/shanghai/drift.ts';
import {Memory} from './world/tokyo/memory.ts';
import {Compass} from './world/sydney/compass.ts';
import {Cold} from './world/antarctica/cold.ts';
import {Faces} from './world/rio/faces.ts';
import {Reach} from './world/sanfrancisco/reach.ts';
import {Ceiling} from './world/newyork/ceiling.ts';
import {Calls} from './world/london/calls.ts';
import {Parted} from './world/paris/parted.ts';
import {Calm} from './world/capetown/calm.ts';
import './entities/kin.ts';
import {Herd} from './world/nairobi/herd.ts';
import {Ambience} from './world/ambience.ts';
import {Penguins} from './world/capetown/penguins.ts';
import {Stars} from './world/cairo/stars.ts';
import type {CityEffect} from './world/cityEffect.ts';
import {Orbit} from './world/orbit.ts';
import {Tide} from './world/mumbai/tide.ts';
import {Heights} from './world/dubai/heights.ts';
import {locker} from './world/livery.ts';
import * as THREE from 'three';
import {Audio} from './audio/audio.ts';
import {AirWar} from './combat/airWar.ts';
import {Combat} from './combat/combat.ts';
import {Fx} from './combat/fx.ts';
import {Pickups} from './combat/pickups.ts';
import {Arsenal} from './combat/weapons.ts';
import {moor} from './world/ferry.ts';
import {
  ATHENS,
  LIFTOFF,
  STORY,
  THEIRS,
  CITY,
  HEROES,
  MOSCOW,
  REGION,
  DUBAI,
  MUMBAI,
  SHANGHAI,
  TOKYO,
  SYDNEY,
  ANTARCTICA,
  RIO,
  SANFRANCISCO,
  NEWYORK,
  LONDON,
  PARIS,
  CAPETOWN,
  NAIROBI,
  CAIRO,
  TBILISI,
  WAR,
  atWar,
  inUniform,
  local,
  regionOf,
} from './config.ts';
import type {Assets} from './core/assets.ts';
import {CameraRig} from './core/camera.ts';
import {EventBus} from './core/events.ts';
import type {Input} from './core/input.ts';
import {DIFFICULTY} from './core/difficulty.ts';
import {clamp, damp} from './core/math.ts';
import type {Renderer} from './core/renderer.ts';
import {passedDoors} from './world/links.ts';
import {saves, type SaveData, type Settings} from './core/save.ts';
import {ALIENS, AlienSystem} from './entities/aliens.ts';
import {Hero} from './entities/hero.ts';
import {PartnerBrain} from './entities/partner.ts';
import {Pedestrians} from './entities/pedestrians.ts';
import {PlayerBrain} from './entities/playerBrain.ts';
import {separate} from './entities/crowd.ts';
import {Customers} from './entities/customers.ts';
import type {Foe} from './entities/foe.ts';
import type {Npc} from './entities/npc.ts';
import {Squad} from './entities/squad.ts';
import {VehicleSystem, type Vehicle} from './entities/vehicles.ts';
import {euros, t} from './i18n/i18n.ts';
import type {SceneId} from './story/cutscenes.ts';
import {lips} from './entities/human.ts';
import {Borders} from './story/borders.ts';
import {Encounters} from './story/encounters.ts';
import {Career} from './story/career.ts';
import {MissionRunner} from './story/runner.ts';
import {Scenes} from './story/scenes.ts';
import {VoiceDirector} from './story/voice.ts';
import {Hud} from './ui/hud.ts';
import {MAILBOXES, SITES, site} from './world/layout.ts';
import {StillZones} from './world/stillness.ts';
import {Footsteps} from './audio/footsteps.ts';
import {GROUNDS} from './world/surface.ts';
import {ShipDeck} from './world/shipDeck.ts';
import {WarZone} from './world/warZone.ts';
import type {World} from './world/world.ts';
import {markerVert, markerFrag} from './shaders/index.ts';

export interface UiPort {
  open: boolean;
  shop(box: (typeof MAILBOXES)[number]): void;
  /** `down` when both couriers fell, otherwise the reason in words. */ failed(
    why: string,
  ): void;
  credits(): void;
}
export const UPGRADES: Record<
  string,
  {name: string; text: string; cost: number[]}
> = upgrades;

/** Radio stations; the first is whatever the story is playing. */
const STATIONS = music.stations;
/** Songs that make way for battle music when aliens turn up by themselves. */
const CALM = new Set(music.calm);

/** Composition root: owns the systems, the update order and the few rules that span them. */
export class Game {
  readonly events = new EventBus();
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: Renderer;
  readonly assets: Assets;
  readonly world: World;
  readonly input: Input;
  readonly audio: Audio;
  readonly settings: Settings;
  readonly ui: UiPort;
  readonly still: StillZones;
  readonly fx: Fx;
  readonly combat: Combat;
  readonly air: AirWar;
  readonly war: WarZone;
  readonly deck: ShipDeck;
  readonly heights: Heights | null;
  /** Only in Mumbai. */ readonly tide: Tide | null;
  /** Only on the last visit but one to Athens. */ readonly orbit: Orbit | null;
  /** Only in Cairo. */ readonly stars: Stars | null;
  /** Only in Nairobi. */ readonly herd: Herd | null;
  /** Only in Cape Town. */ readonly calm: Calm | null;
  /** Only in Paris. */ readonly parted: Parted | null;
  /** Only in London. */ readonly calls: Calls | null;
  /** Only in New York. */ readonly ceiling: Ceiling | null;
  /** Only in San Francisco. */ readonly reach: Reach | null;
  /** Only in Rio de Janeiro. */ readonly faces: Faces | null;
  /** Only in Antarctica. */ readonly cold: Cold | null;
  /** Only in Sydney. */ readonly compass: Compass | null;
  /** Only in Tokyo. */ readonly memory: Memory | null;
  /** Only in Shanghai. */ readonly drift: Drift | null;
  /** Whichever of these this region has. */ readonly effects: readonly CityEffect[];
  readonly encounters: Encounters;
  readonly borders: Borders;
  readonly steps: Footsteps;
  readonly aliens: AlienSystem;
  readonly vehicles: VehicleSystem;
  readonly pedestrians: Pedestrians;
  readonly squad: Squad;
  readonly customers: Customers;
  readonly career: Career;
  readonly pickups: Pickups;
  readonly hud: Hud;
  readonly voice: VoiceDirector;
  readonly missions: MissionRunner;
  readonly scenes: Scenes;
  readonly cam: CameraRig;
  readonly brain: PartnerBrain;
  player: Hero;
  partner: Hero;
  arsenal = new Arsenal();
  cash = 0;
  bond = 0;
  overdrive = 0;
  time = 0;
  invaded = false;
  cinematic = false;
  prompt = '';
  upgrades: Record<string, number> = {};
  visited = new Set<string>();
  flags = new Set<string>();
  tips = new Set<string>();
  stats: Record<string, number> = {kills: 0, deliveries: 0, seconds: 0};
  private human: PlayerBrain;
  private song = '';
  private station = 0;
  private failing = 0;
  private combatHeat = 0;
  private frustum = new THREE.Frustum();
  private marker: THREE.Mesh;
  private hurtFx = 0;
  private boss = false;

  constructor(d: {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: Renderer;
    assets: Assets;
    world: World;
    input: Input;
    audio: Audio;
    settings: Settings;
    ui: UiPort;
  }) {
    this.scene = d.scene;
    this.camera = d.camera;
    this.renderer = d.renderer;
    this.assets = d.assets;
    this.world = d.world;
    this.input = d.input;
    this.audio = d.audio;
    lips.level = () => this.audio.mouth();
    this.settings = d.settings;
    this.ui = d.ui;
    this.still = new StillZones(this.scene);
    this.fx = new Fx(this.scene);
    this.fx.still = this.still;
    this.cam = new CameraRig(this);
    this.combat = new Combat(this);
    this.aliens = new AlienSystem(this);
    this.vehicles = new VehicleSystem(this);
    this.pedestrians = new Pedestrians(this);
    this.squad = new Squad(this);
    this.customers = new Customers(this);
    this.career = new Career(this);
    this.pickups = new Pickups(this);
    this.steps = new Footsteps(this);
    this.player = new Hero(this, HeroId.Danae);
    this.partner = new Hero(this, HeroId.Nikos);
    this.brain = new PartnerBrain(this);
    this.human = new PlayerBrain(this);
    this.hud = new Hud(this);
    this.voice = new VoiceDirector(this);
    this.missions = new MissionRunner(this);
    this.scenes = new Scenes(this);
    this.air = new AirWar(this);
    this.war = new WarZone(this);
    this.deck = new ShipDeck(this);
    this.heights = DUBAI ? new Heights(this) : null;
    this.tide = MUMBAI ? new Tide(this) : null;
    this.orbit = LIFTOFF ? new Orbit(this) : null;
    this.stars = CAIRO ? new Stars(this) : null;
    this.herd = NAIROBI ? new Herd(this) : null;
    this.calm = CAPETOWN ? new Calm(this) : null;
    this.parted = PARIS ? new Parted(this) : null;
    this.calls = LONDON ? new Calls(this) : null;
    this.ceiling = NEWYORK ? new Ceiling(this) : null;
    this.reach = SANFRANCISCO ? new Reach(this) : null;
    this.faces = RIO ? new Faces(this) : null;
    this.cold = ANTARCTICA ? new Cold(this) : null;
    this.compass = SYDNEY ? new Compass(this) : null;
    this.memory = TOKYO ? new Memory(this) : null;
    this.drift = SHANGHAI ? new Drift(this) : null;
    this.effects = [
      this.heights,
      this.tide,
      this.orbit,
      this.stars,
      this.herd,
      this.calm,
      this.parted,
      this.calls,
      this.ceiling,
      this.reach,
      this.faces,
      this.cold,
      this.compass,
      this.memory,
      this.drift,
      CAPETOWN ? new Penguins(this) : null,
      new Ambience(this),
    ].filter(e => e !== null);
    this.encounters = new Encounters(this);
    this.borders = new Borders(this);
    for (const m of MAILBOXES) {
      const o = this.assets.model('mailbox');
      locker(o);
      o.position.set(m.x, this.world.height(m.x, m.z), m.z);
      o.rotation.y = m.yaw;
      this.scene.add(o);
      this.world.collision.addCircle(m.x, m.z, 0.56, o.position.y + 2.3);
    }
    this.marker = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {t: {value: 0}},
        vertexShader: markerVert,
        fragmentShader: markerFrag,
      }),
    );
    this.marker.visible = false;
    this.scene.add(this.marker);
    this.events.on('alienKilled', e => {
      this.stats.kills!++;
      this.addBond(
        e.by === Source.Player ? 9 : e.by === Source.Partner ? 6 : 2,
      );
      if (e.by === Source.Player)
        this.addCash(ALIENS[e.kind as AlienKind]?.cash ?? 10, true);
    });
    this.events.on('objectDestroyed', e => {
      if (this.still.release(e.id)) {
        if (e.id === 'still_tram') this.world.clock?.go();
        this.audio.play('overdrive', {rate: 0.7});
        this.fx.shake = Math.max(this.fx.shake, 0.8);
      }
    });
    this.events.on('delivery', () => {
      this.stats.deliveries!++;
      this.addBond(15);
    });
    this.events.on('partnerRevived', () => this.addBond(20));
    this.events.on('playerHurt', e => {
      this.hurtFx = Math.min(1, this.hurtFx + e.amount * 0.03);
    });
    this.events.on('pedHit', () => {
      if (!this.invaded) {
        const fine = Math.min(this.cash, 25);
        this.cash -= fine;
        if (fine)
          this.hud.toast(
            t('Insurance claim: {pay}', {pay: euros(-fine)}),
            'bad',
          );
      }
    });
    this.audio.preload([
      'pistol',
      'rifle',
      'explosion',
      'plasma',
      'hit',
      'door',
      ...GROUNDS.flatMap(s => [1, 2, 3].map(n => `step_${s}${n}`)),
      'step_gear',
      'step_heavy',
      'land',
      'roll',
      'reload',
      'mag_out',
      'mag_in',
      'bolt',
      'hurt',
      'alien_die',
      'crash',
      'pickup',
      'ui_move',
      'ui_ok',
    ]);
  }
  /** Except on Titanomachy, every retry of the same mission quietly eases it, down to 45% damage taken, so nobody gets stuck. */
  get difficulty() {
    const d = DIFFICULTY[this.settings.difficulty],
      ease = d.mercy ? Math.max(0.45, 1 - 0.2 * this.missions.failures) : 1;
    return {
      ...d,
      damageTaken: d.damageTaken * ease,
      alienCadence: d.alienCadence / Math.sqrt(ease),
    };
  }

  // ---------- session ----------
  /** `trial` games come from the mission list and never touch the saved game. */
  start(hero: HeroId, save: SaveData | null, trial = false) {
    this.trial = trial;
    this.scenes.abort();
    if (this.world.harbour) moor(this.world.harbour.boat);
    this.deck.go(null);
    this.orbit?.set(false);
    this.heights?.reset();
    this.heights?.storm.reset();
    this.encounters.clear();
    this.missions.reset();
    this.hud.reset();
    this.fx.shake = 0;
    this.renderer.set('fade', 0);
    this.world.sky.fill = 0;
    this.still.clear();
    this.aliens.clear();
    this.pickups.clear();
    this.combat.clear();
    this.air.clear();
    this.pedestrians.clear();
    this.squad.clear();
    this.customers.clear();
    this.voice.clear();
    for (const v of [...this.vehicles.list]) this.vehicles.remove(v);
    for (const s of [...this.aliens.structures]) s.mesh.removeFromParent();
    this.aliens.structures.length = 0;
    if (this.player.id !== hero)
      [this.player, this.partner] = [this.partner, this.player];
    this.story = save?.mission ?? 0;
    outfit(this.story);
    this.arsenal = new Arsenal();
    const at = regionOf(this.story) === REGION ? save?.at : undefined;
    this.flags = new Set(at?.flags);
    this.visited = new Set(save?.visited ?? ['hq']);
    this.cash = save?.cash ?? 0;
    this.upgrades = {...save?.upgrades};
    this.bond = 0;
    this.overdrive = 0;
    this.failing = 0;
    this.cinematic = false;
    this.stats = {kills: 0, deliveries: 0, seconds: 0, ...save?.stats};
    for (const id of passedDoors(this.story)) this.stats[`down_${id}`] = 1;
    const index = local(this.story);
    this.missions.index = index;
    for (const h of [this.player, this.partner]) h.dress(inUniform(index));
    this.career.reset(save, this.story);
    this.applyHealth();
    for (const h of [this.player, this.partner]) {
      h.down = false;
      h.health = h.maxHealth;
      h.armor = 0;
      h.rig.release();
    }
    const depot = site('depot');
    this.placeCouple(
      save?.x ?? depot.x + 9,
      save?.z ?? depot.z + 29,
      -Math.PI / 2,
    );
    this.cam.pitch = -0.1;
    this.setInvasion(atWar(index), atWar(index) && index >= WAR.patrols, true);
    if (save) {
      this.world.sky.hour = save.hour;
      this.arsenal.owned = save.weapons as Arsenal['owned'];
      this.arsenal.reserve = {...save.ammo};
      for (const w of this.arsenal.owned)
        this.arsenal.loaded[w] = this.combat.specs[w].mag;
      this.arsenal.grenades = save.grenades;
      this.arsenal.unarmed = index < WAR.army;
      if (!this.arsenal.unarmed)
        this.arsenal.current = this.arsenal.owned.includes(WeaponId.Rifle)
          ? WeaponId.Rifle
          : WeaponId.Pistol;
      this.player.armor = save.armor;
    }
    if (index > 0 || !this.missions.mission) this.callVehicle('van');
    this.score(
      this.invaded ? 'dread' : index >= WAR.over ? 'radio_lofi' : 'radio_sunny',
    );
    if (CITY) this.score(ATHENS ? 'athens' : 'radio_rebetiko');
    this.missions.prepare(index);
    if (at) this.missions.resume(at);
    this.borders.reset();
  }
  trial = false;
  /** The mission they are at, counted through every region. `missions.index` counts from the first one of this region. */
  story = 0;
  /** Everything worth keeping. In the air, the place is somewhere below with ground under it. */
  snapshot(): SaveData {
    const p = this.air.flying ? this.air.refuge : this.player.pos;
    return {
      v: 2,
      hero: this.player.id,
      mission: this.story,
      region: REGION,
      x: p.x,
      z: p.z,
      hour: this.world.sky.hour,
      cash: this.cash,
      health: this.player.health,
      armor: this.player.armor,
      ammo: this.arsenal.reserve,
      weapons: this.arsenal.owned,
      grenades: this.arsenal.grenades,
      upgrades: this.upgrades,
      visited: [...this.visited],
      stats: this.stats,
      savedAt: Date.now(),
      xp: this.career.xp,
      un: this.career.un,
      at: this.missions.place,
    };
  }
  save(): boolean {
    if (this.trial) return true;
    const ok = saves.write(this.snapshot());
    if (!ok) this.hud.toast(t('This browser is blocking saves'), 'bad');
    return ok;
  }
  /** Whoever they have just helped gives them something. */
  thank() {
    const laser = laserAt(this.story);
    if (laser)
      this.hud.toast(
        t('Laser upgrade: {name}, {n}% damage', {
          name: t(laser.name),
          n: Math.round(laser.power * 100),
        }),
        'good',
      );
    const all = givenAt(this.story),
      first = all[0];
    if (!first) return;
    outfit(this.story);
    this.applyHealth();
    for (const h of [this.player, this.partner])
      if (!h.down) h.health = h.maxHealth;
    if (first.line) this.voice.say([first.line]);
    this.hud.banner(
      t(first.name),
      t('A gift from {who}. {what}.', {who: t(first.who), what: t(first.text)}),
    );
  }
  finished() {
    this.save();
    this.ui.credits();
  }
  failed(why: string) {
    if (this.failing) return;
    this.failing = 1;
    this.voice.clear();
    this.audio.play('fail');
    this.mix();
    this.ui.failed(why);
  }
  retry() {
    this.failing = 0;
    this.mix();
    for (const h of [this.player, this.partner]) {
      if (h.down) h.revive(h.maxHealth);
      h.health = h.maxHealth;
    }
    this.arsenal.refill(0.3);
    this.missions.retry();
  }

  // ---------- rules shared by systems ----------
  addCash(n: number, quiet = false) {
    if (!n) return;
    this.cash += n;
    if (!quiet) this.audio.play('cash', {vol: 0.6});
  }
  addBond(n: number) {
    if (this.overdrive > 0 || this.arsenal.unarmed) return;
    const near = this.player.pos.distanceTo(this.partner.pos) < 25 ? 1 : 0.4;
    this.bond = clamp(
      this.bond + n * near * (1 + 0.3 * (this.upgrades.bond ?? 0) + perks.bond),
      0,
      100,
    );
    if (this.bond >= 100 && !this.tips.has('od')) {
      this.tips.add('od');
      this.hud.hint(t('[Q] Bond is full. Trigger Overdrive together.'));
    }
  }
  startOverdrive() {
    if (this.bond < 100 || this.overdrive > 0) return;
    this.bond = 0;
    this.overdrive = 7;
    this.audio.play('overdrive');
    this.events.emit('overdrive', null);
    for (const h of [this.player, this.partner]) {
      if (h.down) h.revive(50);
      h.health = Math.min(h.maxHealth, h.health + 25);
    }
  }
  swapHero() {
    if (this.parted?.apart) {
      this.parted.whistle();
      return;
    }
    if (this.partner.down || this.player.rig.carrying || this.cinematic) return;
    const v = this.player.vehicle;
    if (v && (this.partner.vehicle !== v || v.spec.air)) return;
    [this.player, this.partner] = [this.partner, this.player];
    [this.player.armor, this.partner.armor] = [
      this.partner.armor,
      this.player.armor,
    ];
    if (!v) {
      this.cam.yaw = this.player.yaw;
      this.cam.snap();
    }
    this.events.emit('heroSwapped', null);
    this.audio.play('ui_ok');
    this.hud.toast(
      `${t(HEROES[this.player.id].name)}${v ? `: ${t(this.player.seat === 'driver' ? 'driving' : 'riding shotgun')}` : ''}`,
    );
  }
  applyHealth() {
    for (const h of [this.player, this.partner])
      h.maxHealth =
        100 +
        20 * (this.upgrades.vest ?? 0) +
        perks.health +
        this.career.health;
  }
  setInvasion(on: boolean, patrols: boolean, instant = false) {
    this.invaded = on;
    this.aliens.patrols = patrols;
    this.aliens.veterans = CITY;
    const sky = this.world.sky;
    sky.invasionTarget = on && !ANTARCTICA && !THEIRS ? 1 : 0;
    /* the shell stays round the sun even after the island is free */ sky.cageTarget =
      THEIRS || this.won || this.flags.has('sunfree')
        ? 0
        : !on
          ? this.missions.index >= WAR.over || this.flags.has('shipdown')
            ? 1
            : 0
          : patrols || this.missions.index >= WAR.army
            ? 1
            : 0.3;
    if (instant) {
      sky.invasion = sky.invasionTarget;
      sky.cage = sky.cageTarget;
    }
    this.scenes.setOccupied(on);
    if (instant) {
      this.world.snow?.settle();
      this.scenes.settle();
      for (const e of this.effects) e.settle?.();
    }
    if (on) this.arsenal.unarmed = this.arsenal.owned.length < 2 && !patrols;
    if (
      on &&
      !this.aliens.structures.length &&
      this.missions.index < WAR.spires
    )
      for (const s of SITES)
        if (s.id.startsWith('spire') && !this.flags.has(s.id)) {
          this.aliens.addStructure(
            s.id,
            'spire',
            s.x,
            s.z,
            MOSCOW || DUBAI ? 900 : 1500,
            3.4,
            33,
          );
          if (MOSCOW)
            this.still.add(s.id, s.x, this.world.height(s.x, s.z), s.z, 34);
        }
    if (!on) this.aliens.clear();
    this.war.set(on && !ANTARCTICA && !THEIRS);
  }
  /** Stops time round a spindle. Whatever is inside waits until somebody breaks it. */
  standstill(id: string, x: number, z: number, r: number) {
    if (id === 'still_tram') this.world.clock?.settle(false);
    this.aliens
      .addStructure(id, 'spire', x, z, 420, 1.5, 9)
      .mesh.scale.setScalar(0.27);
    this.still.add(id, x, this.world.height(x, z), z, r);
  }
  /** Clears away the bells that belong to a mission, not to a spire. */
  thaw() {
    for (const s of [...this.aliens.structures])
      if (this.still.has(s.id) && !s.id.startsWith('spire')) {
        s.mesh.removeFromParent();
        this.aliens.structures.splice(this.aliens.structures.indexOf(s), 1);
        this.still.remove(s.id);
      }
  }
  placeCouple(x: number, z: number, yaw: number) {
    this.player.teleport(x, z, yaw);
    this.partner.teleport(x + 1.8, z + 0.6, yaw);
    this.cam.yaw = yaw;
    this.cam.snap();
    this.world.prewarm(this.player.pos);
  }
  callVehicle(tag: string): Vehicle {
    if (tag === 'jet') {
      const j = this.vehicles.byTag('jet');
      if (j) this.vehicles.remove(j);
      return this.air.deliverJet();
    }
    const old = this.vehicles.list.find(v => v.tag === tag);
    if (old) this.vehicles.remove(old);
    const p = this.player.pos,
      r = this.world.roads.nearestPoint(p.x + 9, p.z + 4),
      close = r.dist < 60,
      x = close ? r.x - Math.cos(r.yaw) * r.edge.half * 0.6 : p.x + 6,
      z = close ? r.z + Math.sin(r.yaw) * r.edge.half * 0.6 : p.z + 6;
    for (const v of [...this.vehicles.list])
      if (!v.tag && !v.driver && Math.hypot(v.s.x - x, v.s.z - z) < 7)
        this.vehicles.remove(v);
    return this.vehicles.spawn(
      tag === 'bike' ? 'bike' : tag === 'patrol' ? 'police' : 'van',
      x,
      z,
      r.yaw,
      tag,
    );
  }
  nearMailbox(r: number) {
    const p = this.player.pos;
    return MAILBOXES.find(m => Math.hypot(m.x - p.x, m.z - p.z) < r) ?? null;
  }
  nearSafeZone(x: number, z: number) {
    return MAILBOXES.some(m => Math.hypot(m.x - x, m.z - z) < 45);
  }
  useMailbox(box: (typeof MAILBOXES)[number]) {
    this.visited.add(box.id);
    for (const h of [this.player, this.partner]) {
      if (h.down) h.revive(h.maxHealth);
      h.health = h.maxHealth;
    }
    this.save();
    this.audio.play('deliver');
    this.ui.shop(box);
  }
  nearestHero(p: THREE.Vector3): Hero {
    const a = this.player,
      b = this.partner;
    if (a.down) return b.down ? a : b;
    if (b.down) return a;
    return a.pos.distanceTo(p) <= b.pos.distanceTo(p) * 1.25 ? a : b;
  }
  /** Everyone who can be hurt, and the ones among them who are not the couple. */
  *foes(): Generator<Foe> {
    yield this.player;
    yield this.partner;
    yield* this.npcs();
  }
  *npcs(): Generator<Npc> {
    yield* this.pedestrians.list;
    yield* this.squad.list;
    yield* this.customers.list;
  }
  /** Who an alien goes for. The couple are worth more, above all to aliens sent by a mission. */
  nearestFoe(p: THREE.Vector3, scripted: boolean): Foe {
    const h = this.nearestHero(p);
    let best: Foe = h,
      bd = h.down ? Infinity : h.pos.distanceTo(p);
    for (const n of this.npcs()) {
      const d = n.down
        ? Infinity
        : n.pos.distanceTo(p) * (scripted ? 1.7 : 1.15);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }
  /** The peace is signed and the sun is out. Some of the aliens never signed: they still hold the walls. */
  get won() {
    return this.story >= STORY;
  }
  /** Taking a stranger's car is theft in peacetime and a gift in war. */
  /** In Tbilisi the ship has drunk every name, until the spires fall. */
  get wordless() {
    return (
      TBILISI &&
      this.missions.index < WAR.spires &&
      !['spire1', 'spire2', 'spire3'].every(s => this.flags.has(s))
    );
  }
  /** How far the aliens can see, in metres. */
  get sight() {
    return this.heights?.storm.sight ?? 110;
  }
  get canBorrow() {
    return this.invaded || this.missions.index >= WAR.army;
  }
  cameraSees(p: THREE.Vector3) {
    return this.frustum.containsPoint(p);
  }
  playScene(id: SceneId) {
    this.voice.clear();
    if (id !== 'signal') this.customers.clear();
    if (this.player.vehicle) {
      const v = this.player.vehicle;
      v.s.vx = v.s.vz = 0;
      this.player.leaveSeat();
      this.partner.leaveSeat();
    }
    return this.scenes.play(id);
  }

  // ---------- music ----------
  score(song: string) {
    this.song = song;
    this.station = 0;
    this.mix();
  }
  cycleRadio() {
    const n = STATIONS;
    this.station = (this.station + 1) % n.length;
    this.hud.toast(`${t('Radio')}: ${t(STATIONS[this.station]!.name)}`);
    this.mix();
  }
  private mix() {
    const st = STATIONS[this.station]!.song;
    this.audio.playMusic(
      this.failing
        ? 'farewell'
        : this.air.active
          ? 'boss'
          : this.aliens.boss && this.song !== 'finale'
            ? 'titan'
            : this.combatHeat > 0 && CALM.has(this.song)
              ? 'battle'
              : this.player.vehicle && st
                ? st === 'off'
                  ? ''
                  : st
                : this.song,
    );
  }

  // ---------- frame ----------
  update(real: number) {
    const slow = this.overdrive > 0 ? 0.42 : this.failing ? 0.25 : 1,
      dt = real * slow;
    this.time += dt;
    this.stats.seconds! += real;
    if (this.overdrive > 0) this.overdrive -= real;
    if (this.cinematic) {
      if (this.input.pressed(Action.Use) || this.input.pressed(Action.Jump))
        this.scenes.skip();
    }
    this.arsenal.update(dt);
    this.human.update(dt);
    this.vehicles.update(dt);
    this.player.step(this.overdrive > 0 ? dt * 1.55 : dt, this.human.intent);
    if (!this.parted?.apart) this.brain.update(dt);
    this.reach?.pull();
    this.pedestrians.update(dt);
    this.squad.update(dt);
    this.customers.update(dt);
    this.career.update(dt);
    this.aliens.update(dt);
    separate(this);
    this.combat.update(dt);
    this.air.update(dt);
    this.borders.update(dt);
    if (
      this.missions.hold &&
      !this.player.vehicle?.spec.air &&
      this.player.grounded &&
      !this.player.canopy &&
      !this.partner.canopy
    )
      this.missions.release();
    this.pickups.update(dt);
    if (!this.cinematic) this.cam.update(real);
    this.scenes.update(real);
    if (!this.failing) this.missions.update(dt);
    this.voice.update(real);
    this.fx.update(dt, this.renderer.gl.domElement.height);
    if (!this.cinematic)
      this.scenes.haze(
        clamp(1 - (this.camera.position.y - 120) / 1100, 0.4, 1) *
          Math.min(1, 2500 / Math.max(this.camera.position.y, 1)),
      ); // clearer from high up
    this.camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse,
      ),
    );
    const eye = this.scenes.inSpace ? this.player.pos : this.camera.position;
    this.world.update(dt, eye, this.cinematic ? eye : this.player.pos);
    this.war.update(dt, eye);
    this.deck.update(dt);
    for (const e of this.effects) e.update(dt);
    this.still.update(dt, this.world.glow, this.renderer.gl.domElement.height);
    this.encounters.update(dt);
    if (
      this.player.down &&
      !this.failing &&
      (this.partner.down ||
        this.player.downTime > (this.parted?.apart ? 2.5 : 16))
    )
      this.failed('down');
    this.feedback(real);
  }
  private feedback(dt: number) {
    const me = this.player,
      hot = this.aliens.list.some(
        a => a.alive && a.pos.distanceTo(me.pos) < 75,
      ),
      before = this.combatHeat > 0;
    this.combatHeat = hot ? 6 : this.combatHeat - dt;
    const boss = !!this.aliens.boss;
    if (
      before !== this.combatHeat > 0 ||
      boss !== this.boss ||
      me.vehicle ||
      this.station
    )
      this.mix();
    this.boss = boss;
    this.hurtFx = damp(
      this.hurtFx,
      me.health < me.maxHealth * 0.3
        ? 0.45 + Math.sin(this.time * 6) * 0.12
        : 0,
      3,
      dt,
    );
    this.renderer.set('hurt', this.hurtFx);
    this.renderer.set(
      'over',
      damp(this.renderer.get('over'), this.overdrive > 0 ? 1 : 0, 6, dt),
    );
    if (this.settings.cheatBond && this.overdrive <= 0 && !this.arsenal.unarmed)
      this.bond = 100;
    if (me.health < me.maxHealth * 0.3 && !me.down)
      this.audio.play('heartbeat', {gap: 0.95, vol: 0.7});
    const v = me.vehicle,
      dive = me.diving && !this.cinematic ? clamp(-me.vel.y / 75, 0, 1.2) : 0,
      rush = v?.nitro.on && !this.cinematic ? (v.input.hyper ? 1.6 : 1) : dive;
    this.renderer.set(
      'rush',
      damp(this.renderer.get('rush'), rush, rush ? 7 : 4, dt),
    );
    const jet = v?.spec.air ? v : null;
    this.audio.setJet(
      jet ? jet.flight.thrust : dive > 0.05 ? dive * 0.45 : null,
      !!jet,
    );
    if (dive) this.fx.shake = Math.max(this.fx.shake, dive * 0.12);
    if (v && !jet && v.starting < 0.2)
      this.audio.setEngine(
        clamp(
          rush * 0.3 +
            (Math.abs(v.speed) % 16) / 22 +
            (Math.abs(v.speed) / v.spec.top) * 0.45,
          0,
          1,
        ),
        Math.abs(v.input.throttle),
        v.motor,
        v.s.grounded ? v.s.slip - 0.3 : 0,
      );
    else this.audio.setEngine(null);
    this.audio.setListener(
      me.pos,
      -Math.cos(this.cam.yaw),
      Math.sin(this.cam.yaw),
    );
    const m = this.missions.goal;
    this.marker.visible = !!m && m.r > 0 && !this.cinematic;
    if (m) {
      const r = Math.min(Math.max(m.r, 1.4), 20);
      this.marker.position.set(
        m.x,
        this.world.collision.perch(m.x, m.z) - 0.3,
        m.z,
      );
      this.marker.scale.set(r, r < 3 ? 3.4 : 5, r);
      (this.marker.material as THREE.ShaderMaterial).uniforms.t!.value =
        this.time;
    }
    if (!this.cinematic) this.hud.update(dt);
  }
  /** Engines stop. Whoever is talking waits: see `Audio.hold`. */
  pauseAudio() {
    this.audio.setEngine(null);
    this.audio.setJet(null);
  }
}
