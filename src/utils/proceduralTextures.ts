import * as THREE from 'three';

function createSeededRandom(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a realistic botanical pine needle spray texture with crisp needles,
 * inner branchlet twigs, and subtle highlight tips on transparent background.
 */
export function createPineBoughTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(20261225);

  ctx.clearRect(0, 0, size, size);

  const drawTwig = (
    startX: number,
    startY: number,
    angle: number,
    length: number,
    needleLen: number,
    density: number
  ) => {
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;

    // Woody twig spine
    ctx.save();
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Draw layered pine needles along the twig
    const steps = Math.floor(length * density);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = startX + (endX - startX) * t;
      const py = startY + (endY - startY) * t;
      const taper = 1 - Math.pow(t, 1.8) * 0.45;

      for (const side of [-1, 1]) {
        const spread = side * (0.42 + rand() * 0.45);
        const nAngle = angle + spread;
        const len = needleLen * taper * (0.75 + rand() * 0.45);
        const nx = px + Math.cos(nAngle) * len;
        const ny = py + Math.sin(nAngle) * len;

        // Color varies from deep forest interior to rich emerald & soft highlight tips
        const hue = 144 + rand() * 18;
        const sat = 48 + rand() * 24;
        const light = 11 + t * 14 + rand() * 10;
        const grad = ctx.createLinearGradient(px, py, nx, ny);
        grad.addColorStop(0, `hsl(${hue - 4}, ${sat}%, ${Math.max(7, light - 6)}%)`);
        grad.addColorStop(0.75, `hsl(${hue}, ${sat + 6}%, ${light + 4}%)`);
        grad.addColorStop(1, `hsl(${hue + 6}, ${sat - 5}%, ${light + 11}%)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.1 + rand() * 1.1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // Main central stem (bottom center growing upward)
  const cx = size * 0.5;
  const cy = size * 0.94;
  drawTwig(cx, cy, -Math.PI / 2, size * 0.82, 46, 0.36);

  // Secondary lateral branchlets fanning naturally
  const subBranches = [
    { t: 0.16, side: -1, len: 0.46, ang: 0.68 },
    { t: 0.18, side: 1, len: 0.45, ang: 0.66 },
    { t: 0.34, side: -1, len: 0.42, ang: 0.60 },
    { t: 0.36, side: 1, len: 0.41, ang: 0.58 },
    { t: 0.52, side: -1, len: 0.34, ang: 0.52 },
    { t: 0.54, side: 1, len: 0.33, ang: 0.50 },
    { t: 0.68, side: -1, len: 0.25, ang: 0.44 },
    { t: 0.70, side: 1, len: 0.24, ang: 0.44 },
  ];

  for (const sb of subBranches) {
    const bx = cx;
    const by = cy - size * 0.82 * sb.t;
    drawTwig(
      bx,
      by,
      -Math.PI / 2 + sb.side * sb.ang,
      size * sb.len,
      36,
      0.34
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft circular radial glow texture for twinkling bulbs, star halo, and golden motes.
 */
export function createGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,235,175,0.45)'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.22, mid);
  grad.addColorStop(0.55, 'rgba(255, 210, 120, 0.12)');
  grad.addColorStop(1, 'rgba(255, 210, 120, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft crystalline snowflake sprite texture.
 */
export function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  grad.addColorStop(0.32, 'rgba(235, 244, 255, 0.72)');
  grad.addColorStop(0.7, 'rgba(210, 230, 255, 0.18)');
  grad.addColorStop(1, 'rgba(210, 230, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate 6-point crystal sparkle inside
  ctx.save();
  ctx.translate(half, half);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, half * 0.56);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle studio reflection equirectangular environment texture for realistic
 * metallic gold ornaments and satin ribbons without needing remote HDRI downloads.
 */
export function createWarmStudioEnvTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0a1224');
  bg.addColorStop(0.35, '#192238');
  bg.addColorStop(0.55, '#3b2b18');
  bg.addColorStop(1, '#05080f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Warm golden softboxes for rich specular highlights on baubles
  const spots = [
    { x: 110, y: 80, r: 75, c: 'rgba(255, 224, 150, 0.9)' },
    { x: 280, y: 65, r: 90, c: 'rgba(255, 245, 220, 0.85)' },
    { x: 430, y: 110, r: 65, c: 'rgba(255, 195, 110, 0.75)' },
    { x: 190, y: 165, r: 55, c: 'rgba(130, 210, 175, 0.35)' },
  ];

  for (const s of spots) {
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
    g.addColorStop(0, s.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Luxury dark tree skirt radial velvet & gold embroidery texture.
 */
export function createTreeSkirtTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 18, half, half, half);
  grad.addColorStop(0, '#133024');
  grad.addColorStop(0.55, '#0b2219');
  grad.addColorStop(0.88, '#081812');
  grad.addColorStop(0.95, '#d4af37');
  grad.addColorStop(1, '#8c6b1c');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate golden border filigree rings
  ctx.strokeStyle = 'rgba(245, 214, 128, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 214, 128, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(half, half, half * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
