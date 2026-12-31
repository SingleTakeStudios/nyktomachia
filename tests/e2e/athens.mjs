// The side delivery in Athens: it waits on the map after the first mission, runs its time, and is done only once.
import {launch} from './browser.mjs';
const b = await launch(),
  {page, errors} = await b.player('/?region=athens', {
    settings: {quality: 'low', language: 'en'},
  });
await page.waitForSelector('#s-main.on', {timeout: 60000});
const out = await page.evaluate(async () => {
  const M = await import('/src/story/missions.ts'),
    {FIRST} = await import('/src/config.ts'),
    {ERRANDS} = await import('/src/story/errands.ts'),
    g = window.__game,
    m = g.missions,
    e = ERRANDS[0],
    o = {},
    heard = [],
    step = Object.getPrototypeOf(g).update.bind(g);
  g.update = () => {};
  const run = async (s, until, dt = 1 / 30) => {
    for (let t = 0; t < s; t += dt) {
      step(dt);
      if (until?.()) return t;
      if (Math.round(t / dt) % 40 === 0) await new Promise(r => setTimeout(r));
    }
    return until ? null : s;
  };
  const start = i => {
    window.__start('nikos', M.practice(FIRST.athens + i, 'nikos'));
    g.scenes.abort?.();
    g.hold = false;
    m.release();
    g.aliens.patrols = false;
    g.encounters.next = Infinity;
    g.player.health = g.partner.health = 1e6;
  };
  start(0);
  await run(0.5);
  o.notYet = !m.errand;
  start(1);
  m.release();
  const say = g.voice.say.bind(g.voice),
    first = g.voice.interject.bind(g.voice);
  g.voice.say = l => {
    heard.push(...l);
    say(l);
  };
  g.voice.interject = l => {
    heard.push(l);
    first(l);
  };
  g.placeCouple(-100, -500, 0);
  await run(9);
  o.waits =
    m.errand?.id === 'heleny' &&
    m.markers.length === 2 &&
    m.goal.kind === 'start';
  o.called = heard.includes('hl_call');
  const fetch = async () => {
    g.placeCouple(e.from[0] + 2, e.from[1] + 2, 0);
    await run(0.3);
    return m.job?.errand?.id === 'heleny';
  };
  o.fetched = await fetch();
  o.objective = m.objective;
  g.placeCouple(-100, -500, 0);
  m.job.left = 0.05;
  await run(0.3);
  o.expires = !m.job && m.errand?.id === 'heleny';
  o.again = await fetch();
  const D = 9;
  g.placeCouple(e.to[0], e.to[1] - D, 0);
  await run(1);
  o.drones = g.aliens.list.filter(a => a.alive && a.wave === 'errand').length;
  g.aliens.clear('errand');
  g.player.teleport(e.to[0], e.to[1] - 5, 0);
  await run(0.5);
  o.holds = g.player.rig.carrying;
  const cash = g.cash;
  g.player.teleport(e.to[0], e.to[1] + 0.2, 0);
  let said = false;
  await run(16, () => (said = g.voice.speaking === 'heleny' && !m.job));
  await run(1.2);
  o.paid = g.cash - cash;
  o.said = said;
  const c = g.customers.list[0];
  o.hasIt = !!c?.rig.carrying;
  o.lines = heard.filter(l => l.startsWith('hl_'));
  await run(14);
  o.saved =
    JSON.parse(localStorage.getItem('nyktomachia.save')).stats.errand_heleny ===
    1;
  g.placeCouple(e.from[0] + 2, e.from[1] + 2, 0);
  await run(0.5);
  o.once = !m.job && !m.errand;
  g.placeCouple(m.mission.start.at[0], m.mission.start.at[1], 0);
  await run(0.5);
  o.story = m.active;
  return o;
});
const ok =
  out.notYet &&
  out.waits &&
  out.called &&
  out.fetched &&
  out.expires &&
  out.again &&
  out.drones > 0 &&
  out.holds &&
  out.paid > 100 &&
  out.said &&
  out.hasIt &&
  out.saved &&
  out.once &&
  out.story &&
  ['hl_box', 'hl_brake', 'hl_drones', 'hl_thanks', 'hl_who', 'hl_end'].every(
    l => out.lines.includes(l),
  ) &&
  !errors.length;
console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(out), errors.slice(0, 4));
await b.close();
process.exit(ok ? 0 : 1);
