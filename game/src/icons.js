// Card illustrations: one small procedural drawing per icon id.
// Drawn centred at (x, y) inside a box of half-size s. No image files.

import { rr, circle, ellipse } from './art.js';

export function drawIcon(ctx, icon, x, y, s) {
  if (![x, y, s].every(Number.isFinite) || s <= 0) return; // forged geometry draws nothing, never NaN-poisons the frame
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = s / 30; // unit: icons are designed on a 60x60 grid
  ctx.scale(u, u);
  const fn = Object.hasOwn(ICONS, icon) ? ICONS[icon] : ICONS.bowl; // '__proto__'/'constructor' are not icons
  ctx.fillStyle = 'rgba(8,4,18,0.35)';
  ellipse(ctx, 0, 27, 22, 4.6); ctx.fill();
  fn(ctx);
  // gloss + rim: food reads glossy and lit, not a flat glyph.
  // Specular dot + warm rim + cool counter-rim give every dish volume.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ellipse(ctx, -11, -17, 10, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ellipse(ctx, -14, -19, 3.2, 1.8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.30)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, 0, 27, -2.35, -1.15); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,170,255,0.16)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 27, 0.35, 1.25); ctx.stroke();
  // underside shade: the dish sits in the lantern light, modelled not flat
  ctx.strokeStyle = 'rgba(20,10,26,0.28)'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(0, 1.5, 25.5, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.restore();
}

function bowlBase(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-24, -2);
  ctx.quadraticCurveTo(0, 26, 24, -2);
  ctx.quadraticCurveTo(0, 7, -24, -2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ellipse(ctx, 0, -3, 24, 5.4); ctx.fill();
}
function steamLines(ctx, color = 'rgba(255,255,255,0.75)') {
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  for (const dx of [-11, 0, 11]) {
    ctx.beginPath();
    ctx.moveTo(dx, -12);
    ctx.quadraticCurveTo(dx - 5, -20, dx, -27);
    ctx.stroke();
  }
}
function flameShape(ctx, x, y, h, outer, inner) {
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.42, y);
  ctx.quadraticCurveTo(x - h * 0.4, y - h * 0.55, x, y - h);
  ctx.quadraticCurveTo(x + h * 0.42, y - h * 0.5, x + h * 0.42, y);
  ctx.quadraticCurveTo(x, y + h * 0.16, x - h * 0.42, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.2, y);
  ctx.quadraticCurveTo(x, y - h * 0.52, x + h * 0.2, y);
  ctx.quadraticCurveTo(x, y + h * 0.1, x - h * 0.2, y);
  ctx.closePath(); ctx.fill();
}
function lanternShape(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r * 1.3);
  g.addColorStop(0, '#fff3cf'); g.addColorStop(0.5, color); g.addColorStop(1, color);
  ctx.fillStyle = g;
  ellipse(ctx, x, y, r * 0.82, r); ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,10,0.5)'; ctx.lineWidth = 1.6;
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, r * 0.82 * Math.cos(f * 1.4)), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a16';
  rr(ctx, x - r * 0.34, y - r - 4, r * 0.68, 5, 2); ctx.fill();
  rr(ctx, x - r * 0.34, y + r - 1, r * 0.68, 5, 2); ctx.fill();
}

const ICONS = {
  chili(ctx) {
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(6, -18); ctx.quadraticCurveTo(14, -26, 20, -24); ctx.stroke();
    const g = ctx.createLinearGradient(-14, -18, 16, 24);
    g.addColorStop(0, '#ff6b57'); g.addColorStop(1, '#c92a1d');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(8, -20);
    ctx.quadraticCurveTo(22, -2, 8, 18);
    ctx.quadraticCurveTo(-2, 30, -16, 26);
    ctx.quadraticCurveTo(2, 14, -2, -4);
    ctx.quadraticCurveTo(-4, -16, 8, -20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(3, -12); ctx.quadraticCurveTo(10, 2, 2, 16); ctx.stroke();
  },
  ginger(ctx) {
    ctx.fillStyle = '#e8c188';
    for (const [x, y, r] of [[-11, 8, 13], [4, -4, 15], [14, 12, 11], [-2, 15, 12]]) {
      circle(ctx, x, y, r); ctx.fill();
    }
    ctx.strokeStyle = '#b98a4e'; ctx.lineWidth = 2.4;
    for (const [x, y] of [[-14, 4], [2, -10], [12, 8]]) {
      ctx.beginPath(); ctx.arc(x, y, 7, 0.4, 2.4); ctx.stroke();
    }
    ctx.strokeStyle = '#57b06a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(6, -16); ctx.quadraticCurveTo(12, -26, 20, -27); ctx.stroke();
  },
  scallion(ctx) {
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 ? '#57b06a' : '#3f9e4d'; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(i * 5, 24);
      ctx.quadraticCurveTo(i * 7, 0, i * 10, -24 + Math.abs(i) * 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#eef6e4';
    rr(ctx, -13, 14, 26, 13, 6); ctx.fill();
    ctx.strokeStyle = '#c73e4e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-13, 19); ctx.lineTo(13, 19); ctx.stroke();
  },
  pork(ctx) {
    // A slab of pork belly: skin cap, wavy fat/meat layers, marbling.
    ctx.save();
    rr(ctx, -25, -17, 50, 36, 11); ctx.clip();
    ctx.fillStyle = '#e88a7a'; ctx.fillRect(-25, -17, 50, 36);
    ctx.fillStyle = '#fdf3e3'; ctx.fillRect(-25, -17, 50, 9);
    ctx.fillStyle = '#c95a4a';
    ctx.beginPath();
    ctx.moveTo(-25, -2);
    ctx.quadraticCurveTo(-8, -9, 4, -3);
    ctx.quadraticCurveTo(16, 2, 25, -3);
    ctx.lineTo(25, 7);
    ctx.quadraticCurveTo(8, 13, -6, 7);
    ctx.quadraticCurveTo(-17, 3, -25, 7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7e3c8';
    ctx.beginPath();
    ctx.moveTo(-25, 12);
    ctx.quadraticCurveTo(0, 6, 25, 12);
    ctx.lineTo(25, 19); ctx.lineTo(-25, 19);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
    for (const [x, y] of [[-14, 2], [2, 0], [14, 3]]) {
      ctx.beginPath(); ctx.arc(x, y, 4.6, 0.3, 2.6); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(120,50,35,0.55)'; ctx.lineWidth = 2.4;
    rr(ctx, -25, -17, 50, 36, 11); ctx.stroke();
    ctx.strokeStyle = '#57b06a'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(10, -19); ctx.quadraticCurveTo(17, -27, 24, -26); ctx.stroke();
  },
  squid(ctx) {
    ctx.strokeStyle = '#c9a15e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = '#f4e3d0';
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.quadraticCurveTo(19, -12, 15, 8);
    ctx.quadraticCurveTo(8, 2, 4, 10);
    ctx.quadraticCurveTo(0, 2, -4, 10);
    ctx.quadraticCurveTo(-8, 2, -15, 8);
    ctx.quadraticCurveTo(-19, -12, 0, -27);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e08a6d';
    for (const [x, y] of [[-7, -12], [6, -16], [0, -4], [-4, 2]]) { circle(ctx, x, y, 3.2); ctx.fill(); }
    ctx.fillStyle = '#333';
    circle(ctx, -6, -19, 2.4); ctx.fill(); circle(ctx, 6, -19, 2.4); ctx.fill();
  },
  corn(ctx) {
    ctx.fillStyle = '#57b06a';
    ctx.beginPath(); ctx.moveTo(-6, 26); ctx.quadraticCurveTo(-26, 8, -20, -16);
    ctx.quadraticCurveTo(-8, 2, -2, 20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 26); ctx.quadraticCurveTo(26, 8, 20, -16);
    ctx.quadraticCurveTo(8, 2, 2, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd93d';
    rr(ctx, -11, -26, 22, 48, 10); ctx.fill();
    ctx.fillStyle = '#f0b429';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
      circle(ctx, -6 + c * 6, -19 + r * 7.4, 2.5); ctx.fill();
    }
  },
  egg(ctx) {
    ctx.fillStyle = '#fdf6ec';
    ellipse(ctx, 0, 2, 21, 15); ctx.fill();
    ctx.fillStyle = '#f5a623';
    circle(ctx, 1, 0, 9.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    circle(ctx, -2, -4, 3.2); ctx.fill();
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-19, 8); ctx.quadraticCurveTo(-6, 14, 4, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 12); ctx.quadraticCurveTo(15, 10, 20, 5); ctx.stroke();
  },
  noodle(ctx) {
    bowlBase(ctx, '#2e7f86');
    ctx.strokeStyle = '#f7d774'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-18 + i * 3, -6 - i * 2);
      ctx.quadraticCurveTo(-4, -18 - i * 3, 12, -8 - i * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(8, -26); ctx.lineTo(22, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -27); ctx.lineTo(26, -6); ctx.stroke();
    ctx.fillStyle = '#57b06a'; circle(ctx, -12, -8, 4); ctx.fill();
    ctx.fillStyle = '#ff5252'; circle(ctx, 2, -11, 3.4); ctx.fill();
  },
  tofu(ctx) {
    for (const [x, y, c] of [[-13, 4, '#f7ead0'], [12, 6, '#f2ddba'], [0, -13, '#fdf3df']]) {
      ctx.fillStyle = c;
      rr(ctx, x - 13, y - 12, 26, 25, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(180,140,80,0.55)'; ctx.lineWidth = 2;
      rr(ctx, x - 13, y - 12, 26, 25, 5); ctx.stroke();
    }
    ctx.fillStyle = '#c73e4e';
    for (const [x, y] of [[-4, -18], [5, -10], [0, -14]]) { circle(ctx, x, y, 2.8); ctx.fill(); }
    ctx.fillStyle = '#57b06a'; circle(ctx, 10, -18, 3.4); ctx.fill();
    steamLines(ctx, 'rgba(160,220,160,0.8)');
  },
  mango(ctx) {
    const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, 30);
    g.addColorStop(0, '#ffe08a'); g.addColorStop(0.6, '#ffb347'); g.addColorStop(1, '#f07830');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(24, -18, 20, 8);
    ctx.quadraticCurveTo(16, 27, -4, 25);
    ctx.quadraticCurveTo(-23, 20, -20, -4);
    ctx.quadraticCurveTo(-17, -22, 0, -24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(8, -31, 16, -29); ctx.stroke();
    // mango leaf + sunset blush + scored cheek: fruit, never a plain egg
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath();
    ctx.moveTo(2, -25);
    ctx.quadraticCurveTo(16, -34, 25, -27);
    ctx.quadraticCurveTo(14, -19, 2, -25);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,80,36,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(4, -25); ctx.quadraticCurveTo(14, -28, 23, -27); ctx.stroke();
    const blush = ctx.createRadialGradient(11, 6, 2, 11, 6, 17);
    blush.addColorStop(0, 'rgba(255,110,90,0.55)');
    blush.addColorStop(1, 'rgba(255,110,90,0)');
    ctx.fillStyle = blush; ellipse(ctx, 10, 7, 13, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(190,90,30,0.55)'; ctx.lineWidth = 2;
    for (const off of [-7, 1, 9]) {
      ctx.beginPath(); ctx.moveTo(off - 6, 12); ctx.quadraticCurveTo(off, 19, off + 7, 13); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, -9, -8, 5, 10); ctx.fill();
  },
  taro(ctx) {
    ctx.fillStyle = '#8a6a4a';
    ellipse(ctx, 0, 4, 17, 23); ctx.fill();
    ctx.strokeStyle = 'rgba(70,48,28,0.65)'; ctx.lineWidth = 2.6;
    for (const y of [-8, 2, 12]) {
      ctx.beginPath(); ctx.moveTo(-15, y); ctx.quadraticCurveTo(0, y + 6, 15, y); ctx.stroke();
    }
    ctx.fillStyle = '#cdb4e8';
    ellipse(ctx, 13, 12, 11, 13); ctx.fill();
    ctx.strokeStyle = '#a583c9'; ctx.lineWidth = 2;
    ellipse(ctx, 13, 12, 6.4, 8); ctx.stroke();
    ctx.strokeStyle = '#57b06a'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(-4, -28, -12, -29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -18); ctx.quadraticCurveTo(8, -27, 15, -26); ctx.stroke();
  },
  pepper(ctx) {
    for (const [x, y] of [[-13, 8], [0, -6], [13, 9], [-5, 15], [8, -14]]) {
      ctx.fillStyle = '#7a4a3a'; circle(ctx, x, y, 8); ctx.fill();
      ctx.fillStyle = '#a9714f'; circle(ctx, x - 2.4, y - 2.4, 3.4); ctx.fill();
      ctx.strokeStyle = '#4a2c1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.quadraticCurveTo(x, y + 7, x + 6, y + 3); ctx.stroke();
    }
  },
  fan(ctx) {
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(-24, -14); ctx.quadraticCurveTo(0, -30, 24, -14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b98a1e'; ctx.lineWidth = 2.6;
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.beginPath(); ctx.moveTo(0, 16);
      ctx.lineTo(Math.sin(a) * 27, 16 - Math.cos(a) * 34); ctx.stroke();
    }
    ctx.fillStyle = '#c73e4e'; circle(ctx, 0, -8, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, 27); ctx.stroke();
    flameShape(ctx, 17, 24, 17, '#ff7a33', '#ffd93d');
  },
  flame(ctx) { flameShape(ctx, 0, 24, 50, '#ff6b33', '#ffd93d'); },
  blueflame(ctx) {
    flameShape(ctx, -11, 24, 34, '#2e5aa8', '#7ac2f2');
    flameShape(ctx, 11, 24, 38, '#2e5aa8', '#7ac2f2');
    flameShape(ctx, 0, 25, 54, '#3a7bd5', '#d6f2ff');
  },
  charcoal(ctx) {
    for (const [x, y, r] of [[-13, 13, 11], [3, 16, 13], [16, 11, 10], [-3, 3, 11]]) {
      ctx.fillStyle = '#2c2438'; circle(ctx, x, y, r); ctx.fill();
      ctx.fillStyle = '#ff7a33'; circle(ctx, x - 3, y - 3, r * 0.42); ctx.fill();
    }
    flameShape(ctx, -8, 2, 26, '#ff6b33', '#ffd93d');
    flameShape(ctx, 11, 0, 32, '#ff8a3d', '#ffe9a8');
  },
  pot(ctx) {
    ctx.fillStyle = '#4a4f5e';
    rr(ctx, -23, -8, 46, 30, 7); ctx.fill();
    ctx.fillStyle = '#33363f';
    rr(ctx, -26, -13, 52, 8, 4); ctx.fill();
    ctx.fillStyle = '#c96a2e';
    ellipse(ctx, 0, -12, 21, 4.6); ctx.fill();
    ctx.strokeStyle = '#22242c'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(-23, 2); ctx.quadraticCurveTo(-31, 6, -23, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(23, 2); ctx.quadraticCurveTo(31, 6, 23, 12); ctx.stroke();
    steamLines(ctx);
  },
  wok(ctx) {
    ctx.fillStyle = '#33363f';
    ctx.beginPath();
    ctx.moveTo(-26, -8);
    ctx.quadraticCurveTo(0, 28, 26, -8);
    ctx.quadraticCurveTo(0, 4, -26, -8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#14151b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(24, -8); ctx.lineTo(31, -19); ctx.stroke();
    ctx.fillStyle = '#c96a2e';
    ellipse(ctx, 0, -8, 22, 5.4); ctx.fill();
    ctx.fillStyle = '#ff5252'; circle(ctx, -9, -9, 3.6); ctx.fill();
    ctx.fillStyle = '#57b06a'; circle(ctx, 6, -10, 3.6); ctx.fill();
    flameShape(ctx, 0, 27, 16, '#ff6b33', '#ffd93d');
    steamLines(ctx);
  },
  oil(ctx) {
    ctx.fillStyle = '#7a2c1e';
    rr(ctx, -11, -8, 22, 34, 6); ctx.fill();
    ctx.fillStyle = '#c73e2e';
    rr(ctx, -11, 2, 22, 24, 6); ctx.fill();
    ctx.fillStyle = '#3a2c20'; rr(ctx, -6, -19, 12, 12, 3); ctx.fill();
    ctx.fillStyle = '#fdf3df'; rr(ctx, -8, 6, 16, 13, 3); ctx.fill();
    ctx.fillStyle = '#c92a1d'; circle(ctx, 0, 12.5, 4.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; rr(ctx, -8, -4, 4, 26, 2); ctx.fill();
  },
  glaze(ctx) {
    ctx.fillStyle = '#fdf3df';
    rr(ctx, -12, -6, 24, 32, 7); ctx.fill();
    ctx.fillStyle = '#f0a840';
    rr(ctx, -12, 8, 24, 18, 7); ctx.fill();
    ctx.fillStyle = '#c73e4e'; rr(ctx, -8, -17, 16, 12, 3); ctx.fill();
    ctx.strokeStyle = '#f0a840'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.quadraticCurveTo(20, -2, 15, 10); ctx.stroke();
    circle(ctx, 15, 14, 3.6); ctx.fillStyle = '#f0a840'; ctx.fill();
  },
  spice(ctx) {
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.moveTo(-20, 4); ctx.quadraticCurveTo(0, 28, 20, 4);
    ctx.quadraticCurveTo(0, 11, -20, 4); ctx.closePath(); ctx.fill();
    const cols = ['#c73e2e', '#e8b13c', '#57b06a', '#8a4a7a', '#f07830'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      circle(ctx, -13 + i * 6.6, -2 - (i % 2) * 5, 6.4); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 7; i++) { circle(ctx, -16 + i * 5.4, -16 - (i % 3) * 4, 1.7); ctx.fill(); }
  },
  pickle(ctx) {
    ctx.fillStyle = 'rgba(190,230,255,0.4)';
    rr(ctx, -15, -20, 30, 46, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(220,245,255,0.8)'; ctx.lineWidth = 2.6;
    rr(ctx, -15, -20, 30, 46, 6); ctx.stroke();
    ctx.fillStyle = '#c73e4e'; rr(ctx, -16, -26, 32, 8, 3); ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#57b06a' : '#3f9e4d';
      ellipse(ctx, -8 + (i % 2) * 16, -8 + Math.floor(i / 2) * 19, 7, 10); ctx.fill();
    }
    ctx.fillStyle = '#ff5252'; circle(ctx, 6, 16, 3.4); ctx.fill();
  },
  soy(ctx) {
    ctx.fillStyle = '#2c1a12';
    rr(ctx, -10, -4, 20, 30, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-4, -18); ctx.lineTo(4, -18); ctx.lineTo(6, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b13c'; rr(ctx, -5, -24, 10, 7, 2); ctx.fill();
    ctx.fillStyle = '#fdf3df'; rr(ctx, -8, 4, 16, 14, 3); ctx.fill();
    ctx.fillStyle = '#2c1a12';
    ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SOY', 0, 15);
  },
  mint(ctx) {
    for (const [x, y, a] of [[-12, 4, -0.7], [0, -8, 0], [12, 4, 0.7], [-6, 13, -0.3], [7, 13, 0.3]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = '#3fae6a';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(10, -4, 0, 14);
      ctx.quadraticCurveTo(-10, -4, 0, -15);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 11); ctx.stroke();
      ctx.restore();
    }
  },
  bowl(ctx) { ICONS.noodle(ctx); },
  skewer(ctx) {
    for (const dx of [-13, 0, 13]) {
      ctx.strokeStyle = '#c9a15e'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(dx, 27); ctx.lineTo(dx, -26); ctx.stroke();
      const cols = ['#d96a5e', '#57b06a', '#f2a7a0', '#e8b13c'];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        rr(ctx, dx - 7.4, -24 + i * 11.4, 14.8, 10, 4); ctx.fill();
      });
    }
    flameShape(ctx, 0, 29, 13, '#ff6b33', '#ffd93d');
  },
  platter(ctx) {
    ctx.fillStyle = '#dfe6f2';
    ellipse(ctx, 0, 10, 27, 10); ctx.fill();
    ctx.fillStyle = '#b9c4d8';
    ellipse(ctx, 0, 12, 27, 8); ctx.fill();
    // three food mounds under the lanterns: noodles, greens, sliced meat
    ctx.fillStyle = '#f2d492'; ellipse(ctx, -14, 4, 12, 7); ctx.fill();
    ctx.strokeStyle = '#d9a84e'; ctx.lineWidth = 1.8;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 4, -1); ctx.quadraticCurveTo(-12 + i * 4, 4, -14 + i * 4, 8); ctx.stroke(); }
    ctx.fillStyle = '#57b06a'; ellipse(ctx, 0, 2, 12, 7.5); ctx.fill();
    ctx.fillStyle = '#7ed492';
    for (const [x, y] of [[-6, -1], [2, -3], [7, 2], [-2, 4]]) { circle(ctx, x, y, 3.4); ctx.fill(); }
    ctx.fillStyle = '#c96a5e'; ellipse(ctx, 15, 4, 11, 6.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,200,0.8)'; ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(15 + i * 6, -1); ctx.lineTo(13 + i * 6, 8); ctx.stroke(); }
    lanternShape(ctx, -14, -11, 10, '#ff5a47');
    lanternShape(ctx, 0, -18, 11.4, '#ffb347');
    lanternShape(ctx, 14, -11, 10, '#ff8fb3');
    ctx.fillStyle = '#57b06a';
    for (const x of [-18, -6, 7, 18]) { circle(ctx, x, 7, 3.6); ctx.fill(); }
  },
  soup(ctx) {
    bowlBase(ctx, '#c77dff');
    ctx.fillStyle = '#f0c98a'; // golden broth surface, not pale egg white
    ellipse(ctx, 0, -4, 21, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.65)';
    ellipse(ctx, -7, -5, 9, 2.2); ctx.fill();
    ctx.fillStyle = '#cdb4e8';
    for (const [x, r] of [[-11, 5.4], [1, 6.4], [12, 5]]) { circle(ctx, x, -6, r); ctx.fill(); }
    ctx.fillStyle = '#ff8fb3'; circle(ctx, 1, -8, 2.6); ctx.fill();
    // spoon resting in the bowl + scallion flecks: soup with a utensil
    ctx.strokeStyle = '#d8dee8'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(9, -8); ctx.lineTo(23, -25); ctx.stroke();
    ctx.fillStyle = '#e8eef6'; ellipse(ctx, 7, -6, 6, 3.6); ctx.fill();
    ctx.strokeStyle = 'rgba(110,125,145,0.8)'; ctx.lineWidth = 1.4;
    ellipse(ctx, 7, -6, 6, 3.6); ctx.stroke();
    ctx.fillStyle = '#3f9e4d';
    for (const [x, y] of [[-15, -3], [-4, -7], [14, -2], [5, -1]]) { circle(ctx, x, y, 1.9); ctx.fill(); }
    steamLines(ctx);
  },
  cornribs(ctx) {
    for (const a of [-0.5, 0, 0.5]) {
      ctx.save(); ctx.rotate(a); ctx.translate(0, 6);
      ctx.fillStyle = '#ffd93d';
      rr(ctx, -6.4, -26, 12.8, 34, 6); ctx.fill();
      ctx.fillStyle = '#c96a2e';
      for (let i = 0; i < 4; i++) { circle(ctx, 0, -19 + i * 8.4, 2.7); ctx.fill(); }
      ctx.restore();
    }
    flameShape(ctx, 0, 28, 15, '#ff6b33', '#ffd93d');
  },
  dumpling(ctx) {
    ctx.fillStyle = '#d9a86c';
    ellipse(ctx, 0, 16, 26, 8); ctx.fill();
    for (const [x, y] of [[-13, 4], [12, 5], [0, -8]]) {
      ctx.fillStyle = '#fdf3df';
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 8);
      ctx.quadraticCurveTo(x, y - 15, x + 14, y + 8);
      ctx.quadraticCurveTo(x, y + 13, x - 14, y + 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(217,168,108,0.35)';
      ctx.beginPath(); ctx.moveTo(x - 14, y + 8);
      ctx.quadraticCurveTo(x, y + 13, x + 14, y + 8);
      ctx.quadraticCurveTo(x, y + 11, x - 14, y + 8); ctx.fill();
      ctx.strokeStyle = '#d9b98a'; ctx.lineWidth = 2.2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 5, y - 8 + Math.abs(i) * 2.4);
        ctx.lineTo(x + i * 5, y - 1 + Math.abs(i) * 2);
        ctx.stroke();
      }
    }
    steamLines(ctx);
  },
  bigwok(ctx) { ICONS.wok(ctx); },
  burner(ctx) {
    ctx.fillStyle = '#33363f';
    rr(ctx, -22, 8, 44, 15, 5); ctx.fill();
    ctx.strokeStyle = '#9aa2b2'; ctx.lineWidth = 3.4;
    for (const dx of [-13, 0, 13]) { ctx.beginPath(); ctx.moveTo(dx, 8); ctx.lineTo(dx, 1); ctx.stroke(); }
    flameShape(ctx, -12, 4, 24, '#3a7bd5', '#aee6ff');
    flameShape(ctx, 0, 3, 30, '#3a7bd5', '#d6f2ff');
    flameShape(ctx, 12, 4, 24, '#3a7bd5', '#aee6ff');
    ctx.fillStyle = '#c73e4e'; circle(ctx, 15, 15.5, 3.6); ctx.fill();
  },
  neon(ctx) {
    ctx.save();
    ctx.shadowColor = '#ff5a8a'; ctx.shadowBlur = 13;
    ctx.strokeStyle = '#ffb3cd'; ctx.lineWidth = 3.6;
    rr(ctx, -24, -17, 48, 34, 9); ctx.stroke();
    ctx.fillStyle = '#ffe3ef';
    ctx.font = '700 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MENU', 0, 6);
    ctx.restore();
  },
  icebox(ctx) {
    ctx.fillStyle = '#bfe3f2';
    rr(ctx, -19, -24, 38, 50, 6); ctx.fill();
    ctx.strokeStyle = '#7ab5cc'; ctx.lineWidth = 3;
    rr(ctx, -19, -24, 38, 50, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-19, -6); ctx.lineTo(19, -6); ctx.stroke();
    ctx.fillStyle = '#5a8aa0';
    rr(ctx, 11, -19, 4.4, 9, 2); ctx.fill();
    rr(ctx, 11, 0, 4.4, 13, 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
    for (const a of [0, 1.05, 2.1]) {
      ctx.beginPath();
      ctx.moveTo(-8 - Math.cos(a) * 7, 12 - Math.sin(a) * 7);
      ctx.lineTo(-8 + Math.cos(a) * 7, 12 + Math.sin(a) * 7);
      ctx.stroke();
    }
  },
  cat(ctx) {
    ctx.fillStyle = '#fdf6ec';
    ellipse(ctx, 0, 9, 17, 18); ctx.fill();
    circle(ctx, 0, -13, 14.5); ctx.fill();
    for (const dx of [-10, 10]) {
      ctx.beginPath();
      ctx.moveTo(dx - 5, -22); ctx.lineTo(dx, -33); ctx.lineTo(dx + 6, -21);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb3cd';
      ctx.beginPath();
      ctx.moveTo(dx - 2.4, -23); ctx.lineTo(dx, -29); ctx.lineTo(dx + 3, -22);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fdf6ec';
    }
    ctx.strokeStyle = '#fdf6ec'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(14, 2); ctx.quadraticCurveTo(25, -8, 21, -22); ctx.stroke();
    ctx.fillStyle = '#333';
    circle(ctx, -5.4, -14, 2); ctx.fill(); circle(ctx, 5.4, -14, 2); ctx.fill();
    ctx.strokeStyle = '#c73e4e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-9, -3); ctx.quadraticCurveTo(0, 2, 9, -3); ctx.stroke();
    ctx.fillStyle = '#ffd93d'; circle(ctx, 0, 3, 4.6); ctx.fill();
    ctx.fillStyle = '#f7d774';
    ellipse(ctx, 0, 16, 10, 7.4); ctx.fill();
    ctx.fillStyle = '#8a5a16';
    ctx.font = '700 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('LUCK', 0, 19.5);
  },
  stool(ctx) {
    ctx.fillStyle = '#2e7fa8';
    ctx.beginPath();
    ctx.moveTo(-17, -4); ctx.lineTo(-12, 25); ctx.lineTo(-5, 25); ctx.lineTo(-5, 2);
    ctx.lineTo(5, 2); ctx.lineTo(5, 25); ctx.lineTo(12, 25); ctx.lineTo(17, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f9db8';
    rr(ctx, -22, -15, 44, 12, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    rr(ctx, -22, -15, 44, 4.4, 2); ctx.fill();
  },
  ladle(ctx) {
    ctx.strokeStyle = '#b98a4e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(14, -26); ctx.lineTo(-4, 8); ctx.stroke();
    ctx.fillStyle = '#d9a86c';
    ellipse(ctx, -9, 15, 15, 11); ctx.fill();
    ctx.fillStyle = '#c96a2e';
    ellipse(ctx, -9, 13, 11.4, 7.6); ctx.fill();
  },
  lantern(ctx) { lanternShape(ctx, 0, 2, 21, '#ff5a47'); },
  lamps(ctx) {
    lanternShape(ctx, -16, 6, 13, '#ff5a47');
    lanternShape(ctx, 0, -7, 15, '#ffb347');
    lanternShape(ctx, 16, 6, 13, '#ff8fb3');
  },
  menu(ctx) {
    ctx.fillStyle = '#fdf3df';
    rr(ctx, -16, -25, 32, 50, 4); ctx.fill();
    ctx.fillStyle = '#c73e4e';
    rr(ctx, -16, -25, 32, 11, 4); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MENU', 0, -16.5);
    ctx.strokeStyle = '#b9a888'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-11, -6 + i * 8.4); ctx.lineTo(5, -6 + i * 8.4); ctx.stroke();
      ctx.fillStyle = '#c96a2e'; circle(ctx, 11, -6 + i * 8.4, 2.2); ctx.fill();
    }
  },
  jar(ctx) {
    ctx.fillStyle = '#a9603c';
    ctx.beginPath();
    ctx.moveTo(-9, -16);
    ctx.quadraticCurveTo(-22, -4, -18, 14);
    ctx.quadraticCurveTo(-14, 27, 0, 27);
    ctx.quadraticCurveTo(14, 27, 18, 14);
    ctx.quadraticCurveTo(22, -4, 9, -16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4226'; rr(ctx, -11, -22, 22, 8, 3); ctx.fill();
    ctx.fillStyle = '#fdf3df'; rr(ctx, -9, 2, 18, 14, 3); ctx.fill();
    ctx.fillStyle = '#a9603c';
    ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('F+', 0, 13);
  },
  sticks(ctx) {
    ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(-18, -26); ctx.lineTo(4, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -27); ctx.lineTo(12, 17); ctx.stroke();
    ctx.fillStyle = '#fdf3df';
    circle(ctx, 8, 19, 8); ctx.fill();
    ctx.fillStyle = '#57b06a'; circle(ctx, 8, 19, 3.6); ctx.fill();
  },
  tarp(ctx) {
    ctx.fillStyle = '#2e7f86';
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.quadraticCurveTo(0, -26, 26, 2);
    ctx.quadraticCurveTo(13, -6, 0, 2);
    ctx.quadraticCurveTo(-13, -6, -26, 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 26); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,210,255,0.85)'; ctx.lineWidth = 2.6;
    for (const x of [-20, -8, 9, 21]) {
      ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x - 3, 19); ctx.stroke();
    }
  },
  scale(ctx) {
    ctx.strokeStyle = '#b98a4e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-22, -17); ctx.lineTo(22, -17); ctx.stroke();
    for (const dx of [-22, 22]) {
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(dx, -17); ctx.lineTo(dx - 8, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx, -17); ctx.lineTo(dx + 8, 2); ctx.stroke();
      ctx.fillStyle = '#d9a86c';
      ctx.beginPath();
      ctx.moveTo(dx - 11, 2); ctx.quadraticCurveTo(dx, 13, dx + 11, 2);
      ctx.quadraticCurveTo(dx, 6.4, dx - 11, 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8a5a34';
    rr(ctx, -13, 20, 26, 6, 3); ctx.fill();
    ctx.fillStyle = '#ffd93d'; circle(ctx, 0, -25, 4.6); ctx.fill();
  },
  sugar(ctx) {
    ctx.fillStyle = 'rgba(255,220,235,0.55)';
    rr(ctx, -15, -12, 30, 38, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    rr(ctx, -15, 6, 30, 20, 7); ctx.fill();
    ctx.fillStyle = '#ff8fb3'; rr(ctx, -16, -20, 32, 9, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4;
    rr(ctx, -15, -12, 30, 38, 7); ctx.stroke();
  },
  rope(ctx) {
    ctx.strokeStyle = '#c73e4e'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-25, -14);
    ctx.quadraticCurveTo(0, 8, 25, -14);
    ctx.stroke();
    for (const dx of [-25, 25]) {
      ctx.fillStyle = '#e8b13c';
      rr(ctx, dx - 3.4, -20, 6.8, 44, 3); ctx.fill();
      circle(ctx, dx, -22, 5.4); ctx.fill();
    }
  },
  thermos(ctx) {
    ctx.fillStyle = '#c73e4e';
    rr(ctx, -13, -14, 26, 40, 8); ctx.fill();
    ctx.fillStyle = '#e8e2d4'; rr(ctx, -10, -25, 20, 12, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    rr(ctx, -9, -8, 5, 28, 2.4); ctx.fill();
    ctx.fillStyle = '#fdf3df'; circle(ctx, 3, 8, 7.4); ctx.fill();
    ctx.fillStyle = '#c73e4e';
    ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('TEA', 3, 11.4);
  },
  shrimp(ctx) {
    // curled river shrimp: segmented shell, tail fan, antennae, legs
    ctx.strokeStyle = '#e07a4e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, -20); ctx.quadraticCurveTo(24, -30, 30, -24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -22); ctx.quadraticCurveTo(16, -32, 25, -30); ctx.stroke();
    const segs = [[14,-16,10],[4,-20,11],[-7,-17,11],[-15,-8,10],[-17,3,9],[-12,13,8],[-3,19,7]];
    segs.forEach(([x,y,r],i)=>{
      const g=ctx.createRadialGradient(x-3,y-4,2,x,y,r+3);
      g.addColorStop(0,'#ffd9c4'); g.addColorStop(0.55,'#f29a72'); g.addColorStop(1,'#d95f38');
      ctx.fillStyle=g; circle(ctx,x,y,r); ctx.fill();
      ctx.strokeStyle='rgba(150,60,30,0.55)'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.arc(x,y,r-1.5,0.5,2.5); ctx.stroke();
    });
    ctx.fillStyle='#e86a42';
    for (const a of [-0.6,0,0.6]) { ctx.save(); ctx.translate(3,22); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(7,8,3,17); ctx.quadraticCurveTo(-3,9,0,0); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle='#c95a34'; ctx.lineWidth=2.2;
    for (const [x,y] of [[-12,10],[-5,16],[3,19]]) {
      ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x-4,y+8,x-9,y+11); ctx.stroke(); }
    ctx.fillStyle='#2b1a12'; circle(ctx,17,-19,2.8); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.85)'; circle(ctx,16,-20,1); ctx.fill();
    steamLines(ctx,'rgba(255,220,190,0.65)');
  },
  dragonfruit(ctx) {
    const g=ctx.createRadialGradient(-8,-12,4,0,0,32);
    g.addColorStop(0,'#ff8fb3'); g.addColorStop(0.6,'#e83e7a'); g.addColorStop(1,'#b81f57');
    ctx.fillStyle=g; ellipse(ctx,0,2,20,25); ctx.fill();
    ctx.fillStyle='#57b06a';
    for (const [x,y,a] of [[-17,-12,-0.8],[17,-12,0.8],[-20,4,-1.2],[20,4,1.2],[-13,19,-0.5],[13,19,0.5],[0,-25,0]]) {
      ctx.save(); ctx.translate(x,y); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(7,-9,2,-17); ctx.quadraticCurveTo(-5,-8,0,0); ctx.fill(); ctx.restore(); }
    ctx.fillStyle='#fff6fa'; ellipse(ctx,0,4,13.5,18); ctx.fill();
    ctx.fillStyle='#3a2430';
    for (let i=0;i<26;i++){ const x=Math.sin(i*2.7)*10, y=4+Math.cos(i*1.9)*14; circle(ctx,x,y,1.25); ctx.fill(); }
    ctx.fillStyle='rgba(255,255,255,0.55)'; ellipse(ctx,-8,-12,4,9); ctx.fill();
  },
  lychee(ctx) {
    bowlBase(ctx,'#7a4a8a');
    for (const [x,y] of [[-13,-8],[0,-15],[13,-8],[-6,-2],[7,-2]]) {
      const g=ctx.createRadialGradient(x-3,y-4,2,x,y,12);
      g.addColorStop(0,'#ffb3a0'); g.addColorStop(1,'#c73e4e');
      ctx.fillStyle=g; circle(ctx,x,y,10.5); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.5)';
      for (let i=0;i<7;i++) circle(ctx,x+Math.sin(i*2.4)*6,y+Math.cos(i*2.1)*6,1.5),ctx.fill();
      ctx.fillStyle='#fff3df'; circle(ctx,x+3,y+4,4.6); ctx.fill();
    }
    ctx.strokeStyle='#3f9e4d'; ctx.lineWidth=3.4;
    ctx.beginPath(); ctx.moveTo(0,-22); ctx.quadraticCurveTo(8,-30,17,-28); ctx.stroke();
    steamLines(ctx,'rgba(255,220,235,0.6)');
  },
  sparkler(ctx) {
    ctx.strokeStyle='#8a93a5'; ctx.lineWidth=3.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-14,27); ctx.lineTo(4,-6); ctx.stroke();
    ctx.save(); ctx.translate(7,-13);
    ctx.shadowColor='#ffd93d'; ctx.shadowBlur=14;
    flameShape(ctx,0,8,26,'#ff8a3d','#fff3b0');
    ctx.restore();
    ctx.strokeStyle='#ffe9a8'; ctx.lineWidth=2.4;
    for (let i=0;i<12;i++){ const a=i/12*Math.PI*2, r1=13+(i%3)*4;
      ctx.beginPath(); ctx.moveTo(7+Math.cos(a)*7,-13+Math.sin(a)*7);
      ctx.lineTo(7+Math.cos(a)*r1,-13+Math.sin(a)*r1); ctx.stroke();
      ctx.fillStyle='#fff3b0'; circle(ctx,7+Math.cos(a)*(r1+3),-13+Math.sin(a)*(r1+3),1.9); ctx.fill(); }
  },
  stickyrice(ctx) {
    ctx.fillStyle='#dfe6f2'; ellipse(ctx,0,15,27,10); ctx.fill();
    ctx.fillStyle='#b9c4d8'; ellipse(ctx,0,17,27,8); ctx.fill();
    ctx.fillStyle='#fffaf0';
    ellipse(ctx,-11,6,15,10); ctx.fill();
    ctx.fillStyle='rgba(220,205,180,0.8)';
    for (let i=0;i<12;i++) ellipse(ctx,-20+(i%4)*6,2+Math.floor(i/4)*5,2.6,1.5),ctx.fill();
    for (let i=0;i<3;i++){ const x=6+i*8;
      const g=ctx.createLinearGradient(x, -14, x, 12);
      g.addColorStop(0,'#ffe08a'); g.addColorStop(1,'#f07830');
      ctx.fillStyle=g; rr(ctx,x,-13+i*2,8,24,4); ctx.fill();
      ctx.strokeStyle='rgba(190,100,30,0.6)'; ctx.lineWidth=1.4;
      for (let j=0;j<3;j++){ ctx.beginPath(); ctx.moveTo(x+1,-6+i*2+j*7); ctx.lineTo(x+7,-6+i*2+j*7); ctx.stroke(); } }
    ctx.fillStyle='rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(-24,-2); ctx.quadraticCurveTo(-4,-14,16,-6);
    ctx.quadraticCurveTo(0,2,-24,-2); ctx.fill();
    ctx.fillStyle='#57b06a'; circle(ctx,17,-10,3.4); ctx.fill();
    steamLines(ctx);
  },
  coconut(ctx) {
    ctx.fillStyle='#6e4525';
    ctx.beginPath(); ctx.arc(0,2,24,Math.PI*0.08,Math.PI*0.92); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#8a5a34'; ellipse(ctx,0,-4,24,7); ctx.fill();
    ctx.fillStyle='#fffaf0'; ellipse(ctx,0,-5,20,5.4); ctx.fill();
    ctx.strokeStyle='#ff5a8a'; ctx.lineWidth=4.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(8,-7); ctx.lineTo(19,-27); ctx.stroke();
    ctx.strokeStyle='#57b06a'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(-6,-8); ctx.quadraticCurveTo(-16,-20,-25,-19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2,-9); ctx.quadraticCurveTo(-6,-23,-15,-27); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.35)'; ellipse(ctx,-13,9,5,9); ctx.fill();
  },
  mushroom(ctx) {
    for (const [x,y,s] of [[-13,8,0.82],[9,2,1.05],[16,15,0.66]]) {
      ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
      ctx.fillStyle='#f2e3c8'; rr(ctx,-6,-2,12,24,5); ctx.fill();
      ctx.strokeStyle='rgba(160,120,70,0.6)'; ctx.lineWidth=1.6;
      for (const dx of [-3,2]){ ctx.beginPath(); ctx.moveTo(dx,2); ctx.lineTo(dx,19); ctx.stroke(); }
      const g=ctx.createLinearGradient(0,-24,0,2);
      g.addColorStop(0,'#a9713f'); g.addColorStop(1,'#6e4525');
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.moveTo(-17,0); ctx.quadraticCurveTo(-15,-22,0,-24);
      ctx.quadraticCurveTo(15,-22,17,0); ctx.quadraticCurveTo(0,6,-17,0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(60,36,18,0.7)'; ctx.lineWidth=2;
      for (const dx of [-9,-3,4,10]){ ctx.beginPath(); ctx.moveTo(dx,-16+Math.abs(dx)); ctx.lineTo(dx*1.25,-2); ctx.stroke(); }
      ctx.fillStyle='rgba(255,235,200,0.65)'; ellipse(ctx,-6,-16,5,3); ctx.fill();
      ctx.restore(); }
    steamLines(ctx,'rgba(255,230,200,0.55)');
  },
  basil(ctx) {
    ctx.strokeStyle='#2e7a44'; ctx.lineWidth=3.6; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(0,26); ctx.quadraticCurveTo(-2,4,0,-20); ctx.stroke();
    for (const [x,y,a] of [[-13,-8,-0.85],[13,-8,0.85],[-15,7,-1.05],[15,7,1.05],[-9,-19,-0.45],[9,-19,0.45],[0,-24,0]]) {
      ctx.save(); ctx.translate(x,y); ctx.rotate(a);
      const g=ctx.createLinearGradient(0,-14,0,12);
      g.addColorStop(0,'#57c785'); g.addColorStop(1,'#2e8a4d');
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.moveTo(0,-15); ctx.quadraticCurveTo(10,-4,0,13);
      ctx.quadraticCurveTo(-10,-4,0,-15); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,0.65)'; ctx.lineWidth=1.7;
      ctx.beginPath(); ctx.moveTo(0,-12); ctx.lineTo(0,10); ctx.stroke();
      ctx.restore(); }
  },
  cabbage(ctx) {
    for (let i=0;i<5;i++){ const a=-1.1+i*0.55;
      ctx.save(); ctx.translate(Math.sin(a)*13,8-Math.cos(a)*4); ctx.rotate(a*0.75);
      const g=ctx.createLinearGradient(0,-22,0,16);
      g.addColorStop(0,'#b8e6a8'); g.addColorStop(0.7,'#57b06a'); g.addColorStop(1,'#8a5a2e');
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.moveTo(0,-23); ctx.quadraticCurveTo(13,-6,7,15);
      ctx.quadraticCurveTo(0,20,-7,15); ctx.quadraticCurveTo(-13,-6,0,-23); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(255,255,240,0.7)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(0,-19); ctx.lineTo(0,14); ctx.stroke();
      ctx.restore(); }
    ctx.fillStyle='rgba(70,40,18,0.75)';
    for (const [x,y] of [[-14,12],[0,17],[14,12]]) ellipse(ctx,x,y,6,2.6),ctx.fill();
    flameShape(ctx,0,29,13,'#ff6b33','#ffd93d');
  },
  lotus(ctx) {
    for (const [x,y] of [[-13,-4],[12,-7],[0,11]]) {
      ctx.fillStyle='#fdf3df'; circle(ctx,x,y,14); ctx.fill();
      ctx.strokeStyle='#d9b98a'; ctx.lineWidth=2.2; circle(ctx,x,y,14); ctx.stroke();
      ctx.fillStyle='#c9a86a';
      for (const [dx,dy] of [[0,-6],[-6,0],[6,0],[0,6],[-4,-4],[4,4]]) {
        circle(ctx,x+dx,y+dy,2.7); ctx.fill(); }
      ctx.fillStyle='rgba(255,255,255,0.7)'; ellipse(ctx,x-5,y-7,4,2.4); ctx.fill(); }
    ctx.fillStyle='#ff8fb3';
    ctx.beginPath(); ctx.moveTo(16,-24); ctx.quadraticCurveTo(24,-14,18,-7);
    ctx.quadraticCurveTo(12,-14,16,-24); ctx.fill();
  },
  peanut(ctx) {
    bowlBase(ctx,'#a86a1e');
    for (let i=0;i<14;i++){ const x=-18+(i%5)*9, y=-9+Math.floor(i/5)*7;
      ctx.save(); ctx.translate(x,y); ctx.rotate(i*0.7);
      ctx.fillStyle=i%2?'#e8c188':'#d9a86c'; ellipse(ctx,0,0,5.4,3.6); ctx.fill();
      ctx.strokeStyle='rgba(140,90,40,0.6)'; ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.moveTo(-4,0); ctx.lineTo(4,0); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle='#57b06a'; circle(ctx,14,-13,3.2); ctx.fill();
  },
  ricecake(ctx) {
    ctx.fillStyle='#8a5a34'; ellipse(ctx,0,17,26,8); ctx.fill();
    for (const [x,y] of [[-12,7],[11,8],[0,-5]]) {
      const g=ctx.createRadialGradient(x-4,y-6,2,x,y,17);
      g.addColorStop(0,'#fffaf0'); g.addColorStop(1,'#e8d9bc');
      ctx.fillStyle=g; ellipse(ctx,x,y,15,11); ctx.fill();
      ctx.strokeStyle='rgba(180,140,80,0.6)'; ctx.lineWidth=2; ellipse(ctx,x,y,15,11); ctx.stroke();
      ctx.fillStyle='rgba(201,106,46,0.8)';
      ctx.beginPath(); ctx.arc(x,y-3,9,Math.PI*1.05,Math.PI*1.95); ctx.lineTo(x,y-1); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle='#57b06a';
    for (const [x,y] of [[-8,-10],[5,-13],[13,1]]) circle(ctx,x,y,2.6),ctx.fill();
    steamLines(ctx);
  },
  bellows(ctx) {
    ctx.fillStyle='#c99a5b';
    ctx.beginPath(); ctx.moveTo(-24,-16); ctx.lineTo(16,-7); ctx.lineTo(16,9); ctx.lineTo(-24,18);
    ctx.quadraticCurveTo(-30,1,-24,-16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#8a5a34'; ctx.lineWidth=2.6;
    for (let i=0;i<4;i++){ const x=-17+i*9;
      ctx.beginPath(); ctx.moveTo(x,-13+i*1.6); ctx.lineTo(x,15-i*1.6); ctx.stroke(); }
    ctx.fillStyle='#6e4525'; rr(ctx,15,-5,13,11,3); ctx.fill();
    ctx.strokeStyle='#8a5a34'; ctx.lineWidth=4.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-24,-16); ctx.lineTo(-30,-24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24,18); ctx.lineTo(-30,26); ctx.stroke();
    flameShape(ctx,27,12,17,'#ff6b33','#ffd93d');
  },
  honey(ctx) {
    ctx.fillStyle='rgba(255,220,160,0.5)'; rr(ctx,-15,-10,30,36,8); ctx.fill();
    ctx.fillStyle='#f0a840'; rr(ctx,-15,2,30,24,8); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.85)'; ctx.lineWidth=2.4; rr(ctx,-15,-10,30,36,8); ctx.stroke();
    ctx.fillStyle='#8a5a34'; rr(ctx,-16,-18,32,9,4); ctx.fill();
    ctx.strokeStyle='#c99a5b'; ctx.lineWidth=4.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(10,-26); ctx.lineTo(2,-6); ctx.stroke();
    ctx.fillStyle='#e8b13c'; ellipse(ctx,1,-3,7,9); ctx.fill();
    ctx.strokeStyle='#b98a1e'; ctx.lineWidth=2;
    for (const y of [-8,-3,2]){ ctx.beginPath(); ctx.moveTo(-5,y); ctx.lineTo(7,y); ctx.stroke(); }
    ctx.fillStyle='#f0a840'; circle(ctx,1,11,3.2); ctx.fill();
  },
  stamp(ctx) {
    // wooden handle + green base; one word, clear of the handle
    ctx.fillStyle='#8a5a34'; rr(ctx,-4.5,-22,9,17,4); ctx.fill();
    ctx.fillStyle='#a9713f'; circle(ctx,0,-23,7.5); ctx.fill();
    ctx.fillStyle='rgba(255,235,200,0.65)'; ellipse(ctx,-2.6,-26,2.8,1.9); ctx.fill();
    ctx.fillStyle='#6e4525'; rr(ctx,-13,-7,26,6,3); ctx.fill();
    ctx.fillStyle='#3fae62'; rr(ctx,-22,-1,44,15,4); ctx.fill();
    ctx.strokeStyle='#2e7a44'; ctx.lineWidth=2.4; rr(ctx,-22,-1,44,15,4); ctx.stroke();
    ctx.fillStyle='#fff'; ctx.font='900 10.5px sans-serif'; ctx.textAlign='center';
    ctx.fillText('PASS',0,10);
    ctx.strokeStyle='rgba(63,174,98,0.55)'; ctx.lineWidth=2.6;
    rr(ctx,-24,19,48,9,4); ctx.stroke();
  },
  bell(ctx) {
    const g=ctx.createLinearGradient(-14,0,14,0);
    g.addColorStop(0,'#b98a1e'); g.addColorStop(0.5,'#ffd93d'); g.addColorStop(1,'#c99a2e');
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.moveTo(-15,14); ctx.quadraticCurveTo(-15,-14,0,-20);
    ctx.quadraticCurveTo(15,-14,15,14); ctx.quadraticCurveTo(0,19,-15,14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#8a5a10'; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(-15,8); ctx.quadraticCurveTo(0,13,15,8); ctx.stroke();
    ctx.fillStyle='#8a5a10'; circle(ctx,0,19,4.6); ctx.fill();
    ctx.strokeStyle='#8a5a34'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(0,-20); ctx.lineTo(0,-27); ctx.stroke();
    ctx.strokeStyle='rgba(255,217,61,0.8)'; ctx.lineWidth=2.6;
    for (const a of [-0.9,-0.45,0.45,0.9]) {
      ctx.beginPath(); ctx.moveTo(Math.sin(a)*21,-8-Math.cos(a)*6);
      ctx.lineTo(Math.sin(a)*27,-8-Math.cos(a)*9); ctx.stroke(); }
  },

};
