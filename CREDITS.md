# Credits

A shorter version is in the game under **About** and in the end credits. The licence texts that ship with the game are in `public/licenses.txt` (software and fonts) and `public/models/people/LICENSE.txt` (people). The models below also ship as a list, `public/models/CREDITS.txt`, which `node tools/credits.mjs` writes from this file.

## Thanks

Thank you to [**HelenyMaist**](https://www.twitch.tv/helenymaist), Twitch streamer.

## Inspiration

The story is our own. It is inspired by:

- **GTA IV**: the open world, and the life of a couple in it.
- **Death Stranding and Death Stranding 2: On the Beach**: the couriers, the isolated cities, the walls we break and the world we reconnect.
- **Saints Row IV**: the alien attack.

Nothing from these games is used here, and their makers have nothing to do with this one. On the road, Danae, Nikos and the radio also joke about well-known films, series and games. Those lines are our own.

## People and their animation

| What | Source | Author | Licence | Changes |
|---|---|---|---|---|
| Danae (Female_Adult_01), Nikos (Male_Adult_08) and ten pedestrians (Business_Male_02, Business_Female_04, Female_Adult_08, 12, 17, Male_Adult_03, 04, 12, 16, Construction_Male_08) | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Microsoft | MIT | Uniforms recoloured, bones renamed and reduced, textures resized |
| Army uniforms, Sergeant Drakos and three soldiers (Military_Male_01, 02, 03, 04, Military_Female_01) | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Microsoft | MIT | Recoloured olive; Danae's and Nikos's heads fitted to two of the bodies |
| Idle, look around, walk, jog, run and sit clips | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Microsoft | MIT | Forward drift removed |
| Roll, fall, death, kneel, throw, hit and talk clips | [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), standard version | Quaternius; downloaded from the [glTF copy](https://github.com/J-Ponzo/gltf-universal-animation-library) kept by J-Ponzo | CC0 1.0 | Transferred to the Rocketbox skeleton |

The files in `public/models/people`: hero_f, hero_m, hero_army_f, hero_army_m, ped_denim_m, ped_green_f, ped_hoodie_f, ped_jacket_m, ped_suit_f, ped_suit_m, ped_tee_f, ped_tee_m, ped_tweed_m, ped_worker_m, sergeant_m, soldier_a_m, soldier_b_m, soldier_c_f, and the clips anim_f and anim_m.

Downloaded by `tools/characters/fetch.sh` and built by `tools/characters/build.py`. Aiming, grips, reloading, recoil, strafing, gaze and blinking are our own code (`src/entities/human.ts`).

<details><summary>Microsoft Rocketbox licence (MIT)</summary>

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

</details>

## Cars, buses and trucks

**These require attribution.** All three are from Sketchfab and under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `tools/blender/vehicles.py` takes them apart, straightens them, gives every car its own turning wheels, makes the windows dark and the paint changeable, and shrinks the textures. The downloads are too big for GitHub: to build the models again, put the GLB files into `assets-src/cc/`, run the script and then `npm run assets:models vehicles`.

| Files in `public/models/vehicles` | Model | Author | Source |
|---|---|---|---|
| compact, coupe, hatchback, minivan, offroad, pickup, sedan, sport, suv, wagon | Generic passenger car pack | Comrade1280 | https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5 |
| ambulance, bus, firetruck, garbage, police, post, schoolbus, service, taxi, towtruck, van | Generic civil service vehicles pack | Comrade1280 | https://sketchfab.com/3d-models/generic-civil-service-vehicles-pack-8ff2a13f30914932a70c7950cfa58465 |
| cab | Canyon '75 Taxi - Low poly model | Daniel Zhabotinsky | https://sketchfab.com/3d-models/canyon-75-taxi-low-poly-model-9e8f92a215784f3d8aaaaeab1bef54c4 |

## Aliens

**These require attribution**, except the mite. They were made lighter and rescaled, their pictures were bleached and shrunk so that the game can colour each kind, and only the movements the game uses were kept. The ogre lost the floor it stood on, and the beetle's eyes were brought back to its size. Falls for the kinds without a death movement are made in code. The Stalker is in the next table.

| Files in `public/models/cc` | Model | Author | Licence | Source |
|---|---|---|---|---|
| alien_grunt (also the friendly aliens) | Pteran - Humanoid Beetle | HighPolyDensity | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/pteran-humanoid-beetle-6fe9ab8e42554c83bfc4ae1571007c0d |
| alien_brute | Mountain Orge | SamThePie (Sam.Hendy) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/mountain-orge-f18e6fb4a07b445095b5fcb5bec7fa7a |
| alien_titan (also the Colossus and the giant of Tokyo) | Fireborne Blight Queen | HighPolyDensity | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/fireborne-blight-queen-0f65f0ee9ae9425bb6154c4a95a9c62a |
| alien_walker (also the Lancer) | Medium Mech Striker | MSGDI | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/medium-mech-striker-27ba717c173a40b7841d2f2c6a89d823 |
| alien_drone (also the Warden) | Scifi Drone 1.1 | Javier Martín Hidalgo (Jj.Mmhh) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/scifi-drone-11-dd21953e81a24bd385d16eaf0c6a8ae7 |
| mite | Alien Bug Animated | CDmir | CC0 1.0 | https://opengameart.org/content/alien-bug-animated |

## Buildings

**These require attribution.** All are from Sketchfab. They were rescaled and turned, and the textures were shrunk. The hangar lost the name and emblem of its newspaper, the depot is three copies of one hall in the colours of Pelekanos Express, the desert houses were whitewashed and got blue doors and shutters, the stone house lost its shed and has clay tiles instead of slate, and the scanned church stands without its piece of ground and with fewer triangles. The lamp, the flag, the pelican, the control tower and the wing of the observatory are ours. To build these models again, put the GLB files into `assets-src/cc/`, run `tools/blender/buildings.py` and then `npm run assets:models downloads`. The Eiffel Tower got the real heights of its floors and a plain brown. Of Big Ben only the shape is used: its stone, lead and clocks are painted by `tools/blender/landmarks.py`.

| Files in `public/models/cc` | Model | Author | Licence | Source |
|---|---|---|---|---|
| lighthouse | Lighthouse | snrnsrk5 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/lighthouse-df1a56627fe44374b05ba93aff814672 |
| observatory | ESA Optical Ground Station | Fig Fogg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/esa-optical-ground-station-73f9ddfa1e96447093718cb3a6bc11fd |
| hangar | Daily News Hangar at Zahns Airport | Charlie (charles.jackson) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/daily-news-hangar-at-zahns-airport-fe90df586a644e3186080433a9c44135 |
| bunker (Fort Kastro) | WW2 Field Bunker | Golden (goldenblack4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/ww2-field-bunker-6ea5cebdaa82455aa3aad26baa6e0375 |
| depot (Pelekanos Express) | Small Warehouse | Pinos (PauloWardson) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/small-warehouse-c7f4c017c20943cb9e9e559822a5c402 |
| house_d, house_e (island) | Desert Houses | Gunnar Correa | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/desert-houses-86153c62aa684ab1a5e0caeaa0450ca2 |
| house_f (island) | Lowpoly building | Just8 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/lowpoly-building-eb3ab0671fa94bdab7d1059bcb6dc138 |
| church_brick (Athens) | Byzantine Church: Παναγία Κουμπελίδικη Kastoria | Σάκης Ευαγγέλου (evagel) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/byzantine-church-kastoria-dd3f37c1d3f44997ab2f45f568d115ee |
| eiffel (Paris) | Eiffel Tower | Anshul Sharma (anshulsharmaji553) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/eiffel-tower-3185adfc04544bf6bd573e1955ec7884 |
| bigben (London; the shape only, its picture is ours) | Big Ben | jettrickdesign | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/big-ben-58064c3815f34b759a5bbb75fb8d8eb2 |

## The aliens' ships, machines and growth

**The models require attribution.** All are from Sketchfab. They were rescaled and turned, most were made lighter, and all but the flyer were painted in one dark violet with cyan and violet light, and the textures were shrunk. The windows of the flyer were left open. The arc gun lost a loose part, the spire and the generator got a light of our own inside, and the beacon is the cube half open. Of the door only the leaf and its frame are used, without the wall, the floor and the tunnel.

| Files in `public/models/cc` | Model | Author | Licence | Source |
|---|---|---|---|---|
| fighter | Stealth Ship - Vehicle Design | Michael Wright (rawer) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/stealth-ship-vehicle-design-7e2d1b5b9f0249cfb3111a00bf48237b |
| raptor (the second kind of fighter) | Organic alien spaceship | ricksticky | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/organic-alien-spaceship-af5018eeddab45919a11b9df3e86754c |
| saucer | UFO | sebslom | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/ufo-75655f43c4fc4c56ab60746caf7119fe |
| pod (drop pods and nests) | Alien Prop | Blender3D | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/alien-prop-cf0078ced21e419f972eacec41a9c5c5 |
| smallship (the small motherships over the cities) | UFO Doodle | re1monsen | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/ufo-doodle-d78d1fff4fdd450791726b3c93a02fdb |
| flyer (the present of the peaceful aliens) | I_Ship | LaVADraGoN (lavadragon) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/i-ship-b1a1f4ea2c624c8bb63787240c9bc26b |
| arcgun | AWE-426 | Arbuzz747 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/awe-426-ebeb3a2f513a4c6da7ac45c4360dba3d |
| spire (also the anchors that stop time) | Alien Rock | Alan Balodi (uistudios) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/alien-rock-9f4415661dcf4011b49ef052f2f85129 |
| generator (also the clamps on the train in Dubai) | Sci-fi generator | aksinia0987 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/sci-fi-generator-32c5436e8e9c459eac7471dce7c3878f |
| beacon | Sci-Fi Cube | Memorie | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/sci-fi-cube-2c4b8f6de26b4e869d342a92d881debe |
| blob (the growth round the spires) | Living Flesh Blob - Free Organic Horror Asset | Yury Misiyuk (Tim0) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/living-flesh-blob-free-organic-horror-asset-6357bbc094d54cf5ba150ef2951b3750 |
| door (in the halls of the mothership) | Alien Temple Door By Jungle Jim | Jungle Jim | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/alien-temple-door-by-jungle-jim-0c57880c317c45f8841888101175754e |

The plates on the hull of the big mothership (`public/textures/plates.webp`) come from [Metal Plates 006](https://ambientcg.com/a/MetalPlates006) by ambientCG, CC0 1.0. The ship itself is our own model.

## Animals, trees, rocks, the jet and the streets

**These require attribution**, except the boat. All are from Sketchfab. They were made lighter and rescaled; the textures were shrunk. The jet lost the marks of its air force and got a lighter colour, the palm got greener, the olive wears the leaf branches of our own trees, and of the animals' and the alien's movements only the ones the game needs are left. The zebra had no skeleton: ours gives it one, with its own walk, gallop and grazing. The lion lost most of the cards of its mane and all of its short fur. The leaves of the trees were recoloured and thickened, and the cypress and the oak carry flat leaf cards in place of curved ones. The shelves of the kiosk are painted by our script in place of a photograph with brands on it. The metro got a nose, the cable car of Rio lost its piece of rope, and the one of San Francisco its window panes. The downloads are too big for GitHub: to build these models again, put the GLB files into `assets-src/cc/`, run `tools/blender/downloads.py` and `tools/blender/streets.py` and then `npm run assets:models downloads`. The goal was made as low and as wide as those on a beach, and the parachute was made shorter and painted orange and white.

| Files in `public/models/cc` | Model | Author | Licence | Source |
|---|---|---|---|---|
| palm (dry cities) | Arabic Palmtree | gelmi.com.br (rodrigogelmi) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/arabic-palmtree-d76f0654b92d4cf994b528555525219b |
| palm_coco (the tropics) | Coconut Palm | evolveduk | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/coconut-palm-26e787f2ff2e4c0fb004c3b0210805a3 |
| olive (the trunk) | Old olive tree | massive-graphisme | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/old-olive-tree-6328df8a0f214143a880a72b86db2ab4 |
| pine_umbrella (round the Mediterranean and in Cape Town) | Umbrella Pine | rhcreations | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/umbrella-pine-0de584cdb07a408c8e411d892cb2c9a7 |
| cypress | Cypress tree | ElectroNick | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/cypress-tree-249d8cb553a8469e9d645713f8e96ed1 |
| pine_scots (the north and the tropics) | scots pine 1 | henry-212 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/scots-pine-1-7bac3155d69a4cfdabe4f2d4e1edbd38 |
| broadleaf | Oak tree | evolveduk | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/oak-tree-6468dd4d3eb240ef902b9057d9913606 |
| bush, bush2 | Bush models pack (gameready, LODs) | LOLIPOP (lolipop_1707) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/bush-models-pack-gameready-lods-f2d9ffd3e6a94cf0b9464ccd66a4c2f8 |
| rock, rock2, rock3 | Free Rock Assets Pack | JonhGillessen | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/free-rock-assets-pack-227f976b7675401e978858ddcb7fc0b1 |
| elephant | African Elephant Bull - Rigged & Animated | Animal Animator ([animalanimator.com](https://animalanimator.com)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/african-elephant-bull-rigged-animated-436483857ce84c77bd0f6c76fb3d4d2d |
| giraffe | Reticulated Giraffe - Rigged & Animated | Animal Animator ([animalanimator.com](https://animalanimator.com)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/reticulated-giraffe-rigged-animated-b8a7cf34d2614b8c93e76d5300f9aaaa |
| lion | Black-Maned Male Lion - Rigged & Animated | Animal Animator ([animalanimator.com](https://animalanimator.com)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/black-maned-male-lion-rigged-animated-2c724cd1629641389f58eaffce7e8a37 |
| zebra | Zebra | Direct Dimensions (dirdim) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/zebra-bd7258ee007b4e0fb521abb74bfa99d0 |
| rhino | White rhinoceros | absol (absol_cg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/white-rhinoceros-939baeb6d62a4824b8edb3c7f7ef54c7 |
| penguin | African penguin (Spheniscus demersus) Low poly | Major (majorgalah) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/african-penguin-spheniscus-demersus-low-poly-9e59070815fe451d93398e2ebdb9bb92 |
| stalker | Alien Ninja Creature with 45 animations | Jungle Jim | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/alien-ninja-creature-with-45-animations-d332cac883f54a2c98492e85f41455b2 |
| jet | JASDF F-2A Low Poly model | Yi Tsung Lee (WTigerTw) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/jasdf-f-2a-low-poly-model-e91124b750b74223bd5cb18d03a254cb |
| bike | Piaggio SI Scooter | Tomaso (Tomasoo) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/piaggio-si-scooter-fe75689a108744b7acf5003d677d4c8e |
| barrier, block, plastic_barrier, cone, crate, barrel, bin, hydrant, trashbag, trashbag2 | Street Asset Pack | vmatthew | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/street-asset-pack-f3eb47d02e2e4ab290e66752fa354b48 |
| tram (Moscow) | Tatra T2 | AlexanderRuz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/tatra-t2-832be807365c49d5b6cb9844c4aa66f8 |
| cablecar (San Francisco) | Cable Car Tram - Realistic 3D Model - Free | GAMICO | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/cable-car-tram-realistic-3d-model-free-499eeed64638432fa08b9bf39c101cc9 |
| gondola (Rio) | Cable Car | ugarychev | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/cable-car-1621ec805f3b460faf50cd61f7bcb98f |
| metro, metro_nose (Dubai) | High Speed_ Wagon | dannzjs | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/high-speed--wagon-73f203c89f0c4da0b58f412c7ce52429 |
| bench | Park bench (Game ready) | PT34 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/park-bench-game-ready-fd4d821a9e5f46cab786d4530133fc30 |
| shelter | Old Bus Shelter - Bigger Version | kruchu | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/old-bus-shelter-bigger-version-ab4d53f73bb74ad6ae722ae02db7b6dc |
| stall (Istanbul, Cairo and Mumbai) | Fruit Stand | vijoyanto | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/fruit-stand-b51a0d71217c400eb147d966249320ba |
| kiosk (Moscow and Tbilisi) | Simple 90's Kiosk | Vagabondare | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/simple-90s-kiosk-a04e69a838054f7cb39a635943ab9b0d |
| goal (Rio) | football gates | Zint4r1 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/football-gates-4a6f088ff877432d8017497958b59a32 |
| chute (the parachute) | Army Parachute | amaraklov | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/army-parachute-af52e08feebc4d94a244692212ac25bb |
| parasol, parasol2 (Rio) | Parasol lowpoly - beach umbrella | Harold.Llanos | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/parasol-lowpoly-beach-umbrella-bac8486298ab41ab884fccb867f1527b |
| boat | Mediterranean Fishing Boat | Stuffin3D.com (noobozkurt) | CC0 1.0 | https://sketchfab.com/3d-models/mediterranean-fishing-boat-2b76697cd5054a33b071cc8c4a0e05c8 |

## Weapons, supplies, parcels and street lamps

**These require attribution**, except the parcel locker. They were made lighter and rescaled, and their textures were shrunk. The rifle lost its sling and the launcher its front grip. The vest carries a Greek flag instead of an American one. The parcel lost the name of its maker, and the game prints a courier firm on it. The locker kept two of its four columns and got a sign on top. The first aid kit is green with a white cross instead of red with a red cross, which is a protected emblem.

| Files in `public/models/cc` | Model | Author | Licence | Source |
|---|---|---|---|---|
| gun_pistol | Pistol | DJMaesen (bumstrum) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/pistol-5f6ec54257de449cacc8c872660b40d3 |
| gun_rifle | Classic M4 | Mateusz Woliński (jeandiz) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/classic-m4-a747ebdbb3d941ecb09b459c62865a75 |
| shotgun | Remington 870 Shotgun | Milin Andrei (milinam2002) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/remington-870-shotgun-6db0ad4764d14eee8f063eea3600071b |
| gun_launcher | Game Ready PBR Grenade Launcher GL-06 | Leo_Newman | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/game-ready-pbr-grenade-launcher-gl-06-c06031637904402c85179bfce8b73e28 |
| grenade | M67 | Firewarden | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/m67-52dc34ff97984927b0322326e3171467 |
| ammo | AmmoCans_GameReady_Animated_PBR_FREE! | Alexandr Chub (DT7) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/ammocans-gameready-animated-pbr-free-4d14272e44bd4bb6898d91b223296606 |
| medkit | First Aid Kit | Doctor_Fastoss87 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/first-aid-kit-a6cc12f1d4a14a0fb3aed520cb196549 |
| armor | Tactical Plate Carrier Vest - Game Ready | Exactly (txyrm70) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/tactical-plate-carrier-vest-game-ready-3b51e6329dbb4b0aa14e43f12eb6c42a |
| parcel | Set of Cardboard Boxes | NotAnotherApocalypticCo. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/set-of-cardboard-boxes-8986ba512f704ac5b253286a0d1ad8bb |
| streetlight | Various Low-Poly Street Lights | KMB3D (kmb_jr) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/various-low-poly-street-lights-1173b0c4d9b0400bbeaafbee0e94ca59 |
| mailbox | Universal City H088 parcel locker | Horrd | CC0 1.0 | https://horrd.com/asset/universal-city-h088-parcel-locker-cc0 |

## Recorded sounds and music

Everything here is CC0 (public domain); credit is given anyway. The recordings are in `assets-src/sounds/`, except the long ones that begin with a number, which are too big for GitHub (get them from the pages below and keep their names); `tools/audio/recorded.py` cuts them, matches their loudness and lays our own synthesised sound under explosions and crashes. The shots and explosions came in the [Modern Military Weapons Sound Pack](https://hamsunqiu.itch.io/modern-military-weapons-sound-pack-38-wav-cc0) by hamsunqiu.

| File | Author | Licence | Source |
|---|---|---|---|
| rifle2 | serøutōnin--deprivəd | CC0 1.0 | https://freesound.org/people/ser%C3%B8ut%C5%8Dnin--depriv%C9%99d/sounds/855841/ |
| rifle | serøutōnin--deprivəd | CC0 1.0 | https://freesound.org/people/ser%C3%B8ut%C5%8Dnin--depriv%C9%99d/sounds/855842/ |
| rifle3 | serøutōnin--deprivəd | CC0 1.0 | https://freesound.org/people/ser%C3%B8ut%C5%8Dnin--depriv%C9%99d/sounds/855843/ |
| pistol3 | LeMudCrab | CC0 1.0 | https://freesound.org/people/LeMudCrab/sounds/163456/ |
| pistol | Clutvh | CC0 1.0 | https://freesound.org/people/Clutvh/sounds/627087/ |
| pistol2 | synth2 | CC0 1.0 | https://freesound.org/people/synth2/sounds/844540/ |
| shotgun | LilMati | CC0 1.0 | https://freesound.org/people/LilMati/sounds/405504/ |
| shotgun2 | DeltaCode | CC0 1.0 | https://freesound.org/people/DeltaCode/sounds/668353/ |
| explosion | cejordi84 | CC0 1.0 | https://freesound.org/people/cejordi84/sounds/232398/ |
| explosion3 | SamsterBirdies | CC0 1.0 | https://freesound.org/people/SamsterBirdies/sounds/587445/ |
| explosion2 | unfa | CC0 1.0 | https://freesound.org/people/unfa/sounds/609587/ |
| door, crash, crash2 | rubberduck | CC0 1.0 | https://opengameart.org/content/100-cc0-sfx |
| jet (loop) | qvantor | CC0 1.0 | https://freesound.org/people/qvantor/sounds/883850/ |
| burner (loop) | stoneyj | CC0 1.0 | https://freesound.org/people/stoneyj/sounds/104883/ |
| flyby | qubodup | CC0 1.0 | https://freesound.org/people/qubodup/sounds/189446/ |
| flyby2 | hhoffren | CC0 1.0 | https://freesound.org/people/hhoffren/sounds/395419/ |
| van (loop), ignition | joeffl | CC0 1.0 | https://freesound.org/people/joeffl/sounds/842194/ |
| heavy (loop) | qubodup | CC0 1.0 | https://freesound.org/people/qubodup/sounds/54909/ |
| elephant | D.jones | CC0 1.0 | https://freesound.org/people/D.jones/sounds/527845/ |
| cicadas (loop) | dethrok | CC0 1.0 | https://freesound.org/people/dethrok/sounds/272169/ |
| gulls (loop) | ivolipa | CC0 1.0 | https://freesound.org/people/ivolipa/sounds/328807/ |
| traffic_newyork (loop) | lazymonk | CC0 1.0 | https://freesound.org/people/lazymonk/sounds/214319/ |
| traffic_paris (loop) | lupalenzuela | CC0 1.0 | https://freesound.org/people/lupalenzuela/sounds/512142/ |
| traffic_mumbai (loop) | rohanpp786 | CC0 1.0 | https://freesound.org/people/rohanpp786/sounds/319360/ |
| rain (loop) | soundrecorder7 | CC0 1.0 | https://freesound.org/people/soundrecorder7/sounds/167034/ |
| sandstorm (loop) | gbayles | CC0 1.0 | https://freesound.org/people/gbayles/sounds/632771/ |
| boss (music) | Juhani Junkala (SubspaceAudio) | CC0 1.0 | https://opengameart.org/content/boss-battle-music |

## Images of the Earth

Used in the opening and in the fleet scene. Resized, cropped and converted by `tools/textures/earth.py`.

| File | Source | Author | Licence |
|---|---|---|---|
| earth, aegean | [Whole world - land and oceans](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans.jpg) and its [12000 px version](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans_12000.jpg) | NASA Earth Observatory / NASA Goddard Space Flight Center; combined and scaled for Wikimedia Commons by Dbenbenn and HighInBC | Public domain |
| clouds | [Solarsystemscope texture 2k earth clouds](https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_2k_earth_clouds.jpg) | Solar System Scope | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

**The cloud image requires attribution.** Changes: converted to greyscale WebP.

## Maps of the cities

Used for all twenty-one places on the real Earth, from Athens to Cairo. Downloaded by `tools/maps/fetch.sh` and turned into `public/maps/<city>.map` and `src/world/<city>/places.json` by `tools/maps/build.py`.

| Used for | Source | Licence |
|---|---|---|
| Streets, buildings, parks and trees | [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Coastlines of the world map | [Natural Earth](https://www.naturalearthdata.com/), 1:10m land | Public domain |
| Most houses of Xanthi and many in Cairo, where OpenStreetMap has none | [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Heights | [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), by Mapzen and partners | [Several open sources, each with its own attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |

**OpenStreetMap requires attribution, and the files made from it stay under the ODbL. So do Microsoft's footprints.** Changes: simplified outlines, narrower or wider streets where houses stood in the way, missing heights guessed, extra trees. Nearly all monuments are modelled by hand in `src/world/<city>/landmarks.ts`; those that were downloaded are listed under Buildings. The harbour, the factory and the capital of the last act are on no map: `tools/maps/theirs.py` invents them, and they use none of this data.

## Leaves of the olive

The olive carries leaf branches of ours. Their image is arranged and recoloured from this photograph by `tools/textures/leaves.py`. It is CC0 1.0.

| Used for | Asset | Author | Source |
|---|---|---|---|
| Olive leaves | LeafSet013 | ambientCG | https://ambientcg.com/view?id=LeafSet013 |

## Made for this game

Licensed under CC BY 4.0, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md). The code is MIT, see [LICENSE](LICENSE).

- **7 models** in `public/models/own/` (mothership, house_a, house_b, house_c, church, windmill and barn): generated in Blender by `tools/blender/build_models.py`, written by Claude.
- **Courier firms** (Pelekanos Express on the island, and one for each of the twenty-one places from Athens to Cairo, from Glafka Express to Sirius Express): invented, with emblems drawn in code by `src/world/livery.ts`.
- **Voices** in `public/audio/voice/` (English) and `public/audio/voice/el/` (Greek): acted by [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (Apache 2.0) by OpenBMB in the stock voices of [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) by hexgrad, both run locally. No real person cloned. The takes were checked with [Whisper](https://github.com/openai/whisper) by OpenAI and [Resemblyzer](https://github.com/resemble-ai/Resemblyzer) by Resemble AI.
- **All other music and sound effects**: composed and synthesised in code by Claude (`tools/audio/music.py`), without samples.
- **Island, its towns and roads, sky and sea**: generated at load time by the code in `src/world/`.

## Software and fonts

Shipped with the game (licence texts in `public/licenses.txt`):

| What | Author | Licence |
|---|---|---|
| [three.js](https://threejs.org) | three.js authors | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) decoder | Arseny Kapoulkine | MIT |
| [Barlow Condensed](https://github.com/jpt/barlow) | The Barlow Project Authors | SIL OFL 1.1 |
| [Saira Stencil One](https://github.com/Omnibus-Type/Saira) | The Saira Stencil Project Authors | SIL OFL 1.1 |
| [Sofia Sans Condensed and Extra Condensed](https://github.com/lettersoup/Sofia-Sans) | The Sofia Sans Project Authors | SIL OFL 1.1 |

The fonts are packaged by [Fontsource](https://fontsource.org).

Used to make it, not shipped: Vite (MIT), TypeScript (Apache 2.0), glTF Transform (MIT), Playwright (Apache 2.0), Blender (GPL), and for the asset scripts NumPy, SciPy, Pillow, librosa, SoundFile, MLX Audio, MLX Whisper, kokoro-onnx, PyTorch and FFmpeg.
