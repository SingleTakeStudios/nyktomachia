// The shield generators of every big mothership stand on its hull and under its shield.
// Usage: node tests/e2e/generators.mjs [region ...] [--shots <folder>]
import {mkdirSync} from 'node:fs';
import {few, launch} from './browser.mjs';
const only = process.argv.slice(2),
  at = only.indexOf('--shots'),
  out = at < 0 ? '' : only.splice(at, 2)[1],
  b = await launch();
if (out) mkdirSync(out, {recursive: true});
let bad = 0;
const start = async region => {
  const p = await b.player(`/?region=${region}`, {
    viewport: out ? {width: 1280, height: 720} : {width: 320, height: 180},
  });
  await p.page.waitForSelector('#s-main.on', {timeout: 60000});
  return p;
};
const first = await start('island'),
  ships = await first.page.evaluate(async () => {
    const {ALL_MISSIONS} = await import('/src/story/missions.ts'),
      {Region} = await import('/src/core/region.ts');
    return ALL_MISSIONS.flatMap((m, story) =>
      m.steps.some(s => s.stage === 'shield')
        ? [
            {
              story,
              id: m.id,
              region: Region.all.findLast(r => r.first <= story).id,
            },
          ]
        : [],
    );
  });
await first.close();
await few(
  ships
    .filter(s => !only.length || only.includes(s.region))
    .map(({story, id, region}) => async () => {
      const {page} = await start(region),
        r = await page.evaluate(async story => {
          const M = await import('/src/story/missions.ts'),
            {shell} = await import('/src/combat/shield.ts'),
            {hullTop} = await import('/src/world/mothership.ts'),
            g = window.__game,
            step = Object.getPrototypeOf(g).update.bind(g),
            run = async s => {
              for (let i = 0; i < s * 30; i++) {
                if (g.cinematic) g.scenes.skip();
                step(1 / 30);
              }
            };
          window.__start('danae', M.practice(story, 'danae'), true);
          g.update = () => {};
          const m = g.missions;
          if (!m.active) m.begin();
          g.scenes.abort();
          m.step = m.mission.steps.findIndex(s => s.stage === 'shield') - 1;
          m.next();
          await run(1);
          const h = g.scenes.hull,
            e = shell(h),
            d = g.air.shield.mesh,
            V = g.camera.position.constructor,
            v = new V();
          g.scenes.ship.updateMatrixWorld(true);
          const list = g.air.targets
            .filter(x => x.kind === 'generator')
            .map(x => {
              let far = 0,
                low = 1e9,
                high = -1e9;
              x.mesh.traverse(o => {
                const p = o.geometry?.attributes.position;
                for (let i = 0; i < (p?.count ?? 0); i++) {
                  o.localToWorld(v.fromBufferAttribute(p, i));
                  far = Math.max(
                    far,
                    Math.hypot(
                      (v.x - d.position.x) / d.scale.x,
                      (v.y - d.position.y) / d.scale.y,
                      (v.z - d.position.z) / d.scale.z,
                    ),
                  );
                  const top = hullTop(Math.hypot(v.x - h.x, v.z - h.z), h);
                  low = Math.min(low, v.y - top);
                  high = Math.max(high, v.y - top);
                }
              });
              return [+far.toFixed(2), Math.round(low), Math.round(high)];
            });
          return {
            list,
            r: h.r,
            tall: Math.round(e.tall),
            ship: g.scenes.ship.position.toArray().map(Math.round),
            hull: [h.x, h.y, h.z].map(Math.round),
            dome: d.position.toArray().map(Math.round),
            scale: d.scale.toArray().map(Math.round),
            tilt: g.scenes.ship.rotation.toArray().slice(0, 3),
          };
        }, story),
        ok =
          r.list.length === 4 &&
          r.list.every(
            ([far, low, high]) => far < 0.95 && low < 2 && high > 15,
          );
      if (!ok) bad++;
      console.log(ok ? 'PASS' : 'FAIL', id, region, JSON.stringify(r));
      if (out)
        for (const side of [0, 1]) {
          await page.evaluate(side => {
            const g = window.__game,
              h = g.scenes.hull,
              x = g.air.targets.find(q => q.kind === 'generator'),
              a = Math.atan2(x.pos.x - h.x, x.pos.z - h.z);
            document.querySelector('#hud').style.opacity = 0;
            g.air.shield.flash(3);
            const f = side ? 420 : h.r * 1.9;
            g.camera.position.set(
              h.x + Math.sin(a + (side ? 0.12 : 0.5)) * (side ? h.r + 60 : f),
              h.y + (side ? 190 : h.r * 0.55),
              h.z + Math.cos(a + (side ? 0.12 : 0.5)) * (side ? h.r + 60 : f),
            );
            if (side) g.camera.lookAt(x.pos);
            else g.camera.lookAt(h.x, h.y, h.z);
            g.camera.updateMatrixWorld(true);
            g.air.shield.mesh.material.uniforms.a.value = 1.6;
            g.air.shield.mesh.visible = true;
            const c = g.renderer;
            c.render ? c.render(g.scene, g.camera, 0) : 0;
          }, side);
          await page.waitForTimeout(400);
          await page.screenshot({
            path: `${out}/${id}-${side}.jpg`,
            type: 'jpeg',
          });
        }
    }),
  3,
);
await b.close();
process.exit(bad ? 1 : 0);
