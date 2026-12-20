import { clock, dateKey, pad } from '../../format';
import type { ExportPayload, ExportTemplateId } from '../../types';
import { Paper, WIDTH, INK, MUTED, RED, SERIF, box, disc, font, mono, rule, textAt } from './paper';
import { drawPager, pagerHeight } from './pager';
import { YAHEI } from './templates';
import type { Photos, Row } from './paper';

type Ctx = CanvasRenderingContext2D;
type Layout = (p: Paper) => number;
const months = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
const days = 'SUN MON TUE WED THU FRI SAT'.split(' ');
const mark = (p: Paper) => p.data.stampText.trim();
const date = (p: Paper) => dateKey(p.data.stats.startTimestamp);
const total = (p: Paper) => pad(p.rows.length);
const serial = (p: Paper) => date(p).replaceAll('.', '').slice(2) + '-' +
  clock(p.data.stats.startTimestamp).replace(':','') + '-' + total(p);
const range = (p: Paper) => {
  const { startTimestamp: a, endTimestamp: b } = p.data.stats;
  return clock(a) + (a === b ? '' : ' — ' + (dateKey(a) === dateKey(b) ? '' : dateKey(b).slice(5) + ' ') + clock(b));
};

// A date changes the reading context. Only give it a separate row on the new day.
function sequence(p: Paper, y: number, draw: (row: Row, top: number, i: number) => number,
  options: { x?: number; gap?: number; color?: string; divider?: string; dateFace?: string } = {}) {
  const { x = 30, gap = p.gap, color = MUTED, divider } = options;
  let previous = '';
  p.rows.forEach((row, i) => {
    const day = dateKey(row.msg.createdAt);
    if (i) {
      if (day !== previous) {
        y += gap;
        p.label(day, x, y + 9, options.dateFace ?? mono(13), color);
        p.line(y + 9, x + 96, WIDTH - x, color, [2, 4]);
        y += 18 + gap;
      } else {
        if (divider) p.line(y + gap / 2, x, WIDTH - x, divider);
        y += gap;
      }
    }
    previous = day;
    y = draw(row, y, i);
  });
  return y;
}

function table(p: Paper, y: number, x: number, textX: number,
  style: { ink?: string; time?: string; divider?: string; timeFace?: string } = {}) {
  const { ink = INK, time = MUTED, divider, timeFace = mono(13) } = style;
  return sequence(p, y, (row, top) => {
    p.label(clock(row.msg.createdAt), x, top + p.pitch / 2, timeFace, time);
    return p.content(row, textX, top, ink);
  }, { x, color: time, gap: divider ? p.gap + 12 : p.gap, divider, dateFace: timeFace });
}

function paper(p: Paper, color: string) {
  p.background = (c, top, end) => box(c, 0, top, WIDTH, end - top, color);
}

function postalMark(c: Ctx, x: number, y: number, color: string) {
  c.save(); c.translate(x, y);
  c.strokeStyle = color; c.lineWidth = 2.5;
  c.strokeRect(13, 1, 30, 22);
  c.beginPath(); c.moveTo(13, 2); c.lineTo(28, 14); c.lineTo(43, 2); c.stroke();
  box(c, 3, 4, 7, 2.5, color); box(c, 0, 10.5, 10, 2.5, color); box(c, 5, 17, 5, 2.5, color);
  c.restore();
}

function barcode(c: Ctx, x: number, y: number, width: number, label: string, ink: string) {
  const bars = Array.from(label).flatMap(ch => {
    const v = ch.charCodeAt(0);
    return [1, 1 + v % 3, 2, 1, 1 + (v % 4), 2, 1, 1 + v % 2];
  });
  const unit = width / bars.reduce((sum, n) => sum + n, 0);
  let left = 0;
  bars.forEach((n, i) => {
    if (!(i % 2)) box(c, x + Math.round(left * unit), y, Math.max(1, Math.round((left + n) * unit) - Math.round(left * unit)), 32, ink);
    left += n;
  });
}

function seal(p: Paper, x: number, y: number, color: string, postal = false) {
  p.hit('stamp', x - 48, y - 48, 96, 96);
  if (!mark(p)) return;
  p.add(y - 49, 98, c => {
    c.save(); c.translate(x, y); c.rotate(-.19);
    c.globalAlpha = .9;
    c.strokeStyle = color;
    for (const r of [40, 35]) {
      c.lineWidth = r === 40 ? 2 : 1;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    }
    rule(c, -32, -12, 32, color); rule(c, -32, 12, 32, color);
    textAt(c, mark(p), 0, 0, font(15, 700, SERIF), color, 'center', 69);
    textAt(c, 'SLOW POST', 0, -20, mono(8.5), color, 'center');
    textAt(c, date(p).slice(5), 0, 21, mono(10), color, 'center');
    if (postal) {
      for (let i = -12; i <= 12; i += 6) {
        c.beginPath(); c.moveTo(-93, i);
        c.bezierCurveTo(-71, i - 11, -58, i + 10, -37, i); c.stroke();
      }
    }
    c.restore();
  });
}

function imprint(p: Paper, x: number, y: number, color: string, family?: string) {
  p.hit('stamp', x - 115, y - 25, 120, 50);
  if (!mark(p)) return;
  p.add(y - 25, 50, c => {
    c.save(); c.translate(x - 55, y); c.rotate(-.105);
    c.strokeStyle = color; c.lineWidth = 1.8; c.strokeRect(-54,-16,108,32);
    textAt(c, mark(p), 0, 1, font(16, 700, family), color, 'center', 94);
    c.restore();
  });
}

const receipt: Layout = p => {
  const paperColor = '#fffef8';
  p.background = (c, top, end) => {
    const h = p.height;
    box(c, 0, Math.max(7, top), WIDTH, Math.min(end, h - 7) - Math.max(7, top), paperColor);
    c.fillStyle = paperColor;
    for (let x = 0; x < WIDTH; x += 11) {
      c.beginPath(); c.moveTo(x, 7); c.lineTo(x + 5.5, 1.5); c.lineTo(x + 11, 7); c.fill();
      c.beginPath(); c.moveTo(x, h - 7); c.lineTo(x + 5.5, h - 1.5); c.lineTo(x + 11, h - 7); c.fill();
    }
  };
  p.add(33, 26, c => postalMark(c, 29, 34, INK));
  p.label('慢递', 83, 46, font(24, 700));
  p.label('SLOW POST', 145, 49, mono(13));
  p.label(date(p), 410, 46, mono(13), INK, 'right');
  p.line(75, 30, 410, INK, [], 2);
  const name = p.wrap('给  ' + p.data.contact.name, 239, font(17, 600));
  const heading = p.lines(name, 30, 88, font(17, 600), 26, INK, 239);
  p.label('NO. ' + serial(p), 410, 101, mono(11), MUTED, 'right');
  let y = p.caption(heading + 7, 30, 380, { after: 21 });
  p.line(y, 30, 410, '#777970', [4, 4]);
  y = table(p, y + p.gap + 5, 30, 92) + p.gap + 6;
  p.line(y, 30, 410, '#777970', [4, 4]);
  p.label('合计', 30, y + 28, font(14, 600));
  const { charCount, count, mediaCount } = p.data.stats;
  p.label([count + ' 条', charCount && charCount + ' 字', mediaCount && mediaCount + ' 张'].filter(Boolean).join('   /   '),
    92, y + 28, mono(14), INK, 'left', 214);
  p.add(y + 52, 32, c => barcode(c, 30, y + 52, 235, serial(p), INK));
  p.label(range(p), 30, y + 102, mono(12), MUTED);
  seal(p, 361, y + 64, RED);
  return y + 136;
};

const letter: Layout = p => {
  paper(p, '#f8f3e8');
  const ink = '#38352d', light = '#807462';
  p.label(date(p).replaceAll('.', ' / '), 34, 43, mono(13), light);
  seal(p, 364, 72, '#b04832', true);
  const name = p.wrap('致 ' + p.data.contact.name, 222, font(26, 600, SERIF));
  let y = p.lines(name, 34, 74, font(26, 600, SERIF), 36, ink, 222) + 25;
  y = p.caption(y, 34, 372, { face: font(18, 400, p.family), pitch: 31, color: ink, after: 22 });
  y = sequence(p, y, (row, top) => {
    p.label(clock(row.msg.createdAt), 34, top + p.pitch / 2, mono(12), light);
    row.lines.forEach((_, i) => p.line(top + (i + 1) * p.pitch, 85, 406, '#d9cdbc', [], .7));
    return p.content(row, 85, top, ink);
  }, { x: 34, color: light });
  p.line(y + 33, 34, 406, '#bbaa92');
  p.label(range(p), 34, y + 58, mono(12), light);
  p.label('慢  递', 406, y + 58, font(16, 600, SERIF), ink, 'right');
  return y + 94;
};

const calendar: Layout = p => {
  paper(p, '#fffefa');
  const d = new Date(p.data.stats.startTimestamp);
  const red = '#c53525';
  p.add(0, 38, c => {
    for (const x of [119, 321]) {
      disc(c, x, 21, 8, '#d6d5cd'); disc(c, x, 21, 6.5, '#393832');
      disc(c, x, 22, 5.5, '#54534d');
    }
  });
  p.label(pad(d.getDate()), 24, 102, font(126, 700, 'Arial, sans-serif'));
  p.label(months[d.getMonth()] + '  ' + days[d.getDay()], 410, 79, font(29, 700), red, 'right');
  p.label(d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月    星期' + '日一二三四五六'[d.getDay()],
    410, 124, font(15, 500), INK, 'right');
  p.line(174, 30, 410, INK, [], 4);
  let y = p.caption(196, 30, 380, { face: font(19, 600, p.family), color: INK, pitch: 30, after: 23 });
  y = table(p, y, 30, 94, { time: red, divider: '#deddd6' }) + 28;
  p.line(y);
  const name = p.wrap('给 ' + p.data.contact.name, 212, font(14, 500));
  const bottom = p.lines(name, 30, y + 19, font(14, 500), 22, INK, 212);
  p.label(mark(p) || total(p) + ' 条', 384, y + 30, mono(13), MUTED, 'right', 126);
  p.hit('stamp', 253, y + 9, 137, 42);
  p.add(y + 20, 20, c => disc(c, 402, y + 30, 8, red));
  return bottom + 20;
};

function train(c: Ctx, x: number, y: number, ink: string, window: string) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(48, 0); c.bezierCurveTo(59, 0, 63, 7, 70, 15);
  c.quadraticCurveTo(73, 20, 68, 20); c.lineTo(0, 20); c.closePath(); c.fillStyle = ink; c.fill();
  for (let i = 0; i < 5; i++) box(c, 4 + i * 9, 5, 6, 6, window, 1);
  c.beginPath(); c.moveTo(50, 5); c.lineTo(58, 5); c.lineTo(64, 11); c.lineTo(50, 11); c.fillStyle = window; c.fill();
  box(c, 0, 15, 70, 2, '#df734b');
  for (const ax of [8, 15, 49, 56]) disc(c, ax, 21, 3, ink);
  rule(c, -5, 25, 76, ink, [], 1.5);
  c.restore();
}

const ticket: Layout = p => {
  const teal = '#164547', base = '#f5f0dd';
  const tear = 164;
  const detail = font(13, 400, YAHEI);
  p.background = (c, top, end) => {
    box(c, 0, top, WIDTH, end - top, base);
    box(c, 0, 0, WIDTH, 42, teal);
    c.save(); c.globalCompositeOperation = 'destination-out';
    for (const x of [0, WIDTH]) for (const y of [0, tear, p.height]) disc(c, x, y, y === tear ? 12 : 9, '#000');
    c.restore();
  };
  p.label('慢递特快', 30, 21, font(16, 700, YAHEI), base);
  p.label('SP  ' + serial(p), 410, 21, detail, base, 'right');
  p.label(p.data.senderName, 30, 88, font(p.data.senderName.length > 5 ? 22 : 26, 700, YAHEI), teal, 'left', 136);
  p.hit('sender', 24, 60, 148, 56);
  p.add(71, 30, c => train(c, 185, 75, teal, base));
  const face = font(p.data.contact.name.length > 6 ? 17 : p.data.contact.name.length === 6 ? 22 : 26, 700, YAHEI);
  const names = p.wrap(p.data.contact.name, 142, face);
  names.forEach((name, i) => p.label(name, 410, 88 + (i - (names.length - 1) / 2) * 21, face, teal, 'right', 142));
  p.label(date(p).replace('.', '年').replace('.', '月') + '日    ' + clock(p.data.stats.startTimestamp), 30, 131, detail, teal);
  p.label('直达    /    ' + total(p) + ' 条', 410, 131, detail, teal, 'right');
  p.line(tear, 18, 422, '#7c8981', [6, 5]);
  let y = p.caption(tear + 23, 32, 376, { face: font(17, 600, p.family), color: teal, after: 20 });
  y = table(p, y, 32, 100, { ink: '#252f2a', time: '#4b6a64', timeFace: detail }) + 25;
  p.add(y - 4, 8, c => { for (let x = 32; x <= 408; x += 12) disc(c, x, y, 2.1, '#b0af9d'); });
  p.label('仅供本人签收', 32, y + 42, font(14, 400, YAHEI), teal);
  imprint(p, 405, y + 43, '#b44429', YAHEI);
  return y + 85;
};

const bubbles: Layout = p => {
  paper(p, '#fcfcfa');
  const color = /^#[0-9a-f]{6}$/i.test(p.data.contact.dotColor) ? p.data.contact.dotColor : RED;
  const face = font(24, 600, p.family);
  const heading = p.lines(p.wrap('给 ' + p.data.contact.name, 276, face), 28, 26, face, 34, INK, 276);
  p.label(date(p), 28, heading + 17, mono(13), MUTED);
  const hours = new Set(p.rows.map(row => new Date(row.msg.createdAt).getHours()));
  p.add(27, 54, c => {
    for (let i = 0; i < 24; i++) disc(c, 337 + (i % 6) * 14, 33 + Math.floor(i / 6) * 14, 4.3, hours.has(i) ? color : '#dfdfdb');
  });
  let y = p.caption(heading + 47, 28, 384, { face: font(17, 400, p.family), after: 20 });
  y = sequence(p, y, (row, top) => {
    const h = row.h + 24;
    if (row.lines.length) p.add(top, h, c => box(c, 26, top, row.w + 34, h, color + '16', 24));
    p.label(clock(row.msg.createdAt), 412, top + h - 22, mono(12), MUTED, 'right');
    p.content(row, row.lines.length ? 43 : 26, top + 12);
    return top + h;
  }, { gap: p.compact ? 7 : 12, x: 28 });
  p.line(y + 23, 28, 412, '#d6d6d1');
  p.label(total(p) + ' 条   /   ' + range(p), 28, y + 50, mono(12), MUTED, 'left', 237);
  p.label(mark(p) || '慢递', 390, y + 50, font(13, 600), INK, 'right', 114);
  p.hit('stamp', 271, y + 29, 121, 42);
  p.add(y + 42, 16, c => {
    const bits = ['0110110','1111111','1111111','0111110','0011100','0001000'];
    bits.forEach((s, j) => Array.from(s).forEach((v, i) => { if (+v) box(c, 398 + i * 2, y + 44 + j * 2, 2, 2, color); }));
  });
  return y + 79;
};

const pager: Layout = p => {
  const ink = '#293728';
  p.add(80, 18, c => {
    for (let n = 0; n < 4; n++) box(c, 48 + n * 5, 94 - 4 * n, 3, 4 + n * 4, ink);
    c.lineWidth = 1.8; c.strokeStyle = ink; c.strokeRect(363, 84, 24, 12);
    box(c, 388, 87, 3, 6, ink);
    for (let n = 0; n < 3; n++) box(c, 366 + n * 6, 87, 4, 6, ink);
  });
  p.label(date(p), 82, 91, mono(14), ink);
  p.label('MSG ' + total(p), 349, 91, mono(14), ink, 'right');
  p.line(111, 48, 392, ink, [], 2);
  const face = font(21, 400, '"Cubic 11", monospace');
  const heading = p.lines(p.wrap('TO  ' + p.data.contact.name, 344, face), 48, 123, face, 30, ink, 344);
  let y = p.caption(heading + 8, 48, 344, { face: font(16, 400, p.family), color: ink, after: 18 });
  p.line(y, 48, 392, '#727d65', [2, 3]);
  y = sequence(p, y + 18, (row, top, i) => {
    p.label('[' + pad(i + 1) + ']', 48, top + 8, mono(13), '#47573e');
    p.label(clock(row.msg.createdAt), 392, top + 8, mono(14), ink, 'right');
    return p.content(row, 48, top + 24, ink);
  }, { x: 48, color: ink, gap: p.gap + 9, divider: '#89967c' }) + 22;
  p.line(y, 48, 392, ink, [2, 3]);
  p.label(mark(p) || 'END OF MESSAGE', 48, y + 25, mono(13), ink);
  p.hit('stamp', 43, y + 5, 180, 40);
  p.add(y + 21, 8, c => box(c, 384, y + 21, 8, 8, ink));
  const h = pagerHeight(y);
  p.background = (c, top, end) => drawPager(c, h, top, end);
  return h;
};

const film: Layout = p => {
  const ink = '#f4e9d7', orange = '#ffa453';
  p.background = (c, top, end) => {
    box(c, 0, top, WIDTH, end - top, '#191816');
    for (let y = 15 + Math.max(0, Math.floor((top - 37) / 34)) * 34; y < Math.min(end, p.height - 28); y += 34) {
      for (const x of [11, 415]) box(c, x, y, 14, 20, '#e8e2d4', 2.5);
    }
  };
  p.label('SP  /  400', 46, 38, mono(14), orange);
  p.label(date(p), 394, 38, mono(14), orange, 'right');
  const face = font(24, 600, p.family);
  const heading = p.lines(p.wrap('给 ' + p.data.contact.name, 298, face), 46, 65, face, 34, ink, 298);
  p.add(67, 32, c => {
    disc(c, 378, 81, 14, orange); disc(c, 384, 76, 12, '#191816');
    disc(c, 391, 88, 1.5, orange);
  });
  let y = p.caption(heading + 12, 46, 348, { color: '#d8cbb7', pitch: 27, after: 23 });
  y = sequence(p, y, (row, top, i) => {
    const h = row.h + 64;
    p.add(top, h, c => box(c, 42, top, 356, h, '#2b2926'));
    p.content(row, 63, top + 18, ink);
    p.label(pad(i + 1) + ' A', 63, top + h - 23, mono(12), '#baa992');
    p.label(clock(row.msg.createdAt), 377, top + h - 23, mono(16), orange, 'right');
    return top + h;
  }, { gap: p.compact ? 9 : 14, color: orange, x: 46 });
  p.label('◀  ' + total(p) + ' EXP', 46, y + 47, mono(14), orange);
  imprint(p, 393, y + 46, orange);
  return y + 91;
};

const layouts: Record<ExportTemplateId, Layout> = { receipt, postmark: letter, calendar, ticket, bubbles, pager, film };

export function compose(data: ExportPayload, photos: Photos): Paper {
  const p = new Paper(data, photos);
  p.height = Math.ceil(layouts[data.templateId](p));
  return p;
}
