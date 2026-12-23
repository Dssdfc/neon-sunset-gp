// Track weather overlays: night-market rain, snowpeak snowfall, desert heat
// shimmer and sunset drifting petals. Pure canvas particles, no assets.
const W = 1280;
const H = 720;

function seeded(i, salt) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawWeather(ctx, weather, time, speedRatio = 0) {
  ctx.save();
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(160,220,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (seeded(i, 1) * (W + 200) + time * 260) % (W + 200) - 100;
      const y = (seeded(i, 2) * H + time * 900) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 26);
    }
    ctx.stroke();
    // Puddle sparkle near the bottom of the frame
    ctx.fillStyle = 'rgba(123,241,255,0.5)';
    for (let i = 0; i < 36; i++) {
      const x = seeded(i, 3) * W;
      const y = H * 0.72 + seeded(i, 4) * H * 0.26;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 5 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 14 + seeded(i, 5) * 26, 2);
    }
    ctx.globalAlpha = 1;
  } else if (weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = 0; i < 170; i++) {
      const fall = 60 + seeded(i, 6) * 110;
      const x = (seeded(i, 7) * W + Math.sin(time * 1.4 + i) * 26 + time * speedRatio * 120) % W;
      const y = (seeded(i, 8) * H + time * fall) % H;
      const r = 1.6 + seeded(i, 9) * 3.4;
      ctx.beginPath();
      ctx.arc((x + W) % W, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'heat') {
    // Rising heat motes and a warm vignette shimmer
    for (let i = 0; i < 60; i++) {
      const x = seeded(i, 10) * W + Math.sin(time * 2.4 + i * 1.7) * 18;
      const y = H - ((seeded(i, 11) * H + time * (36 + seeded(i, 12) * 60)) % H);
      ctx.fillStyle = `rgba(255,214,120,${0.25 + 0.4 * Math.abs(Math.sin(time * 3 + i))})`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + seeded(i, 13) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(W / 2, H * 0.42, 120, W / 2, H * 0.42, 760);
    glow.addColorStop(0, 'rgba(255,170,0,0.10)');
    glow.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Sunset petals / sea sparkle drifting across the bay
    for (let i = 0; i < 46; i++) {
      const x = (seeded(i, 14) * (W + 160) - time * (30 + speedRatio * 160)) % (W + 160);
      const y = seeded(i, 15) * H * 0.8 + Math.sin(time * 1.8 + i) * 14;
      ctx.fillStyle = i % 3 ? 'rgba(255,183,213,0.75)' : 'rgba(255,230,150,0.8)';
      ctx.save();
      ctx.translate((x + W + 160) % (W + 160) - 80, y);
      ctx.rotate(time * 1.6 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
