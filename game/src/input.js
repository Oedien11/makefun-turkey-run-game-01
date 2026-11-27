// input.js — keyboard and mouse, one place. Keys are read as actions, never
// as raw codes elsewhere, so the state machine in main.js stays readable.
// Space / ArrowUp / W: jump. ArrowDown / S: slide. Shift: gobble-dash.
// P: pause. M: mute. R: restart from an end screen. Enter/Space: start.

export class Input {
  constructor(canvas, onAction) {
    this.onAction = onAction;
    this.held = new Set();
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const action = this.keyToAction(e.code);
      if (action) {
        e.preventDefault();
        this.held.add(e.code);
        this.onAction(action);
      }
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onAction('jump');
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  keyToAction(code) {
    switch (code) {
      case 'Space': case 'ArrowUp': case 'KeyW': return 'jump';
      case 'ArrowDown': case 'KeyS': return 'slide';
      case 'ShiftLeft': case 'ShiftRight': return 'dash';
      case 'KeyP': return 'pause';
      case 'KeyM': return 'mute';
      case 'KeyR': case 'Enter': return 'restart';
      default: return null;
    }
  }
}
