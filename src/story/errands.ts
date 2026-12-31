import * as THREE from 'three';
import {RegionId} from '../core/enums.ts';
import type {Recipient} from '../entities/customers.ts';
import {ATHENS_LAYOUT} from '../world/athens/layout.ts';
import type {LineId, Wave} from './missions.ts';

/** A small delivery with a story of its own. It waits on the map and can be left alone; the main story never needs it. Done once per save. */
export interface Errand {
  id: string;
  region: RegionId;
  /** How many missions of the region come first. */ after: number;
  title: string;
  brief: string;
  /** While it waits, and while it is under way. */ wait: string;
  text: string;
  from: readonly [number, number];
  to: readonly [number, number];
  who: Recipient;
  item: 'gpu';
  seconds: number;
  pay: number;
  /** Heard once when it opens, on pick-up, and after the thanks. */
  call: LineId;
  start: LineId[];
  end: LineId[];
  /** Waits near the door while the city is at war. */
  ambush: {wave: Wave; line: LineId};
}
const omonia = ATHENS_LAYOUT.boxes.find(b => b.id === 'omonia')!;

export const ERRANDS: readonly Errand[] = [
  {
    id: 'heleny',
    region: RegionId.Athens,
    after: 1,
    title: 'Now in 4K',
    brief: 'One GPU 5090. Very fragile. She goes live in five minutes.',
    wait: "Side delivery: pick up Heleny's parcel at Omonia",
    text: 'Bring the GPU 5090 to Heleny in Kypseli',
    from: [omonia.x, omonia.z],
    to: ATHENS_LAYOUT.door('kypseli', 0, 2),
    who: {
      model: 'ped_tee_f',
      role: 'heleny',
      line: 'hl_thanks',
      hello: 'hl_hello',
    },
    item: 'gpu',
    seconds: 300,
    pay: 350,
    call: 'hl_call',
    start: ['hl_box', 'hl_brake'],
    end: ['hl_who', 'hl_end'],
    ambush: {wave: {drone: 3}, line: 'hl_drones'},
  },
];
/** The key under which a finished errand is kept in the save. */
export const errandKey = (e: Errand) => `errand_${e.id}`;

/** The box of a graphics card, printed on every side. */
export function gpuBox(): THREE.Object3D {
  const c = document.createElement('canvas'),
    W = 512,
    H = 320,
    p = c.getContext('2d')!;
  c.width = W;
  c.height = H;
  p.fillStyle = '#15181c';
  p.fillRect(0, 0, W, H);
  p.fillStyle = '#7bd13a';
  p.beginPath();
  p.moveTo(0, H);
  p.lineTo(0, 232);
  p.lineTo(W, 176);
  p.lineTo(W, H);
  p.fill();
  p.textAlign = 'left';
  p.fillStyle = '#f4f6f2';
  p.font = '900 132px sans-serif';
  p.fillText('5090', 28, 146);
  p.fillStyle = '#15181c';
  p.font = '800 54px sans-serif';
  p.fillText('GPU', 28, 296);
  p.textAlign = 'right';
  p.fillText('4K', W - 28, 296);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.29, 0.2),
    new THREE.MeshStandardMaterial({map, roughness: 0.45}),
  );
  m.position.y = 0.145;
  m.castShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}
