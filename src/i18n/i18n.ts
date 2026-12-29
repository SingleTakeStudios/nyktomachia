import el from './el.json' with { type: 'json' };

export type Language = 'en' | 'el';
export const LANGUAGES: [Language, string][] = [['en', 'English'], ['el', 'Ελληνικά']];
let current: Language = 'en';
export const language = () => current;

/** The English text is the key, so the code stays readable and a missing translation still shows something sensible. `{name}` marks a value. */
export function t(text: string, values?: Record<string, string | number>): string {
  const s = current === 'el' ? (el as Record<string, string>)[text] ?? text : text;
  return values ? s.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m)) : s;
}
/** Turns "[E]" into a drawn key cap. */
export const keys = (s: string) => s.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
/** Switches language and rewrites every element marked `data-t` in the page. */
export function setLanguage(to: Language) {
  current = to; if (typeof document === 'undefined') return;
  document.documentElement.lang = to; for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.innerHTML = keys(t(e.dataset.t!));
}
export const euros = (n: number) => (current === 'el' ? `${n.toLocaleString('el-GR')} €` : `€${n.toLocaleString('en-US')}`);
