// Shrinks source GLBs into public/models: third-party props and aliens (cc), the people built by tools/characters (people) and the cars taken out of their packs by tools/blender/vehicles.py (vehicles).
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import sharp from 'sharp';
import {
  dedup,
  prune,
  resample,
  meshopt,
  simplify,
  simplifyPrimitive,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import {MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';
import {
  readFileSync,
  existsSync,
  readdirSync,
  mkdirSync,
  statSync,
} from 'node:fs';

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });
const only = process.argv[2];
/** Big downloads in assets-src/cc that are not used as they are. They are not in git; CREDITS.md says where they come from. */
const RAW = new Set(
  readFileSync('.gitignore', 'utf8')
    .split('\n')
    .filter(l => l.startsWith('assets-src/cc/'))
    .map(l => l.split('/').pop()),
);
/** How much of these meshes to keep. */
const LIGHTER = {
  'boat.glb': 0.3,
  'gun_rifle.glb': 0.3,
  'gun_launcher.glb': 0.32,
  'shotgun.glb': 0.7,
  'grenade.glb': 0.25,
  'medkit.glb': 0.4,
  'armor.glb': 0.6,
  'ammo.glb': 0.7,
  'mailbox.glb': 0.3,
  'smallship.glb': 0.75,
  'flyer.glb': 0.45,
  'cablecar.glb': 0.35,
  'arcgun.glb': 0.5,
  'stall.glb': 0.7,
  'bench.glb': 0.5,
  'chute.glb': 0.3,
  'bigben.glb': 0.7,
};
for (const set of ['cc', 'people', 'vehicles', 'downloads'].filter(
  s => !only || s === only,
)) {
  const made = set === 'vehicles' || set === 'downloads',
    src = made ? `assets-src/tmp/${set}` : `assets-src/${set}`;
  if (!existsSync(src)) {
    console.log(`${src} is missing: nothing to do for ${set}`);
    continue;
  }
  const out = `public/models/${set === 'downloads' ? 'cc' : set}`;
  mkdirSync(out, {recursive: true});
  await Promise.all(
    readdirSync(src)
      .filter(f => f.endsWith('.glb') && (made || !RAW.has(f)))
      .map(async f => {
        const doc = await io.read(`${src}/${f}`);
        for (const a of doc.getRoot().listAnimations())
          a.setName(a.getName().split('|').pop());
        const glows = doc
          .getRoot()
          .listMaterials()
          .some(m => m.getName() === 'Glow'); // the same as Vtx but for its name, which the game goes by
        await doc.transform(
          dedup(
            glows
              ? {propertyTypes: ['Accessor', 'Mesh', 'Texture', 'Skin']}
              : {},
          ),
          resample(),
          prune({keepLeaves: true}),
          ...(LIGHTER[f]
            ? [
                weld(),
                simplify({
                  simplifier: MeshoptSimplifier,
                  ratio: LIGHTER[f],
                  error: 0.01,
                }),
              ]
            : []),
          ...(made
            ? [
                textureCompress({
                  encoder: sharp,
                  targetFormat: 'webp',
                  quality: 82,
                }),
              ]
            : []),
          meshopt({encoder: MeshoptEncoder, level: 'medium'}),
        );
        await io.write(`${out}/${f}`, doc);
        console.log(
          f.padEnd(22),
          String(
            doc
              .getRoot()
              .listMeshes()
              .flatMap(m => m.listPrimitives())
              .reduce((n, p) => n + (p.getIndices()?.getCount() ?? 0) / 3, 0),
          ).padStart(6),
          'triangles',
          ((statSync(`${src}/${f}`).size / 1024) | 0) + 'k ->',
          ((statSync(`${out}/${f}`).size / 1024) | 0) + 'k',
        );
      }),
  );
}
/** Downloads with a skeleton: which file, how much of the mesh to keep, and which of its movements the game uses under which name. `still` is a bone that carries the whole body forward, which the game does itself (`centre`: back to where it stands without any movement); `back` plays a movement backwards, `until` cuts it off. `parts` says how much to keep of single materials (0 drops them), `cards` thins out loose cards of hair and widens the rest, `fit` is a scale and how far to lift it, `size` is that of the textures, `shrink` scales a part that was saved in another unit, `tone` is the saturation and brightness its pictures keep, so that the game can give it a colour, `plain` materials lose everything but their colour. */
const ALIVE = {
  stalker: {
    file: 'alien_ninja_creature_with_45_animations',
    keep: 0.2,
    still: 'RL_BoneRoot_01',
    skin: 'Stalker',
    clips: {
      Idle: 'A_idle',
      Walk: 'A_walk_F',
      Run: 'A_run_F',
      Punch: 'A_atk_03',
      Death: 'A_rise1',
    },
    back: ['Death'],
    until: {Death: 0.7},
  },
  elephant: {
    file: 'african_elephant_bull_-_rigged__animated',
    keep: 0.1,
    clips: {Idle: '01_Idle', Walk: '02_Walk', Run: '03_Run', Eat: '04_Eating'},
  },
  giraffe: {
    file: 'reticulated_giraffe_-_rigged__animated',
    keep: 0.15,
    parts: {
      Giraffe_Eye_Mat: 0.08,
      Giraffe_Tongue_Mat: 0.05,
      Giraffe_TailHair_Mat: 0.3,
    },
    plain: ['Giraffe_Eye_Mat', 'Giraffe_Tongue_Mat', 'Giraffe_TailHair_Mat'],
    fit: [2.1, 0],
    clips: {
      Idle: '01_Idle_Ruminating',
      Walk: '02_Walk',
      Run: '03_Run_Gallop',
      Eat: '04_Eat_Browsing',
    },
  },
  lion: {
    file: 'black-maned_male_lion_-_rigged__animated',
    keep: 0.09,
    parts: {
      male_lion_body_fur: 0,
      male_lion_mane_cards: 0.2,
      male_lion_claws: 0.1,
      male_lion_eye: 0.06,
      male_lion_tongue: 0.06,
    },
    cards: {male_lion_mane_cards: [0.5, 1.12]},
    plain: [
      'male_lion_claws',
      'male_lion_eye',
      'male_lion_tongue',
      'male_lion_mane_cards',
    ],
    fit: [1.05, 0],
    clips: {
      Idle: 'Idle_Breathe',
      Walk: 'Walk',
      Run: 'Run_Gallop',
      Roar: 'Roar',
    },
  },
  rhino: {
    file: 'white_rhinoceros',
    keep: 0.75,
    fit: [1, 1.17],
    clips: {Walk: 'walk'},
  },
  zebra: {
    file: '../tmp/alive/zebra',
    keep: 1,
    fit: [1, 0],
    clips: {Idle: 'Idle', Walk: 'Walk', Run: 'Run', Eat: 'Eat'},
  },
  alien_grunt: {
    file: 'pteran_-_humanoid_beetle',
    keep: 0.6,
    size: 512,
    fit: [0.42, 0],
    shrink: {Eyes: 1 / 450},
    tone: [0.15, 2.3],
    clips: {
      Idle: 'Defensive Idle',
      Rest: 'Idle',
      Walk: 'Walk',
      Punch: 'Headbutt',
      Look: 'Inspect',
    },
  },
  alien_brute: {
    file: 'mountain_orge',
    keep: 0.45,
    parts: {Material: 0},
    still: 'mixamorig:Hips_00',
    fit: [1, 0],
    tone: [0.2, 1.35],
    clips: {
      Idle: 'Armature|Ideal',
      Walk: 'Armature|Walk',
      Run: 'Armature|Run',
      Punch: 'Armature|Punch',
      Slam: 'Armature|Slam',
      Roar: 'Armature|Roar2',
      Death: 'Armature|Death',
    },
  },
  alien_titan: {
    file: 'fireborne_blight_queen',
    keep: 0.6,
    fit: [1, 0],
    tone: [0.1, 2.6],
    clips: {
      Idle: 'Basic Idle',
      Walk: 'Walk Cycle',
      Shoot: 'Spray Fire',
      Attack: 'Fire Sweep Attack',
      Leap: 'Leap',
      Hurt: 'Take Damage',
    },
  },
  alien_walker: {
    file: 'medium_mech_striker',
    keep: 0.7,
    fit: [0.18, 0],
    tone: [0, 1.9],
    clips: {
      Idle: 'a4IdlePose',
      Walk: 'a5WalkCycle',
      Run: 'a7RunCycle',
      Shoot: 'b1HitBack1',
      HitReact: 'b1HitFront1',
      Death: 'b2DeathFallDown1',
    },
  },
  alien_drone: {
    file: 'scifi_drone_1.1',
    keep: 0.5,
    still: 'Raiz_01',
    centre: true,
    fit: [0.0055, 0.65],
    tone: [0.1, 2.6],
    clips: {
      Idle: 'Armature|idle',
      Shoot: 'Armature|Fire',
      Attack: 'Armature|Attack ',
    },
  },
  mite: {
    file: 'alien-bug',
    keep: 1,
    size: 512,
    fit: [1.6, 0],
    tone: [0.1, 1.3],
    clips: {Idle: 'Idle', Run: 'Run', Attack: 'Attack.000'},
  },
  penguin: {
    file: 'african_penguin_spheniscus_demersus_low_poly',
    keep: 0.7,
    clips: {
      Idle: 'Idle',
      Preen: 'Preen',
      Walk: 'Walk',
      Shake: 'Shake',
      Bray: 'Bray',
    },
  },
};
/** Drops loose cards of a primitive and makes the others bigger about their middles. */
function comb(p, [share, grow]) {
  const I = p.getIndices().getArray(),
    pos = p.getAttribute('POSITION'),
    V = pos.getArray().slice(),
    up = Array.from({length: pos.getCount()}, (_, i) => i),
    top = i => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (let t = 0; t < I.length; t += 3) {
    up[top(I[t + 1])] = top(I[t]);
    up[top(I[t + 2])] = top(I[t]);
  }
  const of = new Map();
  for (const i of new Set(I)) {
    const k = top(i);
    of.get(k)?.push(i) ?? of.set(k, [i]);
  }
  const keep = new Set(
    [...of.keys()].filter((_, n) => (n * 0.618034) % 1 < share),
  );
  for (const k of keep) {
    const l = of.get(k);
    for (let c = 0; c < 3; c++) {
      const mid = l.reduce((s, i) => s + V[i * 3 + c], 0) / l.length;
      for (const i of l) V[i * 3 + c] = mid + (V[i * 3 + c] - mid) * grow;
    }
  }
  const out = [];
  for (let t = 0; t < I.length; t += 3)
    if (keep.has(top(I[t]))) out.push(I[t], I[t + 1], I[t + 2]);
  p.setAttribute('POSITION', pos.clone().setArray(V));
  p.setIndices(p.getIndices().clone().setArray(new Uint32Array(out)));
}
const lighter = a => doc => {
  for (const mesh of doc.getRoot().listMeshes())
    for (const p of mesh.listPrimitives()) {
      const n = p.getMaterial()?.getName(),
        k = a.parts?.[n] ?? a.keep;
      if (a.cards?.[n]) comb(p, a.cards[n]);
      if (k < 1)
        simplifyPrimitive(p, {
          simplifier: MeshoptSimplifier,
          ratio: k,
          error: a.cards?.[n] ? 0.2 : 0.02,
        });
    }
};
if (!only || only === 'downloads')
  for (const [name, a] of Object.entries(ALIVE)) {
    const file = `assets-src/cc/${a.file}.glb`;
    if (!existsSync(file)) {
      console.log(`${file} is missing: nothing to do for ${name}`);
      continue;
    }
    const doc = await io.read(file),
      root = doc.getRoot(),
      wanted = new Map(Object.entries(a.clips).map(([to, from]) => [from, to]));
    for (const c of root.listAnimations()) {
      const to = wanted.get(c.getName());
      if (!to) {
        for (const s of c.listSamplers()) s.dispose();
        for (const h of c.listChannels()) h.dispose();
        c.dispose();
        continue;
      }
      c.setName(to);
      if (a.still)
        for (const h of c.listChannels())
          if (
            h.getTargetNode()?.getName() === a.still &&
            h.getTargetPath() === 'translation'
          ) {
            const o = h.getSampler().getOutput(),
              v = o.getArray().slice(),
              first = a.centre
                ? h.getTargetNode().getTranslation()
                : v.slice(0, 3);
            for (let i = 0; i < v.length; i += 3) {
              v[i] = first[0];
              v[i + 2] = first[2];
            }
            h.getSampler().setOutput(o.clone().setArray(v));
          }
      if (a.back?.includes(to))
        for (const s of c.listSamplers()) {
          const t = s.getInput(),
            o = s.getOutput(),
            T = t.getArray(),
            V = o.getArray(),
            n = T.length,
            w = V.length / n,
            end = T[n - 1],
            t2 = T.slice(),
            v2 = V.slice();
          for (let i = 0; i < n; i++) {
            t2[i] = end - T[n - 1 - i];
            for (let k = 0; k < w; k++) v2[i * w + k] = V[(n - 1 - i) * w + k];
          }
          s.setInput(t.clone().setArray(t2));
          s.setOutput(o.clone().setArray(v2));
        }
      if (a.until?.[to])
        for (const s of c.listSamplers()) {
          const t = s.getInput(),
            o = s.getOutput(),
            T = t.getArray(),
            n = Math.max(1, T.filter(x => x <= a.until[to]).length),
            w = o.getArray().length / T.length;
          s.setInput(t.clone().setArray(T.slice(0, n)));
          s.setOutput(o.clone().setArray(o.getArray().slice(0, n * w)));
        }
    }
    if (a.fit)
      for (const m of root.listMaterials()) {
        for (const e of m.listExtensions())
          m.setExtension(e.extensionName, null);
        if (a.plain?.includes(m.getName())) m.setNormalTexture(null);
      }
    if (a.fit)
      for (const e of root.listExtensionsUsed())
        if (e.extensionName.startsWith('KHR_materials')) e.dispose();
    if (a.parts)
      for (const mesh of root.listMeshes())
        for (const p of mesh.listPrimitives())
          if (a.parts[p.getMaterial()?.getName()] === 0) {
            mesh.removePrimitive(p);
            p.dispose();
          }
    if (a.shrink)
      for (const mesh of root.listMeshes())
        for (const p of mesh.listPrimitives()) {
          const k = a.shrink[p.getMaterial()?.getName()],
            o = p.getAttribute('POSITION');
          if (k)
            p.setAttribute(
              'POSITION',
              o.clone().setArray(o.getArray().map(x => x * k)),
            );
        }
    if (a.tone)
      for (const m of root.listMaterials())
        for (const [x, saturation, brightness] of [
          [m.getBaseColorTexture(), ...a.tone],
          [m.getEmissiveTexture(), 0, 1.3],
        ])
          if (x && !x.getExtras().toned)
            x.setImage(
              await sharp(x.getImage())
                .modulate({saturation, brightness})
                .png()
                .toBuffer(),
            )
              .setMimeType('image/png')
              .setExtras({toned: true});
    if (a.fit)
      for (const s of root.listScenes()) {
        const n = doc
          .createNode('Fit')
          .setScale([a.fit[0], a.fit[0], a.fit[0]])
          .setTranslation([0, a.fit[1], 0]);
        for (const c of s.listChildren()) n.addChild(c);
        s.addChild(n);
      }
    if (a.skin) for (const m of root.listMaterials()) m.setName(a.skin);
    for (const m of root.listMaterials()) {
      m.setMetallicRoughnessTexture(null)
        .setMetallicFactor(0)
        .setRoughnessFactor(0.75)
        .setOcclusionTexture(null);
    }
    await doc.transform(
      dedup(),
      weld(),
      lighter(a),
      resample(),
      prune({keepLeaves: true}),
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        quality: 82,
        resize: [a.size ?? 1024, a.size ?? 1024],
      }),
      meshopt({encoder: MeshoptEncoder, level: 'medium'}),
    );
    const to = `public/models/cc/${name}.glb`;
    await io.write(to, doc);
    const tris = root
      .listMeshes()
      .flatMap(m => m.listPrimitives())
      .reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
    console.log(
      name.padEnd(22),
      ((statSync(file).size / 1024) | 0) + 'k ->',
      ((statSync(to).size / 1024) | 0) + 'k',
      tris,
      'triangles',
      root
        .listAnimations()
        .map(c => c.getName())
        .join(' '),
    );
  }
// Our own models are small and stay as Blender wrote them, except the mothership.
if (!only || only === 'own') {
  const p = 'public/models/own/mothership.glb',
    doc = await io.read(p);
  await doc.transform(
    dedup(),
    prune(),
    meshopt({encoder: MeshoptEncoder, level: 'medium'}),
  );
  await io.write(p, doc);
  console.log('mothership', ((statSync(p).size / 1024) | 0) + 'k');
}
