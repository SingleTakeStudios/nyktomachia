import skyline from '../config/skyline.json' with { type: 'json' };

/** The cities with a mothership over them: latitude and longitude. The first five are the ones the story visits. */
export const CITIES: readonly (readonly [name: string, lat: number, lon: number])[] = skyline.map(c => [c.name, c.lat, c.lon]);
