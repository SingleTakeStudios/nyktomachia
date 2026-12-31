import music from '../config/music.json' with {type: 'json'};
import sounds from '../config/sounds.json' with {type: 'json'};
import type {Vector3} from 'three';
import type {Settings} from '../core/save.ts';
import {clamp} from '../core/math.ts';

/** Loop lengths of the unpadded songs; MP3 adds silence, so loop points are explicit. */
const LOOPS: Record<string, number> = music.loops;
/** Some effects were recorded more than once (`rifle`, `rifle2`, …), so that a burst is not the same shot again and again. */
const TAKES: Record<string, number> = sounds.takes;
/** Exact lengths of the sounds that repeat. */
const REPEATS: Record<string, number> = sounds.loops;
/** What a vehicle's engine sounds like. */
export enum Motor {
  Car,
  Bike,
  Van,
  Heavy,
}
const take = (name: string, n: number) => (n > 1 ? `${name}${n}` : name);

/** WebAudio mixer: music with crossfades, ducked under voice; pooled positional effects; synthesised engines. */
export class Audio {
  readonly ctx = new AudioContext();
  private master = this.ctx.createGain();
  private music = this.ctx.createGain();
  private duck = this.ctx.createGain();
  private voice = this.ctx.createGain();
  private sfx = this.ctx.createGain();
  private wool = this.ctx.createBiquadFilter();
  private soft = this.ctx.createGain();
  private still = -1;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private song: {
    name: string;
    gain: GainNode;
    src: AudioBufferSourceNode;
  } | null = null;
  private wanted = '';
  private listener = {x: 0, y: 0, z: 0, rx: 1, rz: 0};
  private engine: {
    osc: OscillatorNode;
    osc2: OscillatorNode;
    gain: GainNode;
    filter: BiquadFilterNode;
  } | null = null;
  private skid: GainNode | null = null;
  private ear = this.ctx.createAnalyser();
  private heard = new Float32Array(2048);
  /** The line that is being spoken: `at` is when its first word was, or would have been, on the clock of `ctx`. */
  private speaking: {
    buffer: AudioBuffer;
    src: AudioBufferSourceNode | null;
    at: number;
    /** Seconds already heard when the game was paused. */ heard: number;
  } | null = null;
  private held = false;
  /** Counts the lines, so that one that was still loading when it was cut off stays silent. */ private turn = 0;
  private recent = new Map<string, number>();

  constructor() {
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.ratio.value = 8;
    this.master.connect(limiter).connect(this.ctx.destination);
    this.music.connect(this.duck).connect(this.master);
    this.voice.connect(this.master);
    this.wool.type = 'lowpass';
    this.wool.frequency.value = 20000;
    this.sfx.connect(this.wool).connect(this.soft).connect(this.master);
    const wake = () => void this.ctx.resume();
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake);
  }
  apply(s: Settings) {
    this.master.gain.value = s.master;
    this.music.gain.value = s.music * 0.6;
    this.voice.gain.value = s.voice * 1.25;
    this.sfx.gain.value = s.sfx * 0.7;
  }
  /** 0 is the world as it sounds; at 1 every effect comes from far away, through wool. */
  muffle(k: number) {
    if (Math.abs(k - this.still) < 0.01) return;
    this.still = k;
    const t = this.ctx.currentTime;
    this.wool.frequency.setTargetAtTime(20000 * (900 / 20000) ** k, t, 0.1);
    this.soft.gain.setTargetAtTime(1 - 0.5 * k, t, 0.1);
  }
  private buffer(path: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(path);
    if (!p)
      this.buffers.set(
        path,
        (p = fetch(`audio/${path}.mp3`)
          .then(r =>
            r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`)),
          )
          .then(b => this.ctx.decodeAudioData(b))
          .catch(e => {
            console.warn(`Audio "${path}" unavailable:`, e);
            return null;
          })),
      );
    return p;
  }
  preload(names: string[]) {
    for (const n of names)
      for (let i = 1; i <= (TAKES[n] ?? 1); i++)
        void this.buffer(`sfx/${take(n, i)}`);
  }

  playMusic(name: string, fade = 1.6) {
    if (this.wanted === name) return;
    this.wanted = name;
    const old = this.song,
      t = this.ctx.currentTime;
    this.song = null;
    if (old) {
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0, t, fade / 3);
      old.src.stop(t + fade * 2);
    }
    if (!name) return;
    void this.buffer(`music/${name}`).then(b => {
      if (!b || this.wanted !== name) return;
      const src = this.ctx.createBufferSource(),
        gain = this.ctx.createGain(),
        pad = Math.max(0, Math.min(0.06, b.duration - LOOPS[name]!));
      src.buffer = b;
      src.loop = true;
      src.loopStart = pad / 2;
      src.loopEnd = Math.min(b.duration, pad / 2 + LOOPS[name]!);
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, this.ctx.currentTime, fade / 3);
      src.connect(gain).connect(this.music);
      src.start();
      this.song = {name, gain, src};
    });
  }
  get currentMusic() {
    return this.wanted;
  }

  setListener(p: Vector3, rightX: number, rightZ: number) {
    this.listener = {x: p.x, y: p.y, z: p.z, rx: rightX, rz: rightZ};
  }
  play(
    name: string,
    opts: {
      at?: Vector3;
      vol?: number;
      rate?: number;
      range?: number;
      gap?: number;
    } = {},
  ) {
    const now = this.ctx.currentTime;
    if (now - (this.recent.get(name) ?? -1) < (opts.gap ?? 0.03)) return;
    let vol = opts.vol ?? 1,
      pan = 0;
    if (opts.at) {
      const dx = opts.at.x - this.listener.x,
        dz = opts.at.z - this.listener.z,
        d = Math.hypot(dx, dz, opts.at.y - this.listener.y),
        range = opts.range ?? 140;
      if (d > range) return;
      vol *= (1 - d / range) ** 2;
      pan =
        clamp(
          (dx * this.listener.rx + dz * this.listener.rz) / (d + 4),
          -1,
          1,
        ) * 0.8;
    }
    this.recent.set(name, now);
    void this.buffer(
      `sfx/${take(name, 1 + Math.floor(Math.random() * (TAKES[name] ?? 1)))}`,
    ).then(b => {
      if (!b) return;
      const s = this.ctx.createBufferSource(),
        g = this.ctx.createGain(),
        p = this.ctx.createStereoPanner();
      s.buffer = b;
      s.playbackRate.value = (opts.rate ?? 1) * (0.95 + Math.random() * 0.1);
      g.gain.value = vol;
      p.pan.value = pan;
      s.connect(g).connect(p).connect(this.sfx);
      s.start();
    });
  }

  private beds = new Map<
    string,
    {gain: GainNode; src: AudioBufferSourceNode | null}
  >();
  /** A sound that goes on and on, at this loudness; 0 fades it out. It is only fetched once it is wanted. */
  bed(name: string, vol: number, rate = 1, quick = false) {
    let b = this.beds.get(name);
    const t = this.ctx.currentTime;
    if (!b) {
      if (vol <= 0) return;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.sfx);
      const made: {gain: GainNode; src: AudioBufferSourceNode | null} = {
        gain,
        src: null,
      };
      this.beds.set(name, (b = made));
      void this.buffer(`sfx/${name}`).then(d => {
        if (!d) return;
        const s = this.ctx.createBufferSource(),
          L = REPEATS[name]!,
          pad = Math.max(0, d.duration - L) / 2;
        s.buffer = d;
        s.loop = true;
        s.loopStart = pad;
        s.loopEnd = pad + L;
        s.connect(gain);
        s.start(0, pad);
        made.src = s;
      });
    }
    b.gain.gain.setTargetAtTime(vol, t, quick ? 0.12 : 0.8);
    b.src?.playbackRate.setTargetAtTime(rate, t, 0.1);
  }

  /** Plays a voice clip and resolves with its duration once it starts; music ducks underneath. */
  async say(file: string): Promise<number> {
    this.hush();
    const turn = this.turn,
      b = await this.buffer(`voice/${file}`);
    if (!b || turn !== this.turn) return 0;
    this.speaking = {buffer: b, src: null, at: 0, heard: 0};
    if (!this.held) this.speak();
    return b.duration;
  }
  /** Plays what is left of the line. */
  private speak() {
    const l = this.speaking,
      t = this.ctx.currentTime;
    if (!l || l.heard >= l.buffer.duration) return;
    const s = this.ctx.createBufferSource();
    s.buffer = l.buffer;
    s.connect(this.voice);
    s.connect(this.ear);
    s.start(0, l.heard);
    l.src = s;
    l.at = t - l.heard;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setTargetAtTime(0.35, t, 0.1);
    this.duck.gain.setTargetAtTime(1, l.at + l.buffer.duration, 0.4);
  }
  /** While the game stands still nobody talks. Afterwards the line goes on where it stopped. */
  hold(on: boolean) {
    if (on === this.held) return;
    this.held = on;
    const l = this.speaking,
      t = this.ctx.currentTime;
    if (!l) return;
    if (!on) {
      this.speak();
      return;
    }
    if (!l.src) return;
    l.heard = t - l.at;
    this.cut();
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setTargetAtTime(1, t, 0.2);
  }
  /** How loud the voice is at this moment, 0 to 1, whatever the volume is set to: mouths move with it. Null while no sound can be heard at all. */
  mouth(): number | null {
    if (this.ctx.state !== 'running') return null;
    this.ear.getFloatTimeDomainData(this.heard);
    let e = 0;
    for (const x of this.heard) e += x * x;
    return Math.min(1, Math.sqrt(e / this.heard.length) * 7);
  }
  hush() {
    this.turn++;
    this.cut();
    this.speaking = null;
  }
  private cut() {
    try {
      this.speaking?.src?.stop();
    } catch {
      /* already ended */
    }
    if (this.speaking) this.speaking.src = null;
  }

  private jet: {
    gain: GainNode;
    low: BiquadFilterNode;
    whine: OscillatorNode;
    tone: GainNode;
  } | null = null;
  /** Jet engine, `thrust` 0-1; pass null to stop. A recorded cockpit and afterburner over filtered noise and a thin whine from the turbine. Without `real` it is only the wind of a long fall. */
  setJet(thrust: number | null, real = false) {
    const on = real && thrust !== null,
      p = thrust ?? 0;
    this.bed('jet', on ? 0.45 + p * 0.3 : 0, 0.85 + p * 0.35, true);
    this.bed(
      'burner',
      on ? clamp((p - 0.55) / 0.45, 0, 1) * 0.75 : 0,
      0.95 + p * 0.1,
      true,
    );
    const t = this.ctx.currentTime;
    if (!this.jet) {
      if (thrust === null) return;
      const n = this.ctx.sampleRate * 2,
        b = this.ctx.createBuffer(1, n, this.ctx.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(),
        low = this.ctx.createBiquadFilter(),
        gain = this.ctx.createGain(),
        whine = this.ctx.createOscillator(),
        tone = this.ctx.createGain();
      src.buffer = b;
      src.loop = true;
      low.type = 'lowpass';
      gain.gain.value = tone.gain.value = 0;
      whine.type = 'triangle';
      src.connect(low).connect(gain).connect(this.sfx);
      whine.connect(tone).connect(this.sfx);
      src.start();
      whine.start();
      this.jet = {gain, low, whine, tone};
    }
    const j = this.jet,
      k = thrust ?? 0;
    j.gain.gain.setTargetAtTime(
      thrust === null ? 0 : (0.16 + k * 0.3) * (real ? 0.4 : 1),
      t,
      0.15,
    );
    j.low.frequency.setTargetAtTime(260 + k * k * 1900, t, 0.2);
    j.whine.frequency.setTargetAtTime(900 + k * 1500, t, 0.3);
    j.tone.gain.setTargetAtTime(thrust === null ? 0 : 0.012, t, 0.2);
  }
  /** rpm 0-1, load 0-1; pass null to stop. */
  setEngine(rpm: number | null, load = 0, motor = Motor.Car, skid = 0) {
    const bike = motor === Motor.Bike,
      r = rpm ?? 0,
      off = rpm === null;
    this.bed(
      'van',
      !off && motor === Motor.Van ? 0.5 + load * 0.4 : 0,
      0.9 + r * 1.2,
      true,
    );
    this.bed(
      'heavy',
      !off && motor === Motor.Heavy ? 0.5 + load * 0.4 : 0,
      0.75 + r * 0.8,
      true,
    );
    const t = this.ctx.currentTime;
    if (!this.engine) {
      if (rpm === null) return;
      const osc = this.ctx.createOscillator(),
        osc2 = this.ctx.createOscillator(),
        filter = this.ctx.createBiquadFilter(),
        gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'square';
      filter.type = 'lowpass';
      gain.gain.value = 0;
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(this.sfx);
      osc.start();
      osc2.start();
      this.engine = {osc, osc2, gain, filter};
      this.skid = this.ctx.createGain();
      this.skid.gain.value = 0;
      this.skid.connect(this.sfx);
      void this.buffer('sfx/skid').then(b => {
        if (!b) return;
        const s = this.ctx.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.connect(this.skid!);
        s.start();
      });
    }
    const e = this.engine,
      f = (bike ? 62 : 38) + (rpm ?? 0) * (bike ? 190 : 105);
    e.osc.frequency.setTargetAtTime(f, t, 0.06);
    e.osc2.frequency.setTargetAtTime(f * 0.502, t, 0.06);
    e.filter.frequency.setTargetAtTime(
      240 + (rpm ?? 0) * 900 + load * 700,
      t,
      0.08,
    );
    e.gain.gain.setTargetAtTime(
      rpm === null
        ? 0
        : (0.075 + load * 0.07) *
            (motor === Motor.Van || motor === Motor.Heavy ? 0.35 : 1),
      t,
      0.12,
    );
    this.skid!.gain.setTargetAtTime(clamp(skid, 0, 1) * 0.3, t, 0.05);
  }
}
