// shots.js — deterministic screenshot staging. ?shot=start|play|end&seed=N
// freezes the game in one readable frame so the maker's screenshots are
// real renders of this code, not composites: title screen, a busy mid-run
// in the Barn with the farmer closing in, and the escaped end screen.
// The live game never calls this; main.js calls it once when a shot param
// is present, then draws a single frame and stops.

import { VIEW, TURKEY, ESCAPE_DISTANCE_M } from './config.js';
import { stageFor } from './world.js';

function seedObstacles(game, distanceM, rng) {
  // Hand-place the play shot's scene: an oven to jump, a knife to slide
  // under, a haystack to hide in, and corn overhead — every required
  // danger visible in one frame, with the farmer close behind.
  const g = VIEW.groundY;
  game.world.entities = [
    { kind: 'oven', x: 980, y: g - 96, w: 118, h: 96, passed: false, scored: false, rollPhase: 0 },
    { kind: 'knife', x: 640, y: g - 108, w: 92, h: 26, passed: false, scored: false, rollPhase: 0, vx: -260 },
    { kind: 'haystack', x: 1180, y: g - 128, w: 110, h: 128, passed: false, scored: false, rollPhase: 0 },
    { kind: 'fence', x: 420, y: g - 64, w: 46, h: 64, passed: false, scored: false, rollPhase: 0 },
    { kind: 'corn', x: 760, y: g - 150, w: 34, h: 34, passed: false, scored: false, bob: 0.6 },
    { kind: 'corn', x: 812, y: g - 192, w: 34, h: 34, passed: false, scored: false, bob: 1.9 },
    { kind: 'corn', x: 864, y: g - 150, w: 34, h: 34, passed: false, scored: false, bob: 3.1 },
  ];
  game.world.spawnTimer = 99; // no surprise spawns mid-shot
  void rng;
  void distanceM;
}

export function stageShot(game, shot) {
  if (shot === 'start') {
    game.state = 'title';
    game.turkey.y = VIEW.groundY - TURKEY.h;
    game.farmer.gap = 150;
    game.world.distanceM = 0;
    return true;
  }
  if (shot === 'play') {
    game.state = 'playing';
    game.world.distanceM = 1240; // deep in the Barn stage
    game.score = 5310;
    game.lives = 2;
    game.world.cornEaten = 7;
    game.world.obstaclesCleared = 23;
    game.farmer.gap = 95; // close enough to shout DINNER!, clear of Tom
    game.farmer.angry = 0.7;
    // Tom mid-jump over the fence, sliding pose off, legs tucked.
    game.turkey.y = VIEW.groundY - TURKEY.h - 70;
    game.turkey.vy = -220;
    game.turkey.grounded = false;
    game.turkey.runPhase = 1.2;
    seedObstacles(game, 1240, game.rng);
    game.stageBanner = 0;
    return true;
  }
  if (shot === 'end') {
    game.state = 'over';
    game.won = true;
    game.world.distanceM = ESCAPE_DISTANCE_M;
    game.score = 9120;
    game.lives = 2;
    game.world.cornEaten = 21;
    game.world.obstaclesCleared = 74;
    game.world.hides = 3;
    return true;
  }
  return false;
}
