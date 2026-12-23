// Neon Sunset GP — a complete kart racer in the browser.
// Race 7 rival karts over 3 laps of Sunset Bay Circuit: grab item boxes for
// Turbo, Shield, Banana and Star power, drift for boost, and cross the
// chequered line first. Keyboard, mouse and touch all drive.
import {
  SEGMENT_LENGTH, PLAYER_Z, MAX_SPEED, ACCEL, BRAKE, DECEL, OFFROAD_DECEL,
  OFFROAD_LIMIT, CENTRIFUGAL, TOTAL_LAPS, RACER_COUNT, COUNTDOWN_SECONDS,
  RACER_NAMES,
} from './config.js';
import { buildTrack, findSegment, increase, overlap, percentRemaining } from './track.js';
import { renderRace } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawResults, drawPaused } from './hud.js';
import { initInput, input, consumePresses } from './input.js';
import { initAudio, setEngine, sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const { segments, trackLength } = buildTrack();
const shotMode = new URLSearchParams(location.search).get('shot');

const state = {
  segments,
  trackLength,
  maxSpeed: MAX_SPEED,
  phase: 'title', // title | countdown | racing | finished
  paused: false,
  time: 0,
  raceTime: 0,
  countdown: COUNTDOWN_SECONDS,
  countdownStage: 4,
  position: 0,
  playerX: 0,
  skyOffset: 0,
  hillOffset: 0,
  message: '',
  messageTimer: 0,
  muted: false,
  racers: [],
  player: null,
  racing: false,
  finishCelebration: 0,
};

function makeRacer(i) {
  // Two-column starting grid behind the line; the player starts 8th and
  // has to fight through the pack, which makes for a better race.
  const gridRow = Math.floor(i / 2);
  const gridCol = i % 2 === 0 ? -0.42 : 0.42;
  const startZ = trackLength - (gridRow + 1) * SEGMENT_LENGTH * 3.2;
  return {
    index: i,
    name: RACER_NAMES[i],
    colorIndex: i,
    isPlayer: i === 0,
    z: startZ,
    offset: gridCol,
    speed: 0,
    speedRatio: 0,
    lap: 1,
    progress: -gridRow * 0.004,
    item: null,
    boostTimer: 0,
    shieldTimer: 0,
    starTimer: 0,
    spinTimer: 0,
    steerVisual: 0,
    skill: i === 0 ? 1 : 0.86 + ((i * 37) % 13) / 100,
    wobbleSeed: i * 1.73,
    finished: false,
    finishTime: null,
    bestLap: null,
    lapStart: 0,
    itemCooldown: 0,
  };
}

function resetRace() {
  for (const seg of segments) { seg.cars = []; seg.bananas = []; for (const b of seg.itemBoxes) b.taken = false; }
  state.racers = [];
  // Player last on the grid: rivals take slots 0..6, player slot 7.
  for (let i = 1; i < RACER_COUNT; i++) state.racers.push(makeRacer(i));
  const player = makeRacer(0);
  player.z = trackLength - 4 * SEGMENT_LENGTH * 3.2;
  player.offset = 0.42;
  state.racers.push(player);
  state.player = player;
  state.position = increase(player.z, -PLAYER_Z, trackLength);
  state.playerX = player.offset;
  state.raceTime = 0;
  state.countdown = COUNTDOWN_SECONDS;
  state.countdownStage = 4;
  state.message = '';
  state.messageTimer = 0;
  state.finishCelebration = 0;
  placeRacersOnSegments();
}

function placeRacersOnSegments() {
  for (const seg of segments) seg.cars = [];
  for (const racer of state.racers) {
    findSegment(racer.z).cars.push(racer);
  }
}

function showMessage(text, seconds = 2.2) {
  state.message = text;
  state.messageTimer = seconds;
}

function randomItem(rank) {
  // Rubber-band the item table: leaders get defence, trailers get speed.
  const roll = Math.random();
  if (rank <= 2) return roll < 0.45 ? 'banana' : roll < 0.8 ? 'shield' : 'turbo';
  if (rank >= 6) return roll < 0.45 ? 'turbo' : roll < 0.75 ? 'star' : 'shield';
  return roll < 0.34 ? 'turbo' : roll < 0.58 ? 'shield' : roll < 0.82 ? 'banana' : 'star';
}

function rankOf(racer) {
  return [...state.racers].sort((a, b) => b.progress - a.progress).indexOf(racer) + 1;
}

function useItem(racer) {
  if (!racer.item || racer.finished) return;
  const item = racer.item;
  racer.item = null;
  if (item === 'turbo') {
    racer.boostTimer = Math.max(racer.boostTimer, 2.4);
    if (racer.isPlayer) { sfx.turbo(); showMessage('🔥 TURBO!'); }
  } else if (item === 'shield') {
    racer.shieldTimer = 9;
    if (racer.isPlayer) { sfx.shield(); showMessage('🛡 SHIELD UP'); }
  } else if (item === 'star') {
    racer.starTimer = 6;
    racer.boostTimer = Math.max(racer.boostTimer, 6);
    if (racer.isPlayer) { sfx.star(); showMessage('⭐ STAR POWER!'); }
  } else if (item === 'banana') {
    const seg = findSegment(racer.z - SEGMENT_LENGTH * 2);
    seg.bananas.push({ offset: racer.offset, owner: racer.index, age: 0 });
    if (racer.isPlayer) { sfx.banana(); showMessage('🍌 BANANA DROPPED'); }
  }
}

function hitHazard(racer) {
  if (racer.starTimer > 0) return false;
  if (racer.shieldTimer > 0) {
    racer.shieldTimer = 0;
    if (racer.isPlayer) showMessage('🛡 SHIELD SAVED YOU!');
    return true;
  }
  racer.spinTimer = 1.15;
  racer.speed *= 0.25;
  if (racer.isPlayer) { sfx.spin(); showMessage('💫 SPIN OUT!'); }
  return true;
}

function updatePlayer(dt) {
  const player = state.player;
  const playerSegment = findSegment(state.position + PLAYER_Z);
  const speedRatio = player.speed / MAX_SPEED;
  const dx = dt * 2.1 * speedRatio;

  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  if (input.mouseDown && state.phase === 'racing') {
    steer += (input.mouseX - 0.5) * 2.4;
  }
  steer = Math.max(-1, Math.min(1, steer));
  player.steerVisual += (steer - player.steerVisual) * Math.min(1, dt * 10);
  state.playerX += dx * steer * 1.55;
  state.playerX -= dx * speedRatio * playerSegment.curve * CENTRIFUGAL;

  const drifting = input.drift && Math.abs(steer) > 0.4 && speedRatio > 0.45;
  if (drifting) {
    state.playerX += dx * steer * 0.9;
    player.driftTime = (player.driftTime || 0) + dt;
    if (player.driftTime > 0.85) {
      player.boostTimer = Math.max(player.boostTimer, 1.1);
      player.driftTime = 0;
      sfx.drift();
      showMessage('💨 DRIFT BOOST!', 1.2);
    }
  } else {
    player.driftTime = 0;
  }

  const boosting = player.boostTimer > 0 || player.starTimer > 0;
  const topSpeed = boosting ? MAX_SPEED * 1.32 : MAX_SPEED;
  if (input.up || input.mouseDown) {
    player.speed += ACCEL * dt * (boosting ? 1.7 : 1);
  } else if (input.down) {
    player.speed += BRAKE * dt;
  } else {
    player.speed += DECEL * dt;
  }
  if (boosting && player.speed < topSpeed) player.speed += ACCEL * 1.35 * dt;

  const offRoad = Math.abs(state.playerX) > 1;
  if (offRoad && player.speed > OFFROAD_LIMIT && player.starTimer <= 0) {
    player.speed += OFFROAD_DECEL * dt;
  }
  player.speed = Math.max(0, Math.min(topSpeed, player.speed));
  state.playerX = Math.max(-2.6, Math.min(2.6, state.playerX));
  player.offset = state.playerX;
  player.speedRatio = player.speed / MAX_SPEED;

  const oldZ = player.z;
  state.position = increase(state.position, dt * player.speed, trackLength);
  player.z = increase(state.position, PLAYER_Z, trackLength);
  updateLap(player, oldZ);

  // Rival collisions: bump and scrub speed, unless star-powered.
  for (const rival of playerSegment.cars) {
    if (rival.isPlayer) continue;
    if (player.speed > rival.speed && overlap(state.playerX, 0.62, rival.offset, 0.62, 0.85)) {
      if (player.starTimer > 0) {
        hitHazard(rival);
        showMessage(`⭐ BUMPED ${rival.name.toUpperCase()}!`, 1.4);
      } else {
        player.speed = rival.speed * 0.92;
        state.playerX += state.playerX < rival.offset ? -0.14 : 0.14;
        sfx.bump();
      }
    }
  }
  collectItems(player, playerSegment);
  checkBananas(player, playerSegment);
}

function updateLap(racer, oldZ) {
  const crossed = oldZ > trackLength * 0.75 && racer.z < trackLength * 0.25 && racer.speed > 0;
  if (crossed && state.phase === 'racing') {
    if (racer.lap >= 1 && racer.lapStart > 0) {
      const lapTime = state.raceTime - racer.lapStart;
      if (!racer.bestLap || lapTime < racer.bestLap) racer.bestLap = lapTime;
    }
    racer.lapStart = state.raceTime;
    racer.lap += 1;
    if (racer.isPlayer) {
      if (racer.lap === TOTAL_LAPS) { showMessage('🏁 FINAL LAP!', 2.6); sfx.lap(); }
      else if (racer.lap < TOTAL_LAPS) { showMessage(`LAP ${racer.lap}`, 1.8); sfx.lap(); }
    }
    if (racer.lap > TOTAL_LAPS && !racer.finished) {
      racer.finished = true;
      racer.finishTime = state.raceTime;
      if (racer.isPlayer) {
        state.phase = 'finished';
        state.finishCelebration = 0;
        sfx.finish();
      }
    }
  }
  racer.progress = (Math.min(racer.lap, TOTAL_LAPS) - 1) + racer.z / trackLength;
}

function collectItems(racer, segment) {
  if (racer.item || racer.itemCooldown > 0) return;
  for (const box of segment.itemBoxes) {
    if (box.taken) continue;
    if (overlap(racer.offset, 0.55, box.offset, 0.4, 1)) {
      box.taken = true;
      box.respawnAt = state.time + 7;
      racer.item = randomItem(rankOf(racer));
      racer.itemCooldown = 1.2;
      if (racer.isPlayer) {
        sfx.pickup();
        showMessage(`${{ turbo: '🔥', shield: '🛡', banana: '🍌', star: '⭐' }[racer.item]} GOT ${racer.item.toUpperCase()}!`, 1.5);
      } else {
        racer.useItemAt = state.time + 1 + Math.random() * 2.5;
      }
      return;
    }
  }
}

function checkBananas(racer, segment) {
  for (let i = segment.bananas.length - 1; i >= 0; i--) {
    const banana = segment.bananas[i];
    if (banana.owner === racer.index && banana.age < 1.2) continue;
    if (overlap(racer.offset, 0.5, banana.offset, 0.34, 1) && racer.spinTimer <= 0) {
      segment.bananas.splice(i, 1);
      hitHazard(racer);
    }
  }
}

function updateRival(racer, dt) {
  const segment = findSegment(racer.z);
  const curveLoad = Math.abs(segment.curve) / 6;
  const playerProgress = state.player.progress;
  const gap = racer.progress - playerProgress;
  // Gentle rubber-banding keeps the pack racing around the player.
  const rubber = gap > 0.06 ? 0.94 : gap < -0.06 ? 1.05 : 1;
  const boosting = racer.boostTimer > 0 || racer.starTimer > 0;
  let target = MAX_SPEED * racer.skill * rubber * (1 - curveLoad * 0.16);
  if (boosting) target = MAX_SPEED * 1.24;
  if (racer.spinTimer > 0) target = MAX_SPEED * 0.12;
  if (racer.finished) target = MAX_SPEED * 0.55;
  racer.speed += Math.sign(target - racer.speed) * Math.min(Math.abs(target - racer.speed), ACCEL * dt * 0.9);
  racer.speedRatio = racer.speed / MAX_SPEED;

  // Steering: follow a racing line, dodge bananas, avoid the kart ahead.
  let desired = Math.sin(state.time * 0.55 + racer.wobbleSeed) * 0.52 - segment.curve * 0.045;
  for (const banana of segment.bananas) {
    if (Math.abs(banana.offset - racer.offset) < 0.4) desired = banana.offset + (racer.offset < banana.offset ? -0.62 : 0.62);
  }
  for (const other of segment.cars) {
    if (other === racer) continue;
    if (Math.abs(other.offset - racer.offset) < 0.5 && racer.speed > other.speed) {
      desired = other.offset + (racer.offset < other.offset ? -0.66 : 0.66);
    }
  }
  desired = Math.max(-0.82, Math.min(0.82, desired));
  const steerDelta = desired - racer.offset;
  racer.offset += Math.max(-dt * 1.15, Math.min(dt * 1.15, steerDelta * dt * 2.4));
  racer.steerVisual = Math.max(-1, Math.min(1, steerDelta * 1.6));

  const oldZ = racer.z;
  racer.z = increase(racer.z, dt * racer.speed, trackLength);
  updateLap(racer, oldZ);
  collectItems(racer, findSegment(racer.z));
  checkBananas(racer, findSegment(racer.z));
  if (racer.item && racer.useItemAt && state.time >= racer.useItemAt) useItem(racer);
}

function tickTimers(racer, dt) {
  racer.boostTimer = Math.max(0, racer.boostTimer - dt);
  racer.shieldTimer = Math.max(0, racer.shieldTimer - dt);
  racer.starTimer = Math.max(0, racer.starTimer - dt);
  racer.spinTimer = Math.max(0, racer.spinTimer - dt);
  racer.itemCooldown = Math.max(0, racer.itemCooldown - dt);
}

function update(dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  const presses = consumePresses();
  if (presses.mute) state.muted = toggleMute();
  if (presses.pause && (state.phase === 'racing' || state.phase === 'countdown')) {
    state.paused = !state.paused;
  }
  if (state.paused) return;

  const playerSegment = findSegment(state.position + PLAYER_Z);
  const speedRatio = state.player.speed / MAX_SPEED;
  state.skyOffset = increase(state.skyOffset, 0.0012 * playerSegment.curve * speedRatio * dt * 60, 1);
  state.hillOffset = increase(state.hillOffset, 0.0022 * playerSegment.curve * speedRatio * dt * 60, 1);

  if (state.phase === 'title') {
    // Slow attract-mode roll past the grid.
    state.position = increase(state.position, dt * MAX_SPEED * 0.16, trackLength);
    if (presses.confirm) startCountdown();
    return;
  }

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const stage = state.countdown > 2.2 ? 3 : state.countdown > 1.2 ? 2 : state.countdown > 0.2 ? 1 : 0;
    if (stage !== state.countdownStage) {
      state.countdownStage = stage;
      sfx.countdown(stage === 0);
    }
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.racing = true;
      for (const racer of state.racers) racer.lapStart = 0;
      showMessage('GO! GO! GO!', 1.4);
    }
    return;
  }

  if (state.phase === 'racing' || state.phase === 'finished') {
    state.raceTime += dt;
    if (presses.item) useItem(state.player);
    updatePlayer(dt);
    for (const racer of state.racers) {
      if (!racer.isPlayer) updateRival(racer, dt);
      tickTimers(racer, dt);
    }
    for (const seg of segments) {
      for (const box of seg.itemBoxes) {
        if (box.taken && state.time >= box.respawnAt) box.taken = false;
      }
      for (const banana of seg.bananas) banana.age += dt;
    }
    placeRacersOnSegments();
    if (state.phase === 'finished') {
      state.finishCelebration += dt;
      if (presses.confirm && state.finishCelebration > 0.8) {
        resetRace();
        startCountdown();
      }
    }
  }
  setEngine(speedRatio, state.phase === 'racing');
}

function startCountdown() {
  resetRace();
  state.phase = 'countdown';
  state.racing = false;
  state.paused = false;
}

function draw() {
  renderRace(ctx, state);
  if (state.phase === 'title') {
    drawTitle(ctx, state);
  } else {
    drawHud(ctx, { ...state, positionRank: rankOf(state.player), muted: isMuted() });
    if (state.phase === 'countdown') drawCountdown(ctx, state);
    if (state.phase === 'finished' && state.finishCelebration > 0.55) drawResults(ctx, state);
  }
  if (state.paused) drawPaused(ctx);
}

// Deterministic scenes for the entry screenshots: real renders of the game
// in its title, grid, mid-race and finish states (?shot=title|grid|race|finish).
function setupShotScene(kind) {
  resetRace();
  state.racing = kind !== 'title';
  if (kind === 'title') {
    state.phase = 'title';
    state.position = increase(state.player.z, -PLAYER_Z - SEGMENT_LENGTH * 6, trackLength);
    state.playerX = 0;
  } else if (kind === 'grid') {
    state.phase = 'countdown';
    state.countdown = 1.6;
    state.countdownStage = 2;
    state.position = increase(state.player.z, -PLAYER_Z, trackLength);
    state.playerX = state.player.offset;
    state.racers.forEach((racer, i) => { racer.speed = 0; racer.progress = -i * 0.001; });
  } else if (kind === 'race' || kind === 'finish') {
    state.phase = kind === 'finish' ? 'finished' : 'racing';
    state.raceTime = kind === 'finish' ? 148.6 : 74.3;
    state.player.lap = kind === 'finish' ? TOTAL_LAPS + 1 : 2;
    state.player.item = 'turbo';
    state.player.boostTimer = 1.8;
    state.player.speed = MAX_SPEED * 1.12;
    state.player.bestLap = 47.2;
    if (kind === 'finish') {
      state.player.finished = true;
      state.player.finishTime = 148.6;
      state.finishCelebration = 2;
      state.message = '';
    } else {
      showMessage('🏁 FINAL LAP!', 3);
      state.player.lap = TOTAL_LAPS;
    }
    // Spread the pack around the player, just before an item-box row so
    // the floating ? boxes are in frame.
    const itemSeg = segments.find((seg, i) => i > segments.length * 0.3 && seg.itemBoxes.length > 0);
    const base = (itemSeg ? itemSeg.index * SEGMENT_LENGTH : trackLength * 0.42) - SEGMENT_LENGTH * 14;
    state.racers.forEach((racer, i) => {
      racer.z = increase(base, (i - 3) * SEGMENT_LENGTH * 2.6, trackLength);
      racer.offset = [-0.5, 0.34, -0.18, 0.58, -0.62, 0.1, -0.36, 0.42][i];
      racer.speed = MAX_SPEED * (0.82 + i * 0.02);
      racer.lap = state.player.lap;
      racer.progress = (Math.min(racer.lap, TOTAL_LAPS) - 1) + racer.z / trackLength + (i - 3) * 0.002;
      if (kind === 'finish' && !racer.isPlayer) {
        racer.finished = i < 4;
        racer.finishTime = racer.finished ? 150.4 + i * 1.9 : null;
      }
    });
    if (kind === 'finish') {
      state.player.finished = true;
      state.player.finishTime = 148.6;
      state.player.progress = TOTAL_LAPS + 0.01;
    }
    state.player.z = increase(base, SEGMENT_LENGTH * 1.4, trackLength);
    state.player.offset = 0.42;
    state.position = increase(state.player.z, -PLAYER_Z, trackLength);
    state.playerX = 0.3;
    placeRacersOnSegments();
  }
  draw();
}

resetRace();
initInput(canvas, initAudio);
if (shotMode) {
  setupShotScene(shotMode);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

window.__neonSunsetGP = { state, resetRace, startCountdown, useItem };
export { state, resetRace, startCountdown, useItem };
