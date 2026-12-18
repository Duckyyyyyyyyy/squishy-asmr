# Squish Lab

A 3D squishy toy you play in the browser, on a phone or a computer. It is one self-contained page (`index.html`) that loads three.js r128 from cdnjs.

## Squishies

| Squishy | Feel | Sound |
| --- | --- | --- |
| Butter | Slow-rise foam in a paper wrapper | Soft foam squish, wrapper crinkle, airy hiss as it rises |
| Swiss cheese | Heavy dough, very slow | Wet squelch and low bubbles |
| Glazed donut | Mochi foam with glossy glaze | Airy puffs and sticky clicks |
| Milk toast | The slowest rise | Dry airy hiss and crumb crunch |
| Capybara | Bouncy jelly that wobbles | Wet jelly squelch, squeak on pop |
| Rubber duck | Springy rubber | A real squeak that climbs with how hard you press |
| Cat paw | Tacky silicone with toe beans | Sticky peel clicks |
| Snowball | Flour filled, keeps its dents | Fresh-snow crunch |

## Tools

- **Squeeze**: press and hold. The dent deepens the longer you hold, and two fingers squash it between them.
- **Poke**: small, deep fingertip dents.
- **Stretch**: grab and pull, then let go.
- **Wax**: paint wax on, or dip the whole squishy in a wax pot. Squeezing then cracks the shell with a crackle and wax flakes.
- **Pop**: hold until the pressure ring fills and it bursts, then a fresh one grows back.

Drag the background to turn the squishy. Double-tap the background to reset the view.

## How it works

- Each squishy is a soft body: every vertex has a spring back to its rest shape. Foam squishies are overdamped so they rise slowly, and jelly ones are underdamped so they wobble.
- All sounds are made live with the Web Audio API, so nothing is downloaded. Filtered noise follows how fast the surface moves, and short grains (bubbles, crunches, clicks, crackles) fire at a rate tied to how hard you squeeze. Each squishy has its own sound profile.
- On iPhone, sound starts on the first tap. If you hear nothing, check the volume and the silent switch.

All designs are original.
