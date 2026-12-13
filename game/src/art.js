// Procedural night-market art: every pixel is drawn in code, no image files.
// Layered street scene (sky, moon, rooftops, lantern strings, neon sign,
// awnings, stools), queueing customers with distinct builds and expressions,
// three steaming lane pots, and a little illustration for every card icon.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
export function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }

// Tiny deterministic hash so scenery is stable frame to frame.
export function hash(n) {
  const v = Number.isFinite(n) ? n : 0; // forged look/seed never NaNs scenery or skin picks
  let x = Math.sin(v * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const SKIN = ['#f2c79b', '#e0a878', '#c98a5e', '#a96b42', '#f7d7b5'];
const HAIR = ['#2b2118', '#4a3220', '#151312', '#6e4a2a', '#8a8f98', '#b5533c'];

export function drawLantern(ctx, x, y, r, color, t, phase = 0) {
  const sway = Math.sin(t * 1.3 + phase) * 2.2;
  x += sway;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 3.2);
  glow.addColorStop(0, color + '55');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  circle(ctx, x, y, r * 3.2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,14,8,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, y - r - 14); ctx.lineTo(x, y - r); ctx.stroke();
  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r * 1.25);
  body.addColorStop(0, '#fff3cf');
  body.addColorStop(0.45, color);
  body.addColorStop(1, shade(color, -45));
  ctx.fillStyle = body;
  ellipse(ctx, x, y, r * 0.82, r); ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,10,0.55)'; ctx.lineWidth = 1.2;
  for (const f of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1.5, r * 0.82 * Math.cos(f * 1.35)), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a16';
  rr(ctx, x - r * 0.34, y - r - 4, r * 0.68, 5, 2); ctx.fill();
  rr(ctx, x - r * 0.34, y + r - 1, r * 0.68, 5, 2); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, y + r + 4); ctx.lineTo(x + sway * 0.6, y + r + 15); ctx.stroke();
}

export function shade(hex, amt) {
  // Warm lantern key, cool night shadow: shading shifts hue, never just
  // brightness. Darker = bluer (blue falls slowest); lighter = warmer
  // (blue rises slowest). Forged colour/amount renders as outline grey.
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex));
  const n = m ? parseInt(m[1], 16) : 0x222222;
  const a = Number.isFinite(amt) ? Math.max(-255, Math.min(255, amt)) : 0;
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp((n >> 16) + a * 1.12);
  const g = clamp(((n >> 8) & 255) + a * 0.96);
  const b = clamp((n & 255) + a * 0.76);
  return `rgb(${r},${g},${b})`;
}

// The street behind everything. `dim` darkens for map/menu screens.
export function drawBackground(ctx, W, H, t, opts = {}) {
  // forged geometry/opts never hang or throw: clamp to a sane frame
  W = Number.isFinite(W) ? Math.max(1, Math.min(4096, W)) : 1280;
  H = Number.isFinite(H) ? Math.max(1, Math.min(4096, H)) : 720;
  t = Number.isFinite(t) ? t : 0;
  opts = opts && typeof opts === 'object' ? opts : {};
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, opts.boss ? '#1a1430' : '#141b3d');
  sky.addColorStop(0.45, '#2b1b4d');
  sky.addColorStop(0.72, '#4a2450');
  sky.addColorStop(1, '#241631');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stars
  ctx.fillStyle = 'rgba(255,246,220,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = hash(i) * W, y = hash(i + 500) * H * 0.34;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + i));
    ctx.globalAlpha = tw * 0.75;
    ctx.fillRect(x, y, hash(i + 9) > 0.85 ? 2.4 : 1.4, 1.4);
  }
  ctx.globalAlpha = 1;

  // moon with halo
  const mx = W * 0.865, my = H * 0.115;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 95);
  halo.addColorStop(0, 'rgba(255,240,200,0.5)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo; circle(ctx, mx, my, 95); ctx.fill();
  ctx.fillStyle = '#f7ead0'; circle(ctx, mx, my, 30); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,160,0.55)';
  circle(ctx, mx - 10, my - 6, 6); ctx.fill();
  circle(ctx, mx + 9, my + 11, 4.5); ctx.fill();
  circle(ctx, mx + 14, my - 13, 3.4); ctx.fill();

  // far rooftops + lit windows
  for (let layer = 0; layer < 2; layer++) {
    const base = H * (0.40 + layer * 0.055);
    ctx.fillStyle = layer ? '#1d1736' : '#251c44';
    let x = -20;
    let i = layer * 40;
    while (x < W + 40) {
      const bw = 74 + hash(i) * 96;
      const bh = 92 + hash(i + 3) * 128 + layer * 26;
      ctx.fillRect(x, base - bh, bw, bh + 8);
      ctx.fillRect(x + bw * 0.18, base - bh - 9, bw * 0.3, 9); // roof box
      for (let wy = base - bh + 14; wy < base - 14; wy += 21) {
        for (let wx = x + 9; wx < x + bw - 12; wx += 19) {
          if (hash(wx * 3 + wy * 7 + i) > 0.52) {
            ctx.fillStyle = hash(wx + wy) > 0.3 ? 'rgba(255,205,120,0.55)' : 'rgba(150,220,255,0.45)';
            ctx.fillRect(wx, wy, 8, 11);
            ctx.fillStyle = layer ? '#1d1736' : '#251c44';
          }
        }
      }
      x += bw + 7; i++;
    }
  }

  // atmospheric haze between rooftops and street (depth, not flat layers)
  const haze = ctx.createLinearGradient(0, H * 0.30, 0, H * 0.62);
  haze.addColorStop(0, 'rgba(120,90,180,0)');
  haze.addColorStop(0.55, 'rgba(150,100,170,0.13)');
  haze.addColorStop(1, 'rgba(255,160,110,0.10)');
  ctx.fillStyle = haze; ctx.fillRect(0, H * 0.30, W, H * 0.32);
  for (let i = 0; i < 22; i++) {
    const bx = hash(i + 640) * W, by = H * 0.20 + hash(i + 641) * H * 0.34;
    const br = 9 + hash(i + 642) * 20;
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bg.addColorStop(0, `rgba(255,${165 + (i % 3) * 25},110,0.10)`);
    bg.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = bg; circle(ctx, bx, by, br); ctx.fill();
  }
  // side stalls: striped awnings receding left and right
  drawSideStall(ctx, -26, H * 0.42, 238, H * 0.30, opts.mutedLanterns ? '#a86a5e' : '#c94f43', t, 1); // cover frame: street lanterns desaturate, EXACT banner owns saturation
  drawSideStall(ctx, W - 212, H * 0.42, 238, H * 0.30, opts.mutedLanterns ? '#5e7f82' : '#2e7f86', t, -1);

  // lantern strings across the street
  for (const [y0, sag, n, r] of [[58, 52, 11, 18], [116, 38, 9, 14]]) {
    ctx.strokeStyle = 'rgba(10,8,20,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, y0);
    ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 10, y0 - 8);
    ctx.stroke();
    const cols = opts.mutedLanterns ? ['#b97a68', '#c9a06a', '#bd8f96', '#c9b478'] : ['#ff5a47', '#ffb347', '#ff8fb3', '#ffd93d']; // muted street lanterns in the cover frame
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const x = -10 + f * (W + 20);
      const y = (1 - f) * (1 - f) * y0 + 2 * (1 - f) * f * (y0 + sag * 2) + f * f * (y0 - 8);
      drawLantern(ctx, x, y + r + 12, r, cols[i % 4], t, i * 1.7 + y0);
    }
  }

  // ground: wet stone with warm reflections
  const gy = H * 0.845;
  const ground = ctx.createLinearGradient(0, gy, 0, H);
  ground.addColorStop(0, '#33204a');
  ground.addColorStop(1, '#191024');
  ctx.fillStyle = ground;
  ctx.fillRect(0, gy, W, H - gy);
  ctx.strokeStyle = 'rgba(255,190,130,0.13)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo(0, gy + 8 + i * 17); ctx.lineTo(W, gy + 4 + i * 17); ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = hash(i + 77) * W;
    ctx.fillStyle = `rgba(255,${150 + (i % 4) * 22},90,${0.05 + hash(i) * 0.09})`;
    ellipse(ctx, x, gy + 12 + hash(i + 31) * (H - gy - 22), 26 + hash(i + 5) * 46, 4.5);
    ctx.fill();
  }

  // foreground tables with bowls: the frame is a busy stall, never empty.
  // Calm screens (map / shop / settlement) skip them so UI stays the subject.
  for (const [tx, tc] of (opts.calm ? [] : [[86, '#c94f43'], [W - 86, '#2e7f86']])) {
    ctx.fillStyle = 'rgba(30,18,36,0.95)';
    rr(ctx, tx - 62, H - 118, 124, 16, 7); ctx.fill();
    ctx.fillRect(tx - 8, H - 104, 16, 62);
    ctx.fillStyle = tc;
    rr(ctx, tx - 62, H - 126, 124, 12, 6); ctx.fill();
    for (const dx of [-34, 0, 34]) {
      ctx.fillStyle = '#f4ecd8';
      ctx.beginPath(); ctx.arc(tx + dx, H - 128, 13, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#e08a3c';
      ellipse(ctx, tx + dx, H - 128, 13, 4); ctx.fill();
    }
    drawLantern(ctx, tx, H - 196, 16, tc === '#c94f43' ? '#ff5a47' : '#57d7c8', t, tx);
  }
  if (!opts.calm) {
    // plastic stools in the near corners
    drawStool(ctx, 58, H - 62, '#3f9db8');
    drawStool(ctx, 118, H - 46, '#e05a4e');
    drawStool(ctx, W - 70, H - 58, '#e8b13c');
    drawStool(ctx, W - 132, H - 42, '#57b06a');
  }

  // foreground depth: dark stall posts frame the scene, vignette focuses centre
  ctx.fillStyle = 'rgba(12,8,26,0.92)';
  ctx.fillRect(0, 0, 26, H); ctx.fillRect(W - 26, 0, 26, H);
  ctx.fillStyle = 'rgba(255,190,120,0.28)';
  ctx.fillRect(26, 0, 2.5, H); ctx.fillRect(W - 28.5, 0, 2.5, H);
  const vig = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.52, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,4,18,0.42)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  // light story in one pass: cool ambient wraps the edges, warm lantern
  // key pools centre-frame where the gameplay subject stands (60-30-10:
  // muted street, medium figures, saturated focal only)
  const cool = ctx.createLinearGradient(0, 0, W, 0);
  cool.addColorStop(0, 'rgba(38,52,110,0.20)'); cool.addColorStop(0.28, 'rgba(38,52,110,0)');
  cool.addColorStop(0.72, 'rgba(38,52,110,0)'); cool.addColorStop(1, 'rgba(38,52,110,0.20)');
  ctx.fillStyle = cool; ctx.fillRect(0, 0, W, H);
  const key = ctx.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, W * 0.46);
  key.addColorStop(0, 'rgba(255,190,110,0.10)'); key.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = key; ctx.fillRect(0, 0, W, H);
  if (opts.rain) drawRain(ctx, W, H, t);
  if (opts.dim) { ctx.fillStyle = `rgba(10,8,26,${opts.dim})`; ctx.fillRect(0, 0, W, H); }
}

function drawSideStall(ctx, x, y, w, h, color, t, dir) {
  ctx.fillStyle = 'rgba(18,12,34,0.92)';
  ctx.fillRect(x, y + 34, w, h);
  // awning stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#f2e3c8' : color;
    const ax = x + (w / 8) * i;
    ctx.beginPath();
    ctx.moveTo(ax, y + 36);
    ctx.lineTo(ax + w / 8, y + 36);
    ctx.lineTo(ax + w / 8 + dir * 10, y);
    ctx.lineTo(ax + dir * 10, y);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(ax + w / 16, y + 36, w / 16, 0, Math.PI); ctx.fill();
  }
  // warm interior + silhouetted jars
  const inner = ctx.createLinearGradient(0, y + 40, 0, y + h);
  inner.addColorStop(0, 'rgba(255,176,92,0.5)');
  inner.addColorStop(1, 'rgba(120,50,30,0.25)');
  ctx.fillStyle = inner;
  ctx.fillRect(x + 14, y + 46, w - 28, h - 52);
  ctx.fillStyle = 'rgba(40,20,16,0.85)';
  for (let i = 0; i < 5; i++) {
    const jx = x + 30 + i * ((w - 60) / 4);
    rr(ctx, jx - 11, y + h - 58 - hash(i + x) * 16, 22, 34, 6); ctx.fill();
    ctx.fillRect(jx - 7, y + h - 66 - hash(i + x) * 16, 14, 8);
  }
  drawLantern(ctx, x + w / 2, y + 74, 13, '#ffb347', t, x);
}

export function drawStool(ctx, x, y, color) {
  ctx.fillStyle = 'rgba(5,3,14,0.55)'; // contact shadow: stool stands on wet stone
  ellipse(ctx, x, y + 32, 24, 5); ctx.fill();
  ctx.fillStyle = shade(color, -30);
  ctx.beginPath();
  ctx.moveTo(x - 17, y); ctx.lineTo(x - 13, y + 30); ctx.lineTo(x - 6, y + 30); ctx.lineTo(x - 6, y + 4);
  ctx.lineTo(x + 6, y + 4); ctx.lineTo(x + 6, y + 30); ctx.lineTo(x + 13, y + 30); ctx.lineTo(x + 17, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x - 21, y - 9, 42, 11, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, x - 21, y - 9, 42, 4, 2); ctx.fill();
}

export function drawRain(ctx, W, H, t) {
  ctx.strokeStyle = 'rgba(170,210,255,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (hash(i + 900) * W + t * 190) % W;
    const y = (hash(i + 300) * H + t * 620) % H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}

// Neon sign over the player's stall.
export function drawNeonSign(ctx, x, y, t) {
  const flicker = (Math.sin(t * 23) > 0.96) ? 0.55 : 1;
  ctx.save();
  ctx.globalAlpha = flicker * 0.62; // background sign, never a second title
  ctx.shadowColor = '#ff5a8a';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffd7e6';
  ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THREE LANTERNS', x, y);
  ctx.shadowColor = '#ffb347';
  ctx.fillStyle = '#ffe9bf';
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FUSE · FERMENT · SERVE', x, y + 27);
  ctx.restore();
  drawLantern(ctx, x - 176, y - 4, 17, '#ff5a47', t, 1);
  drawLantern(ctx, x, y - 52, 19, '#ffb347', t, 3);
  drawLantern(ctx, x + 176, y - 4, 17, '#ff8fb3', t, 5);
}


// A real hand: palm, four fingers, thumb, knuckle shading. `grip` curls the
// fingers (holding a bowl / stamp / pen); `open` spreads them (waving).
export function drawHand(ctx, x, y, s, skin, angle = 0, grip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(s, s);
  ctx.fillStyle = skin;
  ellipse(ctx, 0, 1, 6.4, 7.4); ctx.fill();
  ctx.strokeStyle = 'rgba(110,62,38,0.55)'; ctx.lineWidth = 1.1;
  ellipse(ctx, 0, 1, 6.4, 7.4); ctx.stroke();
  const curl = grip * 0.85;
  for (let i = 0; i < 4; i++) {
    const fx = -4.8 + i * 3.2, len = 8.6 - Math.abs(i - 1.5) * 1.5;
    ctx.strokeStyle = skin; ctx.lineWidth = 2.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx, -4.5);
    ctx.quadraticCurveTo(fx + (i - 1.5) * 0.9, -4.5 - len * (1 - curl * 0.45),
      fx + (i - 1.5) * 1.5 + curl * 2.2, -4.5 - len * (1 - curl * 0.72) + curl * 3.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110,62,38,0.4)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(fx - 1, -6.5); ctx.lineTo(fx + 1, -6.5); ctx.stroke();
    // knuckle crease + fingernail: hands modelled, not mitten strokes
    ctx.strokeStyle = 'rgba(110,62,38,0.5)';
    ctx.beginPath(); ctx.moveTo(fx - 1.1, -9.5); ctx.lineTo(fx + 1.1, -9.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,225,0.85)';
    ellipse(ctx, fx + (i - 1.5) * 1.5 + curl * 2.2, -5.6 - len * (1 - curl * 0.72) + curl * 3.4, 1.15, 1.6); ctx.fill();
  }
  ctx.strokeStyle = skin; ctx.lineWidth = 3.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(5.6, 2.5);
  ctx.quadraticCurveTo(10.5, 0.5 - grip * 2, 9.6, -4.6 + grip * 3.2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,180,0.5)';
  ellipse(ctx, -2, -1, 2.6, 4.2); ctx.fill();
  ctx.fillStyle = 'rgba(120,70,45,0.30)'; // hand side shade: volume, not a flat mitten
  ellipse(ctx, 3.4, 2.4, 2.8, 4.6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.65)'; ctx.lineWidth = 1.3; // lantern rim on the hand edge
  ctx.beginPath(); ctx.arc(0, 1, 6.4, -0.9, 0.7); ctx.stroke();
  // palm creases: a modelled hand, not a mitten with fingers
  ctx.strokeStyle = 'rgba(110,62,38,0.45)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-4, -1); ctx.quadraticCurveTo(0, 1.5, 4.5, -0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-3.5, 3.5); ctx.quadraticCurveTo(0.5, 5.5, 4, 3); ctx.stroke();
  ctx.restore();
}
// Tapered sleeved arm: shoulder -> elbow -> wrist with a cuff, so limbs
// have volume and a joint instead of reading as a single stroke.
export function drawArm(ctx, sx, sy, ex, ey, wx, wy, shirt, skin, build = 1, grip = 0, handAngle = 0) {
  const grad = ctx.createLinearGradient(sx, sy, wx, wy);
  grad.addColorStop(0, shirt); grad.addColorStop(1, shirt); // volume comes from fold/rim strokes below
  ctx.strokeStyle = grad; ctx.lineCap = 'round';
  ctx.lineWidth = 15 * build;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, (ex + wx) / 2, (ey + wy) / 2); ctx.stroke();
  ctx.lineWidth = 11.5 * build;
  ctx.beginPath(); ctx.moveTo((ex + wx) / 2, (ey + wy) / 2); ctx.quadraticCurveTo(wx, wy, wx, wy); ctx.stroke();
  // sleeve fold + warm rim on the lantern side
  ctx.strokeStyle = 'rgba(16,10,24,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx + 3, sy + 6); ctx.quadraticCurveTo(ex + 3, ey + 4, wx + 2, wy + 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,130,0.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(sx + 5, sy - 4); ctx.quadraticCurveTo(ex + 5, ey - 3, wx + 4, wy - 3); ctx.stroke();
  // elbow patch: the joint is a modelled bend, not a bent tube
  ctx.fillStyle = 'rgba(16,10,24,0.30)';
  ellipse(ctx, ex, ey, 7.5 * build, 6 * build); ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,205,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(ex, ey, 6.4 * build, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
  // cuff
  ctx.strokeStyle = 'rgba(255,244,224,0.92)'; ctx.lineWidth = 5.5 * build;
  const cdx = wx - ex, cdy = wy - ey, cl = Math.hypot(cdx, cdy) || 1;
  ctx.beginPath();
  ctx.moveTo(wx - (cdx / cl) * 7, wy - (cdy / cl) * 7);
  ctx.lineTo(wx - (cdx / cl) * 1.5, wy - (cdy / cl) * 1.5); ctx.stroke();
  drawHand(ctx, wx + (cdx / cl) * 5, wy + (cdy / cl) * 5, 1.02, skin,
    handAngle + Math.atan2(cdy, cdx) + Math.PI / 2, grip);
}

// FERMENT JAR entity: kept cards visibly bubble inside a glass jar with a
// clay lid — the ferment rule as an object on the counter, not a badge.
// Bubbles rise faster and the liquid climbs as total ferment grows.
export function drawFermentJar(ctx, x, y, s, total, t) {
  const n = Number.isFinite(total) ? Math.max(0, total) : 0; // forged ferment total never NaNs the jar
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(5,3,14,0.55)';
  ellipse(ctx, 3, 52, 44, 8); ctx.fill(); // contact shadow under the jar
  const lvl = Math.min(1, n / 10);
  const top = 38 - 66 * Math.max(0.22, lvl);
  ctx.save();
  rr(ctx, -38, -34, 76, 82, 16); ctx.clip(); // glass body clips the liquid
  const liquid = ctx.createLinearGradient(0, top, 0, 48);
  liquid.addColorStop(0, 'rgba(94,224,138,0.88)');
  liquid.addColorStop(1, 'rgba(28,120,66,0.92)');
  ctx.fillStyle = liquid;
  ctx.fillRect(-38, top, 76, 48 - top);
  ctx.fillStyle = 'rgba(220,255,232,0.5)';
  ellipse(ctx, 0, top + 2, 36, 6); ctx.fill(); // liquid surface sheen
  ctx.fillStyle = 'rgba(240,255,244,0.75)'; // foam cap: ferment is alive, not green water
  for (let i = 0; i < 7; i++) { circle(ctx, -27 + i * 9, top + 1 + Math.sin(t * 3.2 + i * 1.7) * 1.6, 4.6 - Math.abs(i - 3) * 0.5); ctx.fill(); }
  for (let i = 0; i < 20; i++) { // bubbles rise through the ferment, faster as it grows
    const f = ((t * (0.16 + n * 0.022) + i * 0.173) % 1);
    const bx = -28 + ((i * 23) % 56) + Math.sin(t * 3 + i * 2.1) * 2.4;
    const by = 44 - f * (44 - top - 4);
    ctx.fillStyle = `rgba(235,255,242,${0.35 + f * 0.5})`;
    circle(ctx, bx, by, 2.4 + (i % 4) * 1.1 + f * 2.2); ctx.fill(); // bubble volume reads at thumbnail
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    circle(ctx, bx - 1, by - 1, 0.9); ctx.fill();
  }
  // pickled shapes suspended in the brine: food, not green water
  for (const [px, py, pc] of [[-18, 26, '#e07a4e'], [8, 34, '#f2d38a'], [20, 16, '#c94f43'], [-4, 12, '#ffd93d']]) {
    if (py > top + 8) { ctx.fillStyle = pc; ellipse(ctx, px, py, 7, 4.6); ctx.fill(); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(220,255,232,0.85)'; ctx.lineWidth = 3;
  rr(ctx, -38, -34, 76, 82, 16); ctx.stroke(); // glass wall
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-27, -22); ctx.quadraticCurveTo(-31, 8, -26, 34); ctx.stroke(); // glass highlight
  ctx.fillStyle = '#8a5a34'; rr(ctx, -42, -46, 84, 15, 6); ctx.fill(); // clay lid
  ctx.fillStyle = 'rgba(255,214,160,0.4)'; rr(ctx, -42, -46, 84, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#6e4525'; rr(ctx, -13, -56, 26, 12, 5); ctx.fill(); // lid knob
  ctx.strokeStyle = 'rgba(8,40,24,0.9)'; ctx.lineWidth = 6;
  ctx.font = '900 27px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeText(`+${n}`, 0, 14);
  ctx.fillStyle = '#ffffff'; ctx.fillText(`+${n}`, 0, 14);
  ctx.restore();
}

// A queueing customer. look seeds skin/hair/hat/glasses; mood drives the face.
export function drawPerson(ctx, x, y, s, cust, t) {
  cust = cust && typeof cust === 'object' ? cust : {}; // forged customer never crashes the stall
  const look = Number.isFinite(cust.look) ? cust.look : 1; // forged look/hue/build never NaNs the figure
  const skin = SKIN[Math.floor(hash(look) * SKIN.length)];
  const hair = HAIR[Math.floor(hash(look + 2) * HAIR.length)];
  const hue = Number.isFinite(cust.hue) ? cust.hue : 200;
  const shirt = `hsl(${hue} 52% ${cust.type === 'boss' ? 26 : 46}%)`;
  const build = Number.isFinite(cust.build) && cust.build > 0 ? Math.min(2, cust.build) : 1;
  const impatient = cust.patience != null && cust.patience <= 1 && cust.type !== 'boss';
  const shake = impatient ? Math.sin(t * 26) * 1.6 : 0;
  // living idle: breathing squash, mood bounce, impatient foot-tap weight shift
  const breathe = Math.sin(t * 2.1 + look);
  const bounce = cust.mood === 'delighted' ? Math.abs(Math.sin(t * 6.2 + look)) * 5
    : cust.mood === 'pleased' ? Math.abs(Math.sin(t * 3.4 + look)) * 2.2 : 0;
  const sway = impatient ? Math.sin(t * 9 + look) * 1.8 : Math.sin(t * 1.35 + look) * 0.9;
  ctx.save();
  ctx.translate(x + shake + sway, y - bounce + breathe * 0.9);
  ctx.rotate((cust.mood === 'stern' ? -0.018 : cust.mood === 'delighted' ? Math.sin(t * 6.2 + look) * 0.025 : Math.sin(t * 1.35 + look) * 0.012));
  ctx.scale(s * (1 + breathe * 0.008), s * (1 - breathe * 0.01));

  // warm backdrop halo + dark silhouette edge: the figure separates from
  // the busy market at thumbnail size instead of flattening into it
  const halo = ctx.createRadialGradient(0, -6, 8, 0, -6, 86);
  halo.addColorStop(0, 'rgba(255,196,120,0.30)');
  halo.addColorStop(0.62, 'rgba(255,170,100,0.10)');
  halo.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = halo; ellipse(ctx, 0, -2, 72 * build, 92); ctx.fill();
  // lantern rim arc: one warm edge separates figure from market clutter
  ctx.strokeStyle = 'rgba(255,205,130,0.42)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -2, 58 * build, 82, 0, -0.9, 0.75); ctx.stroke();
  ctx.strokeStyle = 'rgba(10,6,20,0.35)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, -2, 58 * build, 82, 0, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke();
  // contact shadow: grounds the customer on the stall floor
  // cast shadow thrown left by the lanterns + tight contact shadow:
  // the figure stands in the street, never pasted over it
  ctx.fillStyle = 'rgba(5,3,14,0.38)';
  ellipse(ctx, -16 * build, 97, 58 * build, 12); ctx.fill();
  ctx.fillStyle = 'rgba(5,3,14,0.78)';
  ellipse(ctx, 0, 95, 50 * build, 11); ctx.fill();
  ctx.fillStyle = 'rgba(5,3,14,0.35)';
  ellipse(ctx, 0, 96, 62 * build, 13); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,120,0.16)';
  ellipse(ctx, 0, 92, 34 * build, 7); ctx.fill();

  // lantern sheen pool on the floor: figure stands in warm light, not on flat dark
  const pool = ctx.createRadialGradient(0, 94, 4, 0, 94, 66 * build);
  pool.addColorStop(0, 'rgba(255,190,110,0.20)'); pool.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = pool; ellipse(ctx, 0, 94, 66 * build, 14); ctx.fill();
  // legs + shoes
  ctx.fillStyle = `hsl(${hue + 140} 30% 24%)`;
  rr(ctx, -19 * build, 38, 15, 50, 6); ctx.fill();
  rr(ctx, 5 * build, 38, 15, 50, 6); ctx.fill();
  ctx.fillStyle = '#26202e';
  const tap = impatient ? Math.max(0, Math.sin(t * 13 + look)) * 5 : 0;
  rr(ctx, -22 * build, 84, 20, 9, 4); ctx.fill();
  rr(ctx, 3 * build, 84 - tap, 20, 9, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,215,0.35)';
  rr(ctx, -20 * build, 85, 15, 2.4, 1.2); ctx.fill();
  // shoe soles + trouser cuffs ground the figure
  ctx.fillStyle = '#17121f';
  rr(ctx, -22 * build, 91, 20, 3, 1.5); ctx.fill();
  rr(ctx, 3 * build, 91 - tap, 20, 3, 1.5); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,224,0.28)';
  rr(ctx, -19 * build, 76, 15, 4, 2); ctx.fill();
  rr(ctx, 5 * build, 76 - (tap ? 2 : 0), 15, 4, 2); ctx.fill();
  rr(ctx, 5 * build, 85 - tap, 15, 2.4, 1.2); ctx.fill();

  // torso (rounded, build-scaled) with a collar stripe
  const torso = ctx.createLinearGradient(0, -28, 0, 46);
  torso.addColorStop(0, shirt);
  torso.addColorStop(1, shadeHsl(hue, 52, cust.type === 'boss' ? 17 : 33));
  ctx.fillStyle = torso;
  ctx.beginPath();
  ctx.moveTo(-30 * build, 44);
  ctx.quadraticCurveTo(-34 * build, -8, -17 * build, -26);
  ctx.lineTo(17 * build, -26);
  ctx.quadraticCurveTo(34 * build, -8, 30 * build, 44);
  ctx.quadraticCurveTo(0, 52, -30 * build, 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,14,30,0.85)'; ctx.lineWidth = 2.6; ctx.stroke();
  // warm rim light from the lanterns, same source for every customer
  ctx.strokeStyle = 'rgba(255,205,130,0.75)'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(17 * build, -26);
  ctx.quadraticCurveTo(34 * build, -8, 30 * build, 44);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(-11, -26); ctx.lineTo(0, -12); ctx.lineTo(11, -26); ctx.lineTo(6, -27); ctx.lineTo(0, -18); ctx.lineTo(-6, -27);
  ctx.closePath(); ctx.fill();
  // shirt pattern by look: stripes or a chest band, same outline language
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-30 * build, 44);
  ctx.quadraticCurveTo(-34 * build, -8, -17 * build, -26);
  ctx.lineTo(17 * build, -26);
  ctx.quadraticCurveTo(34 * build, -8, 30 * build, 44);
  ctx.quadraticCurveTo(0, 52, -30 * build, 44);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  if (Math.floor(hash(look + 8) * 3) === 0) {
    for (let yy = -6; yy < 46; yy += 13) ctx.fillRect(-36 * build, yy, 72 * build, 5);
  } else if (Math.floor(hash(look + 8) * 3) === 1) {
    ctx.fillRect(-36 * build, 8, 72 * build, 10);
  }
  // clothing detail: apron panel, pocket, buttons, hem shade
  if (cust.type !== 'boss') {
    ctx.fillStyle = 'rgba(255,246,230,0.16)';
    rr(ctx, -15 * build, 2, 30 * build, 40, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,30,0.22)'; ctx.lineWidth = 1.6;
    rr(ctx, -15 * build, 2, 30 * build, 40, 6); ctx.stroke();
    // apron straps + waist tie
    ctx.strokeStyle = 'rgba(255,246,230,0.34)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12 * build, -24); ctx.lineTo(-13 * build, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12 * build, -24); ctx.lineTo(13 * build, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16 * build, 18); ctx.lineTo(16 * build, 18); ctx.stroke();
    // stitched apron pocket with a folded flap and a ticket stub
    ctx.strokeStyle = 'rgba(255,246,230,0.5)'; ctx.lineWidth = 1.3; ctx.setLineDash([3.4, 2.8]);
    rr(ctx, -11 * build, 24, 22 * build, 14, 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,246,230,0.34)'; rr(ctx, -11 * build, 24, 22 * build, 4.5, 2); ctx.fill();
    ctx.fillStyle = '#ffd93d'; rr(ctx, 4 * build, 20, 6, 8, 1.4); ctx.fill();
  }
  ctx.fillStyle = 'rgba(24,14,30,0.18)';
  rr(ctx, 3 * build, 22, 10 * build, 11, 3); ctx.fill();
  ctx.fillStyle = 'rgba(20,12,26,0.55)';
  for (const by of [-8, 2, 12]) { circle(ctx, 0, by, 1.9); ctx.fill(); }
  ctx.fillStyle = 'rgba(10,6,20,0.22)';
  ctx.fillRect(-36 * build, 38, 72 * build, 10);
  // clothing folds: soft vertical drape lines following the torso
  ctx.strokeStyle = 'rgba(16,10,24,0.46)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; // clothing folds read at thumbnail size
  for (const fx of [-20, -9, 10, 21]) {
    ctx.beginPath(); ctx.moveTo(fx * build, -14);
    ctx.quadraticCurveTo((fx + 3) * build, 14, fx * build, 42); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,235,205,0.34)'; ctx.lineWidth = 2; // fold highlights beside the fold shade
  for (const fx of [-15, 15]) {
    ctx.beginPath(); ctx.moveTo(fx * build, -16);
    ctx.quadraticCurveTo((fx + 3) * build, 12, fx * build, 40); ctx.stroke();
  }
  // fabric weave: fine vertical threads + a soft side shade
  ctx.strokeStyle = 'rgba(20,12,26,0.13)'; ctx.lineWidth = 1;
  for (let wx = -30; wx <= 30; wx += 6) {
    ctx.beginPath(); ctx.moveTo(wx * build, -24); ctx.lineTo(wx * build, 46); ctx.stroke();
  }
  // head cast shadow on the chest + apron hem shade: modelled volume
  ctx.fillStyle = 'rgba(16,10,24,0.30)';
  ellipse(ctx, 2, -19, 15 * build, 7); ctx.fill();
  ctx.fillStyle = 'rgba(16,10,24,0.18)';
  ellipse(ctx, 0, 40, 24 * build, 6); ctx.fill();
  const sideShade = ctx.createLinearGradient(-34 * build, 0, 34 * build, 0);
  sideShade.addColorStop(0, 'rgba(10,6,20,0.42)'); // strong side light: far side falls off
  sideShade.addColorStop(0.45, 'rgba(10,6,20,0)');
  sideShade.addColorStop(1, 'rgba(255,205,130,0.26)'); // lantern side glows
  ctx.fillStyle = sideShade;
  ctx.fillRect(-36 * build, -28, 72 * build, 76);
  ctx.restore();
  // scarf / collar accent by look (boss keeps uniform + tie instead)
  if (cust.type !== 'boss' && hash(look + 11) > 0.45) {
    ctx.fillStyle = `hsl(${hue + 170} 62% 52%)`;
    ctx.beginPath();
    ctx.moveTo(-13, -27); ctx.lineTo(13, -27); ctx.lineTo(4, -8); ctx.lineTo(-6, -10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,30,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,215,0.5)';
    circle(ctx, 2, -19, 2.2); ctx.fill();
  }
  // shoulder caps: sleeved volume where arms leave the torso
  for (const sx of [-27, 27]) {
    const cap = ctx.createRadialGradient(sx * build - 3, -19, 2, sx * build, -15, 15);
    cap.addColorStop(0, 'rgba(255,235,205,0.38)');
    cap.addColorStop(0.55, 'rgba(255,235,205,0.05)');
    cap.addColorStop(1, 'rgba(10,6,20,0.28)');
    ctx.fillStyle = cap;
    ellipse(ctx, sx * build, -15, 9 * build, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,30,0.25)'; ctx.lineWidth = 1.4;
    ellipse(ctx, sx * build, -15, 9 * build, 10); ctx.stroke();
  }
  // stitched hem: dashed thread line above the belt, garment construction
  ctx.strokeStyle = 'rgba(255,240,215,0.55)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3.4]);
  ctx.beginPath(); ctx.moveTo(-26 * build, 31); ctx.quadraticCurveTo(0, 36, 26 * build, 31); ctx.stroke();
  ctx.setLineDash([]);
  // belt + hem shadow: waist structure under the apron panel
  ctx.fillStyle = 'rgba(18,10,24,0.42)';
  rr(ctx, -29 * build, 34, 58 * build, 7, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,130,0.75)';
  rr(ctx, -5, 35, 10, 5, 2); ctx.fill();
  // neck with chin shadow cast onto it
  ctx.fillStyle = skin;
  rr(ctx, -7, -34, 14, 12, 4); ctx.fill();
  ctx.fillStyle = 'rgba(120,70,45,0.38)';
  rr(ctx, -7, -34, 14, 5, 2.5); ctx.fill();
  if (cust.type === 'boss') { // inspector tie + badge
    ctx.fillStyle = '#c73e4e';
    ctx.beginPath(); ctx.moveTo(-4, -20); ctx.lineTo(4, -20); ctx.lineTo(2.4, 18); ctx.lineTo(-2.4, 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd93d'; circle(ctx, 17 * build, -8, 5.5); ctx.fill();
  }

  // arms: posed, jointed, sleeved, with real hands. Delighted waves,
  // pleased claps, stern/impatient crosses arms, waiting holds a bowl out.
  const wave = cust.mood === 'delighted' ? Math.sin(t * 9 + look) * 0.5 : 0;
  const clap = cust.mood === 'pleased' ? Math.sin(t * 8.5 + look) * 5 : 0;
  const waitSway = Math.sin(t * 2.4 + look) * 3;
  const shirtHex = cust.type === 'boss' ? '#2c3a66' : `hsl(${hue} 52% 46%)`;
  if (cust.mood === 'pleased') {
    drawArm(ctx, -26 * build, -14, -40 * build, 8, -11 * build + clap, 20, shirtHex, skin, build, 0.15, 0.5);
    drawArm(ctx, 26 * build, -14, 40 * build, 8, 11 * build - clap, 20, shirtHex, skin, build, 0.15, -0.5);
  } else if (cust.mood === 'stern' || impatient) {
    // crossed arms: forearms stacked across the chest, hands gripping elbows
    drawArm(ctx, -26 * build, -14, -38 * build, 12, 16 * build, 8, shirtHex, skin, build, 0.9, 1.2);
    drawArm(ctx, 26 * build, -14, 38 * build, 16, -16 * build, 17, shirtHex, skin, build, 0.9, -1.2);
  } else {
    drawArm(ctx, -26 * build, -14, -44 * build, 6, -36 * build + waitSway, 27, shirtHex, skin, build, cust.type === 'boss' ? 0.8 : 0.55, 0.35);
    if (cust.mood === 'delighted') {
      drawArm(ctx, 26 * build, -14, 46 * build, -24, 42 * build + wave * 15, -50, shirtHex, skin, build, 0, wave * 0.7);
    } else {
      drawArm(ctx, 26 * build, -14, 44 * build, 6, 36 * build - waitSway, 27, shirtHex, skin, build, 0.35, -0.35);
    }
  }

  // Only the waiting pose holds a bowl out (its left hand is there);
  // clapping / crossed / waving arms must not leave a bowl floating
  // beside the torso. Wide rim, curved belly, foot ring, steam.
  if (cust.type !== 'boss' && !impatient && (cust.mood === 'waiting' || !cust.mood)) {
    const bx2 = -36 * build;
    const bowlG = ctx.createLinearGradient(0, 20, 0, 42);
    bowlG.addColorStop(0, '#fffaf0'); bowlG.addColorStop(1, '#c9a878');
    ctx.fillStyle = bowlG;
    ctx.beginPath();
    ctx.moveTo(bx2 - 16, 24);
    ctx.quadraticCurveTo(bx2 - 14, 38, bx2 - 6, 40);
    ctx.lineTo(bx2 + 6, 40);
    ctx.quadraticCurveTo(bx2 + 14, 38, bx2 + 16, 24);
    ctx.quadraticCurveTo(bx2, 29, bx2 - 16, 24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,40,0.75)'; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = '#8a6a42'; rr(ctx, bx2 - 6, 40, 12, 3.4, 1.6); ctx.fill(); // bowl foot ring
    ctx.fillStyle = 'rgba(146,84,32,0.30)';
    ellipse(ctx, bx2, 25, 13.5, 3.6); ctx.fill(); // broth sheen inside the rim
    ctx.strokeStyle = 'rgba(255,246,232,0.88)'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    for (const sx of [-8, 0, 8]) { // steam curls off the held bowl: hot food, living queue
      const ph = Math.sin(t * 2.8 + sx + look) * 2.6;
      ctx.beginPath();
      ctx.moveTo(bx2 + sx, 18);
      ctx.quadraticCurveTo(bx2 + sx + ph, 8, bx2 + sx - ph, -2);
      ctx.stroke();
    }
  }
  if (cust.type !== 'boss' && cust.mood === 'waiting' && !impatient) {
    // chopsticks pinched in the right hand, ready over the bowl
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    const hx = 36 * build - waitSway, hy2 = 24;
    ctx.beginPath(); ctx.moveTo(hx + 2, hy2 - 16); ctx.lineTo(hx - 12, hy2 + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 7, hy2 - 14); ctx.lineTo(hx - 6, hy2 + 10); ctx.stroke();
  }
  // influencer holds a phone inside a ring light: dark handset, bright
  // screen with a face dot, red LIVE pill — readable at thumbnail size
  if (cust.influencer) {
    const px = 50 * build, py = -40;
    ctx.strokeStyle = 'rgba(255,180,220,0.18)'; ctx.lineWidth = 7;
    circle(ctx, px, py, 15); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,255,0.55)'; ctx.lineWidth = 3.6; // ring light muted: banner owns saturation
    circle(ctx, px, py, 15); ctx.stroke();
    ctx.fillStyle = '#14141e'; rr(ctx, px - 7, py - 13, 14, 26, 3.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
    rr(ctx, px - 7, py - 13, 14, 26, 3.5); ctx.stroke();
    ctx.fillStyle = '#6d93a5'; rr(ctx, px - 5, py - 10, 10, 17, 2); ctx.fill();
    ctx.fillStyle = '#f2c79b'; circle(ctx, px, py - 3, 3.4); ctx.fill();
    ctx.fillStyle = '#a85a6e'; rr(ctx, px - 11, py + 14, 22, 10, 5); ctx.fill(); // LIVE muted: banner is the one saturated focal
    ctx.fillStyle = '#fff'; ctx.font = '900 7.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('LIVE', px, py + 21.5);
  }
  // boss prop by phase: clipboard (hygiene) -> ledger book (audit) ->
  // raised dawn stamp (final taste); appearance tracks the phase rule
  if (cust.type === 'boss' && cust.bossPhase === 1) {
    ctx.fillStyle = '#31456e'; rr(ctx, -48, 0, 34, 44, 3); ctx.fill(); // ledger cover
    ctx.fillStyle = '#f4ecd8'; rr(ctx, -44, 4, 26, 36, 2); ctx.fill();
    ctx.strokeStyle = '#8a93a5'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-41, 11 + i * 6.4); ctx.lineTo(-24, 11 + i * 6.4); ctx.stroke(); }
    ctx.fillStyle = '#ffd93d'; circle(ctx, -31, 36, 5); ctx.fill(); // taxed gold coin
    ctx.fillStyle = '#8a5a10'; ctx.font = '900 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('g', -31, 38.6);
  } else if (cust.type === 'boss' && cust.bossPhase === 2) {
    ctx.save(); ctx.translate(54, -32); ctx.rotate(-0.16 + Math.sin(t * 2.6 + look) * 0.04); // stamp raised, about to land
    ctx.fillStyle = '#8a5a34'; rr(ctx, -5, -22, 10, 20, 4); ctx.fill(); // handle
    circle(ctx, 0, -24, 7); ctx.fill();
    ctx.fillStyle = '#c73e4e'; rr(ctx, -17, -3, 34, 12, 3); ctx.fill(); // stamp head
    ctx.fillStyle = '#fff3df'; ctx.font = '900 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PASS', 0, 5.6);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,120,120,0.65)'; ctx.lineWidth = 2; // seal ring waiting below
    ellipse(ctx, 54, -2, 19, 6); ctx.stroke();
  } else if (cust.type === 'boss') {
    ctx.fillStyle = '#8a5a34'; rr(ctx, -46, 2, 30, 40, 3); ctx.fill();
    ctx.fillStyle = '#f4ecd8'; rr(ctx, -43, 6, 24, 32, 2); ctx.fill();
    ctx.strokeStyle = '#8a93a5'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-39, 14 + i * 7); ctx.lineTo(-23, 14 + i * 7); ctx.stroke(); }
    // ticked inspection rows: the checklist is being worked, not blank
    ctx.strokeStyle = '#3fae62'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-42, 12 + i * 7); ctx.lineTo(-40.4, 14.4 + i * 7); ctx.lineTo(-37.4, 9.6 + i * 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#c73e4e'; circle(ctx, -31, 34, 4); ctx.fill();
  }

  // archetype props: who they are reads before the intent card does
  if (cust.type === 'nurse') {
    ctx.fillStyle = '#f4f7ff'; rr(ctx, 10 * build, -18, 15, 15, 3); ctx.fill();
    ctx.fillStyle = '#d94f5e'; ctx.fillRect(15.5 * build, -16, 4, 11); ctx.fillRect(12 * build, -12.5, 11, 4);
  } else if (cust.type === 'sailor') {
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath(); ctx.moveTo(-18, -27); ctx.lineTo(18, -27); ctx.lineTo(8, -8); ctx.lineTo(-8, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#315a9e'; ctx.lineWidth = 3; ctx.stroke();
  } else if (cust.type === 'baker') {
    ctx.fillStyle = '#fff6e8'; rr(ctx, -13, -30, 26, 12, 6); ctx.fill();
    circle(ctx, -8, -31, 8); ctx.fill(); circle(ctx, 7, -32, 9); ctx.fill();
  } else if (cust.type === 'monk') {
    ctx.fillStyle = '#7a4a22';
    for (let i = 0; i < 7; i++) { const a = -0.7 + i * 0.23; circle(ctx, Math.sin(a) * 15, -14 + Math.cos(a) * 13, 2.6); ctx.fill(); }
  } else if (cust.type === 'gambler') {
    ctx.save(); ctx.translate(38 * build, 18); ctx.rotate(-0.28 + Math.sin(t * 3 + look) * 0.05);
    ctx.fillStyle = '#fff8ea'; rr(ctx, -8, -13, 16, 24, 3); ctx.fill();
    ctx.fillStyle = '#c73e4e'; circle(ctx, 0, -2, 4); ctx.fill(); ctx.restore();
  } else if (cust.type === 'busker') {
    ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-24 * build, -20); ctx.lineTo(24 * build, 28); ctx.stroke();
    ctx.fillStyle = '#a96b32'; ellipse(ctx, 24 * build, 30, 17, 13); ctx.fill();
    ctx.fillStyle = '#3a2415'; circle(ctx, 24 * build, 30, 5.5); ctx.fill();
  } else if (cust.type === 'spicefan') {
    // chili necklace + sweat: the Spice Hunter reads before the intent does
    ctx.strokeStyle = 'rgba(70,40,20,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -18, 15, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.22 + i * 0.14);
      const cx2 = Math.cos(a) * 15, cy2 = -18 + Math.sin(a) * 15;
      ctx.fillStyle = i % 2 ? '#c92a1d' : '#e04a32';
      ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(a - Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-3, -2); ctx.quadraticCurveTo(4, 2, 1, 9);
      ctx.quadraticCurveTo(-3, 4, -3, -2); ctx.fill();
      ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(2, -5, 4, -5); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(170,220,255,0.85)';
    for (const [dx, dy] of [[-24, -58], [24, -62], [19, -44]]) {
      ctx.beginPath(); ctx.moveTo(dx, dy - 5);
      ctx.quadraticCurveTo(dx + 3.4, dy + 2, dx, dy + 4.6);
      ctx.quadraticCurveTo(dx - 3.4, dy + 2, dx, dy - 5); ctx.fill();
    }
  } else if (cust.type === 'student') {
    // backpack strap + book: cheap craving, school-night queue
    ctx.strokeStyle = '#315a9e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18 * build, -22); ctx.lineTo(14 * build, 28); ctx.stroke();
    ctx.fillStyle = '#f4ecd8'; rr(ctx, 22 * build, 8, 17, 23, 2.5); ctx.fill();
    ctx.strokeStyle = '#315a9e'; ctx.lineWidth = 2; rr(ctx, 22 * build, 8, 17, 23, 2.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(70,80,110,0.65)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(25 * build, 15 + i * 5); ctx.lineTo(36 * build, 15 + i * 5); ctx.stroke(); }
  } else if (cust.type === 'auntie') {
    // market tote with greens: she shops the same street she eats on
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(38 * build, 16, 9, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e8d9b8'; rr(ctx, 27 * build, 16, 23, 25, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(122,74,34,0.7)'; ctx.lineWidth = 1.6; rr(ctx, 27 * build, 16, 23, 25, 3); ctx.stroke();
    ctx.fillStyle = '#57b06a';
    for (const dx of [32, 39, 46]) { circle(ctx, dx * build, 13, 5); ctx.fill(); }
  } else if (cust.type === 'driver') {
    // driving cap brim + key ring at the belt
    ctx.fillStyle = '#3a3f4e';
    ellipse(ctx, 8, -68, 17, 4.6); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
    circle(ctx, 24 * build, 34, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(27 * build, 38); ctx.lineTo(32 * build, 45); ctx.stroke();
  } else if (cust.type === 'couple') {
    ctx.fillStyle = 'rgba(255,143,179,0.9)';
    ctx.save(); ctx.translate(34 * build, -6); ctx.rotate(0.12);
    ctx.beginPath(); ctx.moveTo(0, 7);
    ctx.bezierCurveTo(-11, -3, -6, -12, 0, -6);
    ctx.bezierCurveTo(6, -12, 11, -3, 0, 7); ctx.fill(); ctx.restore();
  } else if (cust.type === 'grandpa') {
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(40 * build, 8, 7, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40 * build, 12); ctx.lineTo(42 * build, 78); ctx.stroke();
  } else if (cust.type === 'tourist') {
    // camera on a strap, map corner in hand
    ctx.strokeStyle = 'rgba(30,24,40,0.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-13, -24); ctx.lineTo(8, 2); ctx.lineTo(20, -18); ctx.stroke();
    ctx.fillStyle = '#26222e'; rr(ctx, -3, 0, 24, 16, 3); ctx.fill();
    ctx.fillStyle = '#6d93a5'; circle(ctx, 9, 8, 5.4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4; circle(ctx, 9, 8, 5.4); ctx.stroke();
  } else if (cust.type === 'worker') {
    ctx.fillStyle = '#c9553e'; rr(ctx, 26 * build, 18, 24, 17, 3); ctx.fill();
    ctx.strokeStyle = '#7a2c1e'; ctx.lineWidth = 2; rr(ctx, 26 * build, 18, 24, 17, 3); ctx.stroke();
    ctx.beginPath(); ctx.arc(38 * build, 18, 7, Math.PI, 0); ctx.stroke();
  } else if (cust.type === 'critic') {
    // notebook in the free hand: every bite is being scored
    ctx.fillStyle = '#f4ecd8'; rr(ctx, -46 * build, 10, 19, 25, 2.5); ctx.fill();
    ctx.strokeStyle = '#5a3a6e'; ctx.lineWidth = 2; rr(ctx, -46 * build, 10, 19, 25, 2.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,58,110,0.6)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-42 * build, 17 + i * 6); ctx.lineTo(-31 * build, 17 + i * 6); ctx.stroke(); }
    ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const tapPen = Math.max(0, Math.sin(t * 7 + look)) * 4;
    ctx.beginPath(); ctx.moveTo(34 * build, 28); ctx.lineTo(44 * build, 12 - tapPen); ctx.stroke();
  }
  if (cust.type === 'boss' && cust.mood === 'delighted') {
    // stamp arm: sleeved forearm up, fingers curled round the stamp handle
    const bob = Math.sin(t * 5) * 2.4;
    drawArm(ctx, 26 * build, -14, 48 * build, -30, 46 * build, -52 + bob, '#2c3a66', skin, build, 1, 0.2);
    ctx.save(); ctx.translate(48 * build, -58 + bob); ctx.rotate(-0.22);
    ctx.fillStyle = '#8a5a34'; rr(ctx, -4.5, -13, 9, 15, 3.5); ctx.fill();
    ctx.fillStyle = '#a9713f'; circle(ctx, 0, -14, 6); ctx.fill();
    ctx.fillStyle = '#3fae62'; rr(ctx, -16, 2, 32, 8, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '900 6.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('OK', 0, 8.4);
    ctx.restore();
  }

  // head (slight tilt toward the stall / away when stern)
  const hy = -52;
  // ears + chin shadow ground the head on the neck
  ctx.fillStyle = skin;
  circle(ctx, -21, hy + 3, 5); ctx.fill();
  circle(ctx, 21, hy + 3, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(140,80,50,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(-21, hy + 3, 2.6, -1.2, 1.4); ctx.stroke();
  ctx.beginPath(); ctx.arc(21, hy + 3, 2.6, Math.PI - 1.4, Math.PI + 1.2); ctx.stroke();
  ctx.fillStyle = 'rgba(120,70,45,0.35)';
  ellipse(ctx, 0, hy + 23, 11, 4.5); ctx.fill();
  ctx.fillStyle = skin;
  ellipse(ctx, 0, hy, 21, 24); ctx.fill();
  // cheek light/shade: lantern side bright, far side in soft shadow
  ctx.save();
  ellipse(ctx, 0, hy, 21, 24); ctx.clip();
  const faceGrad = ctx.createLinearGradient(-21, 0, 21, 0);
  faceGrad.addColorStop(0, 'rgba(90,50,35,0.34)'); // face side light: one lantern source
  faceGrad.addColorStop(0.55, 'rgba(90,50,35,0)');
  faceGrad.addColorStop(1, 'rgba(255,205,140,0.34)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(-21, hy - 24, 42, 48);
  // cheek warmth + nose bridge shade: the face has planes, not a flat disc
  ctx.fillStyle = 'rgba(232,130,110,0.20)';
  ellipse(ctx, -12, hy + 8, 6.5, 4); ctx.fill();
  ellipse(ctx, 12, hy + 8, 6.5, 4); ctx.fill();
  ctx.fillStyle = 'rgba(120,70,45,0.16)';
  ellipse(ctx, 0, hy + 12, 3.2, 5); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(24,14,30,0.8)'; ctx.lineWidth = 2.2;
  ellipse(ctx, 0, hy, 21, 24); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,130,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, hy, 21, -0.9, 0.7); ctx.stroke();
  // jawline shade under the chin
  ctx.strokeStyle = 'rgba(140,80,50,0.4)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, hy + 2, 18.5, Math.PI * 0.22, Math.PI * 0.78); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,110,0.35)';
  circle(ctx, -13, hy + 8, 5); ctx.fill();
  circle(ctx, 13, hy + 8, 5); ctx.fill();
  // forehead lantern highlight + nose-bridge shade: face has planes, not a disc
  ctx.fillStyle = 'rgba(255,236,205,0.28)';
  ellipse(ctx, 6, hy - 13, 9, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,55,0.4)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1.5, hy - 2); ctx.quadraticCurveTo(3, hy + 4, 0.5, hy + 7); ctx.stroke();
  // earring + necklace pendant by look: jewellery catches the lantern light
  if (cust.type !== 'boss' && hash(look + 31) > 0.4) {
    ctx.fillStyle = '#ffd93d';
    circle(ctx, -21.5, hy + 10, 2.4); ctx.fill();
    circle(ctx, 21.5, hy + 10, 2.4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,61,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, hy + 20, 11, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
    ctx.fillStyle = `hsl(${(cust.hue ?? 200) + 180} 70% 62%)`;
    circle(ctx, 0, hy + 31, 3.2); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,30,0.6)'; ctx.lineWidth = 1;
    circle(ctx, 0, hy + 31, 3.2); ctx.stroke();
  }
  // hair / hat by look
  const style = Math.floor(hash(look + 4) * 5);
  // hair side volume shadow under the cap line, both sides of the face
  ctx.fillStyle = 'rgba(20,12,18,0.20)';
  ellipse(ctx, -19, hy - 6, 4.6, 13); ctx.fill();
  ellipse(ctx, 19, hy - 6, 4.6, 13); ctx.fill();
  ctx.fillStyle = hair;
  if (cust.type === 'boss') {
    ctx.fillStyle = '#22335c';
    ctx.beginPath(); ctx.arc(0, hy - 6, 22, Math.PI, 0); ctx.fill();
    rr(ctx, -24, hy - 9, 48, 6, 3); ctx.fill();
    ctx.fillStyle = '#ffd93d'; circle(ctx, 0, hy - 18, 4.6); ctx.fill();
  } else if (style === 0) { // cap
    ctx.fillStyle = `hsl(${(cust.hue ?? 0) + 60} 60% 45%)`;
    ctx.beginPath(); ctx.arc(0, hy - 7, 21.5, Math.PI, 0); ctx.fill();
    rr(ctx, 2, hy - 11, 27, 6, 3); ctx.fill();
  } else if (style === 1) { // bun
    ctx.beginPath(); ctx.arc(0, hy - 8, 21.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    circle(ctx, 0, hy - 29, 8.5); ctx.fill();
  } else if (style === 2) { // long sides
    rr(ctx, -24, hy - 24, 10, 46, 5); ctx.fill();
    rr(ctx, 14, hy - 24, 10, 46, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(0, hy - 9, 21.5, Math.PI, 0); ctx.fill();
  } else if (style === 3) { // spiky
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8 - 6, hy - 18);
      ctx.lineTo(i * 8, hy - 34 - hash(look + i) * 6);
      ctx.lineTo(i * 8 + 6, hy - 18);
      ctx.closePath(); ctx.fill();
    }
  } else { // neat sweep
    ctx.beginPath(); ctx.arc(0, hy - 9, 21.5, Math.PI, 0); ctx.fill();
    rr(ctx, -21, hy - 16, 42, 7, 3); ctx.fill();
  }
  if (cust.type === 'critic') { // wide-brim hat
    ctx.fillStyle = '#3a2c4e';
    ellipse(ctx, 0, hy - 17, 33, 7); ctx.fill();
    rr(ctx, -17, hy - 36, 34, 20, 6); ctx.fill();
    ctx.fillStyle = '#c77dff'; rr(ctx, -17, hy - 21, 34, 5, 2); ctx.fill();
  }
  // glasses
  if (hash(look + 6) > 0.62 || cust.type === 'boss' || cust.type === 'critic') {
    ctx.strokeStyle = 'rgba(24,20,30,0.9)'; ctx.lineWidth = 2.2;
    circle(ctx, -8.5, hy + 1, 7.5); ctx.stroke();
    circle(ctx, 8.5, hy + 1, 7.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, hy); ctx.lineTo(1, hy); ctx.stroke();
  }
  // eyes + brows + mouth by mood
  const mood = impatient ? 'angry' : (cust.mood || 'waiting');
  ctx.fillStyle = '#241a14';
  if (mood === 'delighted') {
    ctx.strokeStyle = '#241a14'; ctx.lineWidth = 2.4;
    for (const ex of [-8.5, 8.5]) { ctx.beginPath(); ctx.arc(ex, hy + 2, 4.6, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
  } else {
    const blink = ((t * 0.55 + hash(look + 21)) % 1) > 0.965;
    const gaze = Math.sin(t * 0.9 + look) * 1.15;
    if (blink) {
      ctx.strokeStyle = '#241a14'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
      for (const ex of [-8.5, 8.5]) { ctx.beginPath(); ctx.moveTo(ex - 3.4, hy + 1); ctx.lineTo(ex + 3.4, hy + 1); ctx.stroke(); }
    } else {
      circle(ctx, -8.5 + gaze, hy + 1, 2.5); ctx.fill();
      circle(ctx, 8.5 + gaze, hy + 1, 2.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      circle(ctx, -9.3 + gaze, hy + 0.1, 0.9); ctx.fill();
      circle(ctx, 7.7 + gaze, hy + 0.1, 0.9); ctx.fill();
    }
  }
  // cheek contour + nose + hair shine, same warm light on every face
  ctx.strokeStyle = 'rgba(150,90,60,0.30)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(-7, hy + 7, 9, Math.PI * 0.15, Math.PI * 0.62); ctx.stroke();
  ctx.beginPath(); ctx.arc(7, hy + 7, 9, Math.PI * 0.38, Math.PI * 0.85); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,90,60,0.65)'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(1.5, hy + 3); ctx.quadraticCurveTo(3.4, hy + 7, 0.6, hy + 8.4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,225,180,0.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, hy - 4, 18, Math.PI * 1.18, Math.PI * 1.52); ctx.stroke();
  // hair strands following the head curve
  // hair sheen band: one glossy sweep, same lantern light as the face
  ctx.fillStyle = 'rgba(255,235,205,0.20)';
  ellipse(ctx, -7, hy - 17, 10, 4.6); ctx.fill(); // hair volume sheen
  ctx.strokeStyle = 'rgba(255,230,190,0.55)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, hy - 5, 17.5, Math.PI * 1.24, Math.PI * 1.58); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,200,0.42)'; ctx.lineWidth = 1.9; // hair strands carry volume
  for (const off of [-12, -6, 2, 9]) {
    ctx.beginPath();
    ctx.arc(off * 0.4, hy - 3, 17 - Math.abs(off) * 0.35, Math.PI * 1.22, Math.PI * 1.62);
    ctx.stroke();
  }
  ctx.strokeStyle = '#241a14'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  if (mood === 'angry' || mood === 'stern') {
    ctx.beginPath(); ctx.moveTo(-14, hy - 7); ctx.lineTo(-4, hy - 3.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, hy - 7); ctx.lineTo(4, hy - 3.4); ctx.stroke();
  } else if (mood === 'delighted' || mood === 'pleased') {
    ctx.beginPath(); ctx.arc(-8.5, hy - 2, 5.4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(8.5, hy - 2, 5.4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else { // waiting: soft raised brows, hopeful not blank
    ctx.beginPath(); ctx.moveTo(-14, hy - 6); ctx.quadraticCurveTo(-8.5, hy - 8.6, -3.5, hy - 6.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3.5, hy - 6.4); ctx.quadraticCurveTo(8.5, hy - 8.6, 14, hy - 6); ctx.stroke();
  }
  ctx.beginPath();
  if (mood === 'delighted') {
    ctx.fillStyle = '#7a2e2e';
    ctx.beginPath(); ctx.arc(0, hy + 8, 7.6, Math.PI * 0.08, Math.PI * 0.92); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff9d9d';
    ellipse(ctx, 0, hy + 13.4, 4.4, 2.2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, hy + 8, 8, Math.PI * 0.12, Math.PI * 0.88);
  }
  else if (mood === 'pleased') ctx.arc(0, hy + 7, 6.4, Math.PI * 0.18, Math.PI * 0.82);
  else if (mood === 'angry') ctx.arc(0, hy + 17, 6, Math.PI * 1.15, Math.PI * 1.85);
  else { ctx.moveTo(-4.5, hy + 12); ctx.lineTo(4.5, hy + 12); }
  ctx.stroke();
  ctx.restore();
}

function shadeHsl(h, s, l) { return `hsl(${h} ${s}% ${l}%)`; }

// Steam wisps over a pot; deterministic in t so screenshots look alive.
export function drawSteam(ctx, x, y, w, t, strength = 1) {
  strength = Number.isFinite(strength) ? Math.max(0, Math.min(1.5, strength)) : 1; // forged strength never NaNs a gradient stop
  t = Number.isFinite(t) ? t : 0;
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const f = ((t * 0.24 + hash(i + x) * 1.4) % 1);
    const sx = x + (hash(i + 40) - 0.5) * w * 0.72 + Math.sin(t * 2 + i * 2.4) * 7 * f;
    const sy = y - f * 74;
    const r = 8 + f * 21; // steam puffs have volume, not wisps
    const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
    sg.addColorStop(0, `rgba(255,250,238,${(1 - f) * 0.52 * strength})`);
    sg.addColorStop(0.62, `rgba(255,240,220,${(1 - f) * 0.16 * strength})`);
    sg.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.fillStyle = sg;
    circle(ctx, sx, sy, r); ctx.fill();
    circle(ctx, sx + r * 0.55, sy + 3, r * 0.7); ctx.fill();
    ctx.strokeStyle = `rgba(255,248,235,${(1 - f) * 0.38 * strength})`;
    ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx - 4, sy + 10);
    ctx.quadraticCurveTo(sx + 6, sy - 4, sx - 3, sy - 16); ctx.stroke();
  }
  ctx.restore();
}

export function drawFlames(ctx, x, y, w, t, level) {
  if (level <= 0) return;
  const n = Math.min(9, 3 + level * 2);
  for (let i = 0; i < n; i++) {
    const fx = x - w / 2 + (i + 0.5) * (w / n);
    const hgt = 15 + level * 5 + Math.sin(t * 11 + i * 1.9) * 4.5;
    const grad = ctx.createLinearGradient(0, y, 0, y - hgt);
    grad.addColorStop(0, 'rgba(255,90,40,0.95)');
    grad.addColorStop(0.55, 'rgba(255,160,60,0.9)');
    grad.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - 7, y);
    ctx.quadraticCurveTo(fx - 2, y - hgt * 0.62, fx + Math.sin(t * 9 + i) * 3, y - hgt);
    ctx.quadraticCurveTo(fx + 4, y - hgt * 0.55, fx + 7, y);
    ctx.closePath(); ctx.fill();
  }
}

// One lane pot on the counter. Contents and state are drawn by render.js.
export function drawPot(ctx, laneId, x, y, w, t, heat, closed) {
  const cx = x + w / 2;
  // burner stand
  ctx.fillStyle = '#2c2438';
  rr(ctx, x + 12, y + 46, w - 24, 30, 7); ctx.fill();
  ctx.fillStyle = '#3d3350';
  rr(ctx, x + 12, y + 46, w - 24, 9, 4); ctx.fill();
  drawFlames(ctx, cx, y + 50, w * 0.62, t, closed ? 0 : 1 + Math.min(3, heat));
  if (laneId === 'wok') {
    const grad = ctx.createLinearGradient(0, y, 0, y + 52);
    grad.addColorStop(0, '#5a5f6e'); grad.addColorStop(0.5, '#33363f'); grad.addColorStop(1, '#1e2027');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.quadraticCurveTo(cx, y + 66, x + w - 4, y);
    ctx.quadraticCurveTo(cx, y + 17, x + 4, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.65)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 8); ctx.quadraticCurveTo(cx - 30, y + 34, cx - 58, y + 12); ctx.stroke();
    ctx.strokeStyle = '#14151b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + w - 6, y + 2); ctx.lineTo(x + w + 26, y - 12); ctx.stroke();
    ctx.fillStyle = '#8a5a34'; circle(ctx, x + w + 28, y - 13, 5); ctx.fill();
    // broth surface
    ctx.fillStyle = '#c96a2e';
    ellipse(ctx, cx, y + 3, w * 0.40, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,110,0.75)';
    ellipse(ctx, cx - 14, y + 1, w * 0.16, 4.6); ctx.fill();
  } else if (laneId === 'grill') {
    ctx.fillStyle = '#26222e';
    rr(ctx, x + 2, y - 2, w - 4, 52, 9); ctx.fill();
    // coals
    for (let i = 0; i < 12; i++) {
      const gx = x + 14 + hash(i + 7) * (w - 28);
      const gy = y + 12 + hash(i + 21) * 26;
      ctx.fillStyle = closed ? '#3a3542' : (hash(i + Math.floor(t * 2)) > 0.4 ? '#ff7a33' : '#c94f22');
      circle(ctx, gx, gy, 6 + hash(i) * 4); ctx.fill();
    }
    // skewers resting on the grate
    for (const sx of [x + w * 0.3, x + w * 0.62]) {
      ctx.strokeStyle = '#c9a15e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 26, y + 34); ctx.lineTo(sx + 30, y - 6); ctx.stroke();
      const cols = ['#d96a5e', '#57b06a', '#f2a7a0'];
      cols.forEach((c, k) => {
        ctx.fillStyle = closed ? '#6a6274' : c;
        rr(ctx, sx - 14 + k * 15, y + 22 - k * 10, 15, 11, 4); ctx.fill();
      });
    }
    // grate bars
    ctx.strokeStyle = '#9aa2b2'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const gy = y + 5 + i * 8.4;
      ctx.beginPath(); ctx.moveTo(x + 6, gy); ctx.lineTo(x + w - 6, gy); ctx.stroke();
    }
  } else {
    // bamboo steamer stack for the dessert lane
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const sy = y + 22 - sIdx * 25;
      const grad = ctx.createLinearGradient(0, sy, 0, sy + 27);
      grad.addColorStop(0, '#d9a86c'); grad.addColorStop(1, '#a9783f');
      ctx.fillStyle = grad;
      rr(ctx, x + 14 + sIdx * 5, sy, w - 28 - sIdx * 10, 27, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(110,72,30,0.7)'; ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        const vx = x + 14 + sIdx * 5 + ((w - 28 - sIdx * 10) / 6) * i;
        ctx.beginPath(); ctx.moveTo(vx, sy + 3); ctx.lineTo(vx, sy + 24); ctx.stroke();
      }
    }
    ctx.fillStyle = '#e8c188';
    ellipse(ctx, cx, y - 4, w * 0.36, 11); ctx.fill();
    ctx.fillStyle = '#c99a5b';
    circle(ctx, cx, y - 12, 6); ctx.fill();
    for (const [dx, c] of [[-34, '#ffb3cd'], [-12, '#fff3df'], [12, '#b8e6c8'], [34, '#ffd9a8']]) {
      ctx.fillStyle = closed ? '#8a8296' : c;
      circle(ctx, cx + dx, y - 9, 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      circle(ctx, cx + dx - 3, y - 12, 3); ctx.fill();
    }
  }
  if (!closed) drawSteam(ctx, cx, y - 8, w, t, 1);
  if (closed) {
    ctx.fillStyle = 'rgba(16,14,34,0.55)';
    rr(ctx, x - 4, y - 34, w + 8, 112, 12); ctx.fill();
  }
}
