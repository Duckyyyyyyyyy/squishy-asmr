import type { BufferGeometry, Color, Texture, Vector3 } from './lib/three.js';
import type { Squishy } from './physics/squishy.js';

declare global {
  /** Everything a file in toys/ can say about a squishy. Sizes are in toy units: most toys are about 1.7 across. */
  interface Toy {
    name: string;
    cat: 'Food' | 'Animals' | 'Fun' | 'New' | 'Toppings' | 'Keyboard' | 'Characters';
    /** the line under the name */
    note: string;
    /** background colour of the stage */
    sq: string;
    /** two colours for the shelf until there is a picture, and for confetti */
    sw: string[];
    /** how it stands at first, in radians */
    yaw: number;
    pitch: number;
    /** how far it can be turned either way, if not all round */
    yawLim?: number;
    /** open underneath: it does not turn over */
    hollow?: boolean;

    /** springiness: low rises slowly like foam, high snaps back like jelly */
    k: number;
    /** damping: low wobbles, high does not */
    c: number;
    /** how deep a squeeze goes */
    depth: number;
    /** width of a squeeze, 1 is normal */
    reach?: number;
    /** how far it can be pulled */
    pull?: number;
    /** width of a pull */
    tug?: number;
    /** pulls the whole toy long and thin instead of one spot */
    taffy?: number;
    /** seconds of holding until it pops */
    pop: number;
    /** how much it swells before that */
    infl: number;

    /** 0 is mirror-smooth, 1 is matt */
    rough: number;
    /** clear coat, 0 to 1 */
    cc: number;
    /** shiny only where the model's gloss picture says it is wet */
    wet?: boolean;
    opacity?: number;
    /** how solid the 'clear' part of a model looks: 0 is plain glass, about 0.4 is jelly */
    jelly?: number;
    sealed?: boolean;
    /** speckle in the colour */
    grain?: number;
    /** which set of sounds in audio/profiles.js */
    snd: string;

    /** makes the body; the stand-in when there is a file */
    shape: () => BufferGeometry;
    /** last changes to the body, such as holes; what it returns is given to color */
    post?: (g: BufferGeometry) => Record<string, Float32Array>;
    color: (p: Vector3, n: Vector3, i: number, extra: any) => string | Color;
    /** adds small meshes that ride on the body */
    decor?: (sq: Squishy) => void;
    fur?: any;
    face?: any;
    /** the height of the ground on a toy with grass that rustles, flowers that sway and petals that blow away */
    field?: number;

    /** stacked: where one layer ends and the next begins, as parts of the height; the layers slide over each other */
    slide?: number[];
    /** round things in the solid part of a see-through toy that pop when poked */
    pearls?: boolean;
    /** honey comes out when it is squeezed */
    ooze?: boolean;
    /** what floats up from it */
    wisps?: 'steam' | 'stars' | 'hearts' | 'zzz';
    /** where they come from, as parts of the width, height and depth; else anywhere on top */
    wispsAt?: number[];
    /** fish inside a clear toy */
    swim?: { tall: number; fish: { at: number[]; size: number; to: number }[] };
    /** petals fly off it when it is pressed, in these colours */
    petals?: string[];
    /** gold coins inside */
    coins?: boolean;

    /** a model file, and its width if it is longer than it is tall */
    glb?: string;
    wide?: number;
    /** the water inside a model with a 'clear' part */
    sea?: Record<string, any>;
    /** a 3D scan */
    scan?: Record<string, any>;

    /** a coat it comes in, such as the peel of a fruit: what it is made of and its layers, the innermost first */
    skin?: {
      /** only here: how far from the middle, how high above the foot and how far to the front, in millimetres of a toy this 'wide' */
      on?: (r: number, h: number, z: number) => boolean;
      wide?: number;
      /** darker patches */
      burnt?: string;
      k: string;
      layers: string[];
      a?: number;
      metal?: number;
      glitter?: number;
      hull?: (x: number, y: number, z: number) => number;
      cap?: { c: string; r: number };
    };
    /** the code of a squishy somebody made */
    made?: string;
    /** not on the shelf */
    hidden?: boolean;
    /** a blind bag */
    mystery?: boolean;

    /* filled in by the loaders */
    pending?: Promise<void>;
    ready?: boolean;
    map?: Texture | null;
    nmap?: Texture | null;
    orm?: Texture | null;
    heads?: { at: Vector3; color: Color }[];
    /** colours come from the points, not from a picture */
    painted?: boolean;
    smoothSwell?: boolean;
    swell?: Float32Array;
    coatW?: Float32Array;
    coatN?: Texture;
    coatR?: Texture;
    side2?: boolean;
    scanned?: boolean;
    parts?: { name: string; v0: number; v1: number; i0: number; n: number }[] | null;
    /** from the file's own coordinates to toy units */
    place?: (p: number[]) => number[];
    sc?: number;
  }

  interface Window {
    claude?: any;
    webkitAudioContext?: typeof AudioContext;
    __d?: any;
    __stop?: boolean;
    __portraits?: any;
  }
  interface Navigator {
    audioSession?: { type: string };
  }
}
