import type { Contact, Message, StickerItem } from '../../types';

export interface Library { contacts: Contact[]; messages: Message[]; stickers: StickerItem[] }

// Local illustrations for a fresh install only. Existing records are never reseeded.
function scene(drawing: string) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">' + drawing + '</svg>');
}

const sunset = scene(`
  <path fill="#e8b997" d="M0 0h720v440H0z"/>
  <circle cx="481" cy="186" r="83" fill="#ffebba"/>
  <path fill="#ce7960" d="M0 200l80-18 62 21 50-12 100 20 52 20 82-5 95 24 65-8 134-51v249H0z"/>
  <path fill="#a6594c" d="M0 272l61-18 93-4 63-22 42 12 81 1 99 54 143-40 69-14 69-9v208H0z"/>
  <path fill="#5c5050" d="M0 279l160 19 51-10 127 12 33-9 74 20 59-28 81-7 58-20 77-9v193H0z"/>
  <path fill="#343d43" d="M0 284h39v-34h43v48h16v-30h74v56h24v-9h29v-17h73v26h17v12h55v-21h22v14h58v-27h49v25h72v-59h45v-12h17v-35h61v51h26v168H0z"/>
  <g stroke="#df9365" stroke-width="7" stroke-dasharray="9 9"><path d="M118 281h43M236 312h37M643 237h36M646 251h37M581 286h26M53 265h15"/></g>
  <path fill="#252b32" d="M0 361h720v79H0zM159 46h9l5 328h-19zM110 82h121v7H110zM128 112h74v6h-74z"/>
  <g fill="none" stroke="#252b32" stroke-width="2.6"><path d="M-12 50Q73 84 119 83Q394 149 739 1M-12 56Q66 94 146 83Q423 162 743 18M-12 102Q66 119 193 115Q473 203 730 103M-12 74Q113 95 223 82Q390 139 728 55"/><path d="M268 146q11-2 17 5 2-8 12-12m35 32q9-2 15 4 2-8 10-10"/></g>
  <path d="M0 394h720M0 401h720" stroke="#505052" stroke-width="3"/>
`);
const coffee = scene(`
  <path fill="#c1b09a" d="M0 0h720v440H0z"/>
  <path fill="#e7d3af" d="M-30 43L533 0 310 440H0z"/>
  <path fill="#9a8267" d="M0 243L720 93v24L0 268zm472-254h34L281 451h-31z" opacity=".65"/>
  <g transform="translate(167 188) rotate(-16)"><path fill="#9e5435" d="M-89-98Q-136-160-34-158H53Q130-154 99-92V103H-89z"/>
  <path fill="#e2a255" d="M-77-102Q-105-145-41-147H53Q116-147 88-99V88H-77z"/>
  <rect x="-31" y="-64" width="62" height="55" rx="6" fill="#ffe19e"/></g>
  <ellipse cx="501" cy="270" rx="151" ry="135" fill="#675248"/>
  <circle cx="450" cy="202" r="143" fill="#ebe3d3"/>
  <circle cx="450" cy="202" r="118" fill="#c3baaa"/>
  <path d="M520 232q97 19 64 58-27 30-80-25" fill="none" stroke="#faf2df" stroke-width="21"/>
  <circle cx="450" cy="202" r="95" fill="#fff6e4"/>
  <circle cx="450" cy="202" r="82" fill="#b8703a"/><circle cx="451" cy="204" r="76" fill="#593727"/>
  <path d="M391 180q12-40 61-44" stroke="#e8ba7d" stroke-width="6" fill="none"/><path fill="#f9f4e3" opacity=".15" d="M452 131l-53 115 45 26 56-122z"/>
`);

function makeStickerSvgDataUrl(bg: string, fg: string, line1: string, line2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">
    <rect width="220" height="220" fill="${bg}"/>
    <rect x="10" y="10" width="200" height="200" fill="none" stroke="${fg}" stroke-width="2.5"/>
    <text x="110" y="104" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="${fg}">${line1}</text>
    <text x="110" y="146" text-anchor="middle" font-family="monospace" font-size="16" font-weight="600" fill="${fg}" opacity="0.78">${line2}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEFAULT_CONTACTS: Contact[] = [
  {
    id: 'c-linyu',
    name: '林屿',
    dotColor: '#D71921',
    createdAt: Date.now() - 86400000 * 10,
  },
  {
    id: 'c-sister',
    name: '姐姐',
    dotColor: '#FF4D00',
    createdAt: Date.now() - 86400000 * 6,
  },
  {
    id: 'c-mom',
    name: '妈',
    dotColor: '#2454FF',
    createdAt: Date.now() - 86400000 * 3,
  },
];

function buildSeedMessages(): Message[] {
  const now = Date.now();
  const min = 60 * 1000;
  const sunsetPhoto = sunset;
  const coffeePhoto = coffee;

  return [
    {
      id: 'm-1',
      contactId: 'c-linyu',
      kind: 'text',
      text: '你先做题，我把想说的都记在这儿。',
      createdAt: now - 165 * min,
    },
    {
      id: 'm-2',
      contactId: 'c-linyu',
      kind: 'text',
      text: '刚才下楼，才发现今天穿少了。',
      createdAt: now - 148 * min,
    },
    {
      id: 'm-3',
      contactId: 'c-linyu',
      kind: 'image',
      mediaDataUrl: sunsetPhoto,
      createdAt: now - 122 * min,
    },
    {
      id: 'm-4',
      contactId: 'c-linyu',
      kind: 'text',
      text: '图书馆南边的窗户，今天的晚霞。',
      createdAt: now - 121 * min,
    },
    {
      id: 'm-5',
      contactId: 'c-linyu',
      kind: 'text',
      text: '二楼靠窗那家又开始做番茄牛腩了。\n考完一起去吃吧。',
      createdAt: now - 94 * min,
    },
    {
      id: 'm-6',
      contactId: 'c-linyu',
      kind: 'text',
      text: '耳机里放到你上次哼的那首歌了。',
      createdAt: now - 72 * min,
    },
    {
      id: 'm-7',
      contactId: 'c-linyu',
      kind: 'image',
      mediaDataUrl: coffeePhoto,
      createdAt: now - 46 * min,
    },
    {
      id: 'm-8',
      contactId: 'c-linyu',
      kind: 'text',
      text: '给你留了一片吐司，黄油多放了一点。',
      createdAt: now - 28 * min,
    },
    {
      id: 'm-9',
      contactId: 'c-linyu',
      kind: 'text',
      text: '等你下楼。',
      createdAt: now - 9 * min,
    },
    {
      id: 'm-10',
      contactId: 'c-sister',
      kind: 'text',
      text: '姐你还在开复盘会吧，先不打扰你，周末回家我带那家手冲豆子。',
      createdAt: now - 210 * min,
    },
    {
      id: 'm-11',
      contactId: 'c-sister',
      kind: 'text',
      text: '楼下新开的面包店可颂出炉很香，留了一袋放冷冻。',
      createdAt: now - 155 * min,
    },
    {
      id: 'm-12',
      contactId: 'c-sister',
      kind: 'text',
      text: '对了，你上次问的那本建筑画册我帮你买到了。',
      createdAt: now - 80 * min,
    },
    {
      id: 'm-13',
      contactId: 'c-sister',
      kind: 'text',
      text: '开完会别立刻看手机太久，喝口热水歇五分钟。',
      createdAt: now - 35 * min,
    },
    {
      id: 'm-14',
      contactId: 'c-mom',
      kind: 'text',
      text: '妈你午休先睡，不用回我，我刚吃完午饭准备回工位。',
      createdAt: now - 300 * min,
    },
    {
      id: 'm-15',
      contactId: 'c-mom',
      kind: 'text',
      text: '降温了，阳台那盆绿萝我提醒你晚上收进屋。',
      createdAt: now - 190 * min,
    },
    {
      id: 'm-16',
      contactId: 'c-mom',
      kind: 'text',
      text: '周六中午回家吃饭，想吃你炖的排骨汤。',
      createdAt: now - 60 * min,
    },
  ];
}

const DEFAULT_STICKERS: StickerItem[] = [
  {
    id: 'st-1',
    label: '摸摸头',
    dataUrl: makeStickerSvgDataUrl('#EBEBE6', '#111111', '摸摸头', 'QUIET PAT'),
  },
  {
    id: 'st-2',
    label: '等你下课',
    dataUrl: makeStickerSvgDataUrl('#D71921', '#FFFFFF', '等你考完', 'STANDBY'),
  },
  {
    id: 'st-3',
    label: '喝水提醒',
    dataUrl: makeStickerSvgDataUrl('#141416', '#FFFFFF', '记得喝水', 'HYDRATE'),
  },
  {
    id: 'st-4',
    label: '收到请回',
    dataUrl: makeStickerSvgDataUrl('#FF4D00', '#FFFFFF', '思念寄达', 'DISPATCH'),
  },
];

const keys = ['contacts', 'messages', 'stickers'] as const;
type Key = typeof keys[number];

function validate<K extends Key>(key: K, data: unknown): Library[K] {
  const ids = new Set<string>();
  if (!Array.isArray(data) || !data.every(item => {
    if (!item || typeof item.id !== 'string' || ids.has(item.id)) return false;
    ids.add(item.id);
    const isImage = (source: unknown) => typeof source === 'string' && source.startsWith('data:image/');
    if (key === 'contacts') return typeof item.name === 'string' && typeof item.dotColor === 'string'
      && (!item.avatarDataUrl || isImage(item.avatarDataUrl));
    if (key === 'stickers') return isImage(item.dataUrl) && typeof item.label === 'string';
    return typeof item.contactId === 'string' && Number.isFinite(new Date(item.createdAt).getTime())
      && (item.kind === 'text' ? typeof item.text === 'string'
        : ['sticker', 'image'].includes(item.kind) && isImage(item.mediaDataUrl));
  })) throw new Error('本地记录格式异常，原数据已保留。请检查旧版记录后重试。');
  return data as Library[K];
}

function readLegacy(): Library {
  const raw = keys.map(key => localStorage.getItem('mandi.slot02.' + key + '.v1'));
  if (raw.every(v => v === null)) return { contacts: DEFAULT_CONTACTS, messages: buildSeedMessages(), stickers: DEFAULT_STICKERS };
  try {
    return {
      contacts: validate('contacts', JSON.parse(raw[0] ?? '[]')),
      messages: validate('messages', JSON.parse(raw[1] ?? '[]')),
      stickers: validate('stickers', JSON.parse(raw[2] ?? '[]')),
    };
  } catch {
    throw new Error('旧版记录无法完整读取，原数据已保留。请检查记录后重试。');
  }
}

function finished(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('未能写入本地存储。'));
  });
}

// Changes to a contact and its messages share a transaction. Only altered
// records are cloned by IndexedDB, including when toggling an export marker.
export async function persist(db: IDBDatabase, before: Library | null, next: Library) {
  const tx = db.transaction([...keys, 'meta'], 'readwrite');
  const done = finished(tx);
  try {
    if (!before) tx.objectStore('meta').add(true, 'initialized');
    for (const key of keys) {
      if (before?.[key] === next[key]) continue;
      const store = tx.objectStore(key);
      const prior = new Map<string, Contact | Message | StickerItem>();
      for (const item of before?.[key] ?? []) prior.set(item.id, item);
      const order = [];
      for (const item of next[key]) {
        if (prior.get(item.id) !== item) store.put(item);
        order.push(item.id);
        prior.delete(item.id);
      }
      prior.forEach((_, id) => store.delete(id));
      tx.objectStore('meta').put(order, key);
    }
  } catch (e) {
    tx.abort();
    await done.catch(() => {});
    throw e;
  }
  await done;
}

function openDB() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('mandi.slot02', 1);
    req.onupgradeneeded = () => {
      for (const key of keys) req.result.createObjectStore(key, { keyPath: 'id' });
      req.result.createObjectStore('meta');
    };
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('本地库正被旧窗口使用，请关闭旧窗口后重试。'));
  });
}

export async function openLibrary() {
  const db = await openDB();
  try {
    const tx = db.transaction([...keys, 'meta']);
    const ready = tx.objectStore('meta').get('initialized');
    const queries = keys.map(key => ({ order: tx.objectStore('meta').get(key), all: tx.objectStore(key).getAll() }));
    await finished(tx);
    if (!ready.result) {
      const library = readLegacy();
      await persist(db, null, library);
      return { db, library };
    }
    const [contacts, messages, stickers] = queries.map(({ order, all }) => {
      const index = new Map<string, number>();
      (order.result ?? []).forEach((id: string, i: number) => index.set(id, i));
      return all.result.sort((a, b) => (index.get(a.id) ?? Infinity) - (index.get(b.id) ?? Infinity));
    });
    return { db, library: {
      contacts: validate('contacts', contacts), messages: validate('messages', messages), stickers: validate('stickers', stickers),
    } };
  } catch (error) {
    db.close();
    throw error;
  }
}

async function decode(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (!img.naturalWidth || !img.naturalHeight) throw new Error('图片尺寸无效。');
  return img;
}

function resize(img: HTMLImageElement, limit: number, transparent: boolean) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('图片无法处理。');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const result = transparent ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', .87);
  if (!result.startsWith('data:image/')) throw new Error('图片无法处理。');
  return result;
}

export const storageSlot = {
  async compressImage(file: File, limit = 800) {
    if (file.size > 40 * 1024 * 1024) throw new Error('图片超过 40 MB，请缩小后再试。');
    const url = URL.createObjectURL(file);
    try {
      const image = await decode(url);
      if (file.type === 'image/gif') {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
        return { dataUrl, isGif: true };
      }
      return { dataUrl: resize(image, limit, file.type === 'image/png' || file.type === 'image/webp'), isGif: false };
    } finally { URL.revokeObjectURL(url); }
  },
  async freezeGifFirstFrame(src: string) { return resize(await decode(src), 800, true); },
};
