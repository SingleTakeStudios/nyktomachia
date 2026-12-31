import {Language} from '../core/enums.ts';
import {REGION} from '../config.ts';
import el from './el.json' with {type: 'json'};

export const LANGUAGES: [Language, string][] = [
  [Language.English, 'English'],
  [Language.Greek, 'Ελληνικά'],
];
type Values = Record<string, string | number>;

/** Speaks the language of the player. The English text is the key, so the code stays readable and a missing translation still shows something sensible. */
class Translator {
  private readonly dictionaries: Partial<
    Record<Language, Record<string, string>>
  > = {[Language.Greek]: el};
  language = Language.English;

  /** `{name}` marks a value. */
  readonly text = (text: string, values?: Values): string => {
    const s = this.dictionaries[this.language]?.[text] ?? text;
    return values
      ? s.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m))
      : s;
  };
  readonly money = (n: number): string =>
    this.language === Language.Greek
      ? `${n.toLocaleString('el-GR')} €`
      : `€${n.toLocaleString('en-US')}`;
  /** Switches language and rewrites every element marked `data-t` in the page. `data-athens` and the like replace the text in that region. */
  readonly use = (to: Language): void => {
    this.language = to;
    if (typeof document === 'undefined') return;
    document.documentElement.lang = to;
    for (const e of document.querySelectorAll<HTMLElement>('[data-t]'))
      e.innerHTML = keys(this.text(e.dataset[REGION] ?? e.dataset.t!));
  };
}
const translator = new Translator();
/** Turns "[E]" into a drawn key cap. */
export const keys = (s: string) => s.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
// Short names, because they stand in front of every text in the game.
export const t = translator.text,
  euros = translator.money,
  setLanguage = translator.use,
  language = () => translator.language;
