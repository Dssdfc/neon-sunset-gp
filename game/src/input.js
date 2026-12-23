// Keyboard, mouse and touch input, normalised into one state object.
import { KEYS } from './config.js';

export const input = {
  left: false, right: false, up: false, down: false,
  item: false, drift: false,
  itemPressed: false, confirmPressed: false, pausePressed: false, mutePressed: false,
  mouseX: 0.5, mouseY: 0.5, mouseDown: false,
};

const held = new Set();

function refresh() {
  for (const [action, codes] of Object.entries(KEYS)) {
    input[action] = codes.some((c) => held.has(c));
  }
}

export function initInput(canvas, onFirstGesture) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (KEYS.item.includes(e.code)) input.itemPressed = true;
      if (e.code === 'Enter') input.confirmPressed = true;
      if (e.code === 'KeyP' || e.code === 'Escape') input.pausePressed = true;
      if (e.code === 'KeyM') input.mutePressed = true;
    }
    held.add(e.code);
    refresh();
    onFirstGesture();
  });
  window.addEventListener('keyup', (e) => { held.delete(e.code); refresh(); });
  window.addEventListener('blur', () => { held.clear(); refresh(); });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) / rect.width;
    input.mouseY = (e.clientY - rect.top) / rect.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.mouseDown = true;
    input.confirmPressed = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) / rect.width;
    input.mouseY = (e.clientY - rect.top) / rect.height;
    onFirstGesture();
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });

  const bind = (id, action) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (e) => { e.preventDefault(); input[action] = true; if (action === 'item') input.itemPressed = true; onFirstGesture(); };
    const off = (e) => { e.preventDefault(); input[action] = false; };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointerleave', off);
    el.addEventListener('pointercancel', off);
  };
  bind('touch-left', 'left');
  bind('touch-right', 'right');
  bind('touch-gas', 'up');
  bind('touch-brake', 'down');
  bind('touch-item', 'item');
}

export function consumePresses() {
  const out = {
    item: input.itemPressed,
    confirm: input.confirmPressed,
    pause: input.pausePressed,
    mute: input.mutePressed,
  };
  input.itemPressed = false;
  input.confirmPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  return out;
}
