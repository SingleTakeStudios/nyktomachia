# Credits

A shorter version is in the game under **About** and in the end credits. The licence texts that ship with the game are in `public/licenses.txt` (software and fonts) and `public/models/people/LICENSE.txt` (people).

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

## Other third-party 3D models

All downloaded from [Poly Pizza](https://poly.pizza). Originals are in `assets-src/cc/`. The versions in `public/models/cc/` were compressed, and some are recoloured or rescaled in game.

**The motorcycle requires attribution.** Everything else in this table is CC0 (public domain); credit is given anyway.

| File | Model | Author | Licence | Source |
|---|---|---|---|---|
| bike | Motorcycle | Poly by Google | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | https://poly.pizza/m/dse64pqMKAR |
| alien_grunt | Alien | Quaternius | CC0 1.0 | https://poly.pizza/m/RRliSQBP7r |
| alien_brute | Enemy Large | Quaternius | CC0 1.0 | https://poly.pizza/m/UgBmRVnQ9h |
| alien_drone | Robot Enemy Flying Gun | Quaternius | CC0 1.0 | https://poly.pizza/m/UDTM6X1y9a |
| alien_walker | Robot Enemy Legs Gun | Quaternius | CC0 1.0 | https://poly.pizza/m/lFZfDh2hzP |
| alien_titan | Robot Enemy Large Gun | Quaternius | CC0 1.0 | https://poly.pizza/m/mWojM4i2IH |
| car_coupe | Sports Car | Quaternius | CC0 1.0 | https://poly.pizza/m/1mkmFkAz5v |
| car_sport | Sports Car | Quaternius | CC0 1.0 | https://poly.pizza/m/Gzj704DXdr |
| car_suv | SUV | Quaternius | CC0 1.0 | https://poly.pizza/m/xsMtZhBkxL |
| car_pickup | Pickup Truck | Quaternius | CC0 1.0 | https://poly.pizza/m/qn4grQgHm8 |
| car_police | Police Car | Quaternius | CC0 1.0 | https://poly.pizza/m/BwwnUrWGmV |
| gun_rifle | Scifi Assault Rifle | Quaternius | CC0 1.0 | https://poly.pizza/m/j40c8VDdAQ |
| gun_pistol | Pistol | Quaternius | CC0 1.0 | https://poly.pizza/m/J3i9KDQ3kt |
| gun_launcher | Grenade Launcher | Quaternius | CC0 1.0 | https://poly.pizza/m/ZKvWhvu4tV |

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

**OpenStreetMap requires attribution, and the files made from it stay under the ODbL. So do Microsoft's footprints.** Changes: simplified outlines, narrower or wider streets where houses stood in the way, missing heights guessed, extra trees. The monuments are modelled by hand in `src/world/<city>/landmarks.ts`. The harbour, the factory and the capital of the last act are on no map: `tools/maps/theirs.py` invents them, and they use none of this data.

## Leaves and bark on the trees

The tree models are our own. The images on them are arranged and recoloured from these photographs by `tools/textures/leaves.py`. All are CC0 1.0; the pine needles are drawn by the script.

| Used for | Asset | Author | Source |
|---|---|---|---|
| Olive leaves | LeafSet013 | ambientCG | https://ambientcg.com/view?id=LeafSet013 |
| Broadleaf leaves | LeafSet024 | ambientCG | https://ambientcg.com/view?id=LeafSet024 |
| Bush leaves | LeafSet022 | ambientCG | https://ambientcg.com/view?id=LeafSet022 |
| Cypress sprays | LeafSet019 | ambientCG | https://ambientcg.com/view?id=LeafSet019 |
| Palm fronds | Foliage001 | ambientCG | https://ambientcg.com/view?id=Foliage001 |
| Olive and cypress bark | bark_willow | Dimitrios Savva, Dario Barresi | https://polyhaven.com/a/bark_willow |
| Broadleaf bark | bark_platanus | Dimitrios Savva | https://polyhaven.com/a/bark_platanus |
| Pine bark | pine_bark | Dimitrios Savva | https://polyhaven.com/a/pine_bark |
| Palm bark | palm_tree_bark | Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/palm_tree_bark |

## Made for this game

Licensed under CC BY 4.0, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md). The code is MIT, see [LICENSE](LICENSE).

- **43 models** in `public/models/own/` (fighter jet, alien jet, hangar, van, mothership, spire, beacon, buildings, trees, pickups and more): generated in Blender by `tools/blender/build_models.py` and `tools/blender/trees.py`, written by Claude.
- **Courier firms** (Pelekanos Express on the island, and one for each of the twenty-one places from Athens to Cairo, from Glafka Express to Sirius Express): invented, with emblems drawn in code by `src/world/livery.ts`.
- **Voices** in `public/audio/voice/` (English) and `public/audio/voice/el/` (Greek): acted by [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (Apache 2.0) by OpenBMB in the stock voices of [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) by hexgrad, both run locally. No real person cloned. The takes were checked with [Whisper](https://github.com/openai/whisper) by OpenAI and [Resemblyzer](https://github.com/resemble-ai/Resemblyzer) by Resemble AI.
- **Music and sound effects**: composed and synthesised in code by Claude (`tools/audio/music.py`). No samples.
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
