import { ATHENS, CITY, GAME_TITLE, HEROES, REGION, REGIONS, STUDIO, VERSION, WAR, travelTo, type HeroId, type RegionId } from '../config.ts';
import { DIFFICULTY, DIFFICULTY_IDS, type DifficultyId } from '../core/difficulty.ts';
import { DEFAULT_SETTINGS, loadSave, writeSettings, type SaveData, type Settings } from '../core/save.ts';
import { UPGRADES, type Game, type UiPort } from '../game.ts';
import { LANGUAGES, euros, t } from '../i18n/i18n.ts';
import { MAILBOXES } from '../world/layout.ts';
import { MISSIONS, arrival, phases, practice } from '../story/missions.ts';
import { about, credits } from './about.ts';

type Screen = 'logo' | 'main' | 'hero' | 'settings' | 'about' | 'missions' | 'pause' | 'map' | 'shop' | 'fail' | 'credits' | 'error';
const EPISODES: Record<RegionId, [name: string, about: string]> = { island: ['Episode 1: The Island', 'Back to Thalassini'], athens: ['Episode 2: Athens', 'The real streets of Athens, under the ship'], thessaloniki: ['Episode 3: Thessaloniki', 'The gulf, the White Tower, and something thirsty'] };
const $ = (id: string) => document.getElementById(id)!;
export interface UiHooks { play(hero: HeroId, save: SaveData | null, trial?: boolean): void; quit(): void; settingsChanged(): void; sound(n: 'ui_move' | 'ui_ok'): void; focus(on: boolean): void }

/** Every full-screen menu. The game sees only the small UiPort interface. */
export class Ui implements UiPort {
  screen: Screen | null = 'logo'; private back: Screen = 'main'; private hooks: UiHooks; private settings: Settings; game: Game | null = null; private box = MAILBOXES[0]!; private padT = 0; private padWas = 0;
  constructor(settings: Settings, hooks: UiHooks) {
    this.settings = settings; this.hooks = hooks; $('studio-name').textContent = STUDIO; document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b && !b.disabled) { this.hooks.sound('ui_ok'); this.act(b.dataset); } });
    document.addEventListener('pointerover', e => { const b = (e.target as HTMLElement).closest('button'); if (b && !b.contains(e.relatedTarget as Node)) this.hooks.sound('ui_move'); });
    for (const e of document.querySelectorAll<HTMLElement>(`[data-${REGION}]`)) e.dataset.t = e.dataset[REGION]!; addEventListener('keydown', e => this.key(e), true); /* before the game sees the key */ $('settings').addEventListener('input', e => this.change(e.target as HTMLInputElement)); $('settings').addEventListener('submit', e => e.preventDefault()); this.translate();
  }
  /** Fills in everything that is written once per language. */
  translate() {
    document.title = `${t(GAME_TITLE)} | ${STUDIO}`;
    $('main-foot').textContent = `${STUDIO}  /  v${VERSION}  /  ${t('Headphones recommended')}`; $('about').innerHTML = about(); $('credits').innerHTML = credits(); this.form(); this.levels();
    $('heroes').innerHTML = (Object.keys(HEROES) as HeroId[]).map(h => `<button data-hero="${h}"><b>${t(HEROES[h].name)}</b>${t(HEROES[h].blurb)}</button>`).join('');
  }
  private levels() { const now = this.settings.difficulty; $('levels').innerHTML = DIFFICULTY_IDS.map(d => `<button data-level="${d}" aria-pressed="${d === now}"${d === now ? ' class="sel"' : ''}>${t(DIFFICULTY[d].name)}</button>`).join(''); $('level-text').textContent = t(DIFFICULTY[now].text); }
  get open() { return this.screen !== null; }
  show(s: Screen | null) {
    for (const e of document.querySelectorAll('.screen')) e.classList.remove('on'); this.screen = s; this.hooks.focus(s === null); document.body.classList.toggle('menu', s !== null); if (!s) return;
    if (s === 'main') this.mainNav(); if (s === 'hero') this.levels(); if (s === 'settings') this.form(); if (s === 'missions') this.missionList(); if (s === 'pause') this.pauseNav(); if (s === 'map') this.game?.hud.map.drawFull(); if (s === 'shop') this.shopList(); $(`s-${s}`).classList.add('on');
  }
  progress(f: number, text: string) { $('load-bar').style.width = `${f * 100}%`; $('load-text').textContent = text; }
  error(msg: string) { $('err').textContent = msg; this.show('error'); }
  failed(why: string) { const down = why === 'down'; $('fail-t').textContent = t(down ? 'Undeliverable' : 'Returned'); $('fail-s').textContent = down ? t('Both couriers are down. Pelekanos Express regrets the delay.') : why; setTimeout(() => this.show('fail'), 1300); }
  shop(box: (typeof MAILBOXES)[number]) { this.box = box; this.show('shop'); }
  credits() { this.show('credits'); }

  private act(d: DOMStringMap) {
    if (d.go) { this.show(d.go as Screen); return; } if (d.level) { this.settings.difficulty = d.level as DifficultyId; writeSettings(this.settings); this.levels(); document.querySelector<HTMLElement>(`[data-level=${d.level}]`)?.focus(); return; } if (d.hero) { const h = d.hero as HeroId; this.hooks.play(h, CITY ? arrival(h, (ATHENS ? null : loadSave('athens')) ?? loadSave('island')) : null); return; }
    if (d.mission) { const [i, step] = d.mission.split(':').map(Number) as [number, number?], who = this.game?.player.id ?? 'danae'; this.hooks.play(who, practice(i, who, step), true); return; }
    switch (d.act) {
      case 'continue': { const s = loadSave(); if (s) this.hooks.play(s.hero, s); break; } case 'settings': case 'about': case 'missions': this.back = this.screen === 'pause' ? 'pause' : 'main'; this.show(d.act); break;
      case 'back': writeSettings(this.settings); this.show(this.back); break; case 'resume': this.show(null); break; case 'map': this.show('map'); break; case 'fly': { this.show(null); const p = this.game!.player.pos; this.game!.air.tour(p.x, p.z, this.game!.cam.yaw); break; } case 'quit': this.show('main'); this.hooks.quit(); break;
      case 'episode': travelTo(d.region as RegionId); break; case 'retry': this.show(null); this.game?.retry(); break; case 'buy': this.buy(d.id!); break; case 'travel': this.travel(d.id!); break;
      case 'job': this.show(null); this.game!.hud.toast(this.game!.missions.offerJob()); break; case 'van': this.show(null); this.game!.callVehicle('van'); this.game!.hud.toast(t('Your van is on the road beside you'), 'good'); break; default:
    }
  }
  private mainNav() { const s = loadSave(), m = s && MISSIONS[s.mission]; $('main-nav').innerHTML = `${s ? `<button data-act="continue">${t('Continue')}<small>${t(m ? m.title : 'Free roam')}, ${euros(s.cash)}</small></button>` : ''}<button data-go="hero">${t('New game')}</button>${REGIONS.filter(r => r !== REGION).map(r => `<button data-act="episode" data-region="${r}">${t(EPISODES[r][0])}<small>${t(EPISODES[r][1])}</small></button>`).join('')}${MISSIONS.length ? `<button data-act="missions">${t('Missions')}</button>` : ''}<button data-act="settings">${t('Settings')}</button><button data-act="about">${t('About')}</button>`; }
  /** Every mission, open from the start, so any of them can be tried at once. */
  private missionList() { $('missions').innerHTML = [...MISSIONS.flatMap((m, i) => [[`${i}`, `${i + 1}. ${t(m.title)}`, t(m.brief)], ...phases(m).map((p, k) => [`${i}:${p.step}`, `${i + 1}${'bcdefghij'[k]}. ${t(p.name)}`, t(m.title)])]), [`${MISSIONS.length}`, t('Free roam'), t(CITY ? 'After the story' : 'After the story, jet included')]].map(([id, n, s]) => `<button data-mission="${id}">${n}<small>${s}</small></button>`).join(''); }
  private pauseNav() { $('pause-obj').textContent = this.game?.missions.objective ?? ''; $('pause-nav').innerHTML = [['resume', 'Resume'], ['map', 'Map'], ...((CITY || (this.game?.missions.index ?? 0) >= WAR.gate) && !this.game?.air.flying && !this.game?.deck.on && !this.game?.missions.setPiece ? [['fly', ATHENS && (this.game?.missions.index ?? 0) < WAR.gate ? 'Fly the jet (test)' /* temporary: during the war in Athens */ : 'Back to the jet']] : []), ...(MISSIONS.length ? [['missions', 'Missions']] : []), ['settings', 'Settings'], ['about', 'About'], ['quit', 'Quit to menu']].map(([a, n]) => `<button data-act="${a}">${t(n!)}</button>`).join(''); }

  private shopList() {
    const g = this.game!, row = (attrs: string, name: string, text: string, price: string, off = false) => `<button ${attrs}${off ? ' disabled' : ''}>${name}<b>${price}</b><small>${text}</small></button>`, head = (s: string) => `<h3>${t(s)}</h3>`; $('shop-name').textContent = t(this.box.name); $('shop-cash').textContent = t('You have {cash}.', { cash: euros(g.cash) }); let h = head('Work');
    h += row('data-act="job"', t('Take a side job'), t(g.missions.active ? 'Finish the current mission first' : 'Timed delivery, paid by distance and condition'), '', g.missions.active) + row('data-act="van"', t('Call the van'), t('Parked on the nearest road'), t('Free')); if (!g.arsenal.unarmed) h += head('Supplies') + row('data-act="buy" data-id="ammo"', t('Ammo, all weapons'), t('Refills every gun you own'), euros(80), g.cash < 80) + row('data-act="buy" data-id="nades"', t('Grenades'), t('You carry {n} of 8', { n: g.arsenal.grenades }), euros(60), g.cash < 60 || g.arsenal.grenades >= 8) + row('data-act="buy" data-id="armor"', t('Body armor'), t('Full plate for the hero you control'), euros(120), g.cash < 120 || g.player.armor >= 100);
    h += head('Upgrades'); for (const [id, u] of Object.entries(UPGRADES)) { const lv = g.upgrades[id] ?? 0, c = u.cost[lv]; h += row(`data-act="buy" data-id="${id}"`, `${t(u.name)} ${lv}/${u.cost.length}`, t(u.text), c ? euros(c) : t('Max'), !c || g.cash < c); }
    const seen = MAILBOXES.filter(m => g.visited.has(m.id) && m.id !== this.box.id); h += head('Fast travel'); h += seen.length ? seen.map(m => row(`data-act="travel" data-id="${m.id}"`, t(m.name), t('Ship yourselves there, van included'), t('Free'), g.missions.active || g.aliens.list.some(a => a.alive && a.pos.distanceTo(g.player.pos) < 90))).join('') : `<p>${t('Visit more drop boxes to travel between them.')}</p>`; $('shop').innerHTML = h;
  }
  private buy(id: string) {
    const g = this.game!, a = g.arsenal, pay = (n: number) => { if (g.cash < n) return false; g.cash -= n; g.audio.play('cash'); return true; }; if (id === 'ammo') { if (pay(80)) a.refill(1); } else if (id === 'nades') { if (pay(60)) a.grenades = Math.min(8, a.grenades + 4); } else if (id === 'armor') { if (pay(120)) g.player.armor = 100; }
    else { const lv = g.upgrades[id] ?? 0, c = UPGRADES[id]?.cost[lv]; if (c && pay(c)) { g.upgrades[id] = lv + 1; g.applyHealth(); } } g.save(); this.shopList();
  }
  private travel(id: string) { const g = this.game!, m = MAILBOXES.find(b => b.id === id)!; this.show(null); g.aliens.clear(); g.placeCouple(m.x + 1.5, m.z + 2.4, 0); g.callVehicle('van'); }

  private form() {
    const s = this.settings, f = $('settings') as HTMLFormElement, range = (k: keyof Settings, n: string, a: number, b: number) => `<label>${t(n)}<input type="range" name="${k}" min="${a}" max="${b}" step="0.05" value="${s[k] as number}"></label>`, pick = (k: keyof Settings, n: string, o: [string, string][]) => `<label>${t(n)}<select name="${k}">${o.map(([v, x]) => `<option value="${v}"${s[k] === v ? ' selected' : ''}>${t(x)}</option>`).join('')}</select></label>`, check = (k: keyof Settings, n: string) => `<label>${t(n)}<input type="checkbox" name="${k}"${s[k] ? ' checked' : ''}></label>`;
    f.innerHTML = pick('language', 'Language', LANGUAGES) + range('master', 'Master volume', 0, 1) + range('music', 'Music', 0, 1) + range('voice', 'Voices', 0, 1) + range('sfx', 'Effects', 0, 1) + range('sens', 'Look sensitivity', 0.2, 3) + check('invertY', 'Invert vertical look') + check('subtitles', 'Subtitles') + pick('difficulty', 'Difficulty', DIFFICULTY_IDS.map(d => [d, DIFFICULTY[d].name])) + pick('quality', 'Graphics (applies after reload)', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]);
  }
  private change(i: HTMLInputElement) { const s = this.settings, k = i.name as keyof Settings, d = DEFAULT_SETTINGS[k]; (s as unknown as Record<string, unknown>)[k] = typeof d === 'boolean' ? i.checked : typeof d === 'number' ? Number(i.value) : i.value; writeSettings(s); this.hooks.settingsChanged(); }

  private key(e: KeyboardEvent) {
    if (!this.screen || this.screen === 'logo') return; if (e.code === 'Escape' || (e.code === 'KeyP' && (this.screen === 'pause' || this.screen === 'map')) || (e.code === 'KeyM' && this.screen === 'map')) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) this.cancel(); return; } const dir = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0; if (!dir || (e.target as HTMLElement).matches('select, input')) return; e.preventDefault(); this.move(dir);
  }
  private cancel() { if (this.screen === 'pause' || this.screen === 'map' || this.screen === 'shop') this.show(null); else if (this.screen === 'settings' || this.screen === 'about' || this.screen === 'missions') this.show(this.back); else if (this.screen === 'hero') this.show('main'); }
  private move(dir: number) { const all = [...document.querySelectorAll<HTMLElement>(`#s-${this.screen} button:not([disabled]), #s-${this.screen} input, #s-${this.screen} select`)], i = all.indexOf(document.activeElement as HTMLElement); all[(i + dir + all.length) % all.length]?.focus(); this.hooks.sound('ui_move'); }
  /** Gamepad menu navigation. */
  pollPad(dt: number) { this.padT -= dt; const p = navigator.getGamepads?.().find(g => g?.connected && g.mapping === 'standard'); const now = (p?.buttons[9]?.pressed ? 1 : 0) | (p?.buttons[8]?.pressed ? 2 : 0), fresh = now & ~this.padWas; this.padWas = now; if (((fresh & 1) && (this.screen === 'pause' || this.screen === 'map')) || ((fresh & 2) && this.screen === 'map')) { this.cancel(); return; } if (!p || !this.screen || this.padT > 0) return; const y = p.axes[1] ?? 0, d = p.buttons[13]?.pressed || y > 0.6 ? 1 : p.buttons[12]?.pressed || y < -0.6 ? -1 : 0; if (d) { this.move(d); this.padT = 0.2; } else if (p.buttons[0]?.pressed) { (document.activeElement as HTMLElement | null)?.click(); this.padT = 0.35; } else if (p.buttons[1]?.pressed) { this.cancel(); this.padT = 0.35; } }
}
