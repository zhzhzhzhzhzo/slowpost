import type { ExportTemplateId, FontPresetId } from '../../types';

export interface FontPresetSpec {
  id: FontPresetId;
  label: string;
  cssFamily: string;
  canvasFamily: string;
  pixelCrisp?: boolean;
}

export const FONT_PRESETS: FontPresetSpec[] = [
  {
    id: 'heiti',
    label: '黑体',
    cssFamily: '"Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    canvasFamily: '"Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
  },
  {
    id: 'songti',
    label: '宋体',
    cssFamily: 'Georgia, "Songti SC", "Noto Serif SC", "SimSun", serif',
    canvasFamily: 'Georgia, "Songti SC", "Noto Serif SC", "SimSun", serif',
  },
  {
    id: 'yuanti',
    label: '圆体',
    cssFamily: '"LXGW Marker Gothic", "YouYuan", "PingFang SC", sans-serif',
    canvasFamily: '"LXGW Marker Gothic", "YouYuan", "PingFang SC", sans-serif',
  },
  {
    id: 'lifang',
    label: '立方',
    cssFamily: '"Cubic 11", "IBM Plex Mono", monospace',
    canvasFamily: '"Cubic 11", "IBM Plex Mono", monospace',
    pixelCrisp: true,
  },
  {
    id: 'nailao',
    label: '奶酪',
    cssFamily: '"ZCOOL KuaiLe", "LXGW Marker Gothic", cursive, sans-serif',
    canvasFamily: '"ZCOOL KuaiLe", "LXGW Marker Gothic", cursive, sans-serif',
  },
  {
    id: 'maobi',
    label: '毛笔',
    cssFamily: '"Zhi Mang Xing", "Noto Serif SC", cursive',
    canvasFamily: '"Zhi Mang Xing", "Noto Serif SC", cursive',
  },
];

// Keep the six positions in the picker stable. Only the ticket uses YaHei for
// both the body default and the permanent printed information.
export const YAHEI = '"Microsoft YaHei", "微软雅黑", "Microsoft YaHei UI", "PingFang SC", "Noto Sans SC", sans-serif';
const yahei: FontPresetSpec = { id: 'yahei', label: '微软雅黑', cssFamily: YAHEI, canvasFamily: YAHEI };
const ticketFonts = [yahei, ...FONT_PRESETS.filter(f => f.id !== 'heiti')];

export function fontPresetsFor(template: ExportTemplateId) {
  return template === 'ticket' ? ticketFonts : FONT_PRESETS;
}

export interface ExportTemplateSpec {
  id: ExportTemplateId;
  label: string;
  defaultFont: FontPresetId;
  defaultStamp: string;
  supportsSender?: boolean;
}

export const EXPORT_TEMPLATES: ExportTemplateSpec[] = [
  {
    id: 'receipt',
    label: '小票',
    defaultFont: 'heiti',
    defaultStamp: '慢递专送',
  },
  {
    id: 'bubbles',
    label: '胶囊',
    defaultFont: 'yuanti',
    defaultStamp: '',
  },
  {
    id: 'postmark',
    label: '信笺',
    defaultFont: 'songti',
    defaultStamp: '见字如面',
  },
  {
    id: 'ticket',
    label: '车票',
    defaultFont: 'yahei',
    defaultStamp: '已检票',
    supportsSender: true,
  },
  {
    id: 'pager',
    label: '传呼机',
    defaultFont: 'lifang',
    defaultStamp: '',
  },
  {
    id: 'film',
    label: '胶片',
    defaultFont: 'heiti',
    defaultStamp: '留影',
  },
  {
    id: 'calendar',
    label: '台历',
    defaultFont: 'heiti',
    defaultStamp: '',
  },
];

export function getFontSpec(id: FontPresetId): FontPresetSpec {
  if (id === 'yahei') return yahei;
  return FONT_PRESETS.find((f) => f.id === id) ?? FONT_PRESETS[0];
}

export function getTemplateSpec(id: ExportTemplateId): ExportTemplateSpec {
  return EXPORT_TEMPLATES.find((t) => t.id === id) ?? EXPORT_TEMPLATES[0];
}
