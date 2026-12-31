// Stages a poster shot in the game and sets the title on it.  Usage: node tools/trailer/thumbnail.mjs <out.jpg>
import {readFileSync} from 'node:fs';
import {launch} from '../../tests/e2e/browser.mjs';
const [out] = process.argv.slice(2),
  here = f => readFileSync(new URL(f, import.meta.url), 'utf8');
// away: metres from the beam, side: compass angle from it, back: camera to couple, low: camera height, up: how far above the heads it looks
const SHOT = {
  away: 1700,
  side: 2.6,
  back: 1.85,
  low: 0.84,
  up: -0.06,
  fov: 54,
  hour: 19,
};
const b = await launch(),
  {page, errors} = await b.player('/licenses.txt', {
    viewport: {width: 1920, height: 1080},
  });
await page.addInitScript(here('./rig.js'));
await page.addInitScript(() =>
  localStorage.setItem(
    'nyktomachia.settings',
    JSON.stringify({
      quality: 'high',
      language: 'en',
      subtitles: false,
      difficulty: 'normal',
    }),
  ),
);
await page.goto(page.url().replace('/licenses.txt', '/'));
await page.waitForSelector('#s-main.on', {timeout: 90000});
await page.waitForTimeout(1500);
await page.addStyleTag({
  content:
    '#hud,#subs,#card,#skip,.screen,#banner,#hint{display:none!important} body::before,body::after{display:none!important}',
});
await page.evaluate(() => rig.take());
await page.evaluate(o => {
  rig.begin(5);
  const g = kit.start(7),
    s = g.scenes,
    LAND = [1350, 700],
    x = LAND[0] + Math.sin(o.side) * o.away,
    z = LAND[1] + Math.cos(o.side) * o.away,
    yaw = o.side,
    S = Math.sin(yaw),
    C = Math.cos(yaw),
    P = g.player,
    Q = g.partner;
  g.world.sky.hour = o.hour;
  g.world.sky.running = false;
  if (g.world.grass) g.world.grass.mesh.visible = false;
  g.arsenal.unarmed = true;
  for (const h of [P, Q]) {
    h.dress(false);
    h.equip(null);
  }
  const put = (h, r, f, turn) => {
    h.teleport(x + C * r + S * f, z - S * r + C * f, yaw + turn);
  }; // r: to the right of the picture
  g.placeCouple(x, z, yaw);
  put(P, 0.62, 0, -0.16);
  put(Q, -0.66, -0.12, 0.2);
  P.rig.carrying = true;
  const box = g.assets.model('parcel');
  box.position.set(0, 0.93, 0.38);
  box.scale.setScalar(0.58);
  P.rig.root.add(box);
  P.rig.load = 0.17;
  const Light = g.fx.light.constructor,
    y = P.pos.y;
  for (const [c, i, r, f, h] of [
    [0xffd9b0, 24, -1.6, 2.7, 2.3],
    [0x46f0e0, 26, 1.9, -1.6, 2.3],
    [0xb060ff, 7, -1.9, -1.6, 2.3],
  ]) {
    const l = new Light(c, i, 9, 1.6);
    l.position.set(x + C * r + S * f, y + h, z - S * r + C * f);
    g.scene.add(l);
  }
  kit.cam(() => [
    x + S * o.back,
    y + o.low,
    z + C * o.back,
    x,
    y + 1.6 + o.up,
    z,
    o.fov,
  ]);
  rig.pre = () => {
    g.aliens.clear();
    put(P, 0.62, 0, -0.16);
    put(Q, -0.66, -0.12, 0.2);
    for (const h of [P, Q]) h.rig.showGun(false);
  };
}, SHOT);
for (let k = 0; k < 75; k++) await page.evaluate(() => rig.step(1 / 60));
const picture = (await page.screenshot({type: 'jpeg', quality: 97})).toString(
  'base64',
);
const card = await page.context().newPage();
await card.setViewportSize({width: 1280, height: 720});
await card.route('**/thumb.html', r =>
  r.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><style>
@font-face{font-family:Saira;src:url(/node_modules/@fontsource/saira-stencil-one/files/saira-stencil-one-latin-400-normal.woff2)}
*{margin:0}body{width:1280px;height:720px;overflow:hidden;position:relative;background:url(data:image/jpeg;base64,${picture}) center/cover;font-family:Saira;color:#f7efdf}
body::before{content:'';position:absolute;inset:0;background:linear-gradient(0deg,rgb(8 10 24/.96) 0,rgb(8 10 24/.78) 15%,rgb(8 10 24/0) 32%)}
h1{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-weight:400;font-size:166px;line-height:.8;text-shadow:0 5px 0 #0c1826,0 0 34px rgb(6 12 22/.9)}
p{position:absolute;left:34px;top:30px;background:#ff7a2f;color:#0c1826;font-size:54px;line-height:1;padding:12px 22px 14px}</style><p>Alpha trailer</p><h1>NYKTOMACHIA</h1>`,
  }),
);
await card.goto(`${new URL(page.url()).origin}/thumb.html`);
await card.evaluate(() => document.fonts.ready);
await card.screenshot({path: out, type: 'jpeg', quality: 92});
console.log(
  'title',
  JSON.stringify(
    await card.evaluate(() => {
      const r = document.createRange();
      r.selectNodeContents(document.querySelector('h1'));
      const q = r.getBoundingClientRect();
      return [q.left, q.right, q.top, q.bottom].map(Math.round);
    }),
  ),
);
console.log(
  [...new Set(errors)].slice(0, 3).join('\n').slice(0, 900) || 'no page errors',
);
await b.close();
process.exit(0);
