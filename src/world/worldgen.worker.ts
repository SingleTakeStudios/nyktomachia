import {CITY} from '../config.ts';
import {buildCity} from './realcity/buildings.ts';
import {openCityMap} from './realcity/map.ts';
import {RoadNetwork} from './roads.ts';
import {generateWorld, sampleHeight} from './worldgen.ts';

const post = self.postMessage.bind(self) as (
  msg: unknown,
  transfer?: Transferable[],
) => void;
function run() {
  const data = generateWorld(new RoadNetwork(), p =>
      post({progress: p * (CITY ? 0.6 : 1)}),
    ),
    parts: Transferable[] = [data.height.buffer, data.road.buffer];
  if (CITY) {
    data.city = buildCity(
      (x, z) => sampleHeight(data.height, x, z),
      p => post({progress: 0.6 + p * 0.4}),
    );
    parts.push(
      data.city.base.buffer,
      ...data.city.tiles.flatMap(t => [
        t.position.buffer,
        t.normal.buffer,
        t.color.buffer,
        t.facade.buffer,
        t.index.buffer,
      ]),
    );
  }
  post({data}, parts);
}
if (CITY)
  self.onmessage = (e: MessageEvent<ArrayBuffer>) => {
    openCityMap(e.data);
    run();
  }; // the page sends the map first
else run();
