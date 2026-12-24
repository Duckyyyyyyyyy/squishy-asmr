// Recorded sounds. Each file holds many short clips, and the lists say where each one is: [start, length] in seconds.
// Every file begins with a tiny click (MARK) and a pause (LEAD) before the clips. MP3 players add a little silence
// of their own at the front; finding the click tells exactly how much.
export const MARK = 0.05;
export const LEAD = 0.2;

export const PACKS = {
  // Ducky's own recording of a squishy, cut into whole squeezes and single crackles
  real: {
    url: 'sounds/squish-pack.mp3',
    phrase: [
      [0.08, 0.89002],
      [1.05002, 0.95002],
      [2.08005, 0.87002],
      [3.03007, 1.07002],
      [4.18009, 0.91002],
      [5.17011, 0.85002],
    ],
    crackle: [6.10014, 0.04499, 40, 0.03],
  },
  // wax being crushed and crackling
  wax: {
    url: 'sounds/wax-pack.mp3',
    phrase: [
      [0.08, 0.66671],
      [0.82671, 0.36875],
      [1.27546, 0.61333],
      [1.9688, 0.52059],
      [2.56939, 1.07587],
      [3.72526, 0.75288],
      [4.55814, 0.83442],
    ],
    crackle: [5.47256, 0.06195, 40, 0.047],
  },
  // single key presses and releases cut from a typing clip, for the keyboard squishies
  key: {
    url: 'sounds/key-pack.mp3',
    sets: {
      press: [
        [0.04998, 0.078],
        [0.13995, 0.078],
        [0.22993, 0.078],
        [0.31991, 0.078],
        [0.40989, 0.078],
        [0.49986, 0.078],
        [0.58984, 0.078],
        [0.67982, 0.078],
        [0.7698, 0.078],
        [0.85977, 0.078],
        [0.94975, 0.078],
        [1.03973, 0.078],
        [1.12971, 0.078],
        [1.21968, 0.078],
        [1.30966, 0.078],
        [1.39964, 0.078],
        [1.48961, 0.078],
        [1.57959, 0.078],
        [1.66957, 0.078],
        [1.75955, 0.078],
        [1.84952, 0.078],
        [1.9395, 0.078],
        [2.02948, 0.078],
        [2.11946, 0.078],
      ],
      release: [
        [2.20943, 0.05302],
        [2.27442, 0.05302],
        [2.33941, 0.05302],
        [2.4044, 0.05302],
        [2.46939, 0.05302],
        [2.53438, 0.05302],
        [2.59937, 0.05302],
        [2.66435, 0.05302],
        [2.72934, 0.05302],
        [2.79433, 0.05302],
        [2.85932, 0.05302],
        [2.92431, 0.05302],
        [2.9893, 0.05302],
        [3.05429, 0.05302],
        [3.11927, 0.05302],
        [3.18426, 0.05302],
      ],
    },
  },
  // a real cat's purr from Ducky's clip: seven whole breaths (out and in), cut at the quiet turn of each breath so they chain smoothly
  purr: {
    url: 'sounds/purr-pack.mp3',
    sets: {
      breath: [
        [0.05, 1.96],
        [2.06, 2.13],
        [4.24, 2.13],
        [6.42, 2.27],
        [8.74, 2.31],
        [11.1, 2.42],
        [13.57, 2.22],
      ],
    },
  },
  // real waves on real beaches, one whole wave each (public-domain recordings, credited in the README)
  sea: {
    url: 'sounds/sea-pack.mp3',
    sets: {
      wave: [
        [0.05, 1.1],
        [1.21, 1.23],
        [2.5, 0.96],
        [3.52, 1.7],
        [5.2801, 2.0],
        [7.3401, 1.01],
        [8.4101, 1.88],
        [10.3501, 1.65],
      ],
    },
  },
};
