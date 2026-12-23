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

const SCENERY = ['palm', 'neonSign', 'lamp', 'billboard', 'rock', 'umbrella', 'tower'];

function scatterScenery() {
  for (let n = 10; n < segments.length; n += 2) {
    const seg = segments[n];
    const side = n % 4 === 0 ? -1 : 1;
    const kind = SCENERY[(n * 7) % SCENERY.length];
    seg.sprites.push({ kind, offset: side * (2.1 + ((n * 13) % 10) / 6), seed: n });
    if (n % 6 === 0) {
      seg.sprites.push({ kind: 'palm', offset: -side * (2.4 + ((n * 11) % 8) / 5), seed: n + 1 });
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

export function buildTrack() {
  segments = [];
  addStraight(18);
  addCurve(28, CURVE.easy, HILL.low);
  addHill(24, HILL.medium);
  addCurve(30, CURVE.medium, HILL.none);
  addSCurves();
  addCurve(26, -CURVE.hard, HILL.low);
  addHill(22, -HILL.medium);
  addCurve(34, CURVE.hard, HILL.medium);
  addStraight(16);
  addCurve(24, -CURVE.medium, -HILL.low);
  addHill(26, HILL.high);
  addCurve(30, CURVE.medium, -HILL.medium);
  addSCurves();
  addDownhillToEnd(50);
  // Flatten the start/finish straight so the grid sits level.
  for (let n = 0; n < 12; n++) {
    segments[n].p1.world.y = 0;
    segments[n].p2.world.y = 0;
    segments[n].curve = 0;
  }
  scatterScenery();
  placeItemBoxes();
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
