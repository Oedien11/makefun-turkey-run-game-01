// world.js — the scrolling farm: stage bands, obstacle spawns, corn, and the
// collision rules. The turkey never moves on screen; the world scrolls left
// and every entity carries a world x. Distance in metres drives the stage.

import { VIEW, STAGES, OBSTACLES, PX_PER_M, FARMER } from './config.js';
import { pickWeighted, range } from './random.js';

export function stageFor(distanceM) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distanceM < STAGES[i].untilM) return { stage: STAGES[i], index: i };
  }
  return { stage: STAGES[STAGES.length - 1], index: STAGES.length - 1 };
}

export class World {
  constructor(rng) {
    this.rng = rng;
    this.distanceM = 0;
    this.entities = []; // {kind, x, y, w, h, passed, scored, rollPhase, flyY}
    this.spawnTimer = 0.9;
    this.cornEaten = 0;
    this.obstaclesCleared = 0;
    this.hides = 0;
    this.stageIndex = 0;
    this.stageJustChanged = false;
  }

  get speed() {
    return 0; // speed lives on the runner; world only scrolls
  }

  spawn(distanceM) {
    const { stage } = stageFor(distanceM);
    const kind = pickWeighted(this.rng, stage.table);
    const def = OBSTACLES[kind];
    const x = VIEW.w + range(this.rng, 40, 180);
    if (kind === 'corn') {
      // A little arc of three cobs to jump (or run) through.
      for (let i = 0; i < 3; i++) {
        this.entities.push({
          kind: 'corn', x: x + i * 52, y: VIEW.groundY - 96 - (i === 1 ? 42 : 0),
          w: 34, h: 34, passed: false, scored: false, bob: this.rng() * Math.PI * 2,
        });
      }
      return;
    }
    const e = {
      kind, x, w: def.w, h: def.h, passed: false, scored: false,
      rollPhase: this.rng() * Math.PI * 2,
      y: kind === 'knife' ? VIEW.groundY - def.flyY : VIEW.groundY - def.h,
    };
    if (kind === 'knife') e.vx = -260; // knives fly toward the turkey
    this.entities.push(e);
  }

  // Advance the world by dt seconds at the runner's scroll speed.
  update(dt, scrollSpeed, events) {
    this.distanceM += (scrollSpeed * dt) / PX_PER_M;
    const { index } = stageFor(this.distanceM);
    this.stageJustChanged = index !== this.stageIndex;
    this.stageIndex = index;
    const { stage } = stageFor(this.distanceM);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawn(this.distanceM);
      this.spawnTimer = range(this.rng, stage.spawnEvery[0], stage.spawnEvery[1]);
    }

    const groundY = VIEW.groundY;
    for (const e of this.entities) {
      e.x -= scrollSpeed * dt;
      if (e.kind === 'knife') e.x += (e.vx || 0) * dt; // extra closing speed
      if (e.kind === 'pumpkin') e.rollPhase += dt * 9;
      if (e.kind === 'corn') e.y += Math.sin(performance.now() / 300 + e.bob) * 0.15;
      if (e.kind === 'knife') e.y = groundY - OBSTACLES.knife.flyY;
    }
    // Drop anything far behind the farmer.
    this.entities = this.entities.filter((e) => e.x > -260);

    if (events && events.ovenNear) {
      const near = this.entities.some((e) => e.kind === 'oven' && e.x > 0 && e.x < VIEW.w);
      events.ovenNear(near);
    }
  }

  // The turkey's hitbox: smaller than the drawing when sliding, and tucked
  // when jumping so a graze over a fence does not count as a stumble.
  turkeyBox(turkey) {
    const sliding = turkey.sliding;
    const h = sliding ? 34 : turkey.h;
    const w = sliding ? turkey.w + 14 : turkey.w - 14;
    return {
      x: turkey.x - w / 2, y: turkey.y + (turkey.h - h),
      w, h,
    };
  }

  // Returns 'hit' | 'corn' | 'hide' | 'cleared' | null, and mutates flags.
  collide(turkey) {
    const box = this.turkeyBox(turkey);
    for (const e of this.entities) {
      const eb = { x: e.x - e.w / 2, y: e.y, w: e.w, h: e.h };
      const overlap = box.x < eb.x + eb.w && box.x + box.w > eb.x
        && box.y < eb.y + eb.h && box.y + box.h > eb.y;
      if (e.kind === 'corn') {
        if (overlap && !e.scored) {
          e.scored = true; this.cornEaten++;
          this.entities = this.entities.filter((o) => o !== e);
          return 'corn';
        }
        continue;
      }
      if (e.kind === 'haystack') {
        // Running through the haystack hides Tom: no hit, farmer loses ground.
        if (overlap && !e.scored) {
          e.scored = true; this.hides++;
          return 'hide';
        }
        if (!e.passed && e.x + e.w / 2 < box.x) e.passed = true;
        continue;
      }
      if (overlap) {
        if (e.kind === 'knife' && turkey.sliding) continue; // slid clean under
        if (turkey.invuln > 0) continue;
        if (!e.scored) { e.scored = true; return 'hit'; }
        continue;
      }
      // Cleared cleanly once the obstacle is fully behind the turkey.
      if (!e.passed && e.x + e.w / 2 < box.x) {
        e.passed = true;
        if (!e.scored) { e.scored = true; this.obstaclesCleared++; return 'cleared'; }
      }
    }
    return null;
  }

  // The farmer's gap in px: grows on corn/clears/hides, shrinks on stumbles.
  applyGap(gap, event) {
    if (event === 'hit') return gap - FARMER.stumbleClose;
    if (event === 'corn') return gap + FARMER.cornPush;
    if (event === 'cleared') return gap + FARMER.cleanJumpPush;
    if (event === 'hide') return gap + FARMER.hidePush;
    if (event === 'dash') return gap + FARMER.dashPush;
    return gap;
  }
}
