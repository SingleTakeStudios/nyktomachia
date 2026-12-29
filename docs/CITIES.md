# Moscow, Tbilisi and Dubai

All three can be played. The plans below are kept as they were written; the notes "as built" say what changed. The cities follow [the rule of every city](ROADMAP.md#the-rule-of-every-city): missions, a contact person who never left, a local courier firm, a big mothership in four phases, and small ships of which one is the door to the next city.

All places are in metres from the middle of the map (x east, z south), measured on OpenStreetMap data. The mission spots and the runways were checked: they stand clear of houses, and the runways of Moscow and Tbilisi are flat to within 3 m.

| | Moscow | Tbilisi | Dubai |
|---|---|---|---|
| Story | missions 44–49 | missions 50–52 (a small city) | missions 53–58 |
| The ship takes | **time**: every clock stands still | **written words**: no signs, no addresses | **the ground**: sand rises and nobody sees the street |
| How it plays | places that freeze and run again | a map without names, a city that has to be asked | height: above the storm you see, below it you hide |
| Only here | a runway on the river, a tram in its last second | the first alien who lets you go | a fight up the outside of a skyscraper |
| Contact | Vera, who repairs the clocks of the metro | Lali, postwoman for thirty years | Noor, crane operator |
| Courier firm (invented) | Troika Post: dark red and cream, three horses | Mimino Mail: wine red and gold, a falcon | Hudhud Express: sand and teal, a hoopoe |
| What it was meant to send the network (instead, each city gives the couple a gift, see `src/story/gifts.ts`) | a clock that is right, everywhere: missions show how long they have | street names in every free city, also in the fog | zip lines at the high roofs of every free city |
| Way in, way out | from Istanbul, to Tbilisi | from Moscow, to Dubai | from Tbilisi, to Mumbai |

## Moscow

![Map of the plan for Moscow](cities/moscow.jpg)

**Story.** The message from Moscow was dated next Tuesday. The ship over the river island drinks time. In some streets a second lasts a day: people stand in mid-step, snow hangs in the air. The clocks in the metro are mechanical, and Vera has wound them by hand every night, so she alone knows how much has been stolen. She wrote the message from a platform where time runs ahead.

**The new idea: still zones.** Bubbles about 40 m wide in which everything but the couple is slowed to a crawl: aliens, shots, cars, falling rubble. A bubble breaks when its spindle is shot, and everything in it goes on at once. So the player chooses: walk between the hanging shots and place grenades first, or break it early to free the people inside.

| # | Mission | Where | What happens |
|---|---|---|---|
| 1 | Next Tuesday | Zaryadye park (504, 44) | Arrival; the first still zone; down to Vera at the metro station (−180, −800) |
| 2 | Three Spindles | Lubyanka (372, −1016), Triumfalnaya (−1356, −2328), Paveletskaya (1200, 2200) | Three spires, each in a still zone of its own |
| 3 | Wind It Up | The great clock (112, −312) | Carry the spring to the tower, wind the clock, hold the square until it strikes twelve |
| 4 | The Last Tram | Clean Ponds (1505, −1366) | A tram hangs in the second before a crash. Break the spindle, let it brake, protect the passengers |
| 5 | Borrowed Time | Airfield on the river (−1600, 2280), ship over (−228, 544) | The river stands still, hard as glass, and is the only runway in the centre. A box of stolen seconds breaks the beam |
| 6 | Tuesday | The square in front of the clock | All clocks strike, the snow lands. A letter from Tbilisi: three pages, and every one of them empty |

**Landmarks to model:** the clock tower and the red wall, the cathedral with the coloured domes, the long glass-roofed store, the big theatre, the white cathedral by the river, one of the seven towers. As built, the metro is only a door: the mission below ground became the tram.

**Tone.** The story is about people whose city was taken by aliens. No flags of today's politics, no leaders, no army but the couriers'.

**What the trial taught:** creatures that stand still are free targets, so damage in a still zone is kept, and lands when the zone opens. Rockets hang too: a spindle has to be broken with the rifle.

## Tbilisi

![Map of the plan for Tbilisi](cities/tbilisi.jpg)

**Story.** The ship drank everything that was ever written down. Shop signs are blank, books are white, no parcel has an address. For a courier it is the worst of all cities. Lali has carried its post for thirty years and knows every door by heart; the couple deliver by her directions: left at the blue balcony, up until you smell bread.

**The new idea: finding the way without names.** The map shows streets but no names and no markers. Neighbours, smells, music and Lali on the radio lead the way. Every spire that falls gives a district its words back.

| # | Mission | Where | What happens |
|---|---|---|---|
| 1 | No Address | Freedom Square (124, 84), Lali's post office (−348, −704) | Three parcels without a word on them, found by asking |
| 2 | Alphabet | Marjanishvili (−316, −1652), Narikala (720, 800), Cathedral hill (1356, −236), then the cable car (−1208, 192) | Three spires. At the last one a wounded alien has the couple in its sights, and lowers its gun |
| 3 | Signed, Lali | Dry Bridge (204, −648), airfield (1920, −2240), ship over (868, 36) | The mothership. The words fall back on the city like rain. One line is left on the couple's van, in letters nobody knows |

**The first ally.** The alien is not explained here. It lets them go, and it writes something. What it wrote can be read only in Tokyo.

**Landmarks to model:** the fortress on the ridge, the church above the river, the glass bridge, the crooked clock tower, the domes of the baths, the big cathedral, the tower on the mountain. The mountain is 300 m higher than the river, so the cable car is the way up.

**As built:** the objective says "Warmer" or "Colder", and after 80 seconds Lali says it plainly and the marker appears. The words come back all at once, with the third spire, not district by district. The runway lies on the flat bank down the river (1862, 1073), since the planned site was too close to the edge.

## Dubai

![Map of the plan for Dubai](cities/dubai.jpg)

**Story.** The ship ground the desert to dust and keeps it in the air. Below 60 m there is only sand; above it the towers stand like islands under the caged sun. The people moved upstairs. Noor has not come down from her crane since the first night. She guides others across the roofs by radio, and she sees everything except the street.

**The new idea: height.** Storms come and go, announced by a siren. In a storm neither side sees further than about 25 m, and jets and drones stay above it. Lifts, crane hooks and zip lines lead from the street to the roofs.

| # | Mission | Where | What happens |
|---|---|---|---|
| 1 | Forty Floors Up | Satwa (−628, −1000) | Arrival in a storm; follow Noor's lamp to the foot of her crane (−118, 776) |
| 2 | Sand in the Gears | Trade Centre (610, −950), Arena (−1434, 1130), Beach (−2250, −1040) | Three spires that make the storm; every one that falls opens a part of the sky |
| 3 | The Outside of the Needle | The tallest tower, foot at (−549, 2028) | Up the outside on a window cleaners' platform: four stops, climbers above and below, wind that pushes. At the top, light the beacon |
| 4 | Last Train to the Trade Centre | Metro viaduct (300, −560) | Drive the van along the viaduct beside a runaway train full of people, with hunters on its roof |
| 5 | Eye of the Storm | Airfield (1229, −250), ship over (560, 300) | The mothership. The way to it is the calm eye of the storm. Inside, sand fills the rooms and buries the generators; the core is a turning hourglass |
| 6 | Down to Earth | Jumeirah coast | The dust settles. People take the lift down for the first time. A letter for the next city |

**Landmarks to model:** the tallest tower (called "the Needle" in the game), the two office towers beside the airfield, the oval museum with the hole, the Frame, the arena, the white mosque of Jumeirah. Buildings that are trademarks keep their shape in simple form and get invented names.

**Look:** ochre storm below, clear violet night above, glass that mirrors the cage. The sea is on the north-west side.

**As built:** storms blind both sides to about 30 m, and above 45 m it is always clear. The fight up the Needle is a platform with four stops, the last at 300 m; its floor is a moving piece of ground, so the partner needs no way-finding. The train runs on 2 km of the real viaduct and you drive beside it on the road. There are no lifts, crane hooks or zip lines to the roofs, the rooms inside the mothership hold no sand and the core is no hourglass. The runway is at (1830, −119), where the desert begins.

## What they need

| | Buildings in the square | with known height or floors | Streets |
|---|---|---|---|
| Moscow | 9,323 | about 7,600 | 320 km |
| Tbilisi | 18,056 | about 5,600 | 292 km |
| Dubai | 12,518 | about 1,100 | 424 km |

That is as mapped; what the game keeps is decided by `tools/maps/build.py`.

- **Text and voices:** about 45 lines for a big city and 25 for a small one, in English and Greek, and one new voice for each contact person.
- **Code:** a `region` for each stop in `world/route.ts`, missions, a fleet, an airfield, a livery, cutscenes for arrival, middle, end and departure.

## Order of work

1. Moscow: done.
2. Tbilisi: done.
3. Dubai: done.
