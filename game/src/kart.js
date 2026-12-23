// Vector-drawn karts: a chunky rear view with driver, helmet, spoiler,
// spinning wheels, exhaust flames and item effects. No image assets needed.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKart(ctx, x, y, scale, palette, opts = {}) {
  const { steer = 0, boost = false, shield = false, star = false, spin = 0, bounce = 0, name = null } = opts;
  const w = 150 * scale;
  const h = 118 * scale;
  ctx.save();
  ctx.translate(x, y + Math.sin(bounce) * 2.2 * scale);
  if (spin) ctx.rotate(Math.sin(spin * 14) * 0.55);
  ctx.rotate(steer * 0.06);
  ctx.scale(1 - Math.abs(steer) * 0.05, 1);

  // Ground shadow
  ctx.fillStyle = 'rgba(10,4,30,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.56, 13 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Exhaust flames when boosting
  if (boost) {
    for (const side of [-1, 1]) {
      const fx = side * 34 * scale;
      const flicker = 0.8 + Math.random() * 0.55;
      const grad = ctx.createLinearGradient(fx, -16 * scale, fx, 26 * scale * flicker);
      grad.addColorStop(0, '#fff3b0');
      grad.addColorStop(0.45, '#ff8500');
      grad.addColorStop(1, 'rgba(255,46,136,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - 11 * scale, -18 * scale);
      ctx.lineTo(fx + 11 * scale, -18 * scale);
      ctx.lineTo(fx, 30 * scale * flicker);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Rear wheels
  for (const side of [-1, 1]) {
    const wx = side * 58 * scale;
    ctx.fillStyle = '#14141c';
    roundRect(ctx, wx - 17 * scale, -46 * scale, 34 * scale, 48 * scale, 9 * scale);
    ctx.fill();
    ctx.fillStyle = '#2c2c3a';
    roundRect(ctx, wx - 12 * scale, -42 * scale, 24 * scale, 40 * scale, 7 * scale);
    ctx.fill();
    ctx.fillStyle = '#e8e8f2';
    ctx.beginPath();
    ctx.arc(wx, -22 * scale, 9 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.body;
    ctx.beginPath();
    ctx.arc(wx, -22 * scale, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kart body
  const bodyGrad = ctx.createLinearGradient(0, -h, 0, 0);
  bodyGrad.addColorStop(0, palette.body);
  bodyGrad.addColorStop(1, palette.dark);
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, -56 * scale, -62 * scale, 112 * scale, 48 * scale, 16 * scale);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  roundRect(ctx, -50 * scale, -60 * scale, 100 * scale, 12 * scale, 6 * scale);
  ctx.fill();
  // Rear panel + exhaust pipes
  ctx.fillStyle = '#1d1d2b';
  roundRect(ctx, -40 * scale, -40 * scale, 80 * scale, 24 * scale, 8 * scale);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#c9ccd6';
    ctx.beginPath();
    ctx.arc(side * 34 * scale, -26 * scale, 8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#55586e';
    ctx.beginPath();
    ctx.arc(side * 34 * scale, -26 * scale, 4.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tail lights
  ctx.fillStyle = '#ff1744';
  roundRect(ctx, -52 * scale, -44 * scale, 16 * scale, 7 * scale, 3 * scale); ctx.fill();
  roundRect(ctx, 36 * scale, -44 * scale, 16 * scale, 7 * scale, 3 * scale); ctx.fill();

  // Spoiler
  ctx.fillStyle = palette.dark;
  ctx.fillRect(-46 * scale, -92 * scale, 8 * scale, 34 * scale);
  ctx.fillRect(38 * scale, -92 * scale, 8 * scale, 34 * scale);
  const wingGrad = ctx.createLinearGradient(-70 * scale, 0, 70 * scale, 0);
  wingGrad.addColorStop(0, palette.dark);
  wingGrad.addColorStop(0.5, palette.body);
  wingGrad.addColorStop(1, palette.dark);
  ctx.fillStyle = wingGrad;
  roundRect(ctx, -72 * scale, -104 * scale, 144 * scale, 17 * scale, 8 * scale);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `900 ${13 * scale}px "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('GP', 0, -91 * scale);

  // Driver torso and arms
  ctx.fillStyle = palette.suit;
  roundRect(ctx, -30 * scale, -96 * scale, 60 * scale, 42 * scale, 16 * scale);
  ctx.fill();
  ctx.strokeStyle = palette.suit;
  ctx.lineWidth = 13 * scale;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 26 * scale, -84 * scale);
    ctx.quadraticCurveTo(side * 46 * scale, -76 * scale, side * 38 * scale, -62 * scale);
    ctx.stroke();
  }
  // Seat back
  ctx.fillStyle = '#23233a';
  roundRect(ctx, -34 * scale, -70 * scale, 68 * scale, 26 * scale, 10 * scale);
  ctx.fill();

  // Helmet
  const helmetGrad = ctx.createRadialGradient(-10 * scale, -126 * scale, 6 * scale, 0, -112 * scale, 34 * scale);
  helmetGrad.addColorStop(0, '#ffffff');
  helmetGrad.addColorStop(0.35, palette.helmet);
  helmetGrad.addColorStop(1, palette.dark);
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(0, -112 * scale, 30 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.body;
  ctx.beginPath();
  ctx.arc(0, -112 * scale, 30 * scale, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineTo(0, -112 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,20,40,0.85)';
  roundRect(ctx, -30 * scale, -104 * scale, 60 * scale, 9 * scale, 4 * scale);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-13 * scale, -128 * scale, 9 * scale, 5 * scale, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // Star power sparkle ring
  if (star) {
    ctx.strokeStyle = 'rgba(255,214,10,0.9)';
    ctx.lineWidth = 4 * scale;
    ctx.setLineDash([10 * scale, 8 * scale]);
    ctx.lineDashOffset = -performance.now() / 30;
    ctx.beginPath();
    ctx.ellipse(0, -58 * scale, 88 * scale, 66 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Shield bubble
  if (shield) {
    const bubble = ctx.createRadialGradient(-24 * scale, -104 * scale, 8 * scale, 0, -58 * scale, 96 * scale);
    bubble.addColorStop(0, 'rgba(160,230,255,0.32)');
    bubble.addColorStop(0.8, 'rgba(0,187,249,0.14)');
    bubble.addColorStop(1, 'rgba(0,187,249,0.42)');
    ctx.fillStyle = bubble;
    ctx.beginPath();
    ctx.ellipse(0, -58 * scale, 92 * scale, 72 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,230,255,0.8)';
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();
  }

  ctx.restore();

  if (name) {
    ctx.save();
    ctx.font = `800 ${Math.min(20, Math.max(13, 17 * scale))}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(name).width + 18;
    ctx.fillStyle = 'rgba(16,6,38,0.66)';
    roundRect(ctx, x - tw / 2, y - 158 * scale, tw, 24 * Math.max(scale, 0.7), 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(name, x, y - 158 * scale + 17 * Math.max(scale, 0.7));
    ctx.restore();
  }
}

export function drawItemBox(ctx, x, y, scale, time) {
  const s = 46 * scale;
  const bob = Math.sin(time * 3 + x) * 5 * scale;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 2.2) * 0.16);
  const grad = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  grad.addColorStop(0, '#7bf1ff');
  grad.addColorStop(0.5, '#4361ee');
  grad.addColorStop(1, '#f72585');
  ctx.fillStyle = grad;
  roundRect(ctx, -s / 2, -s / 2, s, s, 10 * scale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3 * scale;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${30 * scale}px "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2 * scale);
  ctx.restore();
}

export function drawBanana(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(10,4,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 3, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fee440';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const a of [-0.7, 0, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.sin(a) * 16, -14, Math.sin(a) * 22, -24 + Math.abs(a) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6d00';
  ctx.fillRect(-3, -6, 6, 8);
  ctx.restore();
}

export function drawOilSlick(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const grad = ctx.createRadialGradient(-8, -4, 2, 0, 0, 42);
  grad.addColorStop(0, 'rgba(120,90,200,0.85)');
  grad.addColorStop(0.55, 'rgba(24,20,48,0.92)');
  grad.addColorStop(1, 'rgba(10,10,24,0.75)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,245,212,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-6, -2, 26, 7, -0.15, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '900 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OIL', 0, 5);
  ctx.restore();
}

export function drawCoin(ctx, x, y, scale, time) {
  const squash = Math.abs(Math.cos(time * 4 + x * 0.02));
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3 + x) * 3 * scale);
  ctx.scale(Math.max(0.18, squash) * scale, scale);
  const grad = ctx.createRadialGradient(-5, -6, 2, 0, 0, 19);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.6, '#ffd60a'); grad.addColorStop(1, '#f59f00');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff8d6'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#9a6a00';
  ctx.font = '900 19px "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, 1);
  ctx.restore();
}

export function drawMissile(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 18) * 2 * scale);
  ctx.scale(scale, scale);
  // Flame trail
  const flame = ctx.createLinearGradient(0, 18, 0, 58);
  flame.addColorStop(0, '#fff3b0'); flame.addColorStop(0.5, '#ff8500'); flame.addColorStop(1, 'rgba(255,46,136,0)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(8, 16); ctx.lineTo(0, 58); ctx.closePath(); ctx.fill();
  // Body, nose up-screen (away from camera)
  ctx.fillStyle = '#e9ecef';
  roundRect(ctx, -11, -30, 22, 48, 10); ctx.fill();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.moveTo(-11, -22); ctx.quadraticCurveTo(0, -52, 11, -22); ctx.closePath(); ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#4361ee';
    ctx.beginPath();
    ctx.moveTo(side * 10, 4); ctx.lineTo(side * 26, 24); ctx.lineTo(side * 10, 20);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#118ab2';
  ctx.beginPath(); ctx.arc(0, -12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
