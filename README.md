# Nyktomachia

*The night has come for us.* The title is the ancient Greek word for a battle fought at night.

A single-player open-world action game for the browser. Danae and Nikos are a couple and couriers for Pelekanos Express on Thalassini, a fictional 10 × 10 km Greek island. One parcel marked "signature required" turns out to be a beacon, and the island gets invaded. The army recruits them, trains them for six months, and sends them back to take it. You play one of them, the AI plays the other, and you can swap at any time.

![Main menu](docs/menu.png)

| | |
|---|---|
| ![Mothership](docs/arrival.png) | ![Spire](docs/spire.png) |
| ![Six months later](docs/training.png) | ![Chora in the blackout](docs/chora.png) |
| ![The assault on the mothership](docs/jet.png) | ![Olive groves](docs/trees.png) |

## Run it

Needs Node 26 or newer and a browser with WebGL 2.

```sh
npm install
npm run dev        # development, http://localhost:5173
npm run build      # static site in dist/, host it anywhere
npm run preview    # serve the build locally
```

All assets are in the repository. There is no server and no API key.

Or with Docker, which builds the game and serves it with nginx at http://localhost:8080:

```sh
docker build -t nyktomachia .
docker run --rm -p 8080:80 nyktomachia
```

To host it behind Traefik, use `docker-compose.yml`, which runs the image published on `ghcr.io`. It needs Traefik's `websecure` entrypoint and a `strict-path` middleware in its file provider, and Traefik must be able to reach the `nyktomachia` network.

```sh
cp .env.example .env    # set DOMAIN
docker compose pull     # also gets updates
docker compose up -d
```

By default it runs the nightly build and only private networks can open it. `.env.example` shows how to choose a release and how to open it to everyone.

## Controls

| On foot | | In a vehicle | |
|---|---|---|---|
| WASD, Shift, Space, C | walk, run, jump, roll | W / S, A / D | throttle and brake, steer |
| Mouse, right, left | look, aim, fire | Space, **Shift** | handbrake, **nitro** |
| R, G, 1 to 5 or wheel | reload, grenade, weapons | R, H | radio, horn |
| | | **Hold right mouse** | **first-person view** (passenger: aim) |
| E | enter, revive, use drop box | E | get out |
| **Tab** | **swap heroes** | **Tab** | **partner drives, you shoot** |
| **Q** | **Overdrive** (when Bond is full) | M, Esc | map, pause |
| X | partner: follow or hold | | |

Gamepads work too.

## What's in it

- **One story, twenty-six missions**, from the island through Athens to Thessaloniki. There is one saved game, and it remembers what you did everywhere: a city you have freed stays free, and its gates stay open.
- **The island.** Fourteen missions. Nine lead from an ordinary delivery round to an air assault on the mothership; four more follow the war: undelivered letters, a dark lighthouse, two lost patrols, the last boat, and a second mothership far out at sea.
- **Athens.** Six missions in the real city, 5 x 5 km of it, built from OpenStreetMap: 52,000 buildings with their true outlines, 725 km of streets and the real hills. The Acropolis, the Temple of Zeus, the old stadium, Hadrian's Arch and Lycabettus are where they should be, and the GPS follows real streets.
- **Thessaloniki.** Six missions in 5 x 5 km of the real centre from OpenStreetMap, with 27,000 buildings, 425 km of streets and the Thermaic Gulf. The ship hangs over the water and drinks it. Stratos, a tugboat captain, needs supplies at Aristotelous Square, three spires destroyed, sixty people brought out of Yedi Kule, a transmitter taken from the Rotunda, and a very large parcel delivered to the quay. You arrive in the jet: jump out with [E], and the story goes on when you land. "Back to the jet" in the pause menu takes you up again.
- **A big mothership over every city**, in four parts: break the shield from the jet, destroy the backup generators inside on foot, fight your way out, then destroy the core. Progress is saved at each part.
- **Small motherships.** Four more hang over each city. The big one shields them; once it has fallen you can hunt them with the jet, and they shoot back. One of them holds the gate to the next city shut.
- **One journey, by air.** Every region is closed off by a wall of plasma, held up by motherships. Bring down the second mothership of the island and the way to Athens opens; free Athens, shoot down the small ship in the north, and the way to Thessaloniki opens. Fly through a golden gate to travel, in both directions, with your money and gear. The gate to Xanthi is not open yet. The plan for the whole game is in [docs/ROADMAP.md](docs/ROADMAP.md).
- **Hyper speed.** Hold Ctrl (or V) in the jet: past Mach 2 over a city, Mach 6 over the island. It pulls up over hills and roofs by itself. The jet climbs to 5 km.
- **Nineteen cutscenes**, from an opening that dives from orbit to the island, to the briefing by the UN. Press E to skip any of them.
- **An island that fights back.** After the attack every islander is armed, aliens hunt them too, and owners hand over their cars. Before the attack, cars cannot be borrowed.
- **Allies.** Soldiers or islanders join you wherever something has to be defended or destroyed.
- **Mission list.** "Missions" in the main or pause menu starts any mission in any region at once, with the gear and the rank you would have by then. It also has free roam in each region. It never changes your saved game.
- **The light follows the story.** Sunny delivery rounds, then a mothership 5.8 km wide that covers half of the island. The aliens close a Dyson sphere round the sun and harvest it, so the war is fought in the dark: blackouts, burning towns, wrecks, searchlights and alien growth round the spires. Win, and the island gets its power back, but the sun stays in its cage: the rest of the world still has to be freed.
- **A last mission in six parts.** Break the shield, land on the mothership, destroy three backup generators on foot and steal the invasion plans, fight back to the lift and up to the jet on the hull, destroy the core, shoot down the last alien jets, and land at Kastro Airfield. Progress is saved at each part, and each part can be started from the mission list.
- **Life after the war.** The couple keep their uniforms and guns, deliver parcels again, and now and then aliens turn up: a nest in the fields, a raid on a town, an ambush on the road, a pod from the mainland. These small missions are random and can be ignored.
- **A fighter jet.** Take off from the airstrip below Fort Kastro, break the mothership's four shield generators (the shield stops the jet, shells and rockets, only the laser passes), and that is only the first part of the last mission. Afterwards the jet stays on the runway for free flight. In the air: mouse steers, W / S faster and slower, Shift afterburner, Ctrl hyper speed, left mouse fires the chosen weapon (1 cannon, 2 homing rockets, 3 laser, or the mouse wheel), right mouse cockpit view, E ejects. Hold S to come down and land.
- **Fifteen towns** joined by about 108 km of road.
- **People everywhere.** Up to 50 islanders around you in the bigger towns, some stopping to chat, and walkers on the country roads. Fewer dare to go out once the invasion starts.
- **Nitro.** Hold Shift in any car or on any bike to reach 500 km/h. It never runs out, and nothing can damage you while it burns.
- **Ranks.** Once trained, the couple earn XP for kills, spires, missions, deliveries and revives. Each of the 12 levels is a promotion, from Private to Colonel, with more health and gun damage.
- **Four difficulty levels**, from Story to Titanomachy.
- **Footsteps that match the ground.** Asphalt, paving, grass, soil, sand, rock, water, metal and alien growth each sound different, for the couple, islanders, soldiers and every alien with legs.
- **Customers with something to say.** They call out when you come near, grow impatient if you just stand there, and thank you for the parcel.
- **English and Greek** menus, objectives, subtitles and voices.
- **Two heroes.** Your partner follows, fights, drives the GPS route, and drags you back up when you go down. You do the same for them.
- **Bond.** Fighting and reviving together fills a meter that triggers slow-motion Overdrive.
- **Parcels have condition.** Drive badly and the tip shrinks. Tips buy upgrades.
- **Drop boxes** save, heal, sell ammo and upgrades, offer jobs and handle fast travel.
- Seven vehicles, five weapons, grenades, ten alien types (mites that explode, stalkers you can hardly see, lancers that snipe, wardens that shield the others, and the Colossus among them), traffic, pedestrians, day and night.
- Retrying a mission quietly makes it easier, so nobody gets stuck. Titanomachy switches this off.

## AI tools used, and what each one did

| Tool / model | What it did |
|---|---|
| **Claude Code (Claude Opus 5.6)** | Game design, story, dialogue and Greek translation; all TypeScript, shaders, UI and tests; found and checked the open-licence models; playtested through headless Chrome with a scripted bot and by reading screenshots |
| **Claude, through Blender 5.3 scripts** | 31 original models (`tools/blender/build_models.py`), six kinds of tree, each with a flat version for the distance (`tools/blender/trees.py`), and the conversion of the people and their clips (`tools/characters/build.py`) |
| **VoxCPM2** (open speech model, run locally) | Acts all 268 lines in English and Greek (750 clips, because both heroes read the couple's lines). Claude wrote an acting direction for every line, `tools/audio/directions.json`; `tools/audio/voice.py` records several takes and keeps the best |
| **Kokoro-82M** (open speech model, run locally) | The voice of each character, which VoxCPM2 then performs in |
| **Whisper** (open speech recogniser, run locally) | Checked every English and Greek take against its text, which helps `voice.py` pick the best one |
| **Claude, through NumPy synthesis** | Twelve music tracks (calm, dread, stealth, combat, battle, boss, farewell, Athens and three radio stations among them) and 75 sound effects, `tools/audio/music.py` |

Iordanis Kostelidis (Single Take Studios) chose the idea, the setting and the direction. Third-party models, images, clips, fonts and software are listed in [CREDITS.md](CREDITS.md).

`tools/audio/elevenlabs.mjs` can re-record the audio with ElevenLabs. **The bundled audio does not use it.** Update this table if you run it.

## Builds and releases

| Workflow | When | Publishes to `ghcr.io` |
|---|---|---|
| Branch | every push to any branch | nothing |
| Pull request | pull requests to `main` | nothing |
| Nightly | every night, from `main` | `main`, `latest` |
| Release | by hand: Actions, Release, Run workflow, then patch, minor or major | `vX`, `vX.Y`, `vX.Y.Z` |

Each one runs the type check and unit tests first. A release also creates the Git tag and the GitHub release, and the game shows its version. Everywhere else the version is the one in `package.json`, `0.0.0-development`.

## Reused and new

Everything in `src/`, `tools/` and `public/models/own` was made for this hackathon. Reused: the MIT-licensed people, the CC models, the leaf and bark photographs, the NASA and Solar System Scope images of the Earth, the OpenStreetMap and Terrain Tiles data of Athens and Thessaloniki, the animation clips, the fonts and the open-source libraries. [CREDITS.md](CREDITS.md) lists them all with authors and licences. If you host the build, keep `licenses.txt` and `models/people/LICENSE.txt` in it.

## Licence

- **Code:** MIT, see [LICENSE](LICENSE).
- **Our own models, audio, story and dialogue:** CC BY 4.0, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md). Credit "Nyktomachia" by Single Take Studios.
- **Third-party work:** keeps its own licence, see [CREDITS.md](CREDITS.md).

## Code and tests

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```sh
npm run typecheck
npm test                 # world generation, the maps of Athens and Thessaloniki, driving physics, saves, mission data, translations
npm run test:e2e         # a bot completes all twenty-six missions in Chrome
npm run test:systems     # partner driving, revives, retry, saving, side jobs, traffic, borrowing, collisions, deliveries, ranks, allies, cutscenes, difficulty, Greek
npm run test:autodrive   # the partner drives twenty trips, four of them in Athens and three in Thessaloniki; reports crashes, time stuck and time off the road
npm run test:borders      # plasma walls, the second mothership, flying from region to region, and one story and save through all of them
npm run test:thessaloniki  # Thessaloniki: starts in the air, hyper speed, saves, side jobs, nobody ends up in the sea
npm run test:controls    # real key and mouse events on the production build, plus FPS
```

The browser tests need Google Chrome installed. The mission bot teleports over long drives and uses perfect aim, so it proves missions can be completed, not that they are well balanced.
