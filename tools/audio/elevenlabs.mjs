// Optional: re-records every voice line, and optionally effects and music, with ElevenLabs.
// Same file names as the bundled audio, so the game needs no code changes.
//   ELEVENLABS_API_KEY=... node tools/audio/elevenlabs.mjs voices            list the voices on your account
//   ELEVENLABS_API_KEY=... node tools/audio/elevenlabs.mjs voice|voice-el [lineId..]  English or Greek; needs tools/audio/elevenlabs.voices.json
//   Lines are acted by Eleven v3, which takes the direction of each line in directions.json as audio tags
//   ELEVENLABS_API_KEY=... node tools/audio/elevenlabs.mjs sfx|music [name..]
// This spends credits on your account. Try one line first. Existing files are overwritten.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
const KEY = process.env.ELEVENLABS_API_KEY,
  [mode, ...only] = process.argv.slice(2),
  API = 'https://api.elevenlabs.io/v1',
  root = new URL('../../', import.meta.url);
if (!KEY || !['voices', 'voice', 'voice-el', 'sfx', 'music'].includes(mode)) {
  console.error(
    'Set ELEVENLABS_API_KEY and pass one of: voices, voice, voice-el, sfx, music',
  );
  process.exit(1);
}
const call = async (path, body) => {
  const r = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: {'xi-api-key': KEY, 'content-type': 'application/json'},
    body: body && JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  return r;
};
const save = async (r, path) => {
  writeFileSync(new URL(path, root), Buffer.from(await r.arrayBuffer()));
  console.log('wrote', path);
};
const pick = o =>
  Object.entries(o).filter(([k]) => !only.length || only.includes(k));

const SFX = {
  pistol: ['single pistol shot, dry, close', 0.6],
  rifle: ['single assault rifle shot, punchy, close', 0.5],
  shotgun: ['shotgun blast, heavy', 0.9],
  launcher: ['grenade launcher thump', 0.8],
  arc: ['alien electric arc gun zap', 0.6],
  plasma: ['alien plasma bolt fired, sci-fi', 0.6],
  explosion: ['large explosion with debris', 2.2],
  alien_die: ['insectoid alien death screech', 1],
  alien_call: ['distant eerie alien call', 1.8],
  mothership: ['colossal alien ship descending, deep brass drone', 7],
  beam: ['massive energy beam switching on', 3],
  crash: ['car crash, metal crunch', 1],
  door: ['van door closing', 0.6],
  horn: ['delivery van horn, short', 0.6],
};
const MUSIC = {
  menu: [
    'Warm nostalgic sunset synth and nylon guitar instrumental, island, 84 bpm',
    60,
  ],
  radio_sunny: ['Sunny funk instrumental, slap bass, brass stabs, 108 bpm', 60],
  radio_lofi: ['Late night lo-fi instrumental, rhodes, soft drums, 78 bpm', 60],
  combat: [
    'Driving hybrid action instrumental, distorted bass, taiko, 140 bpm',
    60,
  ],
  dread: ['Sparse ominous sci-fi ambience, low drones, distant bells', 60],
  finale: ['Heroic orchestral synthwave instrumental, building, 128 bpm', 60],
};
if (mode === 'voices')
  for (const v of (await (await call('/voices')).json()).voices)
    console.log(v.voice_id, v.name, Object.values(v.labels ?? {}).join(', '));
if (mode === 'voice' || mode === 'voice-el') {
  const cfg = new URL('tools/audio/elevenlabs.voices.json', root);
  if (!existsSync(cfg)) {
    console.error(
      'Create tools/audio/elevenlabs.voices.json, for example {"danae":"<voice id>","nikos":"","dora":"","sgt":"","prof":"","radio":"","nar":"","sol":"","civ_f":"","civ_m":""}',
    );
    process.exit(1);
  }
  const cast = JSON.parse(readFileSync(cfg, 'utf8')),
    lines = JSON.parse(
      readFileSync(new URL('src/story/lines.json', root), 'utf8'),
    );
  const json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8')),
    notes = json('tools/audio/directions.json'),
    greek = mode === 'voice-el' ? json('src/story/lines.el.json') : null;
  const tags = id =>
    notes[id]
      .replace(/\s*\[[^\]]+\]/g, '')
      .split(', ')
      .map(s => `[${s}]`)
      .join('') + (notes[id].match(/\[[^\]]+\]/g) ?? []).join('');
  for (const [id, [role, text]] of pick(lines))
    for (const who of role === 'lead' || role === 'partner'
      ? ['danae', 'nikos']
      : [role]) {
      if (!cast[who]) throw new Error(`No voice id for "${who}"`);
      await save(
        await call(`/text-to-speech/${cast[who]}?output_format=mp3_44100_64`, {
          text: `${tags(id)} ${greek ? greek[id] : text}`,
          model_id: 'eleven_v3',
        }),
        `public/audio/voice/${greek ? 'el/' : ''}${id}.${who}.mp3`,
      );
    }
}
if (mode === 'sfx')
  for (const [n, [text, s]] of pick(SFX))
    await save(
      await call('/sound-generation', {text, duration_seconds: s}),
      `public/audio/sfx/${n}.mp3`,
    );
if (mode === 'music')
  for (const [n, [prompt, s]] of pick(MUSIC))
    await save(
      await call('/music', {prompt, music_length_ms: s * 1000}),
      `public/audio/music/${n}.mp3`,
    );
