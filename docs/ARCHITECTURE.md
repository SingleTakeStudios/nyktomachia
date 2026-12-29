# Architecture

```
main.ts ── Ui (menus)            src/ui/ui.ts        sees the game only through a small port
   │
 Game ── composition root        src/game.ts         owns systems, update order, cross-system rules
   ├─ World      src/world/      terrain, roads, city, plants, sky, sea, collision
   ├─ Shaders    src/shaders/    all GLSL, one file per shader; patches/ extend three.js materials
   ├─ Entities   src/entities/   heroes, partner AI, vehicles, islanders, squads, aliens, animation rig
   ├─ Combat     src/combat/     weapons, projectiles, damage, effects, pickups
   ├─ Story      src/story/      mission data, runner, cutscenes, view from space, voice
   ├─ Audio      src/audio/      music, effects, voices, footsteps
   ├─ I18n       src/i18n/       Greek dictionary, keyed by the English text
   ├─ UI         src/ui/         HUD, radar, map
   └─ Core       src/core/       input, camera, renderer, assets, saves, events, difficulty, ranks, maths
```

Outside the game: `tools/` makes the assets (Blender, textures, people, audio), `assets-src/` holds the downloaded originals, `public/` is what ships, and `dev-people.html` and `dev-world.html` are preview pages (`src/dev/`) that are not part of the build.

## Decisions

- **The island is code.** `worldgen.ts` builds a 2049 × 2049 height grid from a fixed layout and seed in a Web Worker in about 1.5 s. Roads are carved into it, so physics, rendering, GPS and traffic all read the same data.
- **Pure simulation core.** `worldgen`, `roads`, `collision`, `vehiclePhysics`, `save` and `layout` never touch the DOM. The unit tests run them directly in Node.
- **The war is one switch.** `Game.setInvasion` sets the sky's targets (`sky.cage` is how much of the shell round the sun is built) and turns `src/world/warZone.ts` on or off. All its fires, wrecks and growths have fixed places, are drawn as instances, and take their collision with them when they go. `mothership.ts` holds the hull's shape as numbers, shared by the Blender model, the jet's collision and the interceptors.
- **Flight is a pure function.** `flight.ts` steps the jet like `vehiclePhysics.ts` steps cars, so unit tests can fly it. `airWar.ts` holds its three weapons, `shield.ts` the dome that stops everything but the laser, the interceptors and the mothership's generators and core.
- **Trees are grown, then photographed.** `leaves.py` arranges photographed leaves into branches, `trees.py` grows the trees in Blender and renders each one from three sides. The game draws the real tree nearby and the pictures beyond about 130 m.
- **Missions are data.** `missions.ts` lists steps and `runner.ts` interprets them. State is (mission, step), which makes checkpoints and saves simple.
- **One hero class, two brains.** `PlayerBrain` turns input into an `Intent`; `PartnerBrain` produces the same `Intent` from AI. Swapping heroes swaps two references.
- **Aliens and allies share one contract.** Anything that can be hurt is a `Foe`, anything that can fire is a `Shooter` (`foe.ts`). Aliens pick among all foes; islanders and soldiers are both `Npc`.
- **One pass keeps bodies apart.** `crowd.ts` runs after everyone has moved and separates people, aliens and vehicles. A second pass moves only the player, so somebody against a wall still blocks the way.
- **Ranks listen, they are never called.** `career.ts` turns the same events that drive score and sound into XP. The level table in `ranks.ts` is pure and unit tested.
- **The last mission reuses the same parts.** `airWar.ts` runs in three stages (`shield`, `core`, `fighters`). The inside of the mothership (`shipDeck.ts`) is a set of rooms kept in the air far out at sea: `World.deck` replaces the ground height inside its rectangle, so walking, shooting, aliens and pickups work there unchanged. The landing pad on the hull (`hullPad.ts`) works the same way. Checkpoints with a `phase` name are written to the save file and listed in the mission menu, and `flagsBefore` works out what was already done from the steps themselves.
- **After the war** `encounters.ts` starts small random alien missions in free roam. It picks a place that fits (fields, town, road), spawns nothing until the player is near, and gives up after a while. `cities.ts` lists the cities with a ship above them, used by the view from space and by the stolen plans.
- **Footsteps follow the feet.** `human.ts` watches the ankles and reports each foot that lands, so sound and animation cannot drift apart; aliens step by stride length. `surface.ts` answers what is underfoot with the same rules the terrain shader paints by, and `footsteps.ts` picks the sound.
- **Reloads are data.** `src/entities/reload.ts` describes each weapon's reload as timed places for the left hand, plus the slide, pump or drum and the sounds. `human.ts` plays it with the same arm IK that aims the guns, so it works while standing, running or leaning out of a car, for the couple and for allies. `gunParts.ts` cuts the moving parts out of the gun models once, when a gun is first used.
- **Cutscenes are data too.** `cutscenes.ts` lists shots and `scenes.ts` plays them. Skipping runs what is left of a scene instantly, so watching and skipping end in the same state. Orbit is a separate three.js scene.
- **English text is the translation key.** `t('Hold the estate')` looks it up in `el.json`. A unit test fails if any string or spoken line has no Greek version.
- **Poses are layered.** Motion-captured clips move the body. `Human` then adds aiming, two-handed grips (inverse kinematics to grip points stored per weapon), recoil, reloading, sideways legs, gaze and blinking. Aliens use the plain `Rig`. Review poses with `node tests/e2e/studio.mjs <folder>`.
- **The partner's driving is planned, then followed.** The road graph gives one stable GPS plan. `buildPath` turns it into a smooth right-hand line with a safe speed at every point, and `AutoDriver` steers along it, overtakes, gives way and frees itself.
- **Events for side effects.** Systems emit typed events (`alienKilled`, `delivery`). Score, sound and UI subscribe.
- **Draw calls.** Plants and buildings are instanced, terrain is chunked with levels of detail, particles are one draw call.
- **Animation layers.** Clips first, then procedural seated pose, aim pitch and two-bone IK for the support hand. Bones are restored before each mixer step, because three.js skips bones whose animated value did not change.

## Conventions

Metres. x is east, z is south, yaw 0 faces +z. Left of a heading is `(cos yaw, -sin yaw)`.
