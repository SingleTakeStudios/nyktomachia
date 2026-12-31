import {readFileSync} from 'node:fs';
/** A source file for tests that search it with patterns, whatever its layout: strings in single quotes, and calls and lists on one line. */
export const source = (f: string | URL) =>
  readFileSync(f, 'utf8')
    .replace(
      /"((?:[^"\\\n]|\\.)*)"/g,
      (_, q: string) => `'${q.replace(/\\?'/g, "\\'").replace(/\\"/g, '"')}'`,
    )
    .replace(/([([])\s*\n\s*/g, '$1')
    .replace(/,\s*([)\]])/g, '$1')
    .replace(/,\s*\n\s*/g, ', ');
