import { graphemes } from '../../format';
import type { EasterEggStamp, Message, SceneTag, SliceStats } from '../../types';

export interface SceneMeta {
  id: SceneTag;
  label: string;
  defaultEvent: string;
}

export const SCENES: SceneMeta[] = [
  { id: 'none', label: '无', defaultEvent: '' },
  { id: 'study', label: '学习', defaultEvent: '刷题' },
  { id: 'busy', label: '忙碌', defaultEvent: '忙工作' },
  { id: 'sleep', label: '睡觉', defaultEvent: '休息' },
  { id: 'alone', label: '独处', defaultEvent: '独处' },
  { id: 'general', label: '通用', defaultEvent: '' },
];

const COPY_LIBRARY: Record<Exclude<SceneTag, 'none'>, string[]> = {
  study: [
    '等你合上书，再慢慢看。', '你在{事件}，我在攒话。', '课间休息一下，给你看点别的。',
    '这 {条数} 件小事，留到下课再说。', '写到哪儿啦？先喝口水吧。', '刚才有点想你，又怕你分心。',
    '这张小纸条，夹在你今天看完的那一页。', '等你歇一会儿，我们再聊。', '你专心{事件}的时候，我记了这些。',
    '书先合一下，听我说会儿话。',
  ],
  busy: [
    '忙完了吧，给你看点今天的小事。', '知道你在{事件}，我先记在这里。', '刚才那 {时长}，有这么些事想告诉你。',
    '你忙你的，我慢慢写。', '没急事，想和你说说话。', '这 {条数} 件事，等你有空再看。',
    '给刚忙完的你。', '手里的事做完了，再来听我唠叨。', '有空的时候，看看我这边。', '想起你在{事件}，就先存下来了。',
  ],
  sleep: [
    '等你睡醒，给你看。', '睡得好吗？刚才想告诉你这些。', '写给醒来以后的你。',
    '你睡着以后，我又想起了点事。', '怕吵醒你，就写在这儿了。', '睡醒别急着起，再躺一会儿。',
    '你在{事件}，我在这边小声说。', '在你枕边留了张纸条。', '刚刚路过的 {时长}，给你补上。', '睁开眼，慢慢看。',
  ],
  alone: [
    '想看的时候再看，不用回。', '各自安静了一会儿，也还是想你。', '你慢慢来，我把话留在这里。',
    '不用接话，我就坐一会儿。', '有 {条数} 件小事，等你想听了再说。', '留给你一个人的时候。',
    '想到什么就写了，没什么顺序。', '等想聊天了再来找我。', '这 {时长}，我过得挺好。', '只想让你知道，我在。',
  ],
  general: [
    '刚才的这些小事，都想说给你听。', '给你看看我这边。', '有 {条数} 件事，想和你说。',
    '这 {时长}，我都在忙这些。', '见面还早，先写给你。', '从{时段}捎来的几句话。',
    '一不小心，写了 {字数} 个字。', '趁还记得，赶快告诉你。', '留到现在，刚好一起给你看。', '都是小事，都想让你知道。',
  ],
};

function getTimePeriod(ts: number): string {
  const hour = new Date(ts).getHours();
  if (hour >= 0 && hour < 5) return '深夜';
  if (hour >= 5 && hour < 11) return '清晨';
  if (hour >= 11 && hour < 14) return '午间';
  if (hour >= 14 && hour < 18) return '午后';
  if (hour >= 18 && hour < 22) return '傍晚';
  return '夜晚';
}

function formatDuration(ms: number): string {
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  if (totalMinutes < 60) return `${totalMinutes}分钟`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}小时${minutes}分` : `${hours}小时`;
}

export function computeSliceStats(messages: Message[]): SliceStats {
  const sorted = [...messages].sort((a, b) => a.createdAt - b.createdAt);
  const startTimestamp = sorted[0]?.createdAt ?? Date.now();
  const endTimestamp = sorted[sorted.length - 1]?.createdAt ?? startTimestamp;
  const durationMs = Math.max(0, endTimestamp - startTimestamp);
  const charCount = sorted.reduce((sum, m) => sum + (m.text ? graphemes(m.text.trim()).length : 0), 0);
  const mediaCount = sorted.filter((m) => m.kind === 'image' || m.kind === 'sticker').length;

  return {
    count: sorted.length,
    charCount,
    mediaCount,
    durationMs,
    durationText: formatDuration(durationMs),
    timePeriod: getTimePeriod(endTimestamp),
    startTimestamp,
    endTimestamp,
  };
}

export function buildCaption(
  scene: SceneTag,
  stats: SliceStats,
  variantIndex: number,
  eventLabel?: string
): string {
  if (scene === 'none') return '';
  const list = COPY_LIBRARY[scene];
  const event = eventLabel?.trim();
  let template = list[variantIndex % list.length];
  if (scene === 'general' && variantIndex === 0 && stats.count === 1) template = '刚才，想到了你。';
  if (stats.durationMs < 60_000 && template.includes('{时长}')) template = '刚才突然想和你说说话。';
  if (stats.charCount === 0 && template.includes('{字数}')) template = '给你看看这些。';
  const prefix = event && !template.includes('{事件}') ? '「' + event + '」\n' : '';
  const variables: Record<string, string> = {
    事件: event || SCENES.find(s => s.id === scene)?.defaultEvent || '',
    时长: stats.durationText, 条数: String(stats.count), 字数: String(stats.charCount), 时段: stats.timePeriod,
  };
  return prefix + template.replace(/\{(事件|时长|条数|字数|时段)\}/g, (_, key: string) => variables[key]);
}

export function getSceneVariantCount(scene: SceneTag): number {
  if (scene === 'none') return 0;
  return COPY_LIBRARY[scene].length;
}

/**
 * Slot 04 五大隐藏彩蛋印章规则（纯本地无感计算）
 */
export function evaluateEasterEggs(messages: Message[], stats: SliceStats): EasterEggStamp[] {
  const stamps: EasterEggStamp[] = [];
  if (messages.length === 0) return stamps;

  const sorted = [...messages].sort((a, b) => a.createdAt - b.createdAt);

  const lateNightCount = sorted.filter((m) => {
    const h = new Date(m.createdAt).getHours();
    return h >= 0 && h < 5;
  }).length;
  if (lateNightCount / sorted.length >= 0.6) {
    stamps.push({ id: 'late-night', title: '深夜限定投递', code: '00-05H' });
  }

  if (stats.charCount > 500) {
    stamps.push({ id: 'chatterbox', title: '话痨认证', code: '500+CH' });
  }

  if (stats.mediaCount >= 5) {
    stamps.push({ id: 'rich-media', title: '图文并茂', code: '5+IMG' });
  }

  if (stats.durationMs > 4 * 60 * 60 * 1000) {
    stamps.push({ id: 'long-standby', title: '超长待机思念', code: '4H+' });
  }

  let burstStreak = 1;
  let hasBurst = false;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].createdAt - sorted[i - 1].createdAt < 30_000) {
      burstStreak += 1;
      if (burstStreak >= 5) {
        hasBurst = true;
        break;
      }
    } else {
      burstStreak = 1;
    }
  }
  if (hasBurst) {
    stamps.push({ id: 'rapid-fire', title: '机关枪连发', code: 'BURST' });
  }

  return stamps;
}
