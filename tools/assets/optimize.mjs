// Shrinks source GLBs into public/models: third-party props and aliens (cc) and the people built by tools/characters (people).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { readdirSync, mkdirSync, statSync } from 'node:fs';

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const only = process.argv[2];
for (const set of ['cc', 'people'].filter(s => !only || s === only)) {
  const src = `assets-src/${set}`, out = `public/models/${set}`; mkdirSync(out, { recursive: true });
  await Promise.all(readdirSync(src).filter(f => f.endsWith('.glb')).map(async f => {
    const doc = await io.read(`${src}/${f}`);
    for (const a of doc.getRoot().listAnimations()) a.setName(a.getName().split('|').pop());
    await doc.transform(dedup(), resample(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await io.write(`${out}/${f}`, doc);
    console.log(f.padEnd(22), (statSync(`${src}/${f}`).size / 1024 | 0) + 'k ->', (statSync(`${out}/${f}`).size / 1024 | 0) + 'k');
  }));
}
// Our own models are small and stay as Blender wrote them, except the mothership.
if (!only || only === 'own') { const p = 'public/models/own/mothership.glb', doc = await io.read(p); await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(p, doc); console.log('mothership', (statSync(p).size / 1024 | 0) + 'k'); }
