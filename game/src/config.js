// config.js — every tunable number and colour of Turkey Run in one place.
// The escape is 1500 metres long: Farmyard (day) -> Barn (dusk) -> Kitchen (night).
// The farmer starts 150 px behind the turkey; stumbles close the gap, clean
// jumps and corn push him back. Reach 1500 m and Tom is free.

export const VIEW = { w: 1280, h: 720, groundY: 600 };

export const ESCAPE_DISTANCE_M = 3000;
export const PX_PER_M = 6; // world scroll: 6 px on screen per metre run

export const TURKEY = {
  x: 270, // fixed screen position; the world scrolls past
  w: 74, h: 62,
  jumpV: 1180, // px/s upward
  gravity: 3200, // px/s^2
  slideTime: 0.55, // seconds a slide lasts
  dashTime: 0.45, // gobble-dash: brief burst that also scares the farmer back
  dashCooldown: 2.5,
  invulnTime: 1.4, // seconds of flashing safety after a stumble
};

export const FARMER = {
  startGap: 150, // px behind the turkey
  catchGap: 6, // gap at or below this means caught
  stumbleClose: 58, // px the farmer gains on a stumble
  cornPush: 14, // px the farmer loses per corn eaten
  cleanJumpPush: 7, // px the farmer loses per cleanly cleared obstacle
  hidePush: 42, // px the farmer loses when Tom hides in a haystack
  dashPush: 26, // px the farmer loses on a gobble-dash
  driftPerSecond: 1.6, // slow creep so dawdling is punished
};

export const RUN = {
  baseSpeed: 430, // px/s at the start line
  speedPer100m: 26, // px/s added per 100 m run
  maxSpeed: 820,
  lives: 3, // feathers
  cornScore: 50,
  jumpScore: 10, // per obstacle cleared cleanly
  metreScore: 2, // per metre run
  hideBonus: 120,
};

// Stages are distance bands. Each stage lists what the farm throws at Tom and
// how often, so the run gets meaner from the farmyard to the kitchen.
export const STAGES = [
  {
    name: 'THE FARMYARD', untilM: 1000, sky: ['#f7c873', '#f2a65a'],
    hill: '#c98a3d', field: '#8a5a24', ground: '#6e4519',
    spawnEvery: [0.85, 1.25], // seconds between spawns
    table: [ // [kind, weight]
      ['fence', 3], ['haybale', 3], ['pumpkin', 2], ['corn', 3], ['haystack', 1],
    ],
  },
  {
    name: 'THE BARN', untilM: 2000, sky: ['#e08a4e', '#a34d2e'],
    hill: '#8a4a28', field: '#5f3a1c', ground: '#4a2c12',
    spawnEvery: [0.7, 1.05],
    table: [
      ['fence', 3], ['haybale', 3], ['pumpkin', 2], ['knife', 3],
      ['oven', 1], ['corn', 3], ['haystack', 1],
    ],
  },
  {
    name: 'THE KITCHEN', untilM: 3000, sky: ['#5a3a52', '#2e1f38'],
    hill: '#3c2a44', field: '#2a1c2e', ground: '#1e1420',
    spawnEvery: [0.55, 0.9],
    table: [
      ['knife', 4], ['oven', 3], ['fence', 2], ['haybale', 2],
      ['pumpkin', 2], ['corn', 3], ['haystack', 1],
    ],
  },
];

export const OBSTACLES = {
  fence:   { w: 46, h: 64,  kind: 'jump',  label: 'Fence' },
  haybale: { w: 78, h: 62,  kind: 'jump',  label: 'Hay bale' },
  pumpkin: { w: 58, h: 52,  kind: 'jump',  label: 'Pumpkin', roll: true },
  oven:    { w: 118, h: 96, kind: 'jump',  label: 'Oven', hot: true },
  knife:   { w: 92, h: 26,  kind: 'slide', label: 'Carving knife', flyY: 108 },
  haystack:{ w: 110, h: 128, kind: 'hide', label: 'Haystack' },
};

export const PALETTE = {
  turkeyBody: '#8a5a2b', turkeyWing: '#6e4519', turkeyHead: '#a06a35',
  turkeyWattle: '#d43d2a', turkeyBeak: '#f2a007', turkeyTail: '#c97b2d',
  farmerHat: '#3d2b1f', farmerShirt: '#4a6fa5', farmerSkin: '#e8b98a',
  corn: '#ffd23e', cornHusk: '#4d8a2f', knifeBlade: '#dfe6ee',
  ovenBody: '#3a3a3f', ovenFire: '#ff7a1a', hudPanel: 'rgba(43, 26, 14, 0.72)',
  hudText: '#ffe9b0', hudAccent: '#ffd23e', danger: '#ff5340',
};
