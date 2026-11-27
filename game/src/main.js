// main.js — the game loop and state machine. States: title -> playing ->
// paused -> over (caught or escaped). Score is metres plus corn plus clean
// clears; the farmer's gap is the run's health alongside the feathers.
// ?shot=start|play|end&seed=N renders one frozen frame for screenshots.

import { VIEW, RUN, FARMER, ESCAPE_DISTANCE_M } from './config.js';
import { mulberry32, hashSeed } from './random.js';
import { World } from './world.js';
import { Turkey, Farmer } from './entities.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawWorld, drawHUD, drawTitle, drawEnd, drawPaused } from './render.js';
import { stageShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = 'title'; // title | playing | paused | over
    this.won = false;
    this.score = 0;
    this.lives = RUN.lives;
    this.best = 0;
    try { this.best = Number(localStorage.getItem('turkey-run-best') || 0) || 0; } catch (e) { /* no storage */ }
    this.stageBanner = 0;
    this.time = 0;
    this.lastTs = 0;
    this.rng = mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
    this.world = new World(this.rng);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.sound = new SoundBank();
    this.input = new Input(canvas, (a) => this.action(a));
    this.shotMode = false;
  }

  get speed() {
    const base = RUN.baseSpeed + Math.min(
      RUN.maxSpeed - RUN.baseSpeed,
      Math.floor(this.world.distanceM / 100) * RUN.speedPer100m,
    );
    return this.turkey.dashTimer > 0 ? base * 1.45 : base;
  }

  reset() {
    this.rng = mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
    this.world = new World(this.rng);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.score = 0;
    this.lives = RUN.lives;
    this.won = false;
    this.stageBanner = 0;
    this.state = 'playing';
  }

  start() {
    this.sound.ensure();
    this.reset();
  }

  end(won) {
    this.won = won;
    this.state = 'over';
    this.sound.stopOvenHum();
    if (won) this.sound.escaped();
    else this.sound.caught();
    const d = Math.floor(this.world.distanceM);
    if (d > this.best) {
      this.best = d;
      try { localStorage.setItem('turkey-run-best', String(d)); } catch (e) { /* no storage */ }
    }
  }

  action(a) {
    if (a === 'mute') {
      this.sound.ensure();
      this.sound.toggleMute();
      return;
    }
    if (this.state === 'title') {
      if (a === 'jump' || a === 'restart') this.start();
      return;
    }
    if (this.state === 'over') {
      if (a === 'restart' || a === 'jump') this.start();
      return;
    }
    if (a === 'pause') {
      if (this.state === 'playing') { this.state = 'paused'; this.sound.stopOvenHum(); }
      else if (this.state === 'paused') this.state = 'playing';
      return;
    }
    if (this.state !== 'playing') return;
    this.sound.ensure();
    if (a === 'jump') this.turkey.jump(this.sound);
    else if (a === 'slide') this.turkey.slide(this.sound);
    else if (a === 'dash') {
      if (this.turkey.dash(this.sound)) {
        this.farmer.gap = this.world.applyGap(this.farmer.gap, 'dash');
      }
    }
  }

  update(dt) {
    this.time += dt;
    if (this.state !== 'playing') return;
    const scroll = this.speed;
    this.turkey.update(dt);
    this.farmer.update(dt, scroll);
    this.world.update(dt, scroll, {
      ovenNear: (near) => {
        if (near) this.sound.startOvenHum();
        else this.sound.stopOvenHum();
      },
    });
    if (this.world.stageJustChanged) this.stageBanner = 1.6;
    if (this.stageBanner > 0) this.stageBanner -= dt;

    const event = this.world.collide(this.turkey);
    if (event === 'hit') {
      this.lives -= 1;
      this.turkey.stumble();
      this.sound.thud();
      this.farmer.gap = this.world.applyGap(this.farmer.gap, 'hit');
      if (this.lives <= 0 || this.farmer.gap <= FARMER.catchGap) {
        this.end(false);
        return;
      }
    } else if (event === 'corn') {
      this.score += RUN.cornScore;
      this.sound.corn();
      this.farmer.gap = this.world.applyGap(this.farmer.gap, 'corn');
    } else if (event === 'hide') {
      this.score += RUN.hideBonus;
      this.sound.hide();
      this.farmer.gap = this.world.applyGap(this.farmer.gap, 'hide');
    } else if (event === 'cleared') {
      this.score += RUN.jumpScore;
      this.farmer.gap = this.world.applyGap(this.farmer.gap, 'cleared');
    }

    // Farmer creep + stumbles can close the gap even without a fresh hit.
    if (this.farmer.gap <= FARMER.catchGap) { this.end(false); return; }
    if (this.farmer.angry > 0.6 && Math.random() < dt * 0.5) this.sound.gobble();

    this.score += Math.floor(scroll * dt * RUN.metreScore / 10);
    if (this.world.distanceM >= ESCAPE_DISTANCE_M) { this.end(true); return; }
    if (this.farmer.gap > 220) this.farmer.gap = 220; // he never falls too far behind
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);
    if (this.state === 'title') { drawTitle(ctx, this, this.time); return; }
    if (this.state === 'over') { drawEnd(ctx, this, this.won); return; }
    drawWorld(ctx, this, this.time);
    drawHUD(ctx, this);
    if (this.state === 'paused') drawPaused(ctx);
  }

  frame(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
    this.lastTs = ts;
    this.update(dt);
    this.draw();
    if (!this.shotMode) requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = params.get('seed');
    if (shot) {
      if (seed) this.rng = mulberry32(hashSeed(seed));
      this.shotMode = stageShot(this, shot);
      if (this.shotMode) {
        this.time = 1.0; // a lived-in frame with the title blink visible
        this.draw();
        document.title = `Turkey Run — shot ${shot}`;
        return;
      }
    }
    requestAnimationFrame((t) => { this.lastTs = t; this.frame(t); });
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
game.run();
