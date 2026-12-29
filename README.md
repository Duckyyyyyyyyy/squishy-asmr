# Squish Lab

A 3D squishy toy you play in the browser, on a phone or a computer. Plain JavaScript files and three.js, no framework.

## Run it on your computer

Install [Node.js](https://nodejs.org) 22 or newer, then in this folder:

| Command | What it does |
| --- | --- |
| `npm install` | Once, to fetch the tools |
| `npm run dev` | Opens the game on your computer and refreshes it when you save a file |
| `npm run check` | Looks for mistakes in the code (wrong names, missing fields) without running it |
| `npm run build` | Makes the small, packed version in `dist/`, the one Cloudflare serves |
| `npm run preview` | Plays the packed version |
| `npm run cloudflare` | Runs the game and the visitor numbers on your computer the way Cloudflare does. Put `STATS_KEY=anything` in a file named `.dev.vars` first |
| `npm run deploy` | Puts it on Cloudflare by hand. Not needed: a push to `main` does it |
| `npm run format` | Tidies the code layout |
| `npm run three` | Refreshes `src/lib/three.min.js` after changing the three.js version in `package.json` |

Double-clicking `index.html` does not work: browsers only load separate code files from a web address.

## Where things are

| Folder | What is in it |
| --- | --- |
| `index.html`, `styles.css` | The page and its looks |
| `src/main.js` | Starts everything |
| `src/toys/` | **One file per squishy**: its shape, colours, feel and text. `index.js` sets the order on the shelf. `parts/` holds the fruit, keycaps, tulips and so on |
| `src/physics/` | How a squishy dents, stretches and springs back (`squishy.js`), and the water in the Beach butter (`sea.js`) |
| `src/render/` | The stage and lights, materials, fur, wax, confetti |
| `src/shapes/` | Basic shapes and their shading |
| `src/loaders/` | Reads the 3D files |
| `src/audio/` | Sounds made in code (`dsp.js`), recorded sounds (`packs.js`), and which squishy uses which (`profiles.js`) |
| `src/ui/` | Shelf, tools, fingers, on-screen text |
| `src/game/` | What is going on now (`phases.js`: appearing, playing, dipping, popped), the loop that runs it, blind bags, relax mode and what is remembered (`score.js`) |
| `src/stats/`, `stats.html` | The visitor numbers page |
| `worker/` | The small program on Cloudflare that adds up the visits |
| `src/lib/` | three.js 0.188 and small helpers |
| `models/`, `sounds/`, `assets/` | 3D models, recordings, pictures |

The code is JavaScript checked with TypeScript: `src/types.d.ts` says what a squishy may contain. It stays `.js` so the site also works straight from this folder, without a build.

## Putting it online

A push to `main` updates both sites:

- **Cloudflare**: https://fuwafuwa-squishy.ducky0216.workers.dev. `wrangler.jsonc` tells it to pack the game (`npm run build`), serve `dist/` and run `worker/`. `_headers` says how long browsers may keep files.
- **GitHub Pages** (Settings, Pages, deploy from the `main` branch, `/ (root)`): https://duckyyyyyyyyy.github.io/squishy-asmr/. It serves this folder as it is, with nothing to build.

GitHub Pages can serve the packed version too (optional, a smaller first download): in Settings, Pages, set the source to GitHub Actions, then in Settings, Secrets and variables, Actions, Variables, add `BUILT_PAGES` with the value `true`.

## Visitor numbers

https://fuwafuwa-squishy.ducky0216.workers.dev/stats shows how many people came, how many of them played and for how long, which squishies they picked, and where they came from. Both sites are counted.

It opens with a password. Set it once: in the Cloudflare dashboard, open the Worker, then Settings, Variables and Secrets, Add, type **Secret**, name `STATS_KEY`. It must be a Secret: a plain variable is erased at the next deploy. Never put it in this repo.

- Add `?from=name` to the link you share (`?from=tiktok`, `?from=bio`) to see who came from there.
- One person is one browser on one device. The game remembers the day of the last visit on the device (`src/game/visits.js`) and sends only how many days ago that was, so nobody gets an id. Cloudflare keeps totals for each day and nothing else: no address, no name. What people type for their own squishies is never sent.
- The totals live in a Durable Object (`worker/counter.js`), which Cloudflare makes by itself on the first deploy and which the free plan includes. If a very busy day goes over the free limits, some visits are not counted, but the game keeps working.
- For requests, errors and logs of the Worker itself, see Observability in the Cloudflare dashboard. Plain game files are not in there, so it does not show how many people came.

## Squishies

| Squishy | Feel | Sound |
| --- | --- | --- |
| Butter | A stick of butter peeking out of its paper wrapper, tied with pink twine and a bow, with butter curls on top and a slice cut off the end (`models/classic_butter.glb`, 1.5 MB). One fused piece with painted colours. If it can't load, a plain bar stands in | Soft foam squish, wrapper crinkle, airy hiss as it rises |
| Swiss cheese | A thick wedge of cheese with a waxy rind and real holes, and a little mouse looking out of the biggest one (`models/swiss_cheese.glb`, 1.0 MB). If it can't load, a plain shape stands in | Soft, muffled squish with a faint sticky crackle |
| Glazed donut | A golden donut under thick, dripping strawberry glaze, with white icing loops and 74 sprinkles (`models/glazed_donut.glb`, 1.8 MB). If it can't load, a plain shape stands in | Airy puffs and sticky clicks |
| Milk toast | A thick slice of milk bread with an airy crumb and a browned crust, butter melting on it and honey running down (`models/milk_toast.glb`, 0.8 MB). If it can't load, a plain shape stands in | Dry airy hiss and crumb crunch |
| Cat paw | A chubby calico paw with short fur and glossy pink toe beans (`models/cat_paw.glb`, 1.0 MB). If it can't load, a plain shape stands in | Soft sticky squish |
| Snowball | A snowball shaped into a snow bunny, with leaf ears and red berry eyes. Keeps its dents (`models/snowball.glb`, 1.0 MB). If it can't load, a plain shape stands in | Fresh-snow crunch |
| Crunchy durian | A thorny durian split open to show its creamy golden fruit (`models/crunchy_durian.glb`, 1.7 MB). If it can't load, a plain shape stands in | Crunch and crackle |
| Star jelly ball | A see-through honey-jelly ball with puffy gold stars and bubbles inside (`models/star_jelly_ball.glb`, 0.3 MB). If it can't load, a plain shape stands in | Wet, gushy squelch with a sticky crackle |
| Puffy star | A plump foam star with a small smiling face (`models/puffy_star.glb`, 0.6 MB). If it can't load, a plain shape stands in | Foam crackle, soft rise |
| Jelly tube | A see-through tube of golden gel with a pink screw cap, and stars and bubbles floating inside (`models/jelly_tube.glb`, 0.3 MB). If it can't load, a plain shape stands in | Thick glossy squelch and tacky clicks |
| Cream mochi | A pink daifuku dusted white, cut open to show whipped cream and two strawberries (`models/cream_mochi.glb`, 0.6 MB). If it can't load, a plain shape stands in | The recorded sticky crackle |
| Cookie ball | A glossy cookies-and-cream ball with crumbs, cookie chunks and three little sandwich cookies, one of them bitten (`models/cookie_ball.glb`, 1.4 MB). If it can't load, a plain shape stands in | Tacky squish and small crackles |
| Fruit butter | The same butter bar under thick cream and glossy strawberry sauce, piled with whole and halved strawberries, orange and kiwi slices, blueberries, raspberries, blackberries, redcurrants and mint. The fruit's seeds, pulp and wet shine are baked into three pictures inside the file, all drawn in code (`models/fruit_butter.glb`, 3.3 MB). If it can't load, a plain bar stands in | Butter's recorded squish |
| Choco butter | The same butter bar under melted chocolate, with a half-eaten chocolate bar in its wrapper, cookies, truffles, wafer rolls, curls and piped cream (`models/choco_butter.glb`, 1.4 MB). One fused piece with painted colours. If it can't load, a plain bar stands in | Butter's recorded squish |
| Candy butter | The same butter bar under pink icing, with three gummy bears, swirl lollipops, wrapped candies, macarons and sprinkles (`models/candy_butter.glb`, 1.4 MB). One fused piece with painted colours. If it can't load, a plain bar stands in | Butter's recorded squish |
| Thock keycap | A giant lavender keycap with a dished top, a paw print and THOCK on the front, standing on its own switch (`models/thock_keycap.glb`, 0.8 MB). If it can't load, a plain shape stands in | Deep mechanical-keyboard thock, softer upstroke on release |
| Squish keyboard | A soft 75% keyboard in cream, black and white, after a reference picture: split F-row, nav column, sculpted keys with printed legends (`models/squish_keyboard.glb`, 1.7 MB). If it can't load, a plain shape stands in | Real key presses and releases from the typing clip |
| Tulip field | The butter bar with a turf top, 46 tulips in seven colours, daisies and a bee. The flowers sway in the breeze, more when you squeeze them, and petals blow away (`models/tulip_field.glb`, 3.9 MB). If it can't load, a plain shape stands in | Butter's recorded squish, plus a grass and leaf rustle made in the browser when you poke or squeeze the flowers |
| Calico cat | A 3D scan of the real cat (the third phone scan, curled up asleep on her cushion bed), kept as one piece with her round cushion bed so nothing between them is lost (her muzzle, chin and paw rest on the cushion): floor, box and a dark cloth removed, edges smoothed, and the bed's unseen base closed with plain cushion-coloured sides. She and the bed squish together as one toy. Lives in `models/calico-cat.json` and `models/calico-cat.jpg` (about 1.1 MB together). If they can't load, a drawn calico stands in | Soft squish, plus a loud real purr from a TikTok clip Ducky chose (`sounds/purr-pack.mp3`: seven whole breaths, low rumble and hiss filtered, cut at the quiet turn of each breath and chained at random) that plays while you touch her and fades after |
| Paw keyboard | A soft pink 75% keyboard after Ducky's reference pictures: clear resin cat-paw keycaps, with a pink pad, four toe beans and the switch showing through, and cat-face keycaps with ears on the big keys (nine different cats, with an orange tabby spacebar) (`models/paw_keyboard.glb`, 3.2 MB). If it can't load, a plain shape stands in | Real keyboard presses from the typing clip, like the Squish keyboard |
| Owl scout | Springy foam character in a pocket vest and skirt (`models/owl_adventurer.glb`) | Soft squishy squeeze with sticky crackle |
| Bean diva | Wobbly glitter jelly in cat-eye glasses and a fluffy vest (`models/pink_vest.glb`) | Tacky squish and small crackles |
| Skull pal | Tacky purple character in a chunky knit (`models/purple_skull_belt.glb`) | Soft sticky squish |
| Black cat | A black Scottish Fold sitting up, made from Ducky's own model: folded ears, big amber eyes, whiskers, and a light-blue collar with a buckle and bell. The model (105,000 triangles, 7.8 MB) was cut to about 21,000 triangles and its materials baked into one colour picture plus two small ones for relief and gloss; the loose fur strands were swapped for the game's own fur layers. Lives in `models/black-cat.json`, `black-cat.jpg`, `black-cat-nm.jpg` and `black-cat-rm.jpg` (about 1.2 MB together). If they can't load, a plain dark shape stands in | Soft squish plus the same real purr as the Calico cat |
| Christmas butter | An ice-blue butter bar hugged by a sleepy Santa and a reindeer, with an elf, snowballs, candy canes and other Christmas candies on its snowy top. One fused piece, so nothing pulls apart. Its colours are painted on the points, with no pictures (`models/christmas_butter.glb`, 1.5 MB). If it can't load, a plain blue bar with a white top stands in | Butter's recorded squish |
| Bow butter | A pastel pink butter bar tied up in ribbon bows, with five tiny cats and rainbow sprinkles on top and a plump cat paw at each end. One fused piece with painted colours (`models/bow_butter.glb`, 1.6 MB). If it can't load, a plain pink bar stands in | Butter's recorded squish |
| Beach butter | A clear jelly butter bar with a real little sea inside: a wave tank whose water runs away from your finger, hits the far wall and comes back, with fish and foam. On top, a duck in sunglasses sips juice on a beach chair under a tilted umbrella. Stretching lengthens the whole bar and thins it, and it bounces back like jelly. One file in three parts: `top`, `clear` and `float` (`models/beach_butter.glb`, 1.4 MB). If it can't load, a plain bar stands in | Real waves recorded on real beaches (`sounds/sea-pack.mp3`), one each time the water runs up an end of the toy, louder the higher it climbs, with a soft foam squish under the finger |
| Onsen butter | A butter bar with a hot spring on top: three sleepy capybaras, yuzu, mossy rocks, a stone lantern, a cedar tub and a bamboo spout. Steam rises from it, and puffs when you squeeze (`models/onsen_butter.glb`, 3.0 MB). If it can't load, a plain bar stands in | Soft, muffled squish |
| Moon butter | A night sky full of stars under a heap of clouds, with a moon in a nightcap, a sleeping rabbit, a star and a ringed planet. Little stars jump out when you press it (`models/moon_butter.glb`, 2.2 MB). If it can't load, a plain bar stands in | Soft, muffled squish |
| Matcha butter | Matcha butter under cream and green tea sauce, with two sticks of dango, a taiyaki, a mochi rabbit, a cut strawberry daifuku, red beans and cherry blossom that blows away when squeezed (`models/matcha_butter.glb`, 2.7 MB). If it can't load, a plain bar stands in | Soft, muffled squish |
| Garden butter | A lawn of piped roses and daisies with a sunflower, a bee, a snail, ladybirds and a sleepy toadstool. Petals fly off when you squeeze (`models/garden_butter.glb`, 3.7 MB). If it can't load, a plain bar stands in | Soft, muffled squish |
| Cozy butter | A bed made of butter: a kitten asleep under a patchwork quilt, a bear, books, a mug of cocoa and fairy lights. Little z's float up (`models/cozy_butter.glb`, 2.9 MB). If it can't load, a plain shape stands in | Soft, muffled squish |
| Crème brûlée | Custard in a white cup under a sheet of burnt sugar (`skin.on` keeps the coat to the top). Crack it with the spoon and there is a smile underneath (`models/creme_brulee.glb`, 1.1 MB). If it can't load, a plain shape stands in | Glassy sugar cracks over a sticky squish |
| Goldfish bag | A see-through bag of water with weeds, pebbles and three goldfish that really swim (`swim`, `src/physics/swim.js`) and dart when you squeeze (`models/goldfish_bag.glb`, 0.4 MB). If it can't load, a plain shape stands in | Wet squelch and splashes |
| Axolotl | Pink and always smiling, with feathery gills and a strawberry hat. Hearts jump out when you squeeze it (`models/axolotl.glb`, 0.9 MB). If it can't load, a plain shape stands in | Tacky, doughy squish |
| Steamed buns | A bamboo basket with a big sleepy bun, a piglet, a chick and a green one. Steam rises from it (`models/steamed_buns.glb`, 1.6 MB). If it can't load, a plain shape stands in | Soft, muffled squish |
| Mandarin | A mandarin with its peel on: a smooth, pitted skin with white pith under it, lying over ten soft segments and a sleepy face. The peel cracks and comes off in big stiff pieces (`models/mandarin.glb`, 1.0 MB). If it can't load, a plain shape stands in | The recorded sticky crackle; the peel tears softly |
| Boiled egg | A brown egg. Tap the shell to bits and there is a glossy white egg with a jammy yolk running down it (`models/boiled_egg.glb`, 0.5 MB). If it can't load, a plain shape stands in | The recorded sticky crackle; the shell ticks like sugar |
| Mille crepe | A slice of fifteen crepes with cream between them, a strawberry, blueberries and mint on top. The layers slide over each other when you squeeze (`models/mille_crepe.glb`, 1.3 MB). If it can't load, a plain shape stands in | Soft, muffled squish |
| Burger | A sleepy sesame bun, lettuce, tomato, melting cheese and a patty that slip about when pressed (`models/burger.glb`, 1.5 MB). If it can't load, a plain shape stands in | Airy crumb crunch |
| Honeycomb | A slab of comb with full and capped cells, and a bee. Honey beads up round your finger, hangs on a thread, drops and spreads into a pool (`models/honeycomb.glb`, 1.3 MB). If it can't load, a plain shape stands in | Thick, slow, sticky squish |
| Bubble tea | A see-through cup of milk tea with a face, a striped straw and 43 pearls. Poke a pearl (or tap it with the spoon) and it pops; a new one grows back (`models/bubble_tea.glb`, 0.4 MB). If it can't load, a plain shape stands in | Wet squelch, and a soft pop for each pearl |
| Bánh chưng | The square Tết rice cake: overlapping green leaves, bamboo string and a red tag with a mai flower (`models/banh_chung.glb`, 2.1 MB). If it can't load, a plain shape stands in | Leafy crinkle over a dense squish |
| Lucky envelope | A puffy red lì xì with a gold seal and coins peeking out. Squeezing it jingles, now and then a coin hops out, and popping it throws them all (`models/lucky_envelope.glb`, 0.9 MB). If it can't load, a plain shape stands in | Paper crinkle and coins |
| Mai flower | The yellow New Year flower of the south, with five fat petals, springy stamens and three leaves (`models/mai_flower.glb`, 1.0 MB). If it can't load, a plain shape stands in | The recorded sticky crackle |

### Adding your own GLB character

1. Put the file in `models/`. It needs one mesh and one material, with its pictures inside or its colours painted on the points (`COLOR_0`), standing upright and facing forward, uncompressed (no Draco or Meshopt), and best kept under about 30,000 points. Bones and animations are ignored.
2. Copy a character's file in `src/toys/` (for example `bow-butter.js`), give it a new name, and change `name`, `note`, the colours and the `glb` path. Add it to the list in `src/toys/index.js`, then run `npm run check`. `k` is springiness, `c` is how fast it settles, `depth` is how deep a finger sinks, `reach` is how wide the dent is, `pull` is how far it stretches and `snd` picks the sound. For a toy that is longer than it is tall, add `wide` (its width on screen, about 2.3) so it fits. `field` is the height of the ground on a toy with flowers: everything above it sways, and `heads` in the model's `asset.extras` says where petals come from. `wet: true` reads the red channel of the model's roughness picture as wetness, for juicy things. `taffy` and `tug` make a stretch pull the whole toy instead of one spot. A model can have several parts named by their materials: `top` is solid (painted or with pictures), `clear` is painted and drawn see-through (`jelly`, from 0 to 1, says how strongly it is coloured), `float` rides the water, and `sea` in the entry gives the box the water fills.
   Special things a squishy can do: `skin` is a coat it comes in (a peel, a shell; `hull` is its smooth outside), `slide` cuts it into layers that slip over each other (heights from 0 to 1), `pearls` makes the round things inside a clear toy pop, `ooze` lets honey out, `coins` throws coins, `wisps` sends up steam, stars, hearts or z's, `swim` makes fish swim and `petals` blows petals off. They live in `src/physics/layers.js`, `src/physics/pearls.js`, `src/render/honey.js`, `src/render/wisps.js` and `src/game/treats.js`.
3. The shelf draws its little picture by itself. To make the shelf quicker, open the game with `?portraits` at the end of the address, save the sheet as `assets/portraits.webp` and copy the list into `src/ui/portrait-list.js`.

## Tools

- **Squeeze**: press and hold. The dent deepens the longer you hold, and two fingers squash it between them.
- **Poke**: small, deep fingertip dents.
- **Stretch**: grab and pull, then let go.
- **Coat**: paint a coat on, or dip the whole squishy, in 1 to 14 layers. Every layer keeps its own colour, so a broken edge shows stripes, and a thick coat is harder to break and cracks with a deeper sound. There are five kinds, in `src/toys/waxes.js`: wax, chocolate (snaps into big pieces), sugar glaze (shatters small), peel-off glue (a skin that only tears when you stretch it) and kinetic sand (crumbles). Pearl, Gold and Galaxy wax open once you have cracked 60, 200 and 500 pieces. Air bubbles set in a coat; poke them. Wax behaves like four or five coats of real wax: a thin, stiff, milky shell. A press snaps it along long curved cracks around and out from your finger; new cracks stop at older ones. Every broken piece is a real sheet with its own thickness: it stays flat while the soft squishy sinks away under it, tips into the dent, laps over its neighbours and casts a shadow on what is below. Keep working them and they break smaller, turn white, hang off like flaps and drop. Every squeeze breaks it differently, and dipping again makes it whole. The breaking and the movement of the sheets are in `src/physics/wax-shell.js` (each crack splits one piece in two, so the pieces form a tree), the look of a sheet in `src/render/wax-sheet.js`, and the unbroken coat in `src/render/wax-glsl.js`; `warp`/`outside` in the first and `wxWarp`/`wxFind` in the last have to stay the same.
- **Spoon**: one hard knock that cracks a coat like an egg.
- **Roll**: a rolling pin that presses along a whole line.
- **Slice**: a knife that cuts a coat straight where you draw.
- **Pop**: hold until the pressure ring fills and it bursts, then a fresh one grows back.

Drag the background to turn the squishy. Drag up to turn it right over and press or wax its underside. Double-tap the background to reset the view.

## Around the game

- **Blind bag** (the bag button): crack its coat, or pop it, to see who is inside. One in ten comes out golden.
- **Make your own** (the pencil): pick a shape, colours, pattern, face, topping, feel and name. It goes on your shelf, and its link opens the same squishy for a friend. The whole squishy is in the link; nothing is sent to a server.
- **Collection book** (the book): which squishies you have met, waxed and popped, which golden ones you found, and what you have cracked so far. Kept on that device only.
- **Relax** (the moon): the game plays by itself, softly, for a while, then fades out.

## Screens

- **Phone, upright:** the squishy fills the screen, the tools sit at the bottom where your thumb is, and the shelf below scrolls sideways. "See all" opens every squishy in a grid.
- **Phone on its side, tablet on its side, computer:** the shelf moves to the right and shows every squishy at once.
- **Tablet, upright:** every squishy shows under the play area.
- The shelf shows a small 3D picture of each squishy, drawn by the game ahead of time. Dark mode and "reduce motion" are respected.
- Type: Modak for the title and the squishy's name, M PLUS Rounded 1c for everything else.

## How it works

- A squishy, its model and its recordings are only loaded when you pick it. If you pick another one while it loads, the newest pick wins.
- Everything moves by time, not by frame, so it feels the same on a 60 Hz and a 120 Hz screen.
- Each squishy is a soft body: every vertex has a spring back to its rest shape. Models from a `.glb` file get their shading from the dent's own smooth curve instead of from their triangles, so a press leaves a clean hollow with no wrinkles. Give a flat wall points all over (about every 1/25 of the toy's width), or the hollow has nothing to bend. Foam squishies are overdamped so they rise slowly, and jelly ones are underdamped so they wobble.
- Sound comes from short one-shots only, never a looping noise, so a finger that rests still is nearly silent.
  - `sounds/squish-pack.mp3` is a real squishy recording made by the owner of this repo, cut into 6 whole squeezes and 40 single sticky crackles, with the room hiss gated out. A squeeze plays one whole recorded squeeze and fades it out when you let go; kneading and pushing add single crackles at a rate tied to how fast you press and slide.
  - `sounds/key-pack.mp3` holds 24 key presses and 16 key releases cut from a typing clip the owner supplied, for the keyboard squishies (the keycap plays them a little lower). That clip came from someone else's TikTok, so check with its creator before a wide public release. A made-in-the-browser thock is the fallback if the file can't load.
  - `sounds/sea-pack.mp3` holds eight single waves cut from three public-domain (CC0) field recordings on Freesound: [Waves in sea](http://www.freesound.org/people/Ryding/sounds/125966/) by Ryding, [EXT RED SEA](http://www.freesound.org/people/vhlam/sounds/133863/) by vhlam and [sea waves atmo](http://www.freesound.org/people/monotraum/sounds/208810/) by monotraum. The clips come from the ESC-10 part of Karol J. Piczak's [ESC-50 dataset](https://github.com/karolpiczak/ESC-50) ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)); changes: cut, low rumble removed, faded and levelled.
  - The rest is rendered in the browser when sound starts: wet bubble squelches (van den Doel's bubble model, damped harder for thick slime), suction pops, tacky peels, foam crackle, snow crunch, a rubber reed squeak, and every coat: wax cracks, chocolate snaps, sugar shards, peeling glue, sand, the spoon, bubbles, pearls and coins. Only real jelly (`jelly: 1` in `src/audio/profiles.js`: the tube, the jelly ball, the bubble tea and the goldfish bag) may use the bubble recipes; anything solid is made from noise alone, because even a short clear note sounds like a bubble. The crème brûlée was matched to measurements of real videos of people cracking one: the spoon is a low, hollow tok, the burnt sugar snaps and is gone in about 10 ms (left to ring any longer it turns into breaking glass), and the custard is a low soft push with a few tiny wet parts. Mochi and clay were matched the same way, to people handling dough, mochi squishies and modelling clay: mochi is a soft low pat with a sticky skin, clay is thick separate pushes with silence between them. No audio from those videos is in the game.
  - Each squishy has its own mix and pitch of these, and volume and pitch follow how fast and deep you press. A limiter keeps stacked sounds from clipping.
  - If a sound pack can't load, the game falls back to the made-in-the-browser crackle.
- On iPhone, sound starts on the first tap. If you hear nothing, check the volume and the silent switch.

All designs are original. The new squishies take their kind of shape and feel from a squishy video, but are our own designs.
