// What a squishy can be coated in. Each kind of coat has its own look and its own way of breaking:
//   rough, gloss  how matt it is, and how shiny the skin on top
//   milk, frost   how much it whitens the colour, and how white it goes where it cracks or lifts
//   tough         how far it bends before it snaps, 1 is wax
//   burst         how many cracks one press makes
//   small, grip   the smallest piece it breaks into, and how long loose pieces hold on
//   sound         which cracks you hear
export const KINDS = {
  wax: { n: 'Wax', rough: 0.4, gloss: 0.32, milk: 0.12, frost: 1, tough: 1, burst: 1, small: 0.09, grip: 1, sound: 'wax' },
  choc: {
    n: 'Choco',
    rough: 0.3,
    gloss: 0.6,
    milk: 0,
    frost: 0.07,
    tough: 0.8,
    burst: 0.9,
    small: 0.12,
    grip: 0.8,
    sound: 'choc',
  },
  sugar: {
    n: 'Sugar',
    rough: 0.07,
    gloss: 1,
    milk: 0,
    frost: 0.62,
    tough: 0.5,
    burst: 1.7,
    small: 0.07,
    grip: 1.3,
    sound: 'sugar',
  },
  glue: {
    n: 'Glue',
    rough: 0.2,
    gloss: 0.7,
    milk: 0.2,
    frost: 0.3,
    tough: 1,
    burst: 0.4,
    small: 0.24,
    grip: 0.12,
    film: true,
    sound: 'glue',
  },
  sand: {
    n: 'Sand',
    rough: 1,
    gloss: 0,
    milk: 0,
    frost: 0,
    tough: 0.3,
    burst: 2,
    small: 0.08,
    grip: 0.45,
    grain: 1,
    crumbles: true,
    sound: 'sand',
  },
  // not on the tray: coats some squishies are born with
  peel: {
    n: 'Peel',
    rough: 0.5,
    gloss: 0.35,
    milk: 0,
    frost: 0.05,
    tough: 0.7,
    burst: 0.7,
    small: 0.2,
    grip: 0.45,
    pores: 1,
    sound: 'glue',
  },
  // burnt sugar on a pudding: clear, hard and brittle
  caramel: {
    n: 'Caramel',
    rough: 0.06,
    gloss: 1,
    milk: 0,
    frost: 0.12,
    tough: 0.55,
    burst: 0.9,
    small: 0.05,
    grip: 1.1,
    sound: 'caramel',
  },
  eggshell: {
    n: 'Shell',
    rough: 0.6,
    gloss: 0.12,
    milk: 0,
    frost: 0.25,
    tough: 0.6,
    burst: 1.6,
    small: 0.07,
    grip: 0.9,
    sound: 'sugar',
  },
};

// the colours on the tray: name, colour, how strongly one layer covers, kind. 'after' ones open once that many pieces
// of coat have been cracked off.
const WAX = [
  { n: 'Clear', c: '#fdf8f0', a: 0.38, k: 'wax' },
  { n: 'Rose', c: '#ff7fa8', a: 0.7, k: 'wax' },
  { n: 'Sky', c: '#7cc4ff', a: 0.7, k: 'wax' },
  { n: 'Mint', c: '#7fe3bb', a: 0.7, k: 'wax' },
  { n: 'Honey', c: '#ffb52e', a: 0.72, k: 'wax' },
  { n: 'Lilac', c: '#b996ff', a: 0.7, k: 'wax' },
  { n: 'Cherry', c: '#e0263f', a: 0.85, k: 'wax' },
  { n: 'Pearl', c: '#f4e6ee', a: 0.9, k: 'wax', after: 60, metal: 0.35, glitter: 0.35 },
  { n: 'Gold', c: '#e2a53a', a: 0.97, k: 'wax', after: 200, metal: 0.9 },
  { n: 'Galaxy', c: '#3b2a78', a: 0.97, k: 'wax', after: 500, metal: 0.3, glitter: 1 },
  { n: 'Milk', c: '#7a4526', a: 0.98, k: 'choc' },
  { n: 'Dark', c: '#3a1d12', a: 0.99, k: 'choc' },
  { n: 'White', c: '#f7e6c4', a: 0.96, k: 'choc' },
  { n: 'Ruby', c: '#d8667f', a: 0.97, k: 'choc' },
  { n: 'Matcha', c: '#8da657', a: 0.97, k: 'choc' },
  { n: 'Clear', c: '#fff6e6', a: 0.14, k: 'sugar' },
  { n: 'Caramel', c: '#d9822b', a: 0.5, k: 'sugar' },
  { n: 'Strawberry', c: '#f0284a', a: 0.5, k: 'sugar' },
  { n: 'Grape', c: '#7a3fd0', a: 0.5, k: 'sugar' },
  { n: 'Apple', c: '#58b530', a: 0.5, k: 'sugar' },
  { n: 'White', c: '#fbfaf5', a: 0.62, k: 'glue' },
  { n: 'Bubblegum', c: '#ff9fc8', a: 0.62, k: 'glue' },
  { n: 'Aqua', c: '#62d3d8', a: 0.62, k: 'glue' },
  { n: 'Glitter', c: '#d9b8ff', a: 0.55, k: 'glue', glitter: 1 },
  { n: 'Beach', c: '#dcb87c', a: 1, k: 'sand' },
  { n: 'Purple', c: '#9268cf', a: 1, k: 'sand' },
  { n: 'Teal', c: '#38b0a8', a: 1, k: 'sand' },
  { n: 'Pink', c: '#f08fb4', a: 1, k: 'sand' },
];

export const MOST_LAYERS = 14;

export { WAX };
