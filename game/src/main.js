// Neon Sunset GP Championship — a complete kart racer in the browser.
// Four selectable tracks (Sunset Bay, Neon Night Market, Snowpeak Pass,
// Desert Dunes) with rain, snow and heat weather; seven items (Turbo,
// Shield, Banana, Star, homing Missile, Oil Slick, Magnet); boost pads,
// coin arcs, a signed shortcut shoulder and drift combos. Race 7 rivals
// over 3 laps and cross the chequered line first.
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
import { TRACKS } from './tracks.js';
import { ITEM_DEFS, randomItemForRank } from './items.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let { segments, trackLength } = buildTrack(TRACKS[0]);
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
  track: TRACKS[0],
  selectedTrack: 0,
  missiles: [],
  shortcutHint: false,
  selectCooldown: 0,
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
    magnetTimer: 0,
    coins: 0,
    driftCombo: 0,
    driftChainTimer: 0,
  };
}

function resetRace() {
  for (const seg of segments) { seg.cars = []; seg.bananas = []; seg.oils = []; for (const b of seg.itemBoxes) b.taken = false; for (const c of seg.coins) c.taken = false; }
  state.missiles = [];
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

function selectTrack(index) {
  state.selectedTrack = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
  state.track = TRACKS[state.selectedTrack];
  ({ segments, trackLength } = buildTrack(state.track));
  state.segments = segments;
  state.trackLength = trackLength;
  resetRace();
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

function randomItem(rank) { return randomItemForRank(rank); }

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
  } else if (item === 'oil') {
    const seg = findSegment(racer.z - SEGMENT_LENGTH * 2);
    seg.oils.push({ offset: racer.offset, owner: racer.index, age: 0 });
    if (racer.isPlayer) { sfx.banana(); showMessage('🛢 OIL SLICK!'); }
  } else if (item === 'missile') {
    const ahead = [...state.racers]
      .filter((r) => r !== racer && !r.finished)
      .sort((a, b) => Math.abs(a.progress - racer.progress) - Math.abs(b.progress - racer.progress))
      .find((r) => r.progress > racer.progress) || null;
    state.missiles.push({
      z: increase(racer.z, SEGMENT_LENGTH * 3, trackLength),
      offset: racer.offset, owner: racer.index,
      target: ahead ? ahead.index : null, life: 6,
    });
    if (racer.isPlayer) { sfx.turbo(); showMessage(ahead ? `🚀 MISSILE → ${ahead.name.toUpperCase()}!` : '🚀 MISSILE AWAY!'); }
  } else if (item === 'magnet') {
    racer.magnetTimer = 7;
    if (racer.isPlayer) { sfx.shield(); showMessage('🧲 MAGNET ON!'); }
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
      player.driftCombo = Math.min(5, (player.driftCombo || 0) + 1);
      player.driftChainTimer = 4;
      player.boostTimer = Math.max(player.boostTimer, 0.9 + player.driftCombo * 0.35);
      player.driftTime = 0;
      sfx.drift();
      showMessage(player.driftCombo > 1 ? `💨 DRIFT COMBO x${player.driftCombo}!` : '💨 DRIFT BOOST!', 1.2);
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
  checkOils(player, playerSegment);
  collectCoins(player, playerSegment);
  checkBoostPad(player, playerSegment);
  state.shortcutHint = Boolean(playerSegment.shortcut);
  if (playerSegment.shortcut && state.playerX > 1.02 && state.playerX < 1.62 && player.starTimer <= 0) {
    // Gold shortcut shoulder: no off-road scrub, slight speed bonus.
    player.speed = Math.min(MAX_SPEED * 1.18, player.speed + ACCEL * dt * 0.8);
  }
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
        showMessage(`${ITEM_DEFS[racer.item].icon} GOT ${ITEM_DEFS[racer.item].label}!`, 1.5);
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

function checkOils(racer, segment) {
  for (let i = segment.oils.length - 1; i >= 0; i--) {
    const oil = segment.oils[i];
    if (oil.owner === racer.index && oil.age < 1.2) continue;
    if (overlap(racer.offset, 0.55, oil.offset, 0.6, 1) && racer.spinTimer <= 0) {
      segment.oils.splice(i, 1);
      if (racer.isPlayer) showMessage('🛢 OIL SLICK!', 1.4);
      hitHazard(racer);
    }
  }
}

function collectCoins(racer, segment) {
  const reach = racer.magnetTimer > 0 ? 1.5 : 0.55;
  for (const coin of segment.coins) {
    if (coin.taken) continue;
    if (Math.abs(racer.offset - coin.offset) < reach) {
      coin.taken = true;
      coin.respawnAt = state.time + 9;
      racer.coins = (racer.coins || 0) + 1;
      if (racer.isPlayer && racer.coins % 10 === 0) {
        racer.boostTimer = Math.max(racer.boostTimer, 1.4);
        showMessage(`★ ${racer.coins} COINS — BOOST!`, 1.4);
        sfx.pickup();
      }
    }
  }
}

function checkBoostPad(racer, segment) {
  if (!segment.boostPad) return;
  if (Math.abs(racer.offset - segment.boostPad.offset) < 0.42 && racer.boostTimer < 0.6) {
    racer.boostTimer = Math.max(racer.boostTimer, 1.6);
    if (racer.isPlayer) { sfx.turbo(); showMessage('⚡ BOOST PAD!', 1.1); }
  }
}

function updateMissiles(dt) {
  for (let i = state.missiles.length - 1; i >= 0; i--) {
    const missile = state.missiles[i];
    missile.life -= dt;
    missile.z = increase(missile.z, dt * MAX_SPEED * 1.55, trackLength);
    const target = state.racers.find((r) => r.index === missile.target);
    if (target) missile.offset += Math.max(-dt * 2.2, Math.min(dt * 2.2, (target.offset - missile.offset) * dt * 5));
    let hit = false;
    for (const racer of state.racers) {
      if (racer.index === missile.owner || racer.finished) continue;
      const dz = Math.abs(((racer.z - missile.z + trackLength * 1.5) % trackLength) - trackLength / 2);
      if (dz < SEGMENT_LENGTH * 1.1 && Math.abs(racer.offset - missile.offset) < 0.55) {
        hitHazard(racer);
        if (missile.owner === state.player.index) showMessage(`🚀 HIT ${racer.name.toUpperCase()}!`, 1.6);
        hit = true;
        break;
      }
    }
    if (hit || missile.life <= 0) state.missiles.splice(i, 1);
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
  const magnetAhead = state.racers.some((r) => r !== racer && r.magnetTimer > 0 && r.progress < racer.progress && racer.progress - r.progress < 0.05);
  if (magnetAhead) target *= 0.82;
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
  checkOils(racer, findSegment(racer.z));
  collectCoins(racer, findSegment(racer.z));
  checkBoostPad(racer, findSegment(racer.z));
  if (racer.item && racer.useItemAt && state.time >= racer.useItemAt) useItem(racer);
}

function tickTimers(racer, dt) {
  racer.boostTimer = Math.max(0, racer.boostTimer - dt);
  racer.shieldTimer = Math.max(0, racer.shieldTimer - dt);
  racer.starTimer = Math.max(0, racer.starTimer - dt);
  racer.spinTimer = Math.max(0, racer.spinTimer - dt);
  racer.itemCooldown = Math.max(0, racer.itemCooldown - dt);
  racer.magnetTimer = Math.max(0, (racer.magnetTimer || 0) - dt);
  if (racer.driftChainTimer > 0) {
    racer.driftChainTimer -= dt;
    if (racer.driftChainTimer <= 0) racer.driftCombo = 0;
  }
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
    // Slow attract-mode roll past the grid; arrows/click choose the track.
    state.position = increase(state.position, dt * MAX_SPEED * 0.16, trackLength);
    state.selectCooldown = Math.max(0, state.selectCooldown - dt);
    if (state.selectCooldown <= 0 && (input.left || input.right)) {
      selectTrack(state.selectedTrack + (input.right ? 1 : -1));
      state.selectCooldown = 0.32;
      sfx.pickup();
    }
    if (presses.confirm) {
      // A click on a track card selects it; Enter starts the race.
      if (input.mouseDown && input.mouseY > 0.4 && input.mouseY < 0.68) {
        const idx = Math.min(3, Math.max(0, Math.floor(input.mouseX * 4)));
        if (idx !== state.selectedTrack) { selectTrack(idx); return; }
      }
      startCountdown();
    }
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
      for (const oil of seg.oils) oil.age += dt;
      for (const coin of seg.coins) {
        if (coin.taken && state.time >= coin.respawnAt) coin.taken = false;
      }
    }
    updateMissiles(dt);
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
  // Each screenshot shows a different championship track in action.
  const shotTrack = { race: 1, grid: 2, title: 0, finish: 3 }[kind] ?? 0;
  selectTrack(shotTrack);
  state.time = 42.7;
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
    state.player.item = kind === 'race' ? 'missile' : 'turbo';
    state.player.coins = 23;
    state.player.driftCombo = kind === 'race' ? 3 : 0;
    state.player.driftChainTimer = 3;
    state.player.magnetTimer = kind === 'race' ? 4.2 : 0;
    state.player.shieldTimer = kind === 'race' ? 5.5 : 0;
    state.player.boostTimer = 1.8;
    state.player.speed = MAX_SPEED * 1.12;
    state.player.bestLap = 47.2;
    if (kind === 'finish') {
      state.player.finished = true;
      state.player.finishTime = 148.6;
      state.finishCelebration = 2;
      state.message = '';
    } else {
      showMessage('🚀 MISSILE → VEGA!', 3);
      state.player.lap = TOTAL_LAPS;
    }
    // Spread the pack around the player, just before an item-box row so
    // the floating ? boxes are in frame.
    const itemSeg = segments.find((seg, i) => i > segments.length * 0.3 && seg.itemBoxes.length > 0);
    const base = (itemSeg ? itemSeg.index * SEGMENT_LENGTH : trackLength * 0.42) - SEGMENT_LENGTH * 14;
    state.racers.forEach((racer, i) => {
      racer.z = increase(base, (i - 2) * SEGMENT_LENGTH * 3.4, trackLength);
      racer.offset = [-0.5, 0.34, -0.18, 0.58, -0.62, 0.1, -0.36, 0.42][i];
      racer.speed = MAX_SPEED * (0.82 + i * 0.02);
      racer.lap = state.player.lap;
      racer.progress = (Math.min(racer.lap, TOTAL_LAPS) - 1) + racer.z / trackLength + (i - 2) * 0.002;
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
    if (kind === 'race') {
      // Busy cover frame: missile in flight, oil + banana traps, coins,
      // boost pad and the shortcut sign all on the road ahead.
      state.missiles = [{
        z: increase(state.player.z, SEGMENT_LENGTH * 7, trackLength),
        offset: -0.18, owner: 0, target: 1, life: 5,
      }];
      findSegment(increase(state.player.z, SEGMENT_LENGTH * 5, trackLength))
        .oils.push({ offset: 0.55, owner: 2, age: 3 });
      findSegment(increase(state.player.z, SEGMENT_LENGTH * 9, trackLength))
        .bananas.push({ offset: -0.5, owner: 3, age: 3 });
      const padSeg = findSegment(increase(state.player.z, SEGMENT_LENGTH * 11, trackLength));
      padSeg.boostPad = { offset: 0.1 };
      for (let k = 0; k < 5; k++) {
        findSegment(increase(state.player.z, SEGMENT_LENGTH * (4 + k * 2), trackLength))
          .coins.push({ offset: -0.55 + k * 0.22, taken: false, respawnAt: 0 });
      }
      findSegment(increase(state.player.z, SEGMENT_LENGTH * 13, trackLength))
        .sprites.push({ kind: 'shortcutSign', offset: 1.45, seed: 7 });
      state.racers[1].shieldTimer = 6;
      state.racers[2].boostTimer = 2;
      state.racers[3].starTimer = 4;
    }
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

window.__neonSunsetGP = { state, resetRace, startCountdown, useItem, selectTrack };
export { state, resetRace, startCountdown, useItem, selectTrack };
