type Keyboard = {lock?(keys: string[]): Promise<void>; unlock?(): void};

/** Full screen, switched from the menus. A flight to another city reloads the page and with it the browser leaves full screen, so the wish is remembered and granted at the next click or key. */
export class FullScreen {
  private static readonly WISH = 'nyktomachia.fullscreen';
  /** The browser would otherwise leave full screen on Esc, which is the pause key, and close the tab on Ctrl+W, which is hyper speed. Only Chrome and Edge can hand these keys over. */
  private static readonly KEYS = ['Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
  /** The page is on its way out. */
  private going = false;

  /** `changed` runs whenever full screen begins or ends, by whatever means. */
  constructor(changed: () => void) {
    if (!this.possible) return;
    addEventListener('pagehide', () => {
      this.going = true;
    });
    addEventListener('beforeunload', () => {
      this.going = true;
      setTimeout(() => {
        this.going = false;
      }, 1500);
    }); // they may still decide to stay
    document.addEventListener('fullscreenchange', () => {
      if (!this.on) {
        this.keyboard?.unlock?.();
        if (!this.going) sessionStorage.removeItem(FullScreen.WISH);
      }
      changed();
    });
    const again = (e: Event) => {
      if (
        sessionStorage.getItem(FullScreen.WISH) &&
        !this.on &&
        !(e.target as HTMLElement | null)?.closest?.('[data-act=full]')
      )
        void this.fill();
    };
    addEventListener('pointerup', again);
    addEventListener('keydown', e => {
      if (e.code !== 'Escape' && !e.repeat) again(e);
    });
  }
  get possible(): boolean {
    return document.fullscreenEnabled === true;
  }
  get on(): boolean {
    return document.fullscreenElement !== null;
  }
  /** What the button does next, in English. */
  get label(): string {
    return this.on ? 'Leave full screen' : 'Full screen';
  }
  toggle(): void {
    if (this.on) {
      sessionStorage.removeItem(FullScreen.WISH);
      void document.exitFullscreen();
    } else {
      sessionStorage.setItem(FullScreen.WISH, '1');
      void this.fill();
    }
  }

  private get keyboard(): Keyboard | undefined {
    return (navigator as Navigator & {keyboard?: Keyboard}).keyboard;
  }
  private async fill(): Promise<void> {
    try {
      await document.documentElement.requestFullscreen({navigationUI: 'hide'});
      await this.keyboard?.lock?.(FullScreen.KEYS);
    } catch {
      /* the browser said no: they can press the button again */
    }
  }
}
