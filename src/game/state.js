// What the player has chosen, and what is on the stage right now.
export const choice = { i: 0, mode: 'squeeze', wax: 1, layers: 3 };

export const stageState = {
  cur: null, // the squishy being played with
  yaw: 0,
  pitch: 0.15,
  spin: 0, // how fast the toy is turning, in radians a second
  idle: 0, // seconds since the last touch
  started: false, // sound and touch begin after the start button
  popPressure: 0, // 0 to 1; it bursts at 1
  popHeld: false,
  golden: -1, // the toy that comes out of a blind bag in gold
  openBag: false,
};

// fingers and mouse buttons that are down, by pointer id
export const pointers = new Map();

/** seconds for one knock of the spoon */
export const TAP = 0.24;
