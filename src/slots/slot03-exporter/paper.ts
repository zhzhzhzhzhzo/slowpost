import type { ExportPayload, Message } from '../../types';
import { graphemes } from '../../format';
import { getFontSpec } from './templates';

export const WIDTH = 440;
export const SCALE = 2;
export const BAND = 1024;
export const SANS = getFontSpec('heiti').canvasFamily;
export const SERIF = getFontSpec('songti').canvasFamily;
export const MONO = '"IBM Plex Mono", Consolas, monospace';
export const INK = '#222320';
export const MUTED = '#66665f';
export const RED = '#bf392c';
export const font = (size: number, weight = 400, family = SANS) => weight + ' ' + size + 'px ' + family;
export const mono = (size = 12) => font(size, 500, MONO);
export type Field = 'caption' | 'stamp' | 'sender';
export type Photos = Map<string, HTMLImageElement>;
type Context = CanvasRenderingContext2D;
type Paint = (ctx: Context) => void;
interface Command { top: number; bottom: number; paint: Paint }
interface Hit { field: Field; x: number; y: number; w: number; h: number }
export interface Row {
  msg: Message;
  lines: string[];
  w: number;
  h: number;
  pic?: HTMLImageElement;
  pw: number;
  ph: number;
}

const closing = /^[，。！？、：；）】」』》”’…,.!?:;%\])]/u;
const opening = /^[（【「『《“‘(\[]/u;
const english = /^[a-zA-Z0-9]$/;

// Each line is measured in its final typeface. Prefer Latin word boundaries,
// avoid stranded punctuation and keep emoji sequences and blank lines intact.
export function wrap(ctx: Context, text: string, width: number): string[] {
  if (!text) return [];
  const lines: string[] = [];
  for (const para of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (!para) { lines.push(''); continue; }
    const chars = graphemes(para);
    let start = 0;
    while (start < chars.length) {
      let end = start + 1;
      let next = chars[start];
      while (end < chars.length && ctx.measureText(next + chars[end]).width <= width) {
        next += chars[end++];
      }
      if (end < chars.length && end > start + 1) {
        if (english.test(chars[end]) && english.test(chars[end - 1])) {
          let word = end - 1;
          while (word > start && english.test(chars[word - 1])) word--;
          if (word > start && word - start >= (end - start) * .50) end = word;
        }
        while (end > start + 1 && (closing.test(chars[end]) || opening.test(chars[end - 1]))) end--;
        // Rebalance a short final phrase. A natural pause is preferable to
        // leaving a single Chinese character and a full stop on their own.
        if (chars.length - end <= 3 && end - start > 6 && /[\u3400-\u9fff]/u.test(chars[end - 1])) {
          const min = start + Math.ceil((end - start) / 2);
          let split = end;
          while (split > min && !/[，。！？、；：]/u.test(chars[split - 1])) split--;
          if (split === min || chars.length - split <= 3) split = Math.max(min, chars.length - 5);
          while (split > min && (closing.test(chars[split]) || opening.test(chars[split - 1]))) split--;
          if (!closing.test(chars[split]) && !opening.test(chars[split - 1]) &&
            ctx.measureText(chars.slice(split).join('')).width <= width) end = split;
        }
      }
      lines.push(chars.slice(start, end).join(''));
      start = end;
    }
  }
  return lines;
}

export function textAt(ctx: Context, str: string, x: number, y: number, face: string,
  ink: string, align: CanvasTextAlign = 'left', max?: number) {
  ctx.fillStyle = ink;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = face;
  if (max && ctx.measureText(str).width > max) ctx.fillText(str, x, y, max);
  else ctx.fillText(str, x, y);
}

export function box(ctx: Context, x: number, y: number, w: number, h: number, color: string, r = 0) {
  ctx.fillStyle = color;
  if (!r) ctx.fillRect(x, y, w, h);
  else { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
}

export function rule(ctx: Context, x: number, y: number, end: number, color: string, dash: number[] = [], weight = 1) {
  ctx.strokeStyle = color;
  ctx.setLineDash(dash);
  ctx.lineWidth = weight;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(end, y); ctx.stroke();
  ctx.setLineDash([]);
}

export function disc(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
}

// One immutable drawing list feeds both the visible strips and the PNG encoder.
// Layout is completed before a single backing store is allocated.
export class Paper {
  readonly hits: Hit[] = [];
  readonly commands: Command[] = [];
  readonly measurer: Context;
  readonly family: string;
  readonly compact: boolean;
  readonly brief: boolean;
  readonly size: number;
  readonly pitch: number;
  readonly gap: number;
  readonly body: string;
  readonly rows: Row[];
  readonly column: number;
  height = 0;
  background: (c: Context, top: number, end: number) => void = () => {};

  constructor(readonly data: ExportPayload, photos: Photos) {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) throw new Error('当前设备无法绘制长图。');
    this.measurer = ctx;
    const { stats, messages, templateId: id } = data;
    this.family = getFontSpec(data.fontId).canvasFamily;
    this.compact = stats.count >= 12 || stats.charCount >= 450 || stats.mediaCount >= 5;
    this.brief = stats.count <= 3 && stats.charCount <= 66 && stats.mediaCount <= 1;
    const solo = stats.count === 1 && stats.charCount <= 26;
    this.size = (solo ? 23 : this.brief ? 19 : this.compact ? 16 : 17)
      + (data.fontId === 'maobi' ? 3 : data.fontId === 'songti' ? 1 : 0);
    this.pitch = Math.round(this.size * (id === 'postmark' ? 1.88 : this.compact ? 1.52 : 1.62));
    this.gap = this.brief ? 26 : this.compact ? 13 : 19;
    this.body = font(this.size, 400, this.family);
    this.column = { receipt: 318, ticket: 308, calendar: 315, postmark: 322, film: 314,
      bubbles: 292, pager: 326 }[id];
    this.rows = messages.map(msg => {
      const lines = this.wrap(msg.text ?? '', this.column, this.body);
      const pic = msg.mediaDataUrl ? photos.get(msg.mediaDataUrl) : undefined;
      if (msg.kind !== 'text' && !pic) throw new Error('有一张图片未能读取，请重新导入后再试。');
      const frame = id === 'postmark' ? 16 : 0;
      const mediaWidth = msg.kind === 'sticker' ? (this.compact ? 88 : 112) : this.column - frame;
      const mediaHeight = msg.kind === 'sticker' ? mediaWidth : (this.compact ? 338 : 440);
      const scale = pic ? Math.min(mediaWidth / pic.naturalWidth, mediaHeight / pic.naturalHeight) : 0;
      const pw = pic ? Math.max(1, Math.round(pic.naturalWidth * scale)) : 0;
      const ph = pic ? Math.max(1, Math.round(pic.naturalHeight * scale)) : 0;
      const w = lines.reduce((max, line) => Math.max(max, Math.ceil(ctx.measureText(line).width)), pw + frame);
      const h = lines.length * this.pitch + ph + (pic ? frame + (lines.length ? 10 : 0) : 0);
      return { msg, lines, w, h: Math.max(h, this.pitch), pic, pw, ph };
    });
  }

  wrap(str: string, width: number, face: string) {
    this.measurer.font = face;
    return wrap(this.measurer, str, width);
  }

  add(y: number, h: number, paint: Paint) {
    this.commands.push({ top: y - 2, bottom: y + h + 2, paint });
  }

  hit(field: Field, x: number, y: number, w: number, h: number) {
    this.hits.push({ field, x, y, w, h });
  }

  line(y: number, x = 30, end = 410, color = INK, dash: number[] = [], weight = 1) {
    this.add(y, weight, c => rule(c, x, y, end, color, dash, weight));
  }

  label(value: string, x: number, y: number, face = mono(), ink = INK, align: CanvasTextAlign = 'left', max?: number) {
    const size = parseFloat(face.split(' ')[1]);
    this.add(y - size, size * 2, c => textAt(c, value, x, y, face, ink, align, max));
  }

  lines(values: string[], x: number, y: number, face: string, pitch: number, color: string, max: number) {
    for (const value of values) {
      this.label(value, x, y + pitch / 2, face, color, 'left', max);
      y += pitch;
    }
    return y;
  }

  caption(y: number, x: number, w: number, opts: { face?: string; color?: string; pitch?: number; after?: number } = {}) {
    const value = this.data.caption.trim();
    if (!value) return y;
    const { face = font(16, 400, this.family), color = MUTED, pitch = 26, after = 18 } = opts;
    const end = this.lines(this.wrap(value, w, face), x, y, face, pitch, color, w);
    this.hit('caption', x, y - 5, w, end - y + 10);
    return end + after;
  }

  // Clipped vector art can be rasterized slightly differently on either side
  // of a band boundary. Render it at export size first. Keep at most one
  // intermediate canvas, even for a long selection full of illustrations.
  private crossing?: { row: Row; canvas: HTMLCanvasElement };

  private wholePicture(row: Row, pic: HTMLImageElement) {
    if (this.crossing?.row === row && this.crossing.canvas.getContext('2d')?.isContextLost() === false) {
      return this.crossing.canvas;
    }
    const canvas = this.crossing?.canvas ?? document.createElement('canvas');
    this.crossing = undefined;
    canvas.width = row.pw * SCALE;
    canvas.height = row.ph * SCALE;
    const c = canvas.getContext('2d');
    if (!c || c.isContextLost()) throw new Error('插画绘制中断，请重试。');
    c.imageSmoothingQuality = 'high';
    c.drawImage(pic, 0, 0, canvas.width, canvas.height);
    if (c.isContextLost()) throw new Error('插画绘制中断，请重试。');
    this.crossing = { row, canvas };
    return canvas;
  }

  content(row: Row, x: number, y: number, color = INK) {
    const { lines, pic, pw, ph } = row;
    const top = this.lines(lines, x, y, this.body, this.pitch, color, this.column) + (lines.length ? 10 : 0);
    if (pic) {
      const inset = this.data.templateId === 'postmark' ? 8 : 0;
      const split = (top + inset) % BAND + ph > BAND && pic.src.startsWith('data:image/svg+xml');
      this.add(top, ph + 2 * inset, c => {
        if (inset) box(c, x, top, pw + 16, ph + 16, '#fffef8');
        c.drawImage(split ? this.wholePicture(row, pic) : pic, x + inset, top + inset, pw, ph);
      });
    }
    return y + row.h;
  }

  draw(canvas: HTMLCanvasElement, top: number, h: number, scale = SCALE) {
    canvas.width = Math.ceil(WIDTH * scale);
    canvas.height = Math.ceil(h * scale);
    const c = canvas.getContext('2d');
    if (!c || c.isContextLost()) throw new Error('可用内存不足，请关闭其他窗口后再试。');
    c.scale(scale, scale);
    c.translate(0, -top);
    c.imageSmoothingQuality = 'high';
    this.background(c, top, top + h);
    for (const item of this.commands) {
      if (item.bottom >= top && item.top <= top + h) item.paint(c);
    }
    if (c.isContextLost()) throw new Error('绘制中断，请重试。');
  }
}
