import { RegionId } from '../core/enums.ts';
import tips from '../config/tips.json' with { type: 'json' };
import { Region } from '../core/region.ts';

/** What the couple hear on the way to a place that is still at war. The key caps are written [E]. */
export const PLACE_TIPS = Object.fromEntries(Region.all.flatMap(r => (r.spec.text.tip ? [[r.id, r.spec.text.tip]] : []))) as Partial<Record<RegionId, string>>;
/** The others, one after another, so that none comes twice before all have been read. */
export const TIPS: readonly string[] = tips;
