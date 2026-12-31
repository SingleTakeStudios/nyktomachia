# Nyktomachia

*The night has come for us.* The title is the ancient Greek word for a battle fought at night.

A single-player open-world action game for the browser. Danae and Nikos are a couple and couriers for Pelekanos Express on Thalassini, a fictional 10 × 10 km Greek island. One parcel marked "signature required" turns out to be a beacon, and the island gets invaded. The army recruits them, trains them for six months, and sends them back to take it. You play one of them, the AI plays the other, and you can swap at any time.

The story is inspired by GTA IV (the open world, and the life of a couple in it), Death Stranding and Death Stranding 2: On the Beach (the couriers, the isolated cities, the walls we break and the world we reconnect) and Saints Row IV (the alien attack).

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
npm --prefix desktop install && npm run desktop   # an app that plays offline, in desktop/out/ (docs/DESKTOP.md)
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

- **One story, one hundred and twenty-two missions**, from the island through Athens, Thessaloniki, Serres, Xanthi, Istanbul, Moscow, Tbilisi, Dubai, Mumbai, Shanghai, Tokyo, Sydney, Antarctica, Rio de Janeiro, San Francisco, New York, London, Paris, Cape Town, Nairobi and Cairo, back to Athens, through space to the aliens' own world, and home. There is one saved game, and it remembers what you did everywhere: a city you have freed stays free, and its gates stay open.
- **The island.** Fourteen missions. Nine lead from an ordinary delivery round to an air assault on the mothership; four more follow the war: undelivered letters, a dark lighthouse, two lost patrols, the last boat, which has to turn back at the plasma wall, and a second mothership far out at sea.
- **Athens.** Six missions in the real city, 5 x 5 km of it, built from OpenStreetMap: 52,000 buildings with their true outlines, 725 km of streets and the real hills. The Acropolis, the Temple of Zeus, the old stadium, Hadrian's Arch and Lycabettus are where they should be, and the GPS follows real streets.
- **Thessaloniki.** Six missions in 5 x 5 km of the real centre from OpenStreetMap, with 27,000 buildings, 425 km of streets and the Thermaic Gulf. The ship hangs over the water and drinks it. Stratos, a tugboat captain, needs supplies at Aristotelous Square, three spires destroyed, sixty people brought out of Yedi Kule, a transmitter taken from the Rotunda, and a very large parcel delivered to the quay. You arrive in the jet: jump out with [E], and the story goes on when you land. "Back to the jet" in the pause menu takes you up again whenever no mission is running, except on the aliens' world before the peace.
- **Serres.** Six missions in 5 x 5 km of the real town from OpenStreetMap, with 7,400 buildings, 228 km of streets, the citadel hill and the real race track. The ship over the citadel steals heat, so it snows until you cut its beam, and then it melts. Fotini, a baker who races on Sundays, lends you her car for one hot lap with every drone in town behind you.
- **Xanthi.** Six missions in 5 x 5 km of the real town, with 8,900 buildings, 196 km of streets, the old town on its slope and the mountains behind it. The ship over the river steals sound, and the colours went after it: the town looks like a silent film, in which only the aliens' violet is left. Its hunters listen. Drive under 60, walk instead of running, do not shoot, or the noise bar fills and they come. Iordanis, a bandmaster who turned his hearing aid off in 2009, later asks for the opposite: a carnival parade that must not fall silent.
- **Istanbul.** Six missions in 5 x 5 km of the real city, with 20,900 buildings on both sides of the Golden Horn, two bridges to drive over, the great mosques, the Grand Bazaar, the aqueduct and Galata Tower. The ship drank the light and left the fog, so each shore believes that the other is gone. Leyla, a ferry captain, knows the way by heart. The fog thins with every mission, and one after another the great lamps of the city come back on.
- **Moscow.** Six missions in 5 x 5 km of the real city, with 11,700 buildings, the red wall with its nineteen towers, the painted domes, the great theatre and the white cathedral. It is winter, and the river is ice that you can drive on and take off from. The ship drinks time: inside the still zones a second lasts a day. Shots and grenades hang in the air, creatures stand in mid-step, and only the couple can move. Every hit waits, and all of them land when the spindle breaks. Vera, who winds the clocks of the metro by hand, knows exactly how much time is missing.
- **Tbilisi.** Three missions in 5 x 5 km of the real city, with 17,500 buildings and 266 km of streets in the gorge of the Mtkvari, the fortress on its ridge and the cable car up the mountain. The ship drank every written word, so signs are blank and the map has no names and no markers. You find your way by asking: Lali, who has carried the post for thirty years, tells you what to look for, and you hear whether you are getting warmer. And up on the mountain an alien lowers its gun.
- **Dubai.** Six missions in 5 x 5 km of the real city, with 11,900 buildings and 360 km of streets, and towers of more than 300 m. The ship milled the desert to dust and keeps it in the air. The storms come and go, and in one of them nobody sees further than 30 m, the aliens included. You ride up the outside of the tallest tower on a window cleaners' platform, with a fight at every stop, and shoot the clamps off a runaway metro train before it runs out of rails. Noor watches over all of it from her crane.
- **Mumbai.** Three missions in 5 x 5 km of the real city, with 5,000 buildings and 240 km of streets between two seas, the great station, the palace hotel, the gate by the water and the stadium. The ship took the dry land: it rains without end, and the sea stands in the streets and comes and goes with the tide. The van floats on oil drums, on foot you wade up to the waist, and at low tide other ways are open than at high tide. Asha, who has lost one lunch box in thirty years, has two that are a month late, and a train for nine hundred people.
- **Shanghai.** Six missions in 5 x 5 km of the real city, with 6,400 buildings and 330 km of streets on both sides of the river, and the Pearl, the twisted tower, the bottle opener and the pagoda drawn by hand. The ship took the gravity: a jump carries you onto a roof, a fall does not hurt, crates and bicycles hang in the air, and the tunnels under the river have floated up as bridges. You string a washing line over six roofs for eighty people, fly a van over the river from half a bridge, and give the ship a thousand tons it cannot lift. Wen, who makes kites, has waited for this. When the ship falls, everything lands.
- **Tokyo.** The ship took what people know. Near its spires, and under it, you forget: the text fades letter by letter, the map loses its names and its way, the colours go, and whoever forgets everything wakes up somewhere else. Together you hold on for longer, and any of the lit photo booths brings it all back. The largest walker of the war, as tall as a ten-storey house, comes through the houses to the red tower. And one of the aliens asks for help.
- **Sydney.** The ship took direction. The map turns away from the truth and the arrow with it, and both get worse. Look straight at something that never moves, the bridge, the Opera House, the tower, the fort, and for a while they are right. You drive over the Harbour Bridge, and the jet flies under it. Two tons of fireworks bring forty lost ferries home.
- **Antarctica.** No ship hangs here and nothing was taken. One long mission: over the frozen sea by van, with the cold as the enemy. On foot you freeze, slower when the two of you stay close; the van and the stoves are warm. Under the ice lies an alien ship that has hidden from its own rulers for forty thousand years, with three hearts that you wake instead of breaking. The base, its streets and the coast are from OpenStreetMap; the public height data is nearly flat there, so the hills were raised by hand.
- **Rio de Janeiro.** The ship took faces. Everyone in the street is smooth as an egg, nobody knows who is who, and now and then somebody turns out to be nobody at all. Stay near the drums: as far as one hears them, the faces come back. The Sugarloaf with its cable car, the long beach with a runway on the sand, and a carnival in the wrong month.
- **San Francisco.** The ship took distance. Some streets have grown longer than they look: the lens opens, the houses run away, and more than half of every metre is taken back. Others touch that lie miles apart: a ring stands where they do, and you come out of its twin as fast as you went in. The great red bridge has no end until somebody ties a rope across it.
- **New York.** The ship took the sky, and it brings it down a floor a day like a lid, with the tops of the towers sticking out above it. Where it is tired it sags to the pavement: a dark circle grows, and whoever stands in it had better not. It falls on aliens too. Jacks hold it up for a while, winches pull it down, and in the end eight million people go up on their roofs and push. The Empire State, the Chrysler, Times Square, and pizza that has to arrive hot.
- **London.** The ship took nothing one could point at. It learned to speak, and in every kitchen the radio talks with the voice of somebody people loved. In the street a blue light goes up, a telephone rings, and a friend calls: half of the time there is a box waiting, and half of the time it is a trap. The ship knows every word but no manners, so whoever says please is lying. Vinnie, who drives the number eleven, has never said it in his life. The clock, the dome, the wheel, the bridge that opens, red boxes and red buses.
- **Paris.** The ship took each other. Nobody is gone, and nobody can find the one they look for: whoever searches comes a minute late. On the bridge of padlocks the couple are torn apart too. The story goes on with one of them on the left bank, then with the other on the right one, two halves of one tale, and [Tab] is a whistle that the other one answers. Go looking, and the coffee is still warm. It ends when they stop searching and keep a promise instead: if we lose each other, we meet under the tower. Then the tower's lights say the same to two million people.
- **Cape Town.** The ship took the wind. The sea lies flat, smoke stands still, the gulls walk to work, and no jet takes off until the second mission gives the wind back. Thandi, who makes kites, tied down the last gust of ten streets: take hold of a kite, and it throws the two of you over the roofs, and you glide where you look. The coloured houses of Bo-Kaap, the castle that is a star, the gun that has fired at noon since 1806, Table Mountain with its cloud, and fourteen penguins who noticed nothing.
- **Nairobi.** The ship took the animals. It hums a note no human hears, and elephants, zebras, lions, rhinos and giraffes stand in rows and look at it. Come too close and a herd charges in a straight line, through everything, aliens too: step aside and let it hit somebody else. Break what sends the note and the herd is on your side. And for the first time some of the aliens are as well: Eldri's people fight next to you, and say thank you to everything.
- **Cairo.** The ship took the stars; eleven are left, and Layla counts them. Their light still falls into the shaft of the Great Pyramid, and her mirrors lead it across the plateau: take hold of one and you hold a beam of starlight. It lights the next mirror, it burns every alien it touches, and with each stretch of road more stars come back, until the last mirror points up into the ship. The three pyramids and the Sphinx, the edge of the city against the desert, a cinema with a cat, and Eldri, who needs the sky to find the way home.
- **Their world.** The last parcel is a peace deal with one signature missing. Fly the rebuilt jet at the speed of light, fight the last ship of the fleet in space, and be shot down over a planet with two suns. You come down by parachute, and so does the van. There is no jet here and no phone, and nobody at home hears you: a harbour where those hide who never wanted this war, a factory whose workers have never heard the whistle for the end of the shift, and a capital that is one long queue. When it is signed, they give you two aircraft: one for their sky, and one for the road between the worlds. Then go home. There is a party, and the sun is back. Not every general signed, though: an unofficial army still holds the walls, attacks on the roads and keeps two small motherships over every city.
- **On the way.** While the next city loads you watch your jet fly from city to city along the open route, with the names, the distance and a tip: one for the place you are going to, then others. Click for the next one.
- **Full screen.** Switch it on in the main menu or the pause menu. It stays on when you fly to another city: the page loads anew, and the next click or key brings it back.
- **A map you can read.** Zoom with the wheel, drag to move, click to set a waypoint. The streets of the cities carry their real names, in Greek or in Latin letters, and the street you are on is named beside the radar.
- **A big mothership over every city**, in four parts: break the shield from the jet, destroy the backup generators inside on foot, fight your way out, then destroy the core. Progress is saved at each part.
- **Small motherships.** Four more hang over each city. The big one shields them; once it has fallen you can hunt them with the jet, and they shoot back. One of them holds the gate to the next city shut. A beaten ship burns for ten seconds and then explodes in the air: get away, or you die with it.
- **One journey, by air.** Every region is closed off by a wall of plasma, held up by motherships. Bring down the second mothership of the island and the way to Athens opens; free Athens, shoot down the small ship in the north, and the way to Thessaloniki opens; do the same in Thessaloniki, in Serres, in Xanthi, Istanbul, Moscow, Tbilisi, Dubai, Mumbai, Shanghai, Tokyo, Sydney, Antarctica, Rio de Janeiro, San Francisco, New York, London, Paris, Cape Town and Nairobi, and you can fly on to Cairo. Fly through a golden gate to travel, in both directions, with your money and gear. From Cairo the way leads back to Athens through a gate that opens from the Cairo side and then works in both directions, and from there the last act takes you on by itself. The plan for the whole game is in [docs/ROADMAP.md](docs/ROADMAP.md).
- **A map of the world.** The whole route on one map, from the pause menu or from the local map. Every place you have opened is one flight away: pick it and go. Athens is one place on it, and a flight there leads to the Athens your story has reached. It shows which places are free, where the war stands in the others, and what comes next.
- **Hyper speed.** Hold Ctrl (or V) in the jet: past Mach 2 over a city, Mach 6 over the island. The tank lasts about nine seconds on the afterburner and six at hyper speed, and fills again in ten. It pulls up over hills and roofs by itself. The jet climbs to 20 km. The big motherships hover at 10 km, above the clouds; a beaten one falls four kilometres and is swallowed by a black hole, so nothing lands on the city.
- **A hundred and four cutscenes**, from an opening that dives from orbit to the island, to a party for two worlds. Press E to skip any of them.
- **An island that fights back.** After the attack every islander is armed, aliens hunt them too, and owners hand over their cars. Before the attack, cars cannot be borrowed.
- **Allies.** Soldiers or islanders join you wherever something has to be defended or destroyed.
- **Mission list.** "Missions" in the main or pause menu starts any mission in any region at once, with the gear and the rank you would have by then. It also has free roam in each region. It never changes your saved game.
- **A local van in every city.** Pelekanos Express only drives on the island. Glafka (Athens), Gorgona (Thessaloniki), Akanes (Serres), Kosynthos (Xanthi), Lale (Istanbul), Troika (Moscow), Mimino (Tbilisi), Hudhud (Dubai), Dabba (Mumbai), Zhiyuan (Shanghai), Tsuru (Tokyo), Southern Cross (Sydney), Skua (Antarctica), Tucano (Rio de Janeiro), Seal (San Francisco), Pigeon (New York), Bulldog (London), Hirondelle (Paris), Kite (Cape Town), Night Shift (Nairobi) and Sirius (Cairo) lend the couple theirs. All of these firms are invented.
- **Other fronts.** From orbit there are motherships over 38 cities, and the couple cannot be everywhere. While they fight from Istanbul to Cairo, other soldiers of the UN army free seventeen more cities, from Rome to Los Angeles. The envoy brings the news over the van's radio, and the map of the world shows who did it and how.
- **Talk on the road.** On longer drives, in missions as well, Danae and Nikos tell each other stories, worry, remember and argue about films and games. There are 85 conversations, many of them only for one city or one part of the story, and none comes twice before the others have been heard. In between, the local radio has news and bad jokes.
- **Airfields.** Before every battle in the air the couple drive onto an airfield, leave the van and take off. In the cities the people have cleared the runway themselves.
- **The light follows the story.** Sunny delivery rounds, then a mothership 5.8 km wide that covers half of the island. The aliens close a Dyson sphere round the sun and harvest it, so the war is fought in the dark: blackouts, burning towns, wrecks, searchlights and alien growth round the spires. Win, and the island gets its power back, but the sun stays in its cage: the rest of the world still has to be freed.
- **A last mission in seven parts.** Attack the mothership and find out that nothing gets through its shield, land, have two lasers made of alien towers fitted under the wings, take off again and break the shield, land on the mothership, destroy three backup generators on foot and steal the invasion plans, fight back to the lift and up to the jet on the hull, destroy the core, shoot down the last alien jets, and land at Kastro Airfield. Progress is saved at each part, and each part can be started from the mission list.
- **Life after the war.** The couple keep their uniforms and guns, deliver parcels again, and now and then aliens turn up: a nest in the fields, a raid on a town, an ambush on the road, a pod from the mainland. These small missions are random and can be ignored.
- **A fighter jet.** From the airstrip below Fort Kastro, attack the mothership. Its shield stops the jet, shells and rockets, and on the first flight there is nothing else. Back on the ground the jet gets its lasers, the only weapon that passes, and with them the four shield generators can be broken. Afterwards the jet stays on the runway for free flight. In the air: mouse steers, W / S faster and slower, Shift afterburner, Ctrl hyper speed, left mouse fires the chosen weapon (1 cannon, 2 homing rockets, 3 laser once it is fitted, or the mouse wheel), right mouse cockpit view, E jumps out: the couple dive head first and open their parachutes near the ground, and the empty jet flies back to the airfield and lands by itself. Hold S to come down and land it yourself.
- **Fifteen towns** joined by about 108 km of road.
- **People everywhere.** Up to 50 islanders around you in the bigger towns, some stopping to chat, and walkers on the country roads. Fewer dare to go out once the invasion starts.
- **A laser that grows.** Green at first. After Xanthi, Dubai, Tokyo, Rio, Paris and Cairo it turns cyan, blue, violet, red, gold and white, and every colour does more damage, up to two and a half times as much.
- **Cheats.** At the end of the settings, all off at first: infinite health, infinite ammo, an endless afterburner and hyper speed, no damage during nitro, super speed on foot, ten times the damage, and a Bond that is always full.
- **Nitro.** Hold Shift in any car or on any bike to reach 500 km/h. It never runs out, but a crash hurts as much as at any other speed.
- **Ranks.** Once trained, the couple earn XP for kills, spires, missions, deliveries and revives. Every level is a promotion, with more health and gun damage. In Greece they climb the 17 ranks of the Hellenic Army, and once Xanthi is free they are generals. The next morning the UN envoy takes them on in the army of the whole world, as privates: 23 more ranks, blue berets, and the rank they had at home stays theirs. The last rank of each army cannot be earned with XP; the story gives it.
- **Four difficulty levels**, from Story to Titanomachy.
- **Footsteps that match the ground.** Asphalt, paving, grass, soil, sand, rock, water, metal and alien growth each sound different, for the couple, islanders, soldiers and every alien with legs.
- **Customers with something to say.** They call out when you come near, grow impatient if you just stand there, and thank you for the parcel.
- **English and Greek** menus, objectives, subtitles and voices.
- **Two heroes.** Your partner follows, fights, drives the GPS route, and drags you back up when you go down. You do the same for them.
- **Bond.** Fighting and reviving together fills a meter that triggers slow-motion Overdrive.
- **Parcels have condition.** Drive badly and the tip shrinks. Tips buy upgrades.
- **Gifts.** Every city you free, from Athens to Cairo, gives you something to keep: a sight ground from a lighthouse lens, a clockwork loader, plates off a tugboat, a pizza bag that spares your parcels. Most make the guns, the van or the couple better, and the pause menu lists them.
- **One ear each.** In Xanthi Iordanis gives the couple a pair of hearing aids with a splinter of the ship inside. From then on they speak their own language, English or Greek, and everybody in the world understands them, and they everybody.
- **Heleny's parcel:** once the first mission in Athens is done, a box waits at Omonia: a GPU 5090 for a streamer in Kypseli, who goes live in five minutes. It is optional, and the main story never waits for it.
- **Drop boxes** save, heal, sell ammo and upgrades, offer jobs and handle fast travel.
- 22 cars, buses, trucks and a moped, a fighter jet, five weapons, grenades, eleven alien types (mites that explode, stalkers you can hardly see, lancers that snipe, wardens that shield the others, the Colossus, and the giant of Tokyo among them), traffic, pedestrians, day and night.
- Retrying a mission quietly makes it easier, so nobody gets stuck. Titanomachy switches this off.

## AI tools used, and what each one did

| Tool / model | What it did |
|---|---|
| **Claude Code (Claude Opus 5.6)** | Game design, story, dialogue and Greek translation; all TypeScript, shaders, UI and tests; found and checked the open-licence models and fitted them into the game; playtested through headless Chrome with a scripted bot and by reading screenshots |
| **Claude, through Blender 5.2 scripts** | 7 original models (`tools/blender/build_models.py`), the downloaded vehicles, alien ships and machines, weapons, street furniture, buildings, animals, trees and jet made fit for the game, the trees with a flat version for the distance (`tools/blender/vehicles.py`, `tools/blender/downloads.py`, `tools/blender/trees.py`, `tools/blender/buildings.py`, `tools/blender/ships.py`, `tools/blender/streets.py`, `tools/blender/landmarks.py`), and the conversion of the people and their clips (`tools/characters/build.py`) |
| **VoxCPM2** (open speech model, run locally) | Acts all 1,446 lines in English and Greek, in 39 voices (3,740 clips, because both heroes read the couple's lines). Claude wrote an acting direction for every line, `tools/audio/directions.json`; `tools/audio/voice.py` records several takes and keeps the best |
| **Kokoro-82M** (open speech model, run locally) | The voice of each character, which VoxCPM2 then performs in |
| **Whisper** (open speech recogniser, run locally) | Checked every English and Greek take against its text, which helps `voice.py` pick the best one |
| **Claude, through NumPy synthesis** | Thirteen music tracks (dread, stealth, combat, battle, titan, farewell, Athens, the carnival of Xanthi and three radio stations among them) and most of the sound effects, `tools/audio/music.py`. The shots, explosions, crashes, doors and the music of the air assault are recordings in the public domain, see [CREDITS.md](CREDITS.md) |

Iordanis Kostelidis (Single Take Studios) chose the idea, the setting and the direction. Third-party models, images, clips, fonts and software are listed in [CREDITS.md](CREDITS.md).

Thank you to [**HelenyMaist**](https://www.twitch.tv/helenymaist), Twitch streamer.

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

Everything in `src/`, `tools/` and `public/models/own` was made for this hackathon. Reused: the MIT-licensed people, the CC models, the leaf photographs, the NASA and Solar System Scope images of the Earth, the OpenStreetMap and Terrain Tiles data of Athens, Thessaloniki, Serres, Xanthi, Istanbul, Moscow, Tbilisi, Dubai, Mumbai, Shanghai, Tokyo, Sydney, Antarctica, Rio de Janeiro, San Francisco, New York, London, Paris, Cape Town, Nairobi and Cairo, Microsoft's building footprints, the animation clips, the fonts and the open-source libraries. [CREDITS.md](CREDITS.md) lists them all with authors and licences. If you host the build, keep `licenses.txt` and `models/people/LICENSE.txt` in it.

## Licence

- **Code:** MIT, see [LICENSE](LICENSE).
- **Our own models, audio, story and dialogue:** CC BY 4.0, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md). Credit "Nyktomachia" by Single Take Studios.
- **Third-party work:** keeps its own licence, see [CREDITS.md](CREDITS.md).

## Code and tests

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```sh
npm run format           # lays the code out in Google's style (Prettier); format:check only looks, as GitHub does
npm run typecheck
npm test                 # world generation, the maps of the cities and their airfields, driving physics, saves, mission data, translations
npm run test:e2e         # a bot plays all 122 missions in Chrome
npm run test:systems     # partner driving, revives, retry, saving, side jobs, traffic, borrowing, collisions, deliveries, ranks, allies, cutscenes, difficulty, Greek
npm run test:autodrive   # the partner drives fifty-nine trips, forty-six of them in the cities; reports crashes, time stuck and time off the road
npm run test:borders      # plasma walls, the second mothership, flying from region to region, and one story and save through all of them
npm run test:athens   # Athens: the side delivery to Heleny, from the call to the thanks, and only once
npm run test:thessaloniki  # Thessaloniki: starts in the air, hyper speed, saves, side jobs, nobody ends up in the sea
npm run test:map         # the full map in every region: zoom, drag, waypoints, street names
npm run test:world       # the map of the world: what is locked, quick travel in both directions, the way shown on the travel screen
npm run test:desktop     # the packaged desktop app: no internet, a game, a flight, the save after a restart
npm run test:serres      # Serres: the lap can be driven in time, the snow follows the story, the jet clears the citadel
npm run test:xanthi      # Xanthi: what the noise meter hears, the parade, colour and sound follow the story, the jet clears the mountains
npm run test:istanbul    # Istanbul: both bridges can be driven, the fog thins with the story, the jet clears the towers
npm run test:moscow      # Moscow: time stands in the still zones and lands all at once, the clock and the tram, cars and the jet on the ice
npm run test:tbilisi     # Tbilisi: no names and no markers until the spires are down, warmer and colder, the jet clears the mountain
npm run test:dubai       # Dubai: the storm comes and goes, the platform up the Needle, the runaway train, the jet clears the towers
npm run test:mumbai      # Mumbai: the tide comes and goes, the van floats, people wade, the water runs off in the end
npm run test:shanghai    # Shanghai: jumps reach the roofs, the partner follows, the van flies over the river, gravity comes back in the end
npm run test:tokyo       # Tokyo: forgetting near spires, photo booths, the giant, the sky
npm run test:sydney      # Sydney: the lying compass, the bridge above and below, the sky
npm run test:antarctica  # Antarctica: the cold, the frozen sea, the sky
npm run test:rio         # Rio de Janeiro: blank faces, passers-by who are nobody, the drums, the sky
npm run test:sanfrancisco # San Francisco: streets that stretch, the endless bridge, the rings, the sky
npm run test:newyork      # New York: the sinking sky, where it sags, the ship's end
npm run test:london       # London: the false calls, the ship's end
npm run test:paris        # Paris: the couple apart, the whistle, the other bank, the ship's end
npm run test:capetown     # Cape Town: the calm, the kites, the ship's end
npm run test:nairobi      # Nairobi: the herds, the allies, the ship's end
npm run test:cairo        # Cairo: the mirrors, the starlight, the ship's end
npm run test:generators  # the shield generators of every mothership stand on its hull and under its shield
npm run test:planet      # their world: down by parachute, no aircraft and no way home before the peace, two aircraft after it
npm run test:controls    # real key and mouse events on the production build, plus FPS
```

The browser tests need Google Chrome installed. The mission bot teleports over long drives and uses perfect aim, so it proves missions can be completed, not that they are well balanced.
