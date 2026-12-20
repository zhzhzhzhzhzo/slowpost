export const pad = (n: number, digits = 2) => String(n).padStart(digits, '0');

export function clock(ts: number) {
  const d = new Date(ts);
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}

export function dateKey(ts: number) {
  const d = new Date(ts);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('.');
}

const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }) : null;

export function graphemes(value: string): string[] {
  if (!segmenter || /^[\x20-\x7e\u3000-\u9fff\uff01-\uff60]*$/.test(value)) return Array.from(value);
  return Array.from(segmenter.segment(value), item => item.segment);
}
