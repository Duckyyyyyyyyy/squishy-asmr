# Squish Lab

A 3D squishy toy you play in the browser, on a phone or a computer. It is one page (`index.html`) plus one sound file (`sounds/squish-pack.wav`), and it loads three.js r128 from cdnjs. Serve the folder (for example `npx serve`) so the page can load the sound file.

## Play it online

Once GitHub Pages is on for this repo (Settings, Pages, deploy from the `main` branch, `/ (root)` folder), the game is at https://duckyyyyyyyyy.github.io/squishy-asmr/. Nothing needs building: Pages serves `index.html` and the `sounds` folder as they are.

## Squishies

| Squishy | Feel | Sound |
| --- | --- | --- |
| Butter | Slow-rise foam in a paper wrapper | Soft foam squish, wrapper crinkle, airy hiss as it rises |
| Swiss cheese | A cube of heavy dough cheese with holes, very slow | Soft, muffled squish with a faint sticky crackle |
| Glazed donut | Mochi foam with glossy glaze | Airy puffs and sticky clicks |
| Milk toast | The slowest rise | Dry airy hiss and crumb crunch |
| Cat paw | Tacky silicone with toe beans | Soft sticky squish |
| Snowball | Flour filled, keeps its dents | Fresh-snow crunch |
| Crunchy durian | Spiky ball full of crunchy beads | Crunch and crackle |
| Star jelly ball | Clear gel ball with gold stars inside | Wet, gushy squelch with a sticky crackle |
| Puffy star | Slow-rise foam star | Foam crackle, soft rise |
| Jelly tube | Squeezy gel tube with floating stars | Thick glossy squelch and tacky clicks |
| Cream mochi | Huge gooey dough block | The recorded sticky crackle |
| Cookie ball | Glossy jelly ball with cookie bits | Tacky squish and small crackles |
| Fruit butter | Butter foam with a whole and a halved strawberry, a kiwi slice, an orange slice and blueberries pressed in. Real-looking fruit with seeds, dimples, juicy gloss and slice patterns, all drawn in code (no photos) | Butter's recorded squish |
| Choco butter | Butter foam with snapped pieces of a plain chocolate bar (raised squares, glossy finish, broken edge), broken chunks and curled shavings, all drawn in code | Butter's recorded squish |
| Candy butter | Butter foam with a lollipop, wrapped candies and sprinkles | Butter's recorded squish |
| Thock keycap | A giant squishy keycap with a dished top | Deep mechanical-keyboard thock, softer upstroke on release |
| Squish keyboard | A soft 75% keyboard in cream, black and white, after a reference picture: split F-row, nav column, printed legends | Real key presses and releases from the typing clip |
| Tulip field | Butter foam with a patch of grass and 78 tulips in seven colours on top, in rows like a bulb farm. Squeezing makes the flowers sway and blows petals away | Butter's recorded squish, plus a grass and leaf rustle made in the browser when you poke or squeeze the flowers |
| Calico cat | A 3D scan of the real cat (the third phone scan, curled up asleep on her cushion bed), kept as one piece with her round cushion bed so nothing between them is lost (her muzzle, chin and paw rest on the cushion): floor, box and a dark cloth removed, edges smoothed, and the bed's unseen base closed with plain cushion-coloured sides. She and the bed squish together as one toy. Lives in `models/calico-cat.json` and `models/calico-cat.jpg` (about 1.1 MB together). If they can't load, a drawn calico stands in | Soft squish, plus a loud real purr from a TikTok clip Ducky chose (`sounds/purr-pack.wav`: seven whole breaths, low rumble and hiss filtered, cut at the quiet turn of each breath and chained at random) that plays while you touch her and fades after |
| Paw keyboard | A soft pink 75% keyboard after Ducky's reference pictures: clear resin cat-paw keycaps (a glassy block with a pink-lilac pad and four pink toe beans inside, the white switch showing through) on every key, and cat-face keycaps with cat-ear tops on the big keys (calico, grey tabby, siamese, ragdoll, bicolour and an orange tabby spacebar) in the cats' own colours. All drawn in code | Real keyboard presses from the typing clip, like the Squish keyboard |
| Owl scout | Springy foam character in a pocket vest and skirt (`models/owl_adventurer.glb`) | Soft squishy squeeze with sticky crackle |
| Bean diva | Wobbly glitter jelly in cat-eye glasses and a fluffy vest (`models/pink_vest.glb`) | Tacky squish and small crackles |
| Skull pal | Tacky purple character in a chunky knit (`models/purple_skull_belt.glb`) | Soft sticky squish |
| Black cat | A black Scottish Fold sitting up, made from Ducky's own model: folded ears, big amber eyes, whiskers, and a light-blue collar with a buckle and bell. The model (105,000 triangles, 7.8 MB) was cut to about 21,000 triangles and its materials baked into one colour picture plus two small ones for relief and gloss; the loose fur strands were swapped for the game's own fur layers. Lives in `models/black-cat.json`, `black-cat.jpg`, `black-cat-nm.jpg` and `black-cat-rm.jpg` (about 1.2 MB together). If they can't load, a plain dark shape stands in | Soft squish plus the same real purr as the Calico cat |
| Christmas butter | An ice-blue butter bar hugged by a sleepy Santa and a reindeer, with an elf, snowballs, candy canes and other Christmas candies on its snowy top. One fused piece, so nothing pulls apart. Its colours are painted on the points, with no pictures (`models/christmas_butter.glb`, 1.5 MB). If it can't load, a plain blue bar with a white top stands in | Butter's recorded squish |
| Bow butter | A pastel pink butter bar tied up in ribbon bows, with five tiny cats and rainbow sprinkles on top and a plump cat paw at each end. One fused piece with painted colours (`models/bow_butter.glb`, 1.6 MB). If it can't load, a plain pink bar stands in | Butter's recorded squish |
| Beach butter | A clear jelly butter bar with a real little sea inside: a wave tank whose water runs away from your finger, hits the far wall and comes back, with fish and foam. On top, a duck in sunglasses sips juice on a beach chair under a tilted umbrella. Stretching lengthens the whole bar and thins it, and it bounces back like jelly. One file in three parts: `top`, `clear` and `float` (`models/beach_butter.glb`, 1.4 MB). If it can't load, a plain bar stands in | Real waves recorded on real beaches (`sounds/sea-pack.wav`), one each time the water runs up an end of the toy, louder the higher it climbs, with a soft foam squish under the finger |

### Adding your own GLB character

1. Put the file in `models/`. It needs one mesh and one material, with its pictures inside or its colours painted on the points (`COLOR_0`), standing upright and facing forward, uncompressed (no Draco or Meshopt), and best kept under about 30,000 points. Bones and animations are ignored.
2. Copy one of the character entries at the end of the `SQ` list in `index.html` and change `name`, `note`, the colours and the `glb` path. `k` is springiness, `c` is how fast it settles, `depth` is how deep a finger sinks, `reach` is how wide the dent is, `pull` is how far it stretches and `snd` picks the sound. For a toy that is longer than it is tall, add `wide` (its width on screen, about 2.3) so it fits. `taffy` and `tug` make a stretch pull the whole toy instead of one spot. A painted model can have several parts named by their materials: `clear` is drawn see-through, `float` rides the water, and `sea` in the entry gives the box the water fills.

## Tools

- **Squeeze**: press and hold. The dent deepens the longer you hold, and two fingers squash it between them.
- **Poke**: small, deep fingertip dents.
- **Stretch**: grab and pull, then let go.
- **Wax**: paint wax on, or dip the whole squishy in a wax pot. The shell breaks in stages, one stage per squeeze: the first squeeze cracks it into big plates that stay on, the next splits those plates into small pieces, and after that each squeeze drops a few of the small pieces under your finger. Each crack has its own crunch.
- **Pop**: hold until the pressure ring fills and it bursts, then a fresh one grows back.

Drag the background to turn the squishy. Double-tap the background to reset the view.

## Screens

- **Phone, upright:** the squishy fills the screen, the tools sit at the bottom where your thumb is, and the shelf below scrolls sideways. "See all" opens every squishy in a grid.
- **Phone on its side, tablet on its side, computer:** the shelf moves to the right and shows every squishy at once.
- **Tablet, upright:** all 27 squishies show under the play area.
- The shelf shows a small 3D picture of each squishy, drawn by the game itself. Dark mode and "reduce motion" are respected.
- Type: Modak for the title and the squishy's name, M PLUS Rounded 1c for everything else.

## How it works

- Each squishy is a soft body: every vertex has a spring back to its rest shape. Models from a `.glb` file get their shading from the dent's own smooth curve instead of from their triangles, so a press leaves a clean hollow with no wrinkles. Give a flat wall points all over (about every 1/25 of the toy's width), or the hollow has nothing to bend. Foam squishies are overdamped so they rise slowly, and jelly ones are underdamped so they wobble.
- Sound comes from short one-shots only, never a looping noise, so a finger that rests still is nearly silent.
  - `sounds/squish-pack.wav` is a real squishy recording made by the owner of this repo, cut into 6 whole squeezes and 40 single sticky crackles, with the room hiss gated out. A squeeze plays one whole recorded squeeze and fades it out when you let go; kneading and pushing add single crackles at a rate tied to how fast you press and slide.
  - `sounds/wax-pack.wav` is cut from a wax-crack clip the owner supplied (7 whole wax crunches, 40 single cracks). It plays when a wax shell cracks, peels or pops. That clip came from someone else's TikTok, so keep this file out of any public release unless its creator agrees.
  - `sounds/key-pack.wav` holds 24 key presses and 16 key releases cut from a typing clip the owner supplied, for the keyboard squishies (the keycap plays them a little lower). That clip came from someone else's TikTok too. A made-in-the-browser thock is the fallback if the file can't load.
  - `sounds/sea-pack.wav` holds eight single waves cut from three public-domain (CC0) field recordings on Freesound: [Waves in sea](http://www.freesound.org/people/Ryding/sounds/125966/) by Ryding, [EXT RED SEA](http://www.freesound.org/people/vhlam/sounds/133863/) by vhlam and [sea waves atmo](http://www.freesound.org/people/monotraum/sounds/208810/) by monotraum. The clips come from the ESC-10 part of Karol J. Piczak's [ESC-50 dataset](https://github.com/karolpiczak/ESC-50) ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)); changes: cut, low rumble removed, faded and levelled.
  - The rest is rendered in the browser when sound starts: wet bubble squelches (van den Doel's bubble model, damped harder for thick slime), suction pops, tacky peels, foam crackle, snow crunch, a rubber reed squeak, wax cracks.
  - Each squishy has its own mix and pitch of these, and volume and pitch follow how fast and deep you press. A limiter keeps stacked sounds from clipping.
  - If the sound pack can't load (for example when `index.html` is opened on its own), the game falls back to the made-in-the-browser crackle.
- On iPhone, sound starts on the first tap. If you hear nothing, check the volume and the silent switch.

All designs are original. The new squishies take their kind of shape and feel from a squishy video, but are our own designs.
