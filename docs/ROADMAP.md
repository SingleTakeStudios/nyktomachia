# Roadmap

The plan for the full game. The island, Athens and Thessaloniki can be played today; everything after them is an idea, and the order can still change.

It is one game with one story and one saved game. New places continue it.

## The rule of every city

1. Arrive by jet and meet someone who never left.
2. Missions on the ground: spires, rescues, and one thing that only this city has.
3. The big mothership: break the shield, destroy the backup generators inside, get out, destroy the core.
4. The small motherships. Some of them hold the gate to the next city shut. Shoot one down and fly on.

## Act 1: Greece

| Place | State |
|---|---|
| The Island (Thalassini) | playable |
| Athens | playable |
| Thessaloniki | playable |
| Xanthi | next: the old town, the Nestos gorge, and the first gate out of the country |

## Act 2: Europe

Rome, Paris, London, Moscow, Ankara. Ankara comes last because it is the way into Asia.

## Act 3: Asia (proposal)

A route from Ankara to the Pacific, chosen so that no two cities play alike:

| City | Why | What only this city has |
|---|---|---|
| Dubai | towers and desert | a fight up the outside of a skyscraper; sandstorms that hide both sides |
| Mumbai | the most crowded streets of the game | an evacuation by train, in the monsoon |
| Bangkok | canals | boats instead of vans |
| Shanghai | the river between two skylines | a mothership that uses the skyline as its spires |
| Tokyo | the end of the land route | the largest walker of the war, and the flight over the Pacific |

Seoul, Singapore and Hong Kong are good replacements if one of these does not work out.

## Act 4: The USA (cities are a proposal)

San Francisco, Las Vegas, Houston, Washington, New York. Coming from Tokyo, the west coast is first. Houston matters to the story: NASA begins the ship there. New York is the last city on Earth, and the UN meets there.

## Act 5: Payback

- The Earth is free, but the sun is still in its cage. The UN, NASA and ESA build a starship that flies at the speed of light, with what the couple took out of the motherships.
- **Out:** break the cage round the sun. The first real daylight since the war began.
- **The flight** to the aliens' home world. Hyper speed in the jet (Ctrl) is the small version of this.
- **Their world:** destroy the military bases, not the cities. The couple have seen what the other way looks like.
- **The last delivery:** a peace treaty, signature required. The game began with a parcel that needed one.
- The end.

## What has to be built for it

- **Maps.** `tools/maps/build.py` turns OpenStreetMap data into a city. Each new one needs its landmarks modelled by hand and its own trees, cars and house colours.
- **Download size.** Cities should load on demand, so that nobody downloads twenty of them to play one.
- **Ranks.** Whoever plays from the start is a Colonel, the top rank, by the end of the island. A longer game needs more ranks or slower ones.
- **Boss variety.** The four phases stay, but each act needs a new interior and a new kind of core.
- **Languages.** Every city adds about forty spoken lines in English and Greek.
- **Space.** A new flight model and a new kind of map. It is the largest single piece of work here.
