import type { ExportPayload, Message } from '../../types';
import { storageSlot } from '../slot02-storage';
import { getFontSpec, YAHEI } from './templates';
import { compose } from './layouts';
import { preparePager } from './pager';
import { BAND, SCALE, WIDTH, font, mono, type Paper, type Photos } from './paper';

export async function prepareMedia(messages: Message[], signal: AbortSignal): Promise<Photos> {
  const unique = new Map(messages.flatMap(m => m.mediaDataUrl ? [[m.mediaDataUrl, m] as const] : []));
  const items = Array.from(unique.entries());
  const photos: Photos = new Map();
  async function next() {
    while (items.length > 0) {
      signal.throwIfAborted();
      const [source, message] = items.pop()!;
      const img = new Image();
      try {
        img.src = message.isGif ? await storageSlot.freezeGifFirstFrame(source) : source;
        await img.decode();
        photos.set(source, img);
      } catch {
        throw new Error('第 ' + (messages.indexOf(message) + 1) + ' 条的图片无法读取，请返回检查。');
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, next));
  return photos;
}

export async function preparePaper(data: ExportPayload, photos: Photos, signal: AbortSignal) {
  signal.throwIfAborted();
  const fonts = [mono(), font(17, 400, getFontSpec(data.fontId).canvasFamily)];
  if (data.templateId === 'ticket') fonts.push(font(26, 700, YAHEI), font(13, 400, YAHEI));
  if (data.templateId === 'pager') fonts.push('17px "Cubic 11"');
  await Promise.all([
    ...fonts.map(face => document.fonts.load(face, '慢递 12:34')),
    data.templateId === 'pager' ? preparePager() : undefined,
  ]);
  signal.throwIfAborted();
  return compose(data, photos);
}

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

function chunk(tag: string, data = new Uint8Array(0)) {
  const bytes = new Uint8Array(12 + data.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(tag), 4);
  bytes.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  view.setUint32(8 + data.length, crc ^ 0xffffffff);
  return bytes;
}

// Encode one continuous PNG stream. A very tall selection never needs a canvas
// as tall as the final image. Each scanline starts with the PNG "None" filter.
async function encodeBands(paper: Paper, canvas: HTMLCanvasElement, progress: (percent: number) => void) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('当前窗口无法生成长图。');
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, WIDTH * SCALE);
  view.setUint32(4, paper.height * SCALE);
  header.set([8, 6], 8);
  const deflater = new CompressionStream('deflate');
  const writer = deflater.writable.getWriter();
  const blocks: BlobPart[] = [new Uint8Array([137,80,78,71,13,10,26,10]), chunk('IHDR', header)];
  const reading = deflater.readable.pipeTo(new WritableStream({
    write(bytes) { blocks.push(chunk('IDAT', bytes)); },
  }));
  try {
    for (let top = 0; top < paper.height; top += BAND) {
      paper.draw(canvas, top, Math.min(BAND, paper.height - top));
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const stride = canvas.width * 4;
      const rows = new Uint8Array((stride + 1) * canvas.height);
      for (let y = 0; y < canvas.height; y++) {
        rows.set(pixels.subarray(y * stride, (y + 1) * stride), (stride + 1) * y + 1);
      }
      await writer.write(rows);
      progress(Math.min(99, Math.floor(100 * (top + BAND) / paper.height)));
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    await writer.close();
    await reading;
    blocks.push(chunk('IEND'));
    return new Blob(blocks, { type: 'image/png' });
  } catch (error) {
    await Promise.allSettled([writer.abort(), reading]);
    throw error;
  }
}

export async function exportLongImagePng(paper: Paper, progress: (value: number) => void) {
  const canvas = document.createElement('canvas');
  try {
    if (paper.height > 4096) return await encodeBands(paper, canvas, progress);
    paper.draw(canvas, 0, paper.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob?.size ? resolve(blob) : reject(new Error('PNG 编码失败，请再试一次。')), 'image/png'));
  } finally {
    canvas.width = canvas.height = 0;
  }
}

type NativeWindow = Window & {
  __TAURI_INTERNALS__?: { invoke: (cmd: string, data: Uint8Array) => Promise<string> };
};

export async function savePng(blob: Blob, filename: string) {
  const api = (window as NativeWindow).__TAURI_INTERNALS__;
  if (api) {
    // NUL-terminated UTF-8 filename followed by the binary PNG, without a Base64 copy.
    const packet = new Blob([filename.replaceAll('\0', '') + '\0', blob]);
    return api.invoke('save_exported_png', new Uint8Array(await packet.arrayBuffer()));
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try { link.click(); } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
