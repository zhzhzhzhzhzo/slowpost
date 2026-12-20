import type { HapticLevel, ThemeMode } from '../../types';

export interface ResolvedTheme {
  mode: ThemeMode;
  label: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  lineSoft: string;
  accent: string;
  accentPressed: string;
  onAccent: string;
  accentSoft: string;
  maskSelected: string;
  maskPreview: string;
  scrim: string;
}

export const THEMES: Record<ThemeMode, ResolvedTheme> = {
  day: {
    mode: 'day',
    label: '日间',
    bg: '#F9F9F6',
    surface: '#ECEDE9',
    ink: '#20211E',
    muted: '#686A64',
    line: '#bcbdb8',
    lineSoft: 'rgba(18, 18, 18, 0.14)',
    accent: '#CF2822',
    accentPressed: '#B5141B',
    onAccent: '#FFFFFF',
    accentSoft: 'rgba(215, 25, 33, 0.14)',
    maskSelected: 'rgba(215, 25, 33, 0.11)',
    maskPreview: 'rgba(215, 25, 33, 0.07)',
    scrim: 'rgba(18, 18, 18, 0.38)',
  },
  night: {
    mode: 'night',
    label: '夜间',
    bg: '#1B1C1F',
    surface: '#25262B',
    ink: '#F5F5F7',
    muted: '#A4A6B0',
    line: '#383A42',
    lineSoft: 'rgba(245, 245, 247, 0.12)',
    accent: '#FFD000',
    accentPressed: '#E0B600',
    onAccent: '#121212',
    accentSoft: 'rgba(255, 208, 0, 0.12)',
    maskSelected: 'rgba(255, 208, 0, 0.14)',
    maskPreview: 'rgba(255, 208, 0, 0.08)',
    scrim: 'rgba(0, 0, 0, 0.60)',
  },
};

export const DOT_COLOR_PRESETS: Array<{ name: string; hex: string }> = [
  { name: '瑞士红', hex: '#D71921' },
  { name: '警戒黄', hex: '#FFD000' },
  { name: '工业橙', hex: '#FF4D00' },
  { name: '错版蓝', hex: '#2454FF' },
  { name: '电光品红', hex: '#DF0059' },
  { name: '信号绿', hex: '#009E60' },
  { name: '钴光紫', hex: '#6338F5' },
  { name: '青钛蓝', hex: '#0095B6' },
  { name: '酸柠绿', hex: '#9EC700' },
  { name: '冷石墨', hex: '#5A5E6B' },
];

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return THEMES[mode];
}

const THEME_STORAGE_KEY = 'mandi.slot01.mode.v3';

export function loadSavedMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'day' || raw === 'night') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'day';
}

let themeFrame = 0;
export function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolved = THEMES[mode];
  const root = document.documentElement;
  root.classList.add('changing-theme');
  root.setAttribute('data-mode', resolved.mode);
  root.style.setProperty('--bg', resolved.bg);
  root.style.setProperty('--surface', resolved.surface);
  root.style.setProperty('--ink', resolved.ink);
  root.style.setProperty('--muted', resolved.muted);
  root.style.setProperty('--line', resolved.line);
  root.style.setProperty('--line-soft', resolved.lineSoft);
  root.style.setProperty('--accent', resolved.accent);
  root.style.setProperty('--accent-pressed', resolved.accentPressed);
  root.style.setProperty('--on-accent', resolved.onAccent);
  root.style.setProperty('--accent-soft', resolved.accentSoft);
  root.style.setProperty('--mask-selected', resolved.maskSelected);
  root.style.setProperty('--mask-preview', resolved.maskPreview);
  root.style.setProperty('--scrim', resolved.scrim);

  void root.offsetWidth;
  cancelAnimationFrame(themeFrame);
  themeFrame = requestAnimationFrame(() => root.classList.remove('changing-theme'));

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved.bg);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
  return resolved;
}

const VIBRATE_PATTERNS: Record<HapticLevel, number | number[]> = {
  light: 12,
  medium: 24,
  tick: 8,
  success: [16, 45, 22],
};

export function triggerHaptic(level: HapticLevel): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(VIBRATE_PATTERNS[level]);
    } catch {
      // Ignore unsupported environments
    }
  }
}
