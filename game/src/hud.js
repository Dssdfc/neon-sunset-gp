// Heads-up display, title screen, countdown lights and the results table.
import { VIEW, TOTAL_LAPS, ITEM_TYPES } from './config.js';
import { TRACKS } from './tracks.js';
import { ITEM_DEFS } from './items.js';

const W = VIEW.width;
const H = VIEW.height;

function panel(ctx, x, y, w, h, r = 16) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export function drawHud(ctx, state) {
  const { player, positionRank, raceTime, message, messageTimer, muted } = state;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Lap + position panel, top left
  ctx.fillStyle = 'rgba(18,6,42,0.62)';
  panel(ctx, 24, 22, 276, 132); ctx.fill();
  ctx.strokeStyle = 'rgba(255,113,206,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 30px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 44, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Segoe UI", sans-serif';
  ctx.fillText(ORDINALS[positionRank - 1] || `${positionRank}th`, 44, 112);
  ctx.font = '700 17px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`of ${state.racers.length} karts`, 150, 112);
  ctx.font = '800 16px "Segoe UI", sans-serif';
  ctx.fillStyle = '#7bf1ff';
  ctx.fillText(`${state.track?.icon || ''} ${state.track?.name || 'Sunset Bay'}`, 44, 140);
  ctx.fillStyle = '#ffd60a';
  ctx.fillText(`★ ${player.coins || 0}`, 238, 140);

  // Race clock, top centre
  ctx.fillStyle = 'rgba(18,6,42,0.55)';
  panel(ctx, W / 2 - 108, 22, 216, 56); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '800 30px "Segoe UI", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formatTime(raceTime), W / 2, 60);

  // Item slot, top right
  ctx.fillStyle = 'rgba(18,6,42,0.62)';
  panel(ctx, W - 176, 22, 152, 104); ctx.fill();
  ctx.strokeStyle = 'rgba(0,245,212,0.6)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.fillText('ITEM · SPACE', W - 100, 48);
  if (player.item) {
    const item = ITEM_TYPES[player.item];
    ctx.font = '44px "Segoe UI", sans-serif';
    ctx.fillText(item.icon, W - 100, 96);
    ctx.fillStyle = item.color;
    ctx.font = '900 17px "Segoe UI", sans-serif';
    ctx.fillText(item.label, W - 100, 120);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '900 34px "Segoe UI", sans-serif';
    ctx.fillText('?', W - 100, 98);
  }
  // Active effect timers under the item slot
  const effects = [];
  if (player.starTimer > 0) effects.push(['⭐ STAR', player.starTimer, '#ffd60a']);
  if (player.shieldTimer > 0) effects.push(['🛡 SHIELD', player.shieldTimer, '#00bbf9']);
  if (player.boostTimer > 0) effects.push(['🔥 TURBO', player.boostTimer, '#ff8500']);
  if (player.magnetTimer > 0) effects.push(['🧲 MAGNET', player.magnetTimer, '#e63946']);
  if ((state.missiles || []).some((m) => m.owner === player.index)) effects.push(['🚀 MISSILE AWAY', 1, '#ef476f']);
  effects.forEach(([label, t, color], i) => {
    ctx.fillStyle = 'rgba(18,6,42,0.6)';
    panel(ctx, W - 176, 136 + i * 40, 152, 34, 10); ctx.fill();
    ctx.fillStyle = color;
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.fillText(`${label} ${t.toFixed(1)}`, W - 100, 159 + i * 40);
  });

  // Speedometer, bottom right
  const kmh = Math.round((player.speed / state.maxSpeed) * 148);
  ctx.fillStyle = 'rgba(18,6,42,0.62)';
  panel(ctx, W - 232, H - 128, 208, 104); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '900 52px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh), W - 104, H - 62);
  ctx.font = '800 18px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('km/h', W - 44, H - 62);
  // Speed bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  panel(ctx, W - 212, H - 48, 168, 12, 6); ctx.fill();
  const ratio = Math.min(1, player.speed / state.maxSpeed);
  const barGrad = ctx.createLinearGradient(W - 212, 0, W - 44, 0);
  barGrad.addColorStop(0, '#06d6a0'); barGrad.addColorStop(0.7, '#ffd166'); barGrad.addColorStop(1, '#ff2e88');
  ctx.fillStyle = barGrad;
  if (ratio > 0.01) { panel(ctx, W - 212, H - 48, 168 * ratio, 12, 6); ctx.fill(); }

  drawMinimap(ctx, state);
  drawStandings(ctx, state);

  if (player.driftCombo > 1) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 34px "Segoe UI", sans-serif';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(24,4,52,0.85)';
    const label = `💨 DRIFT COMBO x${player.driftCombo}`;
    ctx.strokeText(label, W / 2, H - 168);
    ctx.fillStyle = '#7bf1ff'; ctx.fillText(label, W / 2, H - 168);
    ctx.restore();
  }
  if (state.shortcutHint) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 26px "Segoe UI", sans-serif';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(24,4,52,0.85)';
    ctx.strokeText('➡ SHORTCUT SHOULDER — HOLD THE GOLD LINE!', W / 2, H - 128);
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('➡ SHORTCUT SHOULDER — HOLD THE GOLD LINE!', W / 2, H - 128);
    ctx.restore();
  }
  if (message && messageTimer > 0) {
    const alpha = Math.min(1, messageTimer);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 54px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(24,4,52,0.85)';
    ctx.strokeText(message, W / 2, H * 0.3);
    ctx.fillStyle = '#ffe66d';
    ctx.fillText(message, W / 2, H * 0.3);
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(muted ? 'M: sound off' : 'M: sound on · P: pause', 26, H - 18);
  ctx.restore();
}

function drawStandings(ctx, state) {
  const sorted = [...state.racers].sort((a, b) => b.progress - a.progress);
  ctx.save();
  ctx.fillStyle = 'rgba(18,6,42,0.5)';
  panel(ctx, 24, 166, 196, 26 + sorted.length * 25); ctx.fill();
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  sorted.forEach((racer, i) => {
    const y = 194 + i * 25;
    ctx.fillStyle = racer.isPlayer ? '#ffe66d' : 'rgba(255,255,255,0.88)';
    ctx.fillText(`${i + 1}. ${racer.name}`, 42, y);
    if (racer.finished) {
      ctx.fillStyle = '#06d6a0';
      ctx.textAlign = 'right';
      ctx.fillText('🏁', 206, y);
      ctx.textAlign = 'left';
    }
  });
  ctx.restore();
}

function drawMinimap(ctx, state) {
  // Stylised circuit outline with a dot per kart.
  const cx = 128, cy = H - 118, rx = 92, ry = 62;
  ctx.save();
  ctx.fillStyle = 'rgba(18,6,42,0.5)';
  panel(ctx, 24, H - 196, 208, 156); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const wobble = 1 + 0.16 * Math.sin(t * 3 + 1.2);
    const x = cx + Math.cos(t) * rx * wobble;
    const y = cy + Math.sin(t) * ry * (1 + 0.12 * Math.cos(t * 2));
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#2ec4b6';
  ctx.lineWidth = 4;
  ctx.stroke();
  for (const racer of state.racers) {
    const t = (racer.progress % 1) * Math.PI * 2 - Math.PI / 2;
    const wobble = 1 + 0.16 * Math.sin(t * 3 + 1.2);
    const x = cx + Math.cos(t) * rx * wobble;
    const y = cy + Math.sin(t) * ry * (1 + 0.12 * Math.cos(t * 2));
    ctx.fillStyle = racer.isPlayer ? '#ffe66d' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, racer.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#160a2e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(22,6,48,0.25)');
  shade.addColorStop(0.55, 'rgba(22,6,48,0)');
  shade.addColorStop(1, 'rgba(22,6,48,0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.font = '900 104px "Segoe UI", sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(24,4,52,0.9)';
  ctx.strokeText('NEON SUNSET', W / 2, 148);
  const titleGrad = ctx.createLinearGradient(0, 60, 0, 160);
  titleGrad.addColorStop(0, '#ffe66d');
  titleGrad.addColorStop(0.55, '#ff8500');
  titleGrad.addColorStop(1, '#ff2e88');
  ctx.fillStyle = titleGrad;
  ctx.fillText('NEON SUNSET', W / 2, 148);
  ctx.font = '900 64px "Segoe UI", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeText('G R A N D   P R I X', W / 2, 222);
  ctx.fillStyle = '#7bf1ff';
  ctx.fillText('G R A N D   P R I X', W / 2, 222);

  ctx.font = '700 24px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHAMPIONSHIP · 4 TRACKS · 7 ITEMS · BOOST PADS · SHORTCUTS · WEATHER', W / 2, 268);

  drawTrackSelectCards(ctx, state);
  drawItemDex(ctx, state);

  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.font = '900 34px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffe66d';
  ctx.fillText('◀ ▶ CHOOSE TRACK · ENTER TO RACE', W / 2, H - 34);
  ctx.restore();
  ctx.restore();
}

export function drawTrackSelectCards(ctx, state) {
  const selected = state.selectedTrack || 0;
  const cardW = 272, cardH = 196, gap = 18;
  const startX = W / 2 - (cardW * 4 + gap * 3) / 2;
  const y = 292;
  TRACKS.forEach((track, i) => {
    const x = startX + i * (cardW + gap);
    const isSel = i === selected;
    ctx.save();
    if (isSel) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 26; }
    const grad = ctx.createLinearGradient(x, y, x, y + cardH);
    grad.addColorStop(0, track.sky[1]); grad.addColorStop(0.62, track.card[0]); grad.addColorStop(1, track.card[1]);
    ctx.fillStyle = grad;
    panel(ctx, x, y, cardW, cardH, 18); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isSel ? '#ffe66d' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = isSel ? 5 : 2;
    panel(ctx, x, y, cardW, cardH, 18); ctx.stroke();
    // Mini circuit loop on the card
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k <= 44; k++) {
      const t = (k / 44) * Math.PI * 2;
      const wob = 1 + 0.18 * Math.sin(t * (2 + i) + i);
      const px = x + cardW / 2 + Math.cos(t) * 78 * wob;
      const py = y + 78 + Math.sin(t) * 42 * (1 + 0.14 * Math.cos(t * 2 + i));
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath(); ctx.arc(x + cardW / 2, y + 36, 6, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '34px "Segoe UI", sans-serif';
    ctx.fillText(track.icon, x + 34, y + 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 25px "Segoe UI", sans-serif';
    ctx.fillText(track.name.toUpperCase(), x + cardW / 2, y + 148);
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(track.tagline, x + cardW / 2, y + 172);
    ctx.fillStyle = '#ffe66d';
    ctx.font = '900 17px "Segoe UI", sans-serif';
    ctx.fillText(isSel ? `▶ SELECTED ${track.difficulty}` : track.difficulty, x + cardW / 2, y + 194 - 6);
    ctx.restore();
  });
}

export function drawItemDex(ctx, state) {
  const items = Object.values(ITEM_DEFS);
  const boxW = 158, gap = 10;
  const startX = W / 2 - (boxW * items.length + gap * (items.length - 1)) / 2;
  const y = 512;
  ctx.save();
  ctx.textAlign = 'center';
  items.forEach((item, i) => {
    const x = startX + i * (boxW + gap);
    ctx.fillStyle = 'rgba(18,6,42,0.72)';
    panel(ctx, x, y, boxW, 92, 14); ctx.fill();
    ctx.strokeStyle = item.color; ctx.lineWidth = 2;
    panel(ctx, x, y, boxW, 92, 14); ctx.stroke();
    ctx.font = '36px "Segoe UI", sans-serif';
    ctx.fillText(item.icon, x + boxW / 2, y + 42);
    ctx.fillStyle = item.color;
    ctx.font = '900 16px "Segoe UI", sans-serif';
    ctx.fillText(item.label, x + boxW / 2, y + 66);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 12.5px "Segoe UI", sans-serif';
    ctx.fillText(item.blurb, x + boxW / 2, y + 84);
  });
  ctx.font = '700 19px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText('↑ accelerate · ←→ steer · SPACE item · Z drift-combo · gold shoulder = shortcut · green pads = boost', W / 2, y + 126);
  ctx.restore();
  void state;
}

export function drawCountdown(ctx, state) {
  const t = state.countdown;
  const stage = t > 2.2 ? 3 : t > 1.2 ? 2 : t > 0.2 ? 1 : 0;
  ctx.save();
  // Light gantry
  const gx = W / 2, gy = 128;
  ctx.fillStyle = 'rgba(14,6,34,0.82)';
  panel(ctx, gx - 168, gy - 54, 336, 108, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const lit = stage > 0 && i < 4 - stage;
    const go = stage === 0;
    ctx.fillStyle = go ? '#06d6a0' : lit ? '#ff1744' : '#3a3a52';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = lit || go ? 26 : 0;
    ctx.beginPath();
    ctx.arc(gx - 92 + i * 92, gy, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.font = '900 92px "Segoe UI", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(24,4,52,0.9)';
  const label = stage === 0 ? 'GO!' : String(stage);
  ctx.strokeText(label, W / 2, H * 0.44);
  ctx.fillStyle = stage === 0 ? '#06d6a0' : '#ffe66d';
  ctx.fillText(label, W / 2, H * 0.44);
  ctx.font = '700 22px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Hold ↑ to launch — watch the lights!', W / 2, H * 0.44 + 44);
  ctx.restore();
}

export function drawResults(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,4,40,0.66)';
  ctx.fillRect(0, 0, W, H);
  const sorted = [...state.racers].sort((a, b) => {
    if (a.finishTime && b.finishTime) return a.finishTime - b.finishTime;
    if (a.finishTime) return -1;
    if (b.finishTime) return 1;
    return b.progress - a.progress;
  });
  const playerRank = sorted.findIndex((r) => r.isPlayer) + 1;
  ctx.textAlign = 'center';
  ctx.font = '900 76px "Segoe UI", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(24,4,52,0.95)';
  const headline = playerRank === 1 ? '🏆 YOU WIN!' : `FINISHED ${ORDINALS[playerRank - 1]}`;
  ctx.strokeText(headline, W / 2, 128);
  const grad = ctx.createLinearGradient(0, 60, 0, 140);
  grad.addColorStop(0, '#ffe66d'); grad.addColorStop(1, '#ff2e88');
  ctx.fillStyle = grad;
  ctx.fillText(headline, W / 2, 128);
  ctx.font = '700 24px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${state.track?.icon || ''} ${state.track?.name || ''} · your time ${formatTime(state.player.finishTime)} · best lap ${formatTime(state.player.bestLap)} · ★ ${state.player.coins || 0} coins`, W / 2, 172);

  const tableX = W / 2 - 330, tableY = 204, rowH = 46;
  ctx.fillStyle = 'rgba(18,6,42,0.85)';
  panel(ctx, tableX, tableY, 660, rowH * sorted.length + 24, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,113,206,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  sorted.forEach((racer, i) => {
    const y = tableY + 44 + i * rowH;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,230,109,0.16)';
      panel(ctx, tableX + 12, y - 32, 636, 42, 10); ctx.fill();
    }
    ctx.font = '900 26px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = i === 0 ? '#ffd60a' : '#ffffff';
    ctx.fillText(`${i + 1}.`, tableX + 36, y);
    ctx.fillStyle = racer.isPlayer ? '#ffe66d' : '#ffffff';
    ctx.fillText(racer.name, tableX + 104, y);
    ctx.textAlign = 'right';
    ctx.font = '700 24px "Segoe UI", monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(racer.finishTime ? formatTime(racer.finishTime) : 'DNF', tableX + 612, y);
  });

  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.textAlign = 'center';
  ctx.font = '900 32px "Segoe UI", sans-serif';
  ctx.fillStyle = '#7bf1ff';
  ctx.fillText('PRESS ENTER TO RACE AGAIN', W / 2, H - 52);
  ctx.restore();
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,4,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 72px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('PAUSED', W / 2, H / 2);
  ctx.font = '700 24px "Segoe UI", sans-serif';
  ctx.fillText('Press P to keep racing', W / 2, H / 2 + 48);
  ctx.restore();
}
