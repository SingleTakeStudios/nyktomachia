# Settings

Everything that is a number, a name or a list, and not a rule, is in `src/config/*.json`. The files are part of the build, so a change shows after a reload in `npm run dev` and after a new `npm run build`. Names in them (`rifle`, `athens`, `grunt`) must be values of the enums in `src/core/enums.ts`; `tests/unit/config.test.ts` checks that. Texts are English and need a translation in `src/i18n/el.json`.

| File | What is in it |
|---|---|
| `regions.json` | Every place of the story, in order. See below |
| `warPlans.json` | From which mission of a region on there are uniforms, patrols, falling spires, no beam, peace and an open gate |
| `difficulty.json` | The four difficulties: damage taken, strength and number of aliens, allies, supplies |
| `aliens.json` | Health, speed, weapons, reward and looks of every alien |
| `weapons.json`, `reloads.json` | The five guns: damage, rate, magazine, range, how they are held; and how each is reloaded |
| `traffic.json` | Which cars drive around in each place and how often (`mix` is for every region without its own list), how many at once (`cap`, and `capAtWar`), and how wide half a road must be for anything longer than six metres to appear on it or turn into it (`wide`, in metres) |
| `vehicles.json`, `driving.json` | Cars and the motorcycle; nitro, brakes and gravity for all of them |
| `jet.json` | The jet and the flyer: speeds over the island and over cities, how long the afterburner and hyper speed last (`boost`, in seconds), cannon, rockets, laser with its colours (`tiers`: damage as a multiple of the first, and after which city), and what the big mothership can take |
| `ranks.json` | The two armies, `greece` and `world`: the ranks with their badges (`c` chevrons, `a` arcs, `s` stars, `x` crossed swords, `b` bars), the XP the first promotion takes and how much more each one after it, and what a level gives. The last rank of each comes from the story |
| `gifts.json`, `upgrades.json` | What free cities give; what the drop boxes sell |
| `encounters.json` | The small alien missions after the war |
| `talks.json`, `tips.json` | What the couple talk about on the road; tips on the loading screen |
| `sounds.json` | `takes`: how many takes there are of an effect (`rifle`, `rifle2`, …); the game picks one at random. `loops`: exact length in seconds of the sounds that repeat, as `tools/audio/recorded.py` cuts them. `places`: what each region sounds like in the background: `sound`, `vol`, `war` (the part that is left during the occupation) and `near` (x, z and radius, if it is only heard round one spot) |
| `music.json` | Loop lengths, radio stations, songs that make way for battle music |
| `heroes.json`, `skyline.json`, `app.json` | The couple; the cities that other soldiers set free: place, the region during which it happens (`freed`) and what the map says about it (`how`), with the news as the line `nw_<id>`; title and studio |

## A region

| Field | Meaning |
|---|---|
| `id`, `name` | The value in `RegionId`, and the name on screen |
| `map` | Whose map it uses, when it has none of its own |
| `theirs` | On the aliens' world: no people, traffic, wall or flights |
| `missions`, `xp`, `fights` | How many missions, the XP for each, and what the fights in it are usually worth. The first mission of every region follows from these counts |
| `war` | A plan of `warPlans.json` |
| `lon`, `lat` | Place on the map of the world |
| `brand` | The courier firm that lends its van |
| `ship` | Height, width, thickness and radius of the big mothership |
| `airfield` | Middle and heading of the runway, half its length and width, and where the jet waits |
| `gates` | Ways through the wall: the edge (`side`), how far along it (`at`), the small ship that has to fall first, and `inward` for a gate that opens from the other side first |
| `holders` | Motherships behind the wall, by edge |
| `fleet` | Small motherships inside the wall; the one with `door` holds the way on |
| `outposts` | Where the wrecks and barricades of the army stand |
| `menuHour`, `arrival`, `departure` | Time of day behind the menu, the first flight in, and what is said at take-off |
| `radio` | Radio lines before (`during`) and after the beam is cut or the city is free (`from`) |
| `text` | Loading text, tip, and the goal when the way on is `shut` or `open` |

Not here on purpose: missions and cutscenes (`src/story/`) refer to places and to each other in code, and the tables next to the shaders and landmarks mean nothing without them.
