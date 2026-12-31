// Every fixed set of names in the game. The values are written into saves, asset names and JSON, so a value must never change; the member names may.

/** The places of the story, in the order they are visited. */
export enum RegionId {
  Island = 'island',
  Athens = 'athens',
  Thessaloniki = 'thessaloniki',
  Serres = 'serres',
  Xanthi = 'xanthi',
  Istanbul = 'istanbul',
  Moscow = 'moscow',
  Tbilisi = 'tbilisi',
  Dubai = 'dubai',
  Mumbai = 'mumbai',
  Shanghai = 'shanghai',
  Tokyo = 'tokyo',
  Sydney = 'sydney',
  Antarctica = 'antarctica',
  Rio = 'rio',
  SanFrancisco = 'sanfrancisco',
  NewYork = 'newyork',
  London = 'london',
  Paris = 'paris',
  CapeTown = 'capetown',
  Nairobi = 'nairobi',
  Cairo = 'cairo',
  /** Athens again, to leave for space. */
  AthensAgain = 'athens2',
  Harbour = 'harbour',
  Factory = 'factory',
  Capital = 'capital',
  /** Athens once more, when it is all over. */ Home = 'home',
}
export enum HeroId {
  Danae = 'danae',
  Nikos = 'nikos',
}
export enum Language {
  English = 'en',
  Greek = 'el',
}
export enum DifficultyId {
  Story = 'story',
  Normal = 'normal',
  Hard = 'hard',
  Titan = 'titan',
}
export enum QualityLevel {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
}
/** What a key, a mouse button or a pad button does. */
export enum Action {
  Jump = 'jump',
  Run = 'run',
  Roll = 'roll',
  Use = 'use',
  Reload = 'reload',
  Grenade = 'grenade',
  Overdrive = 'overdrive',
  Swap = 'swap',
  Map = 'map',
  Pause = 'pause',
  Horn = 'horn',
  Radio = 'radio',
  Next = 'next',
  Previous = 'prev',
  Weapon1 = 'w1',
  Weapon2 = 'w2',
  Weapon3 = 'w3',
  Weapon4 = 'w4',
  Weapon5 = 'w5',
  Orders = 'orders',
  Handbrake = 'handbrake',
  Nitro = 'nitro',
  Hyper = 'hyper',
}
export enum WeaponId {
  Pistol = 'pistol',
  Rifle = 'rifle',
  Shotgun = 'shotgun',
  Launcher = 'launcher',
  Arc = 'arc',
}
/** What can lie on the ground besides a weapon. */
export enum Supply {
  Medkit = 'medkit',
  Ammo = 'ammo',
  Armor = 'armor',
  Grenade = 'grenade',
}
export enum AlienKind {
  Grunt = 'grunt',
  Brute = 'brute',
  Drone = 'drone',
  Walker = 'walker',
  Titan = 'titan',
  Mite = 'mite',
  Stalker = 'stalker',
  Lancer = 'lancer',
  Warden = 'warden',
  Colossus = 'colossus',
  Kaiju = 'kaiju',
}
/** Who did the damage. */
export enum Source {
  Player = 'player',
  Partner = 'partner',
  Ally = 'ally',
  None = 'none',
}
/** What the jet is up against: a shield it has no answer to yet, the shield's generators, the bare core, or the fighters that are left. */
export enum AirStage {
  Probe = 'probe',
  Shield = 'shield',
  Core = 'core',
  Fighters = 'fighters',
}
/** What is underfoot. */
export enum Ground {
  Asphalt = 'asphalt',
  Stone = 'stone',
  Grass = 'grass',
  Dirt = 'dirt',
  Sand = 'sand',
  Rock = 'rock',
  Water = 'water',
  Metal = 'metal',
  Slime = 'slime',
}
/** Places the left hand visits during a reload. The belt is on the body, the rest are on the gun. */
export enum HandPlace {
  Fore = 'fore',
  Belt = 'belt',
  Port = 'port',
  Out = 'out',
  Bolt = 'bolt',
  Pulled = 'pulled',
}
export enum Grasp {
  Under = 'under',
  Over = 'over',
  Side = 'side',
}
/** What the page is doing. */
export enum AppMode {
  Boot = 'boot',
  Menu = 'menu',
  Play = 'play',
}
/** The screens of the menu. */
export enum ScreenId {
  Gifts = 'gifts',
  Logo = 'logo',
  Journey = 'journey',
  Main = 'main',
  Hero = 'hero',
  Settings = 'settings',
  About = 'about',
  Missions = 'missions',
  Pause = 'pause',
  Map = 'map',
  World = 'world',
  Shop = 'shop',
  Fail = 'fail',
  Credits = 'credits',
  Error = 'error',
}
/** What a mark on the map and the radar stands for. */
export enum MarkerKind {
  Goal = 'goal',
  Start = 'start',
  Job = 'job',
  Danger = 'danger',
}
/** The small alien missions after the war. */
export enum EncounterKind {
  Nest = 'nest',
  Raid = 'raid',
  Ambush = 'ambush',
  Pod = 'pod',
}
/** What the jet can lock on to. */
export enum TargetKind {
  Saucer = 'saucer',
  Fighter = 'fighter',
  Generator = 'generator',
  Core = 'core',
  Small = 'small',
}
/** What flies through the air on foot missions. */
export enum ShotKind {
  Plasma = 'plasma',
  Grenade = 'grenade',
  Shell = 'shell',
}
/** Where in the last mothership the couple are. */
export enum DeckPlace {
  Hull = 'hull',
  Inside = 'inside',
}
/** The animals of Nairobi. */
export enum AnimalKind {
  Elephant = 'elephant',
  Zebra = 'zebra',
  Giraffe = 'giraffe',
  Lion = 'lion',
  Rhino = 'rhino',
}
