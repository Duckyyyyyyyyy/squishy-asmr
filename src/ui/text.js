// words and icons for the tools
export const HINTS = {
  squeeze: 'Press and hold to squeeze. Two fingers squash it between them. Drag the background to turn it.',
  poke: 'Tap for little dents. Hold to sink a fingertip in.',
  stretch: 'Grab it and pull, then let go and watch it snap back.',
  tap: 'Knock on a coat to crack it like an egg. No coat yet? Dip it with Coat first.',
  roll: 'Press the rolling pin on and roll it over.',
  slice: 'Draw a line to cut a coat, then squeeze it open. No coat yet? Dip it with Coat first.',
  wax: 'Pick a coat and how many layers, then dip it, or paint it on with your finger.',
  pop: 'Press and hold on the squishy until it pops.',
};

export const MODES = [
  ['squeeze', 'Squeeze', '<path d="M5 12c0-4 3-7 7-7s7 3 7 7-3 7-7 7-7-3-7-7z"/><path d="M8 12h8"/>'],
  ['poke', 'Poke', '<circle cx="12" cy="14" r="6"/><path d="M12 2v8"/>'],
  ['stretch', 'Stretch', '<path d="M4 12h16M7 8l-4 4 4 4M17 8l4 4-4 4"/>'],
  ['wax', 'Coat', '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>'],
  ['tap', 'Spoon', '<ellipse cx="12" cy="7" rx="4" ry="5"/><path d="M12 12v9"/>'],
  ['roll', 'Roll', '<rect x="6" y="8.5" width="12" height="7" rx="2"/><path d="M2.5 12H6M18 12h3.5"/>'],
  ['slice', 'Slice', '<path d="M4 15L16 3c2 2 2 5 0 7l-7 7zM9 17l-4 4"/>'],
  ['pop', 'Pop', '<path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"/>'],
];

export const SOUND_ICON = {
  on: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  off: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
};
