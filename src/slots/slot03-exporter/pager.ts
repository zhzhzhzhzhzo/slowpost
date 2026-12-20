import { SCALE, WIDTH } from './paper';

export const TOP = 112, REPEAT = 80, FOOT = 160;
let casing: HTMLImageElement | undefined;
let pending: Promise<void> | undefined;

async function loadCasing() {
  const image = new Image();
  image.src = new URL('./pager-shell.png', import.meta.url).href;
  await image.decode();
  if (image.naturalWidth !== WIDTH * SCALE || image.naturalHeight !== (TOP + REPEAT + FOOT) * SCALE) {
    throw new Error('传呼机素材尺寸不符。');
  }
  casing = image;
}

// Concurrent template switches share the decode. A failed load can be retried.
export function preparePager() {
  return pending ??= loadCasing().catch(() => {
    pending = undefined;
    throw new Error('传呼机外壳未能载入，请重试。');
  });
}

// Anchor the repeated centre to the whole display, not to each canvas band.
// A complete LCD cell is two logical pixels high.
export function pagerHeight(contentEnd: number) {
  return Math.ceil((contentEnd + 158) / 2) * 2;
}

export function drawPager(c: CanvasRenderingContext2D, height: number, top: number, end: number) {
  if (!casing) throw new Error('传呼机外壳尚未载入。');
  const parts = casing;
  const bottom = height - FOOT;
  function draw(source: number, y: number, h: number) {
    c.drawImage(parts, 0, source * SCALE, parts.width, h * SCALE, 0, y, WIDTH, h);
  }
  if (top < TOP) draw(0, 0, TOP);
  const first = TOP + Math.max(0, Math.floor((top - TOP) / REPEAT)) * REPEAT;
  for (let y = first; y < Math.min(end, bottom); y += REPEAT) {
    draw(TOP, y, Math.min(REPEAT, bottom - y));
  }
  if (end > bottom) draw(TOP + REPEAT, bottom, FOOT);
}
