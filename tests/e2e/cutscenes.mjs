// Photographs cutscenes in real time, a frame in the middle of every shot.  Usage: node cutscenes.mjs <outDir> [id ...]
import {mkdirSync} from 'node:fs';
import {launch} from './browser.mjs';
const [out = 'shots', ...only] = process.argv.slice(2),
  all = [
    ['intro', 0],
    ['signal', 1],
    ['arrival', 2],
    ['recruit', 3],
    ['training', 3],
    ['breach', 7],
    ['landing', 8],
    ['lift', 8],
    ['launch', 8],
    ['shipfall', 8],
    ['debrief', 8],
    ['ferry', 12],
    ['athens', 0],
    ['lights', 1],
    ['freed', 5],
    ['gulf', 0, 't'],
    ['severed', 4, 't'],
    ['departure', 5, 't'],
    ['departure', 5, 's', 'departure-s'],
    ['departure', 5, 'x', 'departure-x'],
    ['departure', 5, 'a', 'departure-a'],
    ['departure', 8, '', 'departure-m9'],
    ['departure', 13, '', 'departure-m14'],
    ['refit', 8],
    ['horns', 5, 't'],
    ['frost', 0, 's'],
    ['hush', 0, 'x'],
    ['severed', 4, 'x', 'severed-x'],
    ['encore', 5, 'x'],
    ['recruits', 5, 'x'],
    ['severed', 4, 's', 'severed-serres'],
    ['thaw', 5, 's'],
    ['fogbound', 0, 'i'],
    ['severed', 4, 'i', 'severed-i'],
    ['bothshores', 5, 'i'],
    ['departure', 5, 'i', 'departure-i'],
    ['frozen', 0, 'k'],
    ['severed', 4, 'k', 'severed-k'],
    ['twelve', 5, 'k'],
    ['departure', 5, 'k', 'departure-k'],
    ['blank', 0, 'g'],
    ['cablecar', 1, 'g'],
    ['mercy', 1, 'g'],
    ['severed', 1, 'g', 'severed-g'],
    ['signed', 2, 'g'],
    ['departure', 2, 'g', 'departure-g'],
    ['upstairs', 0, 'd'],
    ['beacon', 2, 'd'],
    ['severed', 4, 'd', 'severed-d'],
    ['dust', 5, 'd'],
    ['departure', 5, 'd', 'departure-d'],
    ['monsoon', 0, 'b'],
    ['lasttrain', 1, 'b'],
    ['severed', 1, 'b', 'severed-b'],
    ['ebb', 2, 'b'],
    ['departure', 2, 'b', 'departure-b'],
    ['weightless', 0, 'h'],
    ['crossing', 2, 'h'],
    ['severed', 4, 'h', 'severed-h'],
    ['landed', 5, 'h'],
    ['departure', 5, 'h', 'departure-h'],
    ['nobody', 0, 'j'],
    ['wall', 2, 'j'],
    ['asks', 4, 'j'],
    ['severed', 4, 'j', 'severed-j'],
    ['recalled', 5, 'j'],
    ['departure', 5, 'j', 'departure-j'],
    ['nonorth', 0, 'y'],
    ['fireworks', 1, 'y'],
    ['severed', 1, 'y', 'severed-y'],
    ['southward', 2, 'y'],
    ['departure', 2, 'y', 'departure-y'],
    ['white', 0, 'u'],
    ['shaft', 0, 'u'],
    ['elders', 0, 'u'],
    ['daylight', 0, 'u'],
    ['icebreak', 0, 'u'],
    ['departure', 0, 'u', 'departure-u'],
    ['faceless', 0, 'r'],
    ['parade', 1, 'r'],
    ['severed', 1, 'r', 'severed-r'],
    ['mirrors', 2, 'r'],
    ['departure', 2, 'r', 'departure-r'],
    ['vertigo', 0, 'f'],
    ['onestep', 1, 'f'],
    ['severed', 1, 'f', 'severed-f'],
    ['corner', 2, 'f'],
    ['departure', 2, 'f', 'departure-f'],
    ['ceiling', 0, 'n'],
    ['heave', 4, 'n'],
    ['severed', 4, 'n', 'severed-n'],
    ['blue', 5, 'n'],
    ['departure', 5, 'n', 'departure-n'],
    ['please', 0, 'l'],
    ['bell', 1, 'l'],
    ['severed', 1, 'l', 'severed-l'],
    ['queue', 2, 'l'],
    ['departure', 2, 'l', 'departure-l'],
    ['lonely', 0, 'p'],
    ['apart', 0, 'p'],
    ['again', 3, 'p'],
    ['lamps', 4, 'p'],
    ['severed', 4, 'p', 'severed-p'],
    ['toast', 5, 'p'],
    ['departure', 5, 'p', 'departure-p'],
    ['becalmed', 0, 'c'],
    ['doctor', 1, 'c'],
    ['severed', 1, 'c', 'severed-c'],
    ['kites', 2, 'c'],
    ['departure', 2, 'c', 'departure-c'],
    ['ranks', 0, 'w'],
    ['visitors', 0, 'w'],
    ['stampede', 1, 'w'],
    ['severed', 1, 'w', 'severed-w'],
    ['frogs', 2, 'w'],
    ['departure', 2, 'w', 'departure-w'],
    ['starless', 0, 'e'],
    ['sirius', 0, 'e'],
    ['riddle', 1, 'e'],
    ['belt', 2, 'e'],
    ['lance', 4, 'e'],
    ['severed', 4, 'e', 'severed-e'],
    ['galaxy', 5, 'e'],
    ['departure', 5, 'e', 'departure-e'],
    ['summons', 0, 'v'],
    ['lightspeed', 0, 'v'],
    ['touchdown', 0, 'v'],
    ['strangers', 0, 'q'],
    ['lanterns', 0, 'q'],
    ['boats', 1, 'q'],
    ['catch', 2, 'q'],
    ['adrift', 2, 'q'],
    ['weather', 2, 'q'],
    ['belts', 0, 'z'],
    ['whistle', 0, 'z'],
    ['boarding', 2, 'z'],
    ['scrap', 2, 'z'],
    ['rings', 0, 'o'],
    ['unspoken', 1, 'o'],
    ['doorstep', 2, 'o'],
    ['signature', 2, 'o'],
    ['gifts', 2, 'o'],
    ['sunrise', 0, 'fin'],
    ['party', 0, 'fin'],
  ],
  jobs = all.filter(
    ([id, , , file]) => !only.length || only.includes(file ?? id),
  );
mkdirSync(out, {recursive: true});
const CITY = new Set(['athens', 'lights', 'freed']),
  b = await launch();
let bad = 0;
const worker = async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [id, m, where, file = id] = j,
      {page, errors, close} = await b.player(
        where === 'a'
          ? '/?region=athens'
          : where === 'x'
            ? '/?region=xanthi'
            : where === 'v'
              ? '/?region=athens2'
              : where === 'q'
                ? '/?region=harbour'
                : where === 'z'
                  ? '/?region=factory'
                  : where === 'o'
                    ? '/?region=capital'
                    : where === 'fin'
                      ? '/?region=home'
                      : where === 'e'
                        ? '/?region=cairo'
                        : where === 'w'
                          ? '/?region=nairobi'
                          : where === 'c'
                            ? '/?region=capetown'
                            : where === 'p'
                              ? '/?region=paris'
                              : where === 'l'
                                ? '/?region=london'
                                : where === 'n'
                                  ? '/?region=newyork'
                                  : where === 'f'
                                    ? '/?region=sanfrancisco'
                                    : where === 'r'
                                      ? '/?region=rio'
                                      : where === 'u'
                                        ? '/?region=antarctica'
                                        : where === 'y'
                                          ? '/?region=sydney'
                                          : where === 'j'
                                            ? '/?region=tokyo'
                                            : where === 'h'
                                              ? '/?region=shanghai'
                                              : where === 'b'
                                                ? '/?region=mumbai'
                                                : where === 'd'
                                                  ? '/?region=dubai'
                                                  : where === 'g'
                                                    ? '/?region=tbilisi'
                                                    : where === 'k'
                                                      ? '/?region=moscow'
                                                      : where === 'i'
                                                        ? '/?region=istanbul'
                                                        : where === 's'
                                                          ? '/?region=serres'
                                                          : where
                                                            ? '/?region=thessaloniki'
                                                            : CITY.has(id)
                                                              ? '/?region=athens'
                                                              : '/',
        {viewport: {width: 960, height: 540}, settings: {quality: 'medium'}},
      );
    try {
      await page.waitForSelector('#s-main.on', {timeout: 45000});
      await page.waitForTimeout(700);
      await page.evaluate(
        ([id, m]) => {
          const g = window.__game;
          window.__start('danae', {
            v: 2,
            hero: 'danae',
            mission:
              m +
              (/athens2/.test(location.search)
                ? 111
                : /harbour/.test(location.search)
                  ? 112
                  : /factory/.test(location.search)
                    ? 115
                    : /capital/.test(location.search)
                      ? 118
                      : /home/.test(location.search)
                        ? 121
                        : /athens/.test(location.search)
                          ? 14
                          : /thess/.test(location.search)
                            ? 20
                            : /serres/.test(location.search)
                              ? 26
                              : /xanthi/.test(location.search)
                                ? 32
                                : /istanbul/.test(location.search)
                                  ? 38
                                  : /moscow/.test(location.search)
                                    ? 44
                                    : /tbilisi/.test(location.search)
                                      ? 50
                                      : /dubai/.test(location.search)
                                        ? 53
                                        : /mumbai/.test(location.search)
                                          ? 59
                                          : /shanghai/.test(location.search)
                                            ? 62
                                            : /tokyo/.test(location.search)
                                              ? 68
                                              : /sydney/.test(location.search)
                                                ? 74
                                                : /antarctica/.test(
                                                      location.search,
                                                    )
                                                  ? 77
                                                  : /rio/.test(location.search)
                                                    ? 78
                                                    : /sanfrancisco/.test(
                                                          location.search,
                                                        )
                                                      ? 81
                                                      : /newyork/.test(
                                                            location.search,
                                                          )
                                                        ? 84
                                                        : /london/.test(
                                                              location.search,
                                                            )
                                                          ? 90
                                                          : /paris/.test(
                                                                location.search,
                                                              )
                                                            ? 93
                                                            : /capetown/.test(
                                                                  location.search,
                                                                )
                                                              ? 99
                                                              : /nairobi/.test(
                                                                    location.search,
                                                                  )
                                                                ? 102
                                                                : /cairo/.test(
                                                                      location.search,
                                                                    )
                                                                  ? 105
                                                                  : 0),
            x: -290,
            z: 2440,
            hour: m === 2 ? 17.4 : 10,
            cash: 0,
            health: 100,
            armor: 0,
            ammo: {rifle: 200},
            weapons: ['pistol', 'rifle'],
            grenades: 0,
            upgrades: {},
            visited: ['hq'],
            stats: {},
            savedAt: 1,
          });
          g.scenes.abort();
          const one =
            /antarctica/.test(location.search) ||
            id === 'apart' ||
            id === 'visitors' ||
            id === 'sirius';
          g.missions.active = one || id === 'departure';
          if (id === 'departure')
            g.missions.step = g.missions.mission.steps.findIndex(
              q => q.do === 'scene',
            );
          if (id === 'lights' || id === 'freed') g.placeCouple(123, 58, 0);
          if (id === 'arrival') g.placeCouple(-1138, 362, 0);
          if (id === 'breach' || (m === 8 && id !== 'departure'))
            g.placeCouple(1450, 720, -1.6);
          if (id === 'debrief') g.flags.add('shipdown');
          if (id === 'severed')
            g.placeCouple(
              ...(/xanthi/.test(location.search)
                ? [239, -841]
                : /istanbul/.test(location.search)
                  ? [-90, 345]
                  : /serres/.test(location.search)
                    ? [1015, -1012]
                    : [-352, 264]),
              0,
            );
          if (id === 'horns') g.placeCouple(13, 716, 0);
          if (one) {
            g.missions.update = () => {};
            g.missions.step = g.missions.mission.steps.findIndex(
              q => q.id === id,
            );
            if (id === 'elders' || id === 'daylight') g.deck.go('inside');
            if (id === 'icebreak') g.placeCouple(-700, 1914, 3.14);
          }
          if (id === 'touchdown') g.orbit.set(true);
          if (id === 'lift') g.deck.go('inside');
          if (id === 'launch') g.deck.go('hull');
          void g.playScene(id);
        },
        [id, m],
      );
      // steps the scene to the middle of each shot, so the pictures do not depend on how fast this machine draws
      for (let n = 0; n < 24; n++) {
        const more = await page.evaluate(async () => {
          const g = window.__game,
            s = g.scenes,
            up = Object.getPrototypeOf(g).update.bind(g);
          g.update = () => {};
          const q = s.queue;
          if (!q.length) return false;
          const len = q.length,
            half = q[0].s * 0.55;
          while (s.t < half && s.queue.length === len) up(1 / 30);
          for (let i = 0; i < 4; i++) {
            up(1 / 1000);
            await new Promise(r => requestAnimationFrame(r));
          }
          return true;
        });
        if (!more) break;
        await page.waitForTimeout(250);
        await page.screenshot({
          path: `${out}/${file}-${n}.jpg`,
          type: 'jpeg',
          quality: 80,
        });
        await page.evaluate(() => {
          const g = window.__game,
            s = g.scenes,
            up = Object.getPrototypeOf(g).update.bind(g),
            len = s.queue.length;
          for (let k = 0; k < 900 && s.queue.length === len; k++) up(1 / 30);
        });
      }
    } catch (e) {
      bad++;
      console.log('FAIL', id, String(e).slice(0, 300));
    }
    if (errors.length) {
      bad++;
      console.log(id, [...new Set(errors)].slice(0, 3).join('\n'));
    } else console.log('ok', id);
    await close();
  }
};
await Promise.all([worker(), worker()]);
await b.close();
process.exit(bad ? 1 : 0);
