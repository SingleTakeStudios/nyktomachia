import {Action} from './enums.ts';
const KEYS: Record<string, Action[]> = {
  Space: [Action.Jump, Action.Handbrake],
  ShiftLeft: [Action.Run, Action.Nitro],
  ShiftRight: [Action.Run, Action.Nitro],
  KeyC: [Action.Roll],
  KeyE: [Action.Use],
  KeyF: [Action.Use],
  KeyR: [Action.Reload, Action.Radio],
  KeyG: [Action.Grenade],
  KeyQ: [Action.Overdrive],
  Tab: [Action.Swap],
  KeyM: [Action.Map],
  Escape: [Action.Pause],
  KeyP: [Action.Pause],
  KeyH: [Action.Horn],
  Digit1: [Action.Weapon1],
  Digit2: [Action.Weapon2],
  Digit3: [Action.Weapon3],
  Digit4: [Action.Weapon4],
  Digit5: [Action.Weapon5],
  KeyX: [Action.Orders],
  ControlLeft: [Action.Hyper],
  ControlRight: [Action.Hyper],
  KeyV: [Action.Hyper],
};
const PAD: Partial<Record<number, Action[]>> = {
  0: [Action.Jump, Action.Handbrake],
  1: [Action.Roll, Action.Nitro],
  2: [Action.Reload, Action.Radio, Action.Hyper],
  3: [Action.Use],
  4: [Action.Previous],
  5: [Action.Grenade],
  8: [Action.Map],
  9: [Action.Pause],
  10: [Action.Run],
  11: [Action.Overdrive],
  12: [Action.Swap],
  13: [Action.Orders],
  14: [Action.Horn],
  15: [Action.Next],
};

/** Keyboard + mouse + gamepad merged into one device-neutral state, sampled once per frame. */
export class Input {
  moveX = 0;
  moveY = 0;
  lookX = 0;
  lookY = 0;
  fire = false;
  aim = false;
  throttle = 0;
  steer = 0;
  usingPad = false;
  enabled = true;
  locked = false;
  /** The page is about to change on purpose. */ leaving = false;
  private keys = new Set<string>();
  private held = new Set<Action>();
  private hit = new Set<Action>();
  private queued = new Set<Action>();
  private mdx = 0;
  private mdy = 0;
  private buttons = 0;
  private padPrev = new Set<number>();
  private canvas: HTMLElement;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    addEventListener('keydown', e => {
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code))
        e.preventDefault();
      if (e.ctrlKey && this.locked) e.preventDefault(); // Ctrl is a flying key: no saving, bookmarking or searching
      if (e.repeat) return;
      this.keys.add(e.code);
      this.usingPad = false;
      for (const a of KEYS[e.code] ?? []) this.queued.add(a);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('beforeunload', e => {
      if (
        this.locked &&
        !this.leaving &&
        (this.keys.has('ControlLeft') || this.keys.has('ControlRight'))
      )
        e.preventDefault();
    }); // Ctrl+W closes the tab in some browsers: ask first
    addEventListener('blur', () => {
      this.keys.clear();
      this.buttons = 0;
    });
    addEventListener('mousemove', e => {
      if (this.locked) {
        this.mdx += e.movementX;
        this.mdy += e.movementY;
      }
    });
    canvas.addEventListener('mousedown', e => {
      if (!this.locked) this.lock();
      else this.buttons |= 1 << e.button;
    });
    addEventListener('mouseup', e => {
      this.buttons &= ~(1 << e.button);
    });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener(
      'wheel',
      e => {
        if (!this.locked) return;
        if (e.ctrlKey) e.preventDefault();
        this.queued.add(e.deltaY > 0 ? Action.Next : Action.Previous);
      },
      {passive: false},
    );
    document.addEventListener('pointerlockchange', () => {
      const now = document.pointerLockElement === canvas;
      if (this.locked && !now && this.enabled) this.queued.add(Action.Pause); // browser swallowed Esc
      this.locked = now;
      this.buttons = 0;
    });
  }
  /** Browsers refuse the mouse for about a second after Esc has freed it, so a refusal is tried once more. */
  lock(again = true) {
    if (this.enabled && !this.locked)
      void (
        this.canvas.requestPointerLock() as unknown as Promise<void> | undefined
      )?.catch?.(() => {
        if (again) setTimeout(() => this.lock(false), 1300);
      });
  }
  /** Forgets presses that were meant for a menu, so the key that closes one does not also act in the game. */
  flush() {
    this.queued.clear();
    this.hit.clear();
  }
  unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  update(dt: number, sens: number, invertY: boolean) {
    const k = (c: string) => (this.keys.has(c) ? 1 : 0);
    this.hit = this.queued;
    this.queued = new Set();
    this.held.clear();
    for (const c of this.keys) for (const a of KEYS[c] ?? []) this.held.add(a);
    this.moveX =
      Math.max(k('KeyD'), k('ArrowRight')) -
      Math.max(k('KeyA'), k('ArrowLeft'));
    this.moveY =
      Math.max(k('KeyW'), k('ArrowUp')) - Math.max(k('KeyS'), k('ArrowDown'));
    this.throttle = this.moveY;
    this.steer = this.moveX;
    this.lookX = this.mdx * 0.0023 * sens;
    this.lookY = this.mdy * 0.0023 * sens;
    this.mdx = this.mdy = 0;
    this.fire = (this.buttons & 1) !== 0;
    this.aim = (this.buttons & 4) !== 0;
    const pad = navigator
      .getGamepads?.()
      .find(p => p?.connected && p.mapping === 'standard');
    if (pad) {
      const dz = (v: number) =>
        Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84;
      const [lx, ly, rx, ry] = [0, 1, 2, 3].map(i => dz(pad.axes[i] ?? 0)) as [
        number,
        number,
        number,
        number,
      ];
      const lt = pad.buttons[6]?.value ?? 0,
        rt = pad.buttons[7]?.value ?? 0;
      if (
        lx ||
        ly ||
        rx ||
        ry ||
        lt > 0.1 ||
        rt > 0.1 ||
        pad.buttons.some(b => b.pressed)
      )
        this.usingPad = true;
      if (this.usingPad) {
        this.moveX = lx;
        this.moveY = -ly;
        this.steer = lx;
        this.throttle = rt - lt;
        this.lookX += rx * Math.abs(rx) * 3.4 * dt * sens;
        this.lookY += ry * Math.abs(ry) * 2.4 * dt * sens;
        this.fire ||= rt > 0.4;
        this.aim ||= lt > 0.4;
        pad.buttons.forEach((b, i) => {
          for (const a of PAD[i] ?? []) {
            if (b.pressed) {
              this.held.add(a);
              if (!this.padPrev.has(i)) this.hit.add(a);
            }
          }
          if (b.pressed) this.padPrev.add(i);
          else this.padPrev.delete(i);
        });
      }
    }
    if (invertY) this.lookY *= -1;
    if (!this.enabled) {
      this.moveX =
        this.moveY =
        this.lookX =
        this.lookY =
        this.throttle =
        this.steer =
          0;
      this.fire = this.aim = false;
    }
  }
  down(a: Action) {
    return this.enabled && this.held.has(a);
  }
  pressed(a: Action) {
    return this.hit.has(a) && (this.enabled || a === 'pause' || a === 'map');
  }
  /** For automated tests. */
  simulate(code: string, down: boolean) {
    if (down) {
      this.keys.add(code);
      for (const a of KEYS[code] ?? []) this.queued.add(a);
    } else this.keys.delete(code);
  }
}
