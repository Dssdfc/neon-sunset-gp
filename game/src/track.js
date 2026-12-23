// Sunset Bay Circuit: builds the segmented pseudo-3D track, its roadside
// scenery and the item boxes. The circuit is a closed loop of segments.
import { SEGMENT_LENGTH, RUMBLE_LENGTH } from './config.js';

const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };
const HILL = { none: 0, low: 20, medium: 40, high: 60 };

let segments = [];
let trackLength = 0;

function lastY() {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    sprites: [],
    itemBoxes: [],
    bananas: [],
    oils: [],
    coins: [],
    boostPad: null,
    shortcut: false,
    cars: [],
    p1: { world: { x: 0, y: lastY(), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    color: Math.floor(n / RUMBLE_LENGTH) % 2,
    fog: 0,
    looped: false,
    clip: 0,
  });
}

function addRoad(enter, hold, leave, curve, y) {
  const startY = lastY();
  const endY = startY + y * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
}

function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

function addStraight(n = 25) { addRoad(n, n, n, CURVE.none, HILL.none); }
function addHill(n = 25, height = HILL.medium) { addRoad(n, n, n, CURVE.none, height); }
function addCurve(n = 25, curve = CURVE.medium, height = HILL.none) { addRoad(n, n, n, curve, height); }
function addSCurves() {
  addRoad(25, 25, 25, -CURVE.easy, HILL.none);
  addRoad(25, 25, 25, CURVE.medium, HILL.medium);
  addRoad(25, 25, 25, CURVE.easy, -HILL.low);
  addRoad(25, 25, 25, -CURVE.easy, HILL.medium);
  addRoad(25, 25, 25, -CURVE.medium, -HILL.medium);
}
function addDownhillToEnd(n = 60) {
  addRoad(n, n, n, -CURVE.easy, -lastY() / SEGMENT_LENGTH);
}

function scatterScenery(sceneryKinds) {
  for (let n = 10; n < segments.length; n += 2) {
    const seg = segments[n];
    const side = n % 4 === 0 ? -1 : 1;
    const kind = sceneryKinds[(n * 7) % sceneryKinds.length];
    seg.sprites.push({ kind, offset: side * (2.1 + ((n * 13) % 10) / 6), seed: n });
    if (n % 6 === 0) {
      seg.sprites.push({ kind: sceneryKinds[(n * 3 + 1) % sceneryKinds.length], offset: -side * (2.4 + ((n * 11) % 8) / 5), seed: n + 1 });
    }
    if (n % 18 === 0) seg.sprites.push({ kind: 'lamp', offset: -1.25, seed: n + 2 });
    if (n % 18 === 9) seg.sprites.push({ kind: 'lamp', offset: 1.25, seed: n + 3 });
  }
  // Start gantry and grandstands around the start/finish line.
  for (const n of [2, 4, 6]) {
    segments[n].sprites.push({ kind: 'grandstand', offset: -3.4, seed: n });
    segments[n].sprites.push({ kind: 'grandstand', offset: 3.4, seed: n + 50 });
  }
}

function placeItemBoxes() {
  // Rows of three floating item boxes, roughly every ninth of the lap.
  const step = Math.floor(segments.length / 9);
  for (let i = 1; i < 9; i++) {
    const seg = segments[(i * step) % segments.length];
    for (const offset of [-0.55, 0, 0.55]) {
      seg.itemBoxes.push({ offset, taken: false, respawnAt: 0, spin: Math.random() * 6.28 });
    }
  }
}

function placeBoostPadsAndCoins() {
  // Glowing boost pads on straights, coin arcs through corners, and one
  // signed shortcut shoulder that rewards a brave racing line.
  const total = segments.length;
  for (let i = 0; i < 7; i++) {
    const seg = segments[Math.floor(total * (0.08 + i * 0.13)) % total];
    seg.boostPad = { offset: [-0.45, 0.4, 0, -0.4, 0.45, 0, -0.35][i] };
  }
  for (let arc = 0; arc < 10; arc++) {
    const start = Math.floor(total * (0.05 + arc * 0.095));
    for (let k = 0; k < 5; k++) {
      const seg = segments[(start + k * 2) % total];
      seg.coins.push({ offset: Math.sin(k / 4 * Math.PI) * 0.55 - 0.27, taken: false, respawnAt: 0 });
    }
  }
  const cutStart = Math.floor(total * 0.58);
  for (let k = 0; k < 26; k++) segments[(cutStart + k) % total].shortcut = true;
  segments[cutStart].sprites.push({ kind: 'shortcutSign', offset: 1.45, seed: 7 });
  segments[(cutStart + 13) % total].sprites.push({ kind: 'shortcutSign', offset: 1.45, seed: 8 });
}

const LAYOUTS = {
  bay() {
    addStraight(18); addCurve(28, CURVE.easy, HILL.low); addHill(24, HILL.medium);
    addCurve(30, CURVE.medium, HILL.none); addSCurves();
    addCurve(26, -CURVE.hard, HILL.low); addHill(22, -HILL.medium);
    addCurve(34, CURVE.hard, HILL.medium); addStraight(16);
    addCurve(24, -CURVE.medium, -HILL.low); addHill(26, HILL.high);
    addCurve(30, CURVE.medium, -HILL.medium); addSCurves(); addDownhillToEnd(50);
  },
  market() {
    addStraight(14); addCurve(22, CURVE.hard, HILL.none); addCurve(22, -CURVE.hard, HILL.low);
    addSCurves(); addCurve(28, CURVE.medium, HILL.medium); addStraight(12);
    addCurve(24, -CURVE.hard, -HILL.low); addSCurves();
    addCurve(30, CURVE.hard, HILL.low); addHill(20, HILL.medium);
    addCurve(26, -CURVE.medium, -HILL.medium); addDownhillToEnd(44);
  },
  peak() {
    addHill(26, HILL.high); addCurve(26, CURVE.hard, HILL.medium);
    addCurve(24, -CURVE.hard, HILL.low); addSCurves();
    addHill(24, HILL.high); addCurve(30, -CURVE.hard, -HILL.low);
    addStraight(12); addCurve(28, CURVE.hard, HILL.medium);
    addSCurves(); addCurve(24, -CURVE.medium, -HILL.high); addDownhillToEnd(56);
  },
  dunes() {
    addStraight(22); addHill(28, HILL.high); addCurve(30, CURVE.medium, -HILL.medium);
    addHill(24, HILL.medium); addSCurves(); addStraight(18);
    addCurve(32, -CURVE.hard, HILL.high); addHill(26, -HILL.high);
    addCurve(28, CURVE.hard, HILL.low); addSCurves(); addDownhillToEnd(48);
  },
};

export function buildTrack(trackDef) {
  segments = [];
  (LAYOUTS[trackDef?.layout] || LAYOUTS.bay)();
  // Flatten the start/finish straight so the grid sits level.
  for (let n = 0; n < 12; n++) {
    segments[n].p1.world.y = 0;
    segments[n].p2.world.y = 0;
    segments[n].curve = 0;
  }
  scatterScenery(trackDef?.scenery || ['palm', 'neonSign', 'lamp', 'billboard', 'rock', 'umbrella', 'tower']);
  placeItemBoxes();
  placeBoostPadsAndCoins();
  trackLength = segments.length * SEGMENT_LENGTH;
  return { segments, trackLength };
}

export function findSegment(z) {
  const wrapped = ((z % trackLength) + trackLength) % trackLength;
  return segments[Math.floor(wrapped / SEGMENT_LENGTH) % segments.length];
}

export function getSegments() { return segments; }
export function getTrackLength() { return trackLength; }

export function overlap(x1, w1, x2, w2, percent = 1) {
  const half = percent / 2;
  const min1 = x1 - w1 * half, max1 = x1 + w1 * half;
  const min2 = x2 - w2 * half, max2 = x2 + w2 * half;
  return !(max1 < min2 || min1 > max2);
}

export function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

export function percentRemaining(z) {
  return (z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
}
