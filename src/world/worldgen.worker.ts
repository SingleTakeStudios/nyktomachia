import { RoadNetwork } from './roads.ts';
import { generateWorld } from './worldgen.ts';

const post = self.postMessage.bind(self) as (msg: unknown, transfer?: Transferable[]) => void;
const data = generateWorld(new RoadNetwork(), p => post({ progress: p }));
post({ data }, [data.height.buffer, data.road.buffer]);
