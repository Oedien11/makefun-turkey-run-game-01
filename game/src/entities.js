// entities.js — Tom the turkey and the farmer who wants him for dinner.
// Tom's physics live here; his drawing lives here too, so render.js only
// places the farm. The farmer never gets drawn on top of Tom: he lurks at
// the left edge, and his gap (px behind Tom) is the run's real health bar.

import { VIEW, TURKEY, FARMER, PALETTE } from './config.js';

export class Turkey {
  constructor() {
    this.x = TURKEY.x;
    this.w = TURKEY.w;
    this.h = TURKEY.h;
    this.y = VIEW.groundY - this.h; // top edge
    this.vy = 0;
    this.grounded = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invuln = 0;
    this.runPhase = 0;
    this.stumbleTimer = 0;
  }

  get bottom() { return this.y + this.h; }

  jump(sound) {
    if (!this.grounded || this.sliding) return false;
    this.vy = -TURKEY.jumpV;
    this.grounded = false;
    if (sound) sound.jump();
    return true;
  }

  slide(sound) {
    if (!this.grounded || this.sliding) return false;
    this.sliding = true;
    this.slideTimer = TURKEY.slideTime;
    if (sound) sound.slide();
    return true;
  }

  dash(sound) {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
    this.dashTimer = TURKEY.dashTime;
    this.dashCooldown = TURKEY.dashCooldown;
    if (sound) sound.gobble();
    return true;
  }

  stumble() {
    this.stumbleTimer = 0.45;
    this.invuln = TURKEY.invulnTime;
    this.vy = -420; // knocked up a little
    this.grounded = false;
  }

  update(dt) {
    this.runPhase += dt * 11;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (!this.grounded) {
      this.vy += TURKEY.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= VIEW.groundY - this.h) {
        this.y = VIEW.groundY - this.h;
        this.vy = 0;
        this.grounded = true;
      }
    }
  }

  draw(ctx, time) {
    const bob = this.grounded && !this.sliding ? Math.sin(this.runPhase) * 3 : 0;
    const flashing = this.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    if (flashing) ctx.globalAlpha = 0.35;
    if (this.stumbleTimer > 0) ctx.rotate(0.25);
    const slide = this.sliding;
    // Tail fan
    ctx.fillStyle = PALETTE.turkeyTail;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(-this.w / 2 + 8, slide ? 26 : 8);
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, slide ? 22 : 6, 34, slide ? 20 : 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-6, slide ? 20 : 8, 20, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Neck + head
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.fillRect(this.w / 2 - 14, slide ? -6 : -26, 12, 30);
    ctx.beginPath();
    ctx.arc(this.w / 2 - 6, slide ? -10 : -30, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak + wattle + eye
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(this.w / 2 + 6, slide ? -12 : -32);
    ctx.lineTo(this.w / 2 + 20, slide ? -8 : -28);
    ctx.lineTo(this.w / 2 + 6, slide ? -6 : -24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.arc(this.w / 2 + 2, slide ? -2 : -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1206';
    ctx.beginPath();
    ctx.arc(this.w / 2 - 2, slide ? -12 : -32, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Legs (or tucked feet while sliding)
    ctx.strokeStyle = '#e07b2a';
    ctx.lineWidth = 4;
    if (!slide) {
      const step = Math.sin(this.runPhase) * 10;
      ctx.beginPath();
      ctx.moveTo(-8, 30); ctx.lineTo(-8 + step, 44);
      ctx.moveTo(10, 30); ctx.lineTo(10 - step, 44);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export class Farmer {
  constructor() {
    this.gap = FARMER.startGap; // px behind the turkey
    this.runPhase = 0;
    this.angry = 0; // 0..1, rises as he closes in
  }

  get x() { return TURKEY.x - this.gap; }

  update(dt, scrollSpeed) {
    this.runPhase += dt * (7 + scrollSpeed / 120);
    this.gap -= FARMER.driftPerSecond * dt;
    this.angry = Math.max(0, Math.min(1, 1 - this.gap / FARMER.startGap));
    if (this.gap < FARMER.catchGap) this.gap = FARMER.catchGap;
  }

  draw(ctx) {
    // Only the part of the farmer that fits on screen: he runs in from the
    // left edge, so at a wide gap you see his hat and his reaching arm.
    const x = this.x;
    if (x < -140) return; // too far back to see
    const y = VIEW.groundY;
    ctx.save();
    ctx.translate(x, y);
    const step = Math.sin(this.runPhase) * 9;
    // Legs
    ctx.strokeStyle = '#2e2620';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-6, -52); ctx.lineTo(-6 + step, 0);
    ctx.moveTo(8, -52); ctx.lineTo(8 - step, 0);
    ctx.stroke();
    // Body: overalls + shirt
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-20, -96, 44, 48);
    ctx.fillStyle = '#33507a';
    ctx.fillRect(-18, -72, 40, 26);
    // Reaching arm (toward the turkey)
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(18, -88);
    ctx.lineTo(46 + Math.sin(this.runPhase * 0.5) * 6, -74);
    ctx.stroke();
    // Head + hat
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath(); ctx.arc(4, -112, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(-14, -128, 38, 10);
    ctx.fillRect(-8, -146, 26, 20);
    // Angry brows when close
    if (this.angry > 0.45) {
      ctx.strokeStyle = '#1d1206'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-4, -116); ctx.lineTo(6, -112); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -116); ctx.lineTo(6, -112); ctx.stroke();
    }
    // Shout bubble when he is closing in; it flips to his left when he is
    // close to the turkey so the turkey never covers it.
    if (this.angry > 0.6) {
      const flipLeft = x > 150;
      const bx = flipLeft ? -168 : 34, by = -178, bw = 118, bh = 34;
      ctx.fillStyle = '#fff8e6';
      ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
      // Tail points back toward the farmer: left edge normally, right edge
      // when the bubble flipped to his left.
      const tx = flipLeft ? bx + bw - 22 : bx + 8;
      ctx.beginPath(); ctx.moveTo(tx, by + bh); ctx.lineTo(tx - 6, by + bh + 12); ctx.lineTo(tx + 14, by + bh); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a11d12';
      ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DINNER!', bx + bw / 2, by + bh / 2 + 1);
    }
    ctx.restore();
  }
}
