// Development artwork source. Run generate-pager.cjs against the local Vite server.
import { SCALE, WIDTH } from '../src/slots/slot03-exporter/paper';
import { TOP, REPEAT, FOOT } from '../src/slots/slot03-exporter/pager';

type Ctx = CanvasRenderingContext2D;
// A distance in logical pixels from a moulded edge, its unlit colour and the
// amount of light it catches from the upper left. Negative slopes are recesses.
type Stop = [depth: number, rgb: number, light: number];
const HEIGHT = TOP + REPEAT + FOOT;

export function mould() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法绘制传呼机，请重试。');
  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixels = image.data;
  let seed = 1708;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };

  // Sample the cross section along the inward normal of a rounded rectangle.
  // The straight runs and the corners share the same rolling highlight.
  function surface(x: number, y: number, w: number, h: number, radius: number,
    stops: Stop[], grain = 0, falloff = 0) {
    const cx = x + w / 2, cy = y + h / 2;
    const last = stops.length - 1;
    for (let j = Math.floor(y * SCALE); j < (y + h) * SCALE; j++) {
      const dy = (j + .5) / SCALE - cy;
      const v = Math.abs(dy) - h / 2 + radius;
      for (let i = Math.floor(x * SCALE); i < (x + w) * SCALE; i++) {
        const dx = (i + .5) / SCALE - cx;
        const u = Math.abs(dx) - w / 2 + radius;
        const corner = u > 0 && v > 0;
        const d = corner ? Math.sqrt(u * u + v * v) : Math.max(u, v);
        const depth = radius - d;
        if (depth < -.25) continue;
        const nx = corner ? u / d : u > v ? 1 : 0;
        const ny = corner ? v / d : u > v ? 0 : 1;
        const dot = -.52 * nx * Math.sign(dx) - .85 * ny * Math.sign(dy);
        let k = 0;
        while (k < last && depth >= stops[k + 1][0]) k++;
        const a = stops[k], b = stops[Math.min(k + 1, last)];
        const mix = k === last ? 0 : Math.max(0, (depth - a[0]) / (b[0] - a[0]));
        const light = dot * (a[2] + (b[2] - a[2]) * mix) - falloff * dx / w
          + (grain ? (random() + random() - 1) * grain : 0);
        const offset = (j * canvas.width + i) * 4;
        const coverage = Math.min(1, .5 + depth * SCALE);
        const blend = pixels[offset + 3] ? coverage : 1;
        for (let n = 0; n < 3; n++) {
          const shift = 16 - n * 8;
          const start = (a[1] >> shift) & 255, end = (b[1] >> shift) & 255;
          const color = start + (end - start) * mix + light;
          pixels[offset + n] += (color - pixels[offset + n]) * blend;
        }
        pixels[offset + 3] = Math.max(pixels[offset + 3], 255 * coverage);
      }
    }
  }

  // Back shell, parting line and the satin face above it.
  surface(0, 0, WIDTH, HEIGHT, 47, [
    [0, 0x897f71, 24], [1, 0xb8ad9f, 20], [3.6, 0xd2c9b8, 18],
    [4.2, 0xddd3c1, 12], [4.85, 0x736759, 10], [7, 0x746958, 8],
  ], 6);
  surface(.5, 0, WIDTH - 1, HEIGHT - 5, 46, [
    [0, 0xad9f8d, 31], [.8, 0xc4b8a6, 43], [4, 0xe0d6c3, 46],
    [7, 0xeee7d8, 35], [12, 0xf1ebdc, 12], [22, 0xf2eddf, 0],
  ], 8, 9);

  // An inner lip, a charcoal rubber seal and a slightly recessed green LCD.
  surface(16, 52, 408, HEIGHT - 143, 26, [
    [0, 0xf2eddf, 0], [1.8, 0xeee7d8, -19], [3.5, 0xc5bbab, -47],
    [4.7, 0xa39988, -36], [5.1, 0x403d35, -9], [5.5, 0x272720, -5],
    [6, 0x77756d, 19], [6.8, 0x5b5b53, 5], [10.9, 0x51524b, 0],
    [11.5, 0x43463b, -16], [12.3, 0x262922, -11],
  ], 6, 7);
  surface(29, 65, 382, HEIGHT - 169, 13, [
    [0, 0x606950, -36], [.8, 0x8c9476, -33], [2.5, 0xa8b398, -26],
    [6, 0xc4cdb2, -9], [13, 0xcdd5bc, 0],
  ], 0, 8);

  // Slits are cut through the face. The far wall catches a sliver of light.
  for (let n = 0; n < 8; n++) {
    surface(322 + n * 10, 20, 6.5, 20, 3.25, [
      [0, 0xf4eee2, -10], [.7, 0xd5ccbd, -59], [1.2, 0x625c4e, -42],
      [1.8, 0x3f3a31, -4], [3, 0x29261e, 0],
    ], 4);
  }

  // Clear amber indicator, two navigation keys and a larger shutter key.
  surface(31, 23, 14, 14, 7, [
    [0, 0xf1ebdd, 0], [1, 0xbdb4a3, -50], [1.7, 0x514437, -12],
    [2.4, 0x713813, 17], [2.9, 0xbb642f, 28], [4, 0xef9042, -38],
    [7, 0xffb463, 0],
  ]);
  const socket: Stop[] = [
    [0, 0xefe9db, 0], [1.8, 0xeae4d6, -22], [3.5, 0xc7bead, -44],
    [4.4, 0xb4a997, -40], [5, 0x62584b, -14], [5.5, 0x3a362b, 0],
  ];
  const ivory: Stop[] = [
    [0, 0xb5aa96, 36], [.8, 0xe5dcc8, 34], [2, 0xf1e9d9, 35],
    [4, 0xf5eddf, 22], [7, 0xf9f5eb, 4], [14, 0xf4f0e7, 0],
  ];
  const center = HEIGHT - 50;
  for (const x of [31, 107]) {
    surface(x, center - 22, 71, 44, 22, socket, 6);
    surface(x + 6, center - 16, 59, 32, 16, [[0, 0x655a48, 21], [1.8, 0xb8ae9a, 18]], 6);
    surface(x + 6, center - 18.5, 59, 32, 16, ivory, 6, 6);
  }
  surface(331, center - 35, 70, 70, 35, socket, 6);
  surface(338, center - 28, 56, 56, 28, [
    [0, 0x67331d, 19], [1.2, 0x9b4a28, 23], [3, 0xca693a, 22],
  ], 6);
  surface(338, center - 31, 56, 56, 28, [
    [0, 0xab5931, 24], [.9, 0xd16b3d, 38], [2.8, 0xe7824c, 49],
    [4.7, 0xee8651, 27], [8.5, 0xf18a56, 7], [18, 0xed814f, 0],
  ], 8, 13);
  ctx.putImageData(image, 0, 0);
  ctx.scale(SCALE, SCALE);

  // Faint gaps between LCD cells under the text. Tile period divides REPEAT.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(29, 65, 382, HEIGHT - 169, 13); ctx.clip();
  ctx.fillStyle = 'rgba(66,80,48,.026)';
  for (let x = 29; x < 411; x += 2) ctx.fillRect(x, 65, .5, HEIGHT - 169);
  for (let y = 65; y < HEIGHT - 104; y += 2) ctx.fillRect(29, y, 382, .5);
  ctx.restore();

  // A shallow envelope impression in the shutter.
  const key = new Path2D();
  key.roundRect(-10, -7, 20, 14, 2);
  key.moveTo(-9, -5.5); key.lineTo(0, 1); key.lineTo(9, -5.5);
  ctx.save();
  ctx.translate(366, center - 2);
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffad7d'; ctx.stroke(key);
  ctx.translate(0, -1);
  ctx.strokeStyle = '#bd5f37'; ctx.stroke(key);
  ctx.restore();

  // Printed logotype and debossed direction marks.
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.letterSpacing = '-.8px';
  ctx.fillStyle = '#fffdf5'; ctx.fillText('slowpost', 53, 37);
  ctx.fillStyle = '#776e61'; ctx.fillText('slowpost', 53, 36);
  ctx.beginPath(); ctx.arc(36.5, 28, 1.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,252,228,.84)'; ctx.fill();
  arrow(ctx, 66.5, center - 1.5, -1);
  arrow(ctx, 142.5, center - 1.5, 1);
  return canvas;
}

function arrow(c: Ctx, x: number, y: number, direction: number) {
  c.save();
  c.translate(x, y); c.scale(direction, 1);
  const glyph = new Path2D();
  glyph.moveTo(4.5, 0); glyph.lineTo(-3.5, -5); glyph.lineTo(-3.5, 5); glyph.closePath();
  c.lineWidth = 1.8; c.lineJoin = 'round';
  c.strokeStyle = '#fffdf6'; c.stroke(glyph);
  c.translate(0, -1);
  c.fillStyle = c.strokeStyle = '#877f70'; c.fill(glyph); c.stroke(glyph);
  c.restore();
}
