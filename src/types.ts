export type ThemeMode = 'day' | 'night';

export type ViewId = 'contacts' | 'chat' | 'export';

export type MessageKind = 'text' | 'image' | 'sticker';

export type SceneTag = 'none' | 'study' | 'busy' | 'sleep' | 'alone' | 'general';

export type ExportTemplateId =
  | 'receipt'
  | 'film'
  | 'pager'
  | 'ticket'
  | 'postmark'
  | 'calendar'
  | 'bubbles';

export type FontPresetId =
  | 'yahei'
  | 'heiti'
  | 'songti'
  | 'yuanti'
  | 'lifang'
  | 'nailao'
  | 'maobi';

export type HapticLevel = 'light' | 'medium' | 'tick' | 'success';

export interface Contact {
  id: string;
  name: string;
  avatarDataUrl?: string;
  dotColor: string;
  createdAt: number;
}

export interface Message {
  id: string;
  contactId: string;
  kind: MessageKind;
  text?: string;
  mediaDataUrl?: string;
  isGif?: boolean;
  createdAt: number;
  exportedAt?: number;
}

export interface StickerItem {
  id: string;
  label: string;
  dataUrl: string;
  isGif?: boolean;
}

export interface SliceStats {
  count: number;
  charCount: number;
  mediaCount: number;
  durationMs: number;
  durationText: string;
  timePeriod: string;
  startTimestamp: number;
  endTimestamp: number;
}

export interface EasterEggStamp {
  id: string;
  title: string;
  code: string;
}

export interface ExportPayload {
  contact: Contact;
  messages: Message[];
  templateId: ExportTemplateId;
  fontId: FontPresetId;
  scene: SceneTag;
  eventLabel: string;
  senderName: string;
  stampText: string;
  caption: string;
  stats: SliceStats;
  stamps: EasterEggStamp[];
  mode: ThemeMode;
}

export interface Activation {
  x: number;
  y: number;
  time: number;
}
