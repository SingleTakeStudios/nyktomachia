// Writes public/models/CREDITS.txt, the list of models that ships with the game, from CREDITS.md.  Usage: node tools/credits.mjs      tests/unit/credits.test.ts fails when the two do not match.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('../', import.meta.url),
  plain = s =>
    s
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, (_, a, u) =>
        u.includes('creativecommons.org') || a === u ? a : `${a} (${u})`,
      )
      .replace(/\*\*|`/g, '')
      .trim();
const SECTIONS = [
  'People and their animation',
  'Cars, buses and trucks',
  'Aliens',
  'Buildings',
  "The aliens' ships, machines and growth",
  'Animals, trees, rocks, the jet and the streets',
  'Weapons, supplies, parcels and street lamps',
  'Leaves of the olive',
];
export function modelList(md) {
  const out = [
    'The 3D models inside this game: title, author, licence, source and what was changed.',
    'CC BY 4.0: https://creativecommons.org/licenses/by/4.0/     CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/     The MIT licence of the people is in people/LICENSE.txt.',
  ];
  for (const name of SECTIONS) {
    const body = md.split(`\n## ${name}\n`)[1]?.split('\n## ')[0];
    if (!body) throw new Error(`CREDITS.md has no section "${name}"`);
    let head = null;
    out.push('', '='.repeat(78), '', name, '');
    for (const l of body
      .replace(/<details>[\s\S]*?<\/details>/g, '')
      .split('\n')) {
      if (!l.startsWith('|')) {
        head = null;
        if (l.trim()) out.push(plain(l), '');
        continue;
      }
      const c = l.split('|').slice(1, -1).map(plain);
      if (!head) {
        head = c;
        continue;
      }
      if (/^-+$/.test(c[0])) continue;
      out.push(...c.map((x, i) => `${i ? '    ' : ''}${head[i]}: ${x}`), '');
    }
  }
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  writeFileSync(
    new URL('public/models/CREDITS.txt', HERE),
    modelList(readFileSync(new URL('CREDITS.md', HERE), 'utf8')),
  );
