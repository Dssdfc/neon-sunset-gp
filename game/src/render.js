// Rendering: sunset sky, parallax mountains and city, the segmented road,
// roadside scenery, item boxes, bananas and every kart on the grid.
import {
  VIEW, SEGMENT_LENGTH, ROAD_WIDTH, DRAW_DISTANCE, CAMERA_HEIGHT, CAMERA_DEPTH, PLAYER_Z,
} from './config.js';
import { findSegment, percentRemaining, increase, getTrackLength } from './track.js';
import { drawKart, drawItemBox, drawBanana, drawOilSlick, drawCoin, drawMissile } from './kart.js';
import { TRACKS } from './tracks.js';
import { drawWeather } from './weather.js';
import { RACER_COLORS } from './config.js';

const W = VIEW.width;
const H = VIEW.height;

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ, playerX) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_WIDTH * W) / 2);
  void playerX;
}

export function drawSky(ctx, skyOffset, hillOffset, time, theme = TRACKS[0]) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.38, theme.sky[1]);
  grad.addColorStop(0.62, theme.sky[2]);
  grad.addColorStop(0.85, theme.sky[3]);
  grad.addColorStop(1, theme.sky[4]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Stars fading near the top
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 173.3) % W);
    const sy = ((i * 97.7) % (H * 0.3));
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
    ctx.globalAlpha = tw * (1 - sy / (H * 0.32));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Big striped synthwave sun
  const sunX = W * 0.5 - skyOffset * 40;
  const sunY = H * 0.42;
  const sunR = 128;
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sunGrad.addColorStop(0, theme.sun[0]);
  sunGrad.addColorStop(0.55, theme.sun[1]);
  sunGrad.addColorStop(1, theme.sun[2]);
  ctx.save();
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
  ctx.fillStyle = 'rgba(43,16,85,0.85)';
  for (let i = 0; i < 5; i++) {
    const yy = sunY + 18 + i * 22;
    ctx.fillRect(sunX - sunR, yy, sunR * 2, 3 + i * 2.4);
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.35;
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.4);
  glow.addColorStop(0, 'rgba(255,167,81,0.8)');
  glow.addColorStop(1, 'rgba(255,46,136,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - sunR * 2.4, sunY - sunR * 2.4, sunR * 4.8, sunR * 4.8);
  ctx.restore();

  // Clouds
  ctx.fillStyle = 'rgba(255,214,232,0.5)';
  for (let i = 0; i < 7; i++) {
    const cx = (((i * 331 - skyOffset * 900) % (W + 420)) + W + 420) % (W + 420) - 210;
    const cy = 56 + (i % 3) * 52;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52 * s, cy + 6 * s, 58 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 56 * s, cy + 8 * s, 52 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mountains
  drawRidge(ctx, hillOffset * 0.35, H * 0.52, 130, theme.ridge[0], 7);
  drawRidge(ctx, hillOffset * 0.7, H * 0.565, 92, theme.ridge[1], 11);
  if (theme.id === 'snowpeak') drawSnowCaps(ctx, hillOffset);
  if (theme.city) drawCity(ctx, hillOffset);
  const sea = ctx.createLinearGradient(0, H * 0.575, 0, H * 0.64);
  sea.addColorStop(0, theme.sea ? '#ff9a76' : theme.sky[3]);
  sea.addColorStop(1, theme.sea ? '#5b2a86' : theme.ridge[1]);
  ctx.fillStyle = sea;
  ctx.fillRect(0, H * 0.575, W, H * 0.07);
  ctx.fillStyle = 'rgba(255,240,200,0.55)';
  for (let i = 0; i < 46; i++) {
    const x = ((i * 149.7 + Math.sin(time * 2 + i) * 8) % W + W) % W;
    ctx.fillRect(x, H * 0.585 + (i % 5) * 9, 22 + (i % 4) * 12, 2);
  }
}

function drawSnowCaps(ctx, offset) {
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  const baseY = H * 0.52, amp = 130, peaks = 7, span = W / peaks;
  const shift = ((offset * 0.35 * W) % (span * 2) + span * 2) % (span * 2);
  for (let i = -2; i <= peaks + 2; i++) {
    const x = i * span - shift + span / 2;
    const peakY = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.39)));
    ctx.beginPath();
    ctx.moveTo(x - 34, peakY + 34); ctx.lineTo(x, peakY); ctx.lineTo(x + 34, peakY + 34);
    ctx.lineTo(x + 12, peakY + 24); ctx.lineTo(x, peakY + 34); ctx.lineTo(x - 14, peakY + 23);
    ctx.closePath(); ctx.fill();
  }
}

function drawRidge(ctx, offset, baseY, amp, color, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  const span = W / peaks;
  const shift = ((offset * W) % (span * 2) + span * 2) % (span * 2);
  for (let i = -2; i <= peaks + 2; i++) {
    const x = i * span - shift;
    const peakY = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.39)));
    ctx.lineTo(x + span / 2, peakY);
    ctx.lineTo(x + span, baseY - amp * 0.18 * Math.abs(Math.cos(i * 1.71)));
  }
  ctx.lineTo(W, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawCity(ctx, offset) {
  const baseY = H * 0.585;
  const shift = ((offset * W * 1.4) % 720 + 720) % 720;
  for (let rep = -1; rep < 3; rep++) {
    for (let i = 0; i < 12; i++) {
      const bw = 38 + ((i * 37) % 44);
      const bh = 42 + ((i * 53) % 96);
      const x = rep * 720 + i * 60 - shift;
      ctx.fillStyle = i % 3 ? '#2a1650' : '#331b5e';
      ctx.fillRect(x, baseY - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,209,102,0.9)';
      for (let wy = 0; wy < Math.floor(bh / 16); wy++) {
        for (let wx = 0; wx < Math.floor(bw / 13); wx++) {
          if ((i * 7 + wy * 3 + wx * 5) % 3 !== 0) {
            ctx.fillRect(x + 5 + wx * 13, baseY - bh + 7 + wy * 16, 5, 7);
          }
        }
      }
      if (i % 4 === 0) {
        ctx.fillStyle = '#ff2e88';
        ctx.beginPath(); ctx.arc(x + bw / 2, baseY - bh - 5, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawSegment(ctx, x1, y1, w1, x2, y2, w2, color, isStart, theme = TRACKS[0], segment = null) {
  const c = isStart
    ? { road: '#3d3d52', grass: theme.road[0].grass, rumble: '#111118', lane: '#ffffff', shoulder: theme.road[0].shoulder }
    : theme.road[color];
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, y2, W, y1 - y2);
  // Sand shoulder between grass and rumble strip
  polygon(ctx, x1 - w1 * 1.28, y1, x1 + w1 * 1.28, y1, x2 + w2 * 1.28, y2, x2 - w2 * 1.28, y2, c.shoulder || '#f4d58d');
  if (segment?.shortcut) {
    // Signed shortcut shoulder: chequered gold apron on the right.
    polygon(ctx, x1 + w1 * 1.02, y1, x1 + w1 * 1.62, y1, x2 + w2 * 1.62, y2, x2 + w2 * 1.02, y2, color ? '#ffd60a' : '#f59f00');
  }
  const r1 = w1 / 7, r2 = w2 / 7;
  polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, c.rumble);
  polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, c.rumble);
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, c.road);
  if (segment?.boostPad) {
    const o = segment.boostPad.offset, bw = 0.34;
    polygon(ctx, x1 + w1 * (o - bw), y1, x1 + w1 * (o + bw), y1, x2 + w2 * (o + bw), y2, x2 + w2 * (o - bw), y2, '#06d6a0');
    polygon(ctx, x1 + w1 * (o - bw * 0.55), y1, x1 + w1 * o, y1 - (y1 - y2) * 0.9, x1 + w1 * (o + bw * 0.55), y1, x1 + w1 * o, y1 - (y1 - y2) * 0.35, '#eafff5');
  }
  if (isStart) {
    // Chequered start/finish line
    const rows = 2, cols = 10;
    for (let r = 0; r < rows; r++) {
      const ya = y1 + (y2 - y1) * (r / rows);
      const yb = y1 + (y2 - y1) * ((r + 1) / rows);
      const wa = w1 + (w2 - w1) * (r / rows);
      const wb = w1 + (w2 - w1) * ((r + 1) / rows);
      const xa = x1 + (x2 - x1) * (r / rows);
      const xb = x1 + (x2 - x1) * ((r + 1) / rows);
      for (let col = 0; col < cols; col++) {
        if ((r + col) % 2) continue;
        const t0 = -1 + (2 * col) / cols, t1 = -1 + (2 * (col + 1)) / cols;
        polygon(ctx, xa + wa * t0, ya, xa + wa * t1, ya, xb + wb * t1, yb, xb + wb * t0, yb, '#ffffff');
      }
    }
    return;
  }
  if (color === 0) {
    const l1 = w1 / 42, l2 = w2 / 42;
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(ctx,
        x1 + w1 * laneX - l1, y1, x1 + w1 * laneX + l1, y1,
        x2 + w2 * laneX + l2, y2, x2 + w2 * laneX - l2, y2, c.lane);
    }
  }
}

function drawScenery(ctx, kind, x, y, scale, seed, time) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'palm') {
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = Math.max(2, 13 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14 * s, -120 * s, 34 * s, -215 * s);
    ctx.stroke();
    ctx.strokeStyle = '#0e9f6e';
    ctx.lineWidth = Math.max(2, 9 * s);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + seed;
      ctx.beginPath();
      ctx.moveTo(34 * s, -215 * s);
      ctx.quadraticCurveTo(
        34 * s + Math.cos(a) * 62 * s, -215 * s + Math.sin(a) * 26 * s - 26 * s,
        34 * s + Math.cos(a) * 104 * s, -215 * s + Math.sin(a) * 44 * s + 30 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(28 * s, -205 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(44 * s, -202 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'lamp') {
    ctx.fillStyle = '#2b2b3d';
    ctx.fillRect(-3 * s, -190 * s, 6 * s, 190 * s);
    const glow = ctx.createRadialGradient(0, -196 * s, 2, 0, -196 * s, 46 * s);
    glow.addColorStop(0, 'rgba(255,240,180,0.95)');
    glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -196 * s, 46 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(0, -196 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'neonSign') {
    ctx.fillStyle = '#241243';
    ctx.fillRect(-4 * s, -150 * s, 8 * s, 150 * s);
    const words = ['GP', '★', 'TURBO', 'BAY', 'NEON', 'GO!'];
    const word = words[seed % words.length];
    const hue = ['#ff2e88', '#00f5d4', '#fee440', '#00bbf9'][seed % 4];
    ctx.save();
    ctx.shadowColor = hue;
    ctx.shadowBlur = 22 * s;
    ctx.strokeStyle = hue;
    ctx.lineWidth = Math.max(1.5, 4 * s);
    const bw = 118 * s, bh = 58 * s;
    ctx.strokeRect(-bw / 2, -228 * s, bw, bh);
    ctx.fillStyle = hue;
    ctx.font = `900 ${34 * s}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(word, 0, -188 * s);
    ctx.restore();
  } else if (kind === 'billboard') {
    ctx.fillStyle = '#3a3a52';
    ctx.fillRect(-6 * s, -120 * s, 12 * s, 120 * s);
    const grad = ctx.createLinearGradient(-110 * s, -250 * s, 110 * s, -130 * s);
    grad.addColorStop(0, '#ff2e88');
    grad.addColorStop(1, '#4361ee');
    ctx.fillStyle = grad;
    ctx.fillRect(-115 * s, -252 * s, 230 * s, 126 * s);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = Math.max(1.5, 5 * s);
    ctx.strokeRect(-115 * s, -252 * s, 230 * s, 126 * s);
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${40 * s}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SUNSET GP', 0, -196 * s);
    ctx.font = `800 ${24 * s}px "Segoe UI", sans-serif`;
    ctx.fillText('3 LAPS · 8 KARTS', 0, -158 * s);
  } else if (kind === 'grandstand') {
    ctx.fillStyle = '#5a189a';
    ctx.fillRect(-150 * s, -120 * s, 300 * s, 120 * s);
    ctx.fillStyle = '#3c096c';
    ctx.beginPath();
    ctx.moveTo(-168 * s, -120 * s); ctx.lineTo(0, -196 * s); ctx.lineTo(168 * s, -120 * s);
    ctx.closePath(); ctx.fill();
    for (let row = 0; row < 5; row++) {
      for (let seat = 0; seat < 22; seat++) {
        ctx.fillStyle = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffffff'][(row * 7 + seat * 3 + seed) % 5];
        const bob = Math.sin(time * 4 + seat + row) * 2.2 * s;
        ctx.beginPath();
        ctx.arc(-132 * s + seat * 12.5 * s, -104 * s + row * 20 * s + bob, 5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${26 * s}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SUNSET BAY', 0, -132 * s);
  } else if (kind === 'umbrella') {
    ctx.strokeStyle = '#6b4f2a';
    ctx.lineWidth = Math.max(2, 6 * s);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8 * s, -118 * s); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff2e88';
      ctx.beginPath();
      ctx.moveTo(8 * s, -150 * s);
      ctx.arc(8 * s, -118 * s, 86 * s, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'tower') {
    ctx.fillStyle = '#2a1650';
    ctx.fillRect(-34 * s, -330 * s, 68 * s, 330 * s);
    ctx.fillStyle = 'rgba(255,209,102,0.92)';
    for (let r = 0; r < 12; r++) for (let c = 0; c < 3; c++) {
      if ((r * 3 + c + seed) % 3) ctx.fillRect(-24 * s + c * 19 * s, -316 * s + r * 25 * s, 11 * s, 14 * s);
    }
    ctx.fillStyle = '#ff2e88';
    ctx.beginPath(); ctx.arc(0, -342 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'pine') {
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-6 * s, -70 * s, 12 * s, 70 * s);
    for (let tier = 0; tier < 4; tier++) {
      const tw = (118 - tier * 24) * s, ty = (-58 - tier * 52) * s;
      ctx.fillStyle = tier % 2 ? '#146c43' : '#0b5d3b';
      ctx.beginPath(); ctx.moveTo(-tw / 2, ty); ctx.lineTo(0, ty - 78 * s); ctx.lineTo(tw / 2, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.moveTo(-tw * 0.22, ty - 46 * s); ctx.lineTo(0, ty - 78 * s); ctx.lineTo(tw * 0.22, ty - 46 * s); ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'snowman') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -34 * s, 36 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -92 * s, 25 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.fillRect(-24 * s, -76 * s, 48 * s, 10 * s);
    ctx.fillStyle = '#14141c';
    ctx.beginPath(); ctx.arc(-8 * s, -98 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8 * s, -98 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb8500';
    ctx.beginPath(); ctx.moveTo(0, -92 * s); ctx.lineTo(26 * s, -88 * s); ctx.lineTo(0, -84 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = Math.max(2, 5 * s); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30 * s, -52 * s); ctx.lineTo(-66 * s, -84 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30 * s, -52 * s); ctx.lineTo(66 * s, -84 * s); ctx.stroke();
  } else if (kind === 'cactus') {
    ctx.strokeStyle = '#1b8a4b'; ctx.lineCap = 'round';
    ctx.lineWidth = 34 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -190 * s); ctx.stroke();
    ctx.lineWidth = 24 * s;
    ctx.beginPath(); ctx.moveTo(0, -118 * s); ctx.lineTo(-52 * s, -118 * s); ctx.lineTo(-52 * s, -168 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -88 * s); ctx.lineTo(54 * s, -88 * s); ctx.lineTo(54 * s, -146 * s); ctx.stroke();
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.arc(0, -206 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath(); ctx.arc(0, -206 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'lantern') {
    ctx.strokeStyle = '#1d1d2b'; ctx.lineWidth = Math.max(2, 6 * s);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -240 * s); ctx.lineTo(58 * s, -240 * s); ctx.stroke();
    const hue = ['#ff2e88', '#ffb703', '#00f5d4', '#ef476f'][seed % 4];
    const glow = ctx.createRadialGradient(58 * s, -196 * s, 4, 58 * s, -196 * s, 74 * s);
    glow.addColorStop(0, hue); glow.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.globalAlpha = 0.5; ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(58 * s, -196 * s, 74 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = hue;
    ctx.beginPath(); ctx.ellipse(58 * s, -196 * s, 34 * s, 42 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,10,40,0.55)'; ctx.lineWidth = Math.max(1.5, 3 * s);
    for (const dx of [-20, 0, 20]) {
      ctx.beginPath(); ctx.ellipse(58 * s + dx * s, -196 * s, 10 * s, 42 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(50 * s, -150 * s, 16 * s, 26 * s);
  } else if (kind === 'stall') {
    ctx.fillStyle = '#3a2a4d'; ctx.fillRect(-86 * s, -104 * s, 172 * s, 104 * s);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
      ctx.beginPath();
      ctx.moveTo(-98 * s + i * 33 * s, -104 * s);
      ctx.lineTo(-82 * s + i * 33 * s, -158 * s);
      ctx.lineTo(-49 * s + i * 33 * s, -158 * s);
      ctx.lineTo(-65 * s + i * 33 * s, -104 * s);
      ctx.closePath(); ctx.fill();
    }
    const goods = ['#ffd60a', '#06d6a0', '#ef476f', '#00bbf9', '#fb8500'];
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = goods[(i + seed) % goods.length];
      ctx.beginPath(); ctx.arc(-66 * s + i * 15 * s, -72 * s - (i % 2) * 16 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffe66d';
    ctx.font = `900 ${25 * s}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('夜市 NOODLES', 0, -178 * s);
  } else if (kind === 'shortcutSign') {
    ctx.fillStyle = '#241243'; ctx.fillRect(-5 * s, -170 * s, 10 * s, 170 * s);
    ctx.save();
    ctx.shadowColor = '#ffd60a'; ctx.shadowBlur = 20 * s;
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.moveTo(-86 * s, -252 * s); ctx.lineTo(46 * s, -252 * s); ctx.lineTo(92 * s, -216 * s);
    ctx.lineTo(46 * s, -180 * s); ctx.lineTo(-86 * s, -180 * s);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#241243';
    ctx.font = `900 ${31 * s}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SHORTCUT →', -4 * s, -205 * s);
  } else { // rock
    ctx.fillStyle = '#6d6875';
    ctx.beginPath();
    ctx.moveTo(-52 * s, 0); ctx.lineTo(-30 * s, -58 * s); ctx.lineTo(8 * s, -84 * s);
    ctx.lineTo(44 * s, -40 * s); ctx.lineTo(56 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.moveTo(-30 * s, -58 * s); ctx.lineTo(8 * s, -84 * s); ctx.lineTo(18 * s, -30 * s); ctx.lineTo(-12 * s, -22 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function renderRace(ctx, state) {
  const { position, playerX, skyOffset, hillOffset, time, racers, player } = state;
  const theme = state.track || TRACKS[0];
  drawSky(ctx, skyOffset, hillOffset, time, theme);

  const baseSegment = findSegment(position);
  const basePercent = percentRemaining(position);
  const playerSegment = findSegment(position + PLAYER_Z);
  const playerPercent = percentRemaining(position + PLAYER_Z);
  const playerY = playerSegment.p1.world.y +
    (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;

  let maxY = H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const trackLength = getTrackLength();

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = state.segments[(baseSegment.index + n) % state.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = Math.pow(n / DRAW_DISTANCE, 2.2);
    segment.clip = maxY;
    const camZ = position - (segment.looped ? trackLength : 0);
    project(segment.p1, playerX * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, camZ, playerX);
    project(segment.p2, playerX * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, camZ, playerX);
    x += dx;
    dx += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxY) {
      continue;
    }
    const isStart = segment.index === 0;
    drawSegment(ctx,
      segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w,
      segment.p2.screen.x, segment.p2.screen.y, segment.p2.screen.w,
      segment.color, isStart, theme, segment);
    maxY = segment.p1.screen.y;
  }

  // Sprites, items and rival karts, far to near.
  for (let n = DRAW_DISTANCE - 1; n > 0; n--) {
    const segment = state.segments[(baseSegment.index + n) % state.segments.length];
    const scale = segment.p1.screen.scale;
    if (!scale || segment.p1.screen.y < 0) continue;
    const clipH = segment.clip;

    for (const sprite of segment.sprites) {
      const destX = segment.p1.screen.x + (scale * sprite.offset * ROAD_WIDTH * W) / 2;
      const destY = segment.p1.screen.y;
      const spriteScale = Math.min(2.1, segment.p1.screen.w / 330);
      if (destY > clipH + 4 && n > 4) continue;
      drawScenery(ctx, sprite.kind, destX, destY, spriteScale, sprite.seed, time);
    }

    for (const box of segment.itemBoxes) {
      if (box.taken) continue;
      const destX = segment.p1.screen.x + (scale * box.offset * ROAD_WIDTH * W) / 2;
      const destY = segment.p1.screen.y - segment.p1.screen.w / 9;
      drawItemBox(ctx, destX, destY, Math.min(1.05, segment.p1.screen.w / 430), time + box.spin);
    }
    for (const banana of segment.bananas) {
      const destX = segment.p1.screen.x + (scale * banana.offset * ROAD_WIDTH * W) / 2;
      drawBanana(ctx, destX, segment.p1.screen.y, Math.min(1.05, segment.p1.screen.w / 430));
    }
    for (const oil of segment.oils || []) {
      const destX = segment.p1.screen.x + (scale * oil.offset * ROAD_WIDTH * W) / 2;
      drawOilSlick(ctx, destX, segment.p1.screen.y, Math.min(1.15, segment.p1.screen.w / 400));
    }
    for (const coin of segment.coins || []) {
      if (coin.taken) continue;
      const destX = segment.p1.screen.x + (scale * coin.offset * ROAD_WIDTH * W) / 2;
      drawCoin(ctx, destX, segment.p1.screen.y - segment.p1.screen.w / 11, Math.min(1, segment.p1.screen.w / 460), time);
    }

    for (const racer of segment.cars) {
      if (racer.isPlayer) continue;
      const spriteScale = Math.min(1.3, segment.p1.screen.w / 500);
      const destX = segment.p1.screen.x + (scale * racer.offset * ROAD_WIDTH * W) / 2;
      const destY = segment.p1.screen.y;
      const bounce = racer.speedRatio * 22 + time * 9;
      drawKart(ctx, destX, destY, spriteScale, RACER_COLORS[racer.colorIndex], {
        steer: racer.steerVisual || 0,
        boost: racer.boostTimer > 0 || racer.starTimer > 0,
        shield: racer.shieldTimer > 0,
        star: racer.starTimer > 0,
        spin: racer.spinTimer > 0 ? racer.spinTimer : 0,
        bounce,
        name: spriteScale > 0.34 ? racer.name : null,
      });
    }

    if (segment.fog > 0.02) {
      ctx.fillStyle = `rgba(${theme.fog},${segment.fog * 0.34})`;
      ctx.fillRect(0, segment.p2.screen.y, W, segment.p1.screen.y - segment.p2.screen.y);
    }
  }

  // Homing missiles in flight
  for (const missile of state.missiles || []) {
    const seg = findSegment(missile.z);
    if (!seg.p1.screen.scale) continue;
    const destX = seg.p1.screen.x + (seg.p1.screen.scale * missile.offset * ROAD_WIDTH * W) / 2;
    drawMissile(ctx, destX, seg.p1.screen.y - seg.p1.screen.w / 8, Math.min(1.2, seg.p1.screen.w / 380), time);
  }

  // The player's own kart, big at the bottom centre.
  const speedRatio = player.speed / state.maxSpeed;
  const bounce = state.racing ? time * (6 + speedRatio * 16) : 0;
  drawKart(ctx, W / 2 + player.steerVisual * 26, H - 26, 1.62, RACER_COLORS[0], {
    steer: player.steerVisual,
    boost: player.boostTimer > 0 || player.starTimer > 0,
    shield: player.shieldTimer > 0,
    star: player.starTimer > 0,
    spin: player.spinTimer > 0 ? player.spinTimer : 0,
    bounce,
  });

  // Speed streaks at full tilt
  if (speedRatio > 0.82 && state.racing) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + time * 0.7;
      const r0 = 330 + ((i * 67 + time * 900) % 180);
      const cx = W / 2 + Math.cos(a) * r0 * 1.25;
      const cy = H / 2 + Math.sin(a) * r0 * 0.72;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 26);
      ctx.stroke();
    }
  }
  drawWeather(ctx, theme.weather, time, speedRatio);
  void increase;
}
