import * as THREE from 'three';
import {BRAND} from '../config.ts';

type Pen = CanvasRenderingContext2D;
const dot = (p: Pen, x: number, y: number, r: number) => {
  p.beginPath();
  p.arc(x, y, r, 0, 7);
  p.fill();
};
/** Emblems, each about 200 units high around the middle. */
const EMBLEM: Record<string, (p: Pen, main: string, dark: string) => void> = {
  pelican(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.ellipse(-26, 34, 58, 36, -0.25, 0, 7);
    p.fill();
    p.beginPath();
    p.moveTo(-4, 30);
    p.bezierCurveTo(36, 10, -22, -34, 6, -74);
    p.lineTo(28, -60);
    p.bezierCurveTo(12, -30, 60, 0, 22, 52);
    p.fill();
    dot(p, 18, -72, 22);
    p.fillStyle = main;
    p.beginPath();
    p.moveTo(32, -82);
    p.lineTo(108, -58);
    p.quadraticCurveTo(84, -8, 30, -56);
    p.fill();
    p.beginPath();
    p.moveTo(-70, 22);
    p.quadraticCurveTo(-20, 0, 6, 34);
    p.quadraticCurveTo(-30, 56, -70, 22);
    p.fill();
    p.fillStyle = '#f4efe4';
    dot(p, 20, -76, 5);
  },
  owl(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(-78, -98);
    p.quadraticCurveTo(0, -52, 78, -98);
    p.quadraticCurveTo(98, 20, 50, 82);
    p.quadraticCurveTo(0, 112, -50, 82);
    p.quadraticCurveTo(-98, 20, -78, -98);
    p.fill();
    for (const s of [-1, 1]) {
      p.fillStyle = main;
      dot(p, s * 34, -22, 31);
      p.fillStyle = dark;
      dot(p, s * 34, -22, 14);
    }
    p.fillStyle = main;
    p.beginPath();
    p.moveTo(-11, 4);
    p.lineTo(11, 4);
    p.lineTo(0, 30);
    p.fill();
  },
  mermaid(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(-14, 100);
    p.bezierCurveTo(-62, 40, 34, 10, -12, -42);
    p.lineTo(12, -42);
    p.bezierCurveTo(74, 12, 0, 40, 14, 100);
    p.fill();
    p.fillStyle = main;
    for (const s of [-1, 1]) {
      p.beginPath();
      p.moveTo(0, -36);
      p.quadraticCurveTo(s * 26, -96, s * 92, -92);
      p.quadraticCurveTo(s * 74, -28, 0, -30);
      p.fill();
    }
  },
  sweet(p, main, dark) {
    p.fillStyle = main;
    for (const s of [-1, 1]) {
      p.beginPath();
      p.moveTo(s * 44, 0);
      p.lineTo(s * 104, -48);
      p.lineTo(s * 88, 0);
      p.lineTo(s * 104, 48);
      p.fill();
    }
    p.fillStyle = dark;
    p.beginPath();
    p.roundRect(-56, -56, 112, 112, 22);
    p.fill();
    p.fillStyle = main;
    for (const [x, y] of [
      [-20, -18],
      [22, -8],
      [-6, 26],
    ] as const)
      dot(p, x, y, 12);
  },
  river(p, main, dark) {
    p.lineWidth = 22;
    p.lineCap = 'round';
    p.strokeStyle = dark;
    p.beginPath();
    p.arc(0, 24, 72, Math.PI, 0);
    p.moveTo(-100, -62);
    p.lineTo(100, -62);
    p.stroke();
    p.strokeStyle = main;
    for (const y of [48, 86]) {
      p.beginPath();
      p.moveTo(-96, y);
      p.bezierCurveTo(-60, y - 34, -36, y + 34, 0, y);
      p.bezierCurveTo(36, y - 34, 60, y + 34, 96, y);
      p.stroke();
    }
  },
  troika(p, main, dark) {
    for (const [x, y, k] of [
      [-34, 8, 0.86],
      [34, 8, 0.86],
      [0, -6, 1.12],
    ] as const) {
      p.save();
      p.translate(x, y);
      p.scale(k, k);
      p.fillStyle = dark;
      p.strokeStyle = main;
      p.lineWidth = 5;
      p.beginPath();
      p.moveTo(-20, 88);
      p.bezierCurveTo(-34, 30, -30, -30, -14, -62);
      p.lineTo(-16, -92);
      p.lineTo(0, -72);
      p.lineTo(16, -92);
      p.lineTo(14, -62);
      p.bezierCurveTo(30, -30, 34, 30, 20, 88);
      p.closePath();
      p.fill();
      p.stroke();
      p.fillStyle = main;
      dot(p, -10, -42, 4.5);
      dot(p, 10, -42, 4.5);
      p.beginPath();
      p.moveTo(-15, 14);
      p.lineTo(15, 14);
      p.moveTo(-6, 54);
      p.lineTo(-6, 60);
      p.moveTo(6, 54);
      p.lineTo(6, 60);
      p.stroke();
      p.restore();
    }
    p.strokeStyle = main;
    p.lineWidth = 9;
    p.beginPath();
    p.arc(0, -70, 46, Math.PI * 1.12, Math.PI * 1.88);
    p.stroke();
  },
  pyramid(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(-36, 34);
    p.lineTo(2, -26);
    p.lineTo(40, 34);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.moveTo(2, -26);
    p.lineTo(14, 34);
    p.lineTo(18, 34);
    p.fill();
    p.fillStyle = dark;
    p.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283,
        r = i % 2 ? 4 : i % 4 ? 9 : 16;
      p.lineTo(-24 + Math.sin(a) * r, -28 + Math.cos(a) * r);
    }
    p.fill();
  },
  paw(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.ellipse(0, 16, 24, 20, 0, 0, 7);
    p.fill();
    for (const [x, y, r] of [
      [-27, -8, 9],
      [-10, -24, 10],
      [10, -24, 10],
      [27, -8, 9],
    ] as const) {
      p.beginPath();
      p.ellipse(x, y, r, r * 1.3, x * 0.012, 0, 7);
      p.fill();
    }
    p.fillStyle = main;
    p.beginPath();
    p.arc(6, 14, 11, 0, 7);
    p.fill();
    p.fillStyle = dark;
    p.beginPath();
    p.arc(11, 11, 10, 0, 7);
    p.fill();
  },
  silk(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(0, -46);
    p.lineTo(28, -12);
    p.lineTo(0, 28);
    p.lineTo(-28, -12);
    p.fill();
    p.fillStyle = main;
    p.fillRect(-28, -14, 56, 4);
    p.fillRect(-2, -46, 4, 74);
    p.strokeStyle = dark;
    p.lineWidth = 4;
    p.beginPath();
    p.moveTo(0, 28);
    p.quadraticCurveTo(16, 36, 4, 44);
    p.quadraticCurveTo(-10, 50, 10, 56);
    p.stroke();
  },
  swallow(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(-52, -26);
    p.quadraticCurveTo(-18, -26, 0, -4);
    p.quadraticCurveTo(18, -34, 54, -34);
    p.quadraticCurveTo(26, -16, 14, 6);
    p.quadraticCurveTo(6, 22, -14, 26);
    p.lineTo(-44, 44);
    p.lineTo(-28, 24);
    p.lineTo(-50, 22);
    p.quadraticCurveTo(-22, 14, -12, 0);
    p.quadraticCurveTo(-28, -16, -52, -26);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.arc(4, 2, 3, 0, 7);
    p.fill();
  },
  bulldog(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.ellipse(0, 4, 40, 34, 0, 0, 7);
    p.fill();
    p.beginPath();
    p.moveTo(-34, -14);
    p.lineTo(-48, -38);
    p.lineTo(-14, -28);
    p.fill();
    p.beginPath();
    p.moveTo(34, -14);
    p.lineTo(48, -38);
    p.lineTo(14, -28);
    p.fill();
    p.fillStyle = main;
    for (const s of [-1, 1]) {
      p.beginPath();
      p.arc(s * 17, -6, 4.5, 0, 7);
      p.fill();
      p.beginPath();
      p.ellipse(s * 13, 17, 12, 9, s * 0.4, 0, 7);
      p.fill();
    }
    p.beginPath();
    p.ellipse(0, 6, 9, 6, 0, 0, 7);
    p.fill();
    p.fillStyle = dark;
    p.beginPath();
    p.arc(-13, 17, 2, 0, 7);
    p.arc(13, 17, 2, 0, 7);
    p.fill();
  },
  pigeon(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.ellipse(-4, 10, 34, 20, 0.22, 0, 7);
    p.fill();
    p.beginPath();
    p.ellipse(24, -10, 11, 20, 0.4, 0, 7);
    p.fill();
    p.beginPath();
    p.arc(29, -27, 11, 0, 7);
    p.fill();
    p.beginPath();
    p.moveTo(38, -30);
    p.lineTo(52, -24);
    p.lineTo(38, -22);
    p.fill();
    p.beginPath();
    p.moveTo(-34, 4);
    p.lineTo(-60, 14);
    p.lineTo(-34, 22);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.arc(32, -29, 3, 0, 7);
    p.fill();
  },
  seal(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(-46, 34);
    p.quadraticCurveTo(-20, 30, -8, 0);
    p.quadraticCurveTo(0, -30, 22, -36);
    p.quadraticCurveTo(44, -36, 46, -22);
    p.quadraticCurveTo(34, -14, 30, 0);
    p.quadraticCurveTo(30, 26, 12, 34);
    p.lineTo(-46, 34);
    p.fill();
    p.beginPath();
    p.moveTo(-40, 34);
    p.lineTo(-58, 18);
    p.lineTo(-54, 36);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.arc(28, -26, 3.4, 0, 7);
    p.fill();
  },
  toucan(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.ellipse(-14, 8, 24, 34, 0.35, 0, 7);
    p.fill();
    p.beginPath();
    p.arc(-4, -28, 17, 0, 7);
    p.fill();
    p.beginPath();
    p.moveTo(6, -42);
    p.quadraticCurveTo(56, -46, 56, -8);
    p.quadraticCurveTo(40, -24, 8, -18);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.arc(0, -31, 4.5, 0, 7);
    p.fill();
  },
  skua(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(-52, -18);
    p.quadraticCurveTo(-26, -34, -4, -4);
    p.quadraticCurveTo(20, -38, 54, -26);
    p.quadraticCurveTo(28, -16, 12, 12);
    p.lineTo(22, 34);
    p.lineTo(2, 24);
    p.lineTo(-16, 36);
    p.lineTo(-10, 10);
    p.quadraticCurveTo(-26, -12, -52, -18);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.arc(2, -1, 3, 0, 7);
    p.fill();
  },
  anchor(p, main, dark) {
    p.strokeStyle = dark;
    p.lineWidth = 11;
    p.lineCap = 'round';
    p.beginPath();
    p.arc(0, -40, 11, 0, 7);
    p.moveTo(0, -28);
    p.lineTo(0, 48);
    p.moveTo(-26, -12);
    p.lineTo(26, -12);
    p.moveTo(-46, 14);
    p.quadraticCurveTo(-36, 50, 0, 50);
    p.quadraticCurveTo(36, 50, 46, 14);
    p.stroke();
    p.fillStyle = main;
    for (const [x, y] of [
      [0, 8],
      [0, 30],
    ] as const) {
      p.beginPath();
      p.arc(x, y, 4, 0, 7);
      p.fill();
    }
  },
  crane(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.arc(0, 0, 58, 0, 7);
    p.fill();
    p.fillStyle = main;
    p.beginPath();
    p.moveTo(-50, -14);
    p.lineTo(-6, 0);
    p.lineTo(-18, -46);
    p.lineTo(14, -4);
    p.lineTo(40, -30);
    p.lineTo(52, -22);
    p.lineTo(40, -20);
    p.lineTo(20, 16);
    p.lineTo(-6, 34);
    p.lineTo(-2, 14);
    p.closePath();
    p.fill();
  },
  kite(p, main, dark) {
    p.fillStyle = dark;
    p.beginPath();
    p.moveTo(0, -66);
    p.lineTo(44, -14);
    p.lineTo(0, 48);
    p.lineTo(-44, -14);
    p.closePath();
    p.fill();
    p.strokeStyle = main;
    p.lineWidth = 5;
    p.beginPath();
    p.moveTo(0, -66);
    p.lineTo(0, 48);
    p.moveTo(-44, -14);
    p.lineTo(44, -14);
    p.stroke();
    p.strokeStyle = dark;
    p.beginPath();
    p.moveTo(0, 48);
    p.quadraticCurveTo(26, 58, 8, 68);
    p.quadraticCurveTo(-14, 78, 6, 88);
    p.stroke();
  },
  tiffin(p, main, dark) {
    p.strokeStyle = dark;
    p.lineWidth = 8;
    p.beginPath();
    p.arc(0, -42, 34, Math.PI, 0);
    p.stroke();
    p.fillStyle = dark;
    for (let i = 0; i < 3; i++) p.fillRect(-46, -40 + i * 34, 92, 28);
    p.fillStyle = main;
    for (let i = 0; i < 3; i++) p.fillRect(-46, -30 + i * 34, 92, 4);
    p.fillStyle = dark;
    p.fillRect(-56, 62, 112, 8);
  },
  hoopoe(p, main, dark) {
    p.fillStyle = dark;
    p.strokeStyle = dark;
    p.lineWidth = 7;
    p.lineCap = 'round';
    p.beginPath();
    p.ellipse(6, 26, 46, 26, 0.35, 0, 7);
    p.fill();
    p.beginPath();
    p.moveTo(40, 38);
    p.lineTo(104, 74);
    p.lineTo(34, 58);
    p.fill();
    p.beginPath();
    p.arc(-38, -14, 20, 0, 7);
    p.fill();
    p.beginPath();
    p.moveTo(-54, -14);
    p.quadraticCurveTo(-84, -8, -98, 10);
    p.stroke();
    for (let i = 0; i < 6; i++) {
      const a = -2.5 + i * 0.36;
      p.lineWidth = 6;
      p.beginPath();
      p.moveTo(-38 + Math.cos(a) * 20, -14 + Math.sin(a) * 20);
      p.lineTo(-34 + Math.cos(a) * 58, -14 + Math.sin(a) * 58);
      p.stroke();
      dot(p, -34 + Math.cos(a) * 62, -14 + Math.sin(a) * 62, 6);
    }
    p.strokeStyle = main;
    p.lineWidth = 6;
    for (const x of [-4, 14, 32]) {
      p.beginPath();
      p.moveTo(x, 8);
      p.lineTo(x + 12, 44);
      p.stroke();
    }
    p.fillStyle = main;
    dot(p, -44, -18, 4);
  },
  falcon(p, main, dark) {
    p.fillStyle = dark;
    p.strokeStyle = main;
    p.lineWidth = 5;
    p.lineJoin = 'round';
    p.beginPath();
    p.moveTo(0, -46);
    p.quadraticCurveTo(14, -58, 24, -44);
    p.lineTo(16, -30);
    p.quadraticCurveTo(66, -34, 104, -76);
    p.quadraticCurveTo(100, -10, 34, 22);
    p.lineTo(22, 84);
    p.lineTo(0, 70);
    p.lineTo(-22, 84);
    p.lineTo(-34, 22);
    p.quadraticCurveTo(-100, -10, -104, -76);
    p.quadraticCurveTo(-60, -36, -12, -30);
    p.closePath();
    p.fill();
    p.stroke();
    p.fillStyle = main;
    dot(p, 12, -44, 4);
    for (const s of [-1, 1]) {
      p.beginPath();
      p.moveTo(s * 24, -6);
      p.lineTo(s * 72, -34);
      p.stroke();
      p.beginPath();
      p.moveTo(s * 20, 10);
      p.lineTo(s * 56, -8);
      p.stroke();
    }
  },
  tulip(p, main, dark) {
    p.strokeStyle = dark;
    p.lineWidth = 15;
    p.lineCap = 'round';
    p.beginPath();
    p.moveTo(0, 20);
    p.lineTo(0, 98);
    p.moveTo(0, 92);
    p.quadraticCurveTo(52, 80, 64, 28);
    p.moveTo(0, 92);
    p.quadraticCurveTo(-52, 80, -64, 28);
    p.stroke();
    p.fillStyle = main;
    p.beginPath();
    p.moveTo(0, 34);
    p.bezierCurveTo(-74, 26, -58, -48, -52, -100);
    p.quadraticCurveTo(-32, -72, -24, -50);
    p.quadraticCurveTo(-12, -86, 0, -104);
    p.quadraticCurveTo(12, -86, 24, -50);
    p.quadraticCurveTo(32, -72, 52, -100);
    p.bezierCurveTo(58, -48, 74, 26, 0, 34);
    p.fill();
  },
};
let side: THREE.Material | null = null,
  back: THREE.Material | null = null;

/** The couple's own firm. */
const HOME = {
  emblem: 'pelican',
  sign: 'PELEKANOS',
  main: '#ff7a2f',
  dark: '#173a5e',
};
let coat: THREE.MeshStandardMaterial | null = null;
/** The van is modelled blue with a yellow stripe: this makes it cream, with the stripe in the colour of the firm. */
function respray(
  from: THREE.MeshStandardMaterial,
  b: {main: string},
): THREE.MeshStandardMaterial {
  const img = from.map!.image as ImageBitmap,
    c = document.createElement('canvas'),
    p = c.getContext('2d', {willReadFrequently: true})!;
  c.width = img.width;
  c.height = img.height;
  p.drawImage(img, 0, 0);
  const d = p.getImageData(0, 0, c.width, c.height),
    a = d.data,
    n = parseInt(b.main.slice(1), 16),
    main = [n >> 16, (n >> 8) & 255, n & 255],
    cream = [244, 239, 228];
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i]!,
      g = a[i + 1]!,
      u = a[i + 2]!,
      hi = Math.max(r, g, u),
      sat = hi ? (hi - Math.min(r, g, u)) / hi : 0;
    if (sat < 0.25) continue;
    const blue = u === hi,
      k = Math.min(1.08, hi / (blue ? 118 : 235)),
      w = Math.min(1, (sat - 0.25) * 5),
      to = blue ? cream : main;
    for (let q = 0; q < 3; q++)
      a[i + q] = a[i + q]! * (1 - w) + Math.min(255, to[q]! * k) * w;
  }
  p.putImageData(d, 0, 0);
  const map = new THREE.CanvasTexture(c),
    m = from.clone();
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 8;
  map.wrapS = from.map!.wrapS;
  map.wrapT = from.map!.wrapT;
  m.map = map;
  return m;
}

function sign(w: number, h: number, draw: (p: Pen) => void): THREE.Material {
  const c = document.createElement('canvas'),
    p = c.getContext('2d')!;
  c.width = w;
  c.height = h;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paint = () => {
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.clearRect(0, 0, w, h);
    draw(p);
    map.needsUpdate = true;
  };
  paint();
  void document.fonts
    .load('400 100px "Sofia Sans Extra Condensed"', (BRAND ?? HOME).sign)
    .then(paint, () => {});
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.6,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
const face = (n: number) =>
    `400 ${n}px "Sofia Sans Extra Condensed", Impact, sans-serif`,
  panel = (
    m: THREE.Material,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    yaw = 0,
  ) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.y = yaw;
    o.receiveShadow = true;
    return o;
  };
let doors: THREE.MeshStandardMaterial | null = null,
  top: THREE.Material | null = null,
  stamp: THREE.Material | null = null;
/** Paints the doors of a parcel locker in the colour of the firm and puts its name above them. */
export function locker(model: THREE.Object3D) {
  const b = BRAND ?? HOME;
  model.traverse(o => {
    if (
      !(o instanceof THREE.Mesh) ||
      (o.material as THREE.Material).name !== 'Livery'
    )
      return;
    if (!doors) {
      doors = (o.material as THREE.MeshStandardMaterial).clone();
      doors.color.set(b.main).multiplyScalar(2.1);
    }
    o.material = doors;
  });
  top ??= sign(768, 224, p => {
    p.save();
    p.translate(110, 112);
    p.scale(0.86, 0.86);
    EMBLEM[b.emblem]!(p, b.main, '#f4efe4');
    p.restore();
    p.textBaseline = 'middle';
    p.fillStyle = '#f4efe4';
    p.font = face(150);
    p.fillText(b.sign, 220, 120, 520);
  });
  model.add(panel(top, 0.86, 0.25, 0, 2.12, 0.272));
}
/** Prints the name of the firm on a parcel. */
export function label(model: THREE.Object3D) {
  const b = BRAND ?? HOME;
  stamp ??= sign(768, 224, p => {
    p.save();
    p.translate(120, 112);
    p.scale(0.9, 0.9);
    EMBLEM[b.emblem]!(p, b.main, b.dark);
    p.restore();
    p.textBaseline = 'middle';
    p.fillStyle = b.dark;
    p.font = face(150);
    p.fillText(b.sign, 236, 120, 500);
  });
  for (const s of [1, -1])
    model.add(
      panel(
        stamp,
        0.38,
        0.111,
        -0.05 * s,
        0.27,
        s * 0.2085,
        s > 0 ? 0 : Math.PI,
      ),
    );
  return model;
}
/** Couriers borrow a van wherever they are: this puts the name and the colours of the local firm on it. */
export function livery(model: THREE.Object3D) {
  const b = BRAND ?? HOME;
  model.traverse(o => {
    if (
      o instanceof THREE.Mesh &&
      (o.material as THREE.Material).name === 'Livery'
    )
      o.material = coat ??= respray(
        o.material as THREE.MeshStandardMaterial,
        b,
      );
  });
  side ??= sign(1024, 288, p => {
    p.save();
    p.translate(150, 144);
    p.scale(1.12, 1.12);
    EMBLEM[b.emblem]!(p, b.main, b.dark);
    p.restore();
    p.textBaseline = 'middle';
    p.fillStyle = b.dark;
    p.font = face(190);
    p.fillText(b.sign, 300, 122, 690);
    p.fillStyle = b.main;
    p.font = face(76);
    p.fillText('EXPRESS', 304, 236, 500);
  });
  back ??= sign(512, 192, p => {
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillStyle = b.dark;
    p.font = face(120);
    p.fillText(b.sign, 256, 76, 480);
    p.fillStyle = b.main;
    p.font = face(56);
    p.fillText('EXPRESS', 256, 156, 480);
  });
  const put = (
    m: THREE.Material,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    lean: number,
  ) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.set(-lean, yaw, 0, 'YXZ');
    o.receiveShadow = true;
    model.add(o);
  };
  for (const s of [-1, 1])
    put(side!, 1.9, 0.534, s * 0.862, 1.43, -0.94, (s * Math.PI) / 2, 0.19);
  put(back, 0.95, 0.356, 0, 0.7, -2.6, Math.PI, 0); // they lie on walls that lean inwards
}
