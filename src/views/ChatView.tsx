import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { Activation, Contact, Message, StickerItem } from '../types';
import { clock, dateKey } from '../format';
import { triggerHaptic } from '../slots/slot01-theme';
import { storageSlot } from '../slots/slot02-storage';
import { IconBack, IconImage, IconPlus, IconSelectMode, IconSend, IconSticker, IconTrash } from '../components/Icons';
import { Sheet } from '../components/Sheet';

interface Props {
  active: boolean;
  contact: Contact;
  messages: Message[];
  stickers: StickerItem[];
  drafts: Map<string, string>;
  notify: (text: string) => void;
  onBack: () => void;
  onSendText: (text: string) => void;
  onSendImage: (dataUrl: string, isGif: boolean) => void;
  onSendSticker: (sticker: StickerItem) => void;
  onAddSticker: (dataUrl: string, isGif: boolean) => void;
  onDeleteMessages: (ids: string[]) => void;
  onProceedExport: (selected: Message[], trigger?: Activation) => void;
}

function Composer({ props, drawer, toggle, busy, pick }: {
  props: Props; drawer: boolean; toggle: (value: boolean) => void; busy: boolean; pick: () => void;
}) {
  const { drafts, contact, onSendText } = props;
  const [draft, setDraft] = useState(drafts.get(contact.id) ?? '');
  const input = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  useLayoutEffect(() => {
    const el = input.current!;
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const update = (value: string) => {
    setDraft(value);
    if (value) drafts.set(contact.id, value);
    else drafts.delete(contact.id);
  };
  const send = () => {
    const text = drafts.get(contact.id)?.trim();
    if (composing.current || !text) return;
    update(''); toggle(false); onSendText(text); triggerHaptic('light');
    input.current?.focus({ preventScroll: true });
  };
  return <div className="composer-bar">
    <div className="composer-tools">
      <button className="icon-btn" onClick={pick} disabled={busy} title="导入照片" aria-label="从相册导入照片"><IconImage size={22} /></button>
      <button className="icon-btn" onClick={() => toggle(!drawer)} aria-label="打开本地表情收藏夹"
        aria-expanded={drawer} title="表情收藏夹"><IconSticker size={22} /></button>
    </div>
    <textarea rows={1} ref={input} className="composer-textarea" value={draft}
      placeholder={busy ? '正在读取图片…' : '想说点什么…'} aria-label="输入思念切片文字"
      onChange={e => update(e.target.value)} onFocus={() => toggle(false)}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }}
      onKeyDown={e => {
        if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229 || composing.current) return;
        e.preventDefault();
        if (!e.repeat) send();
      }} />
    <button className="send-pill" disabled={!draft.trim()} aria-label="发送消息" onClick={send}><IconSend size={22} /></button>
  </div>;
}

interface Gesture {
  id: number; start: number; end: number; x: number; y: number; long: boolean;
  timer: number; raf: number; direction: number;
}

function dayLabel(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  if (dateKey(ts) === dateKey(Date.now())) return '今天';
  today.setDate(today.getDate() - 1);
  if (dateKey(ts) === dateKey(today.getTime())) return '昨天';
  return (d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + ' 年 ' : '') +
    (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
}

export function ChatView(props: Props) {
  const { contact, active, messages, stickers, onBack, onDeleteMessages, onProceedExport, notify } = props;
  const [drawer, setDrawer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(new Set<string>());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [preview, setPreview] = useState<[number, number] | null>(null);
  const [pressed, setPressed] = useState(-1);
  const [toDelete, setToDelete] = useState<string[]>([]);
  const stream = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const sticker = useRef<HTMLInputElement>(null);
  const pointer = useRef<Gesture | null>(null);
  const importing = useRef(0);
  const previous = useRef(0);
  const pinned = useRef(true);
  const lastScroll = useRef(0);
  const pinEnd = (el: HTMLElement) => {
    el.scrollTop = el.scrollHeight;
    lastScroll.current = el.scrollTop;
  };
  const chosen = useMemo(() => messages.filter(m => selected.has(m.id)), [messages, selected]);

  const endGesture = useCallback(() => {
    const current = pointer.current;
    if (current) {
      clearTimeout(current.timer);
      cancelAnimationFrame(current.raf);
      pointer.current = null;
      const el = stream.current;
      if (el?.hasPointerCapture(current.id)) el.releasePointerCapture(current.id);
    }
    setPreview(null); setPressed(-1);
  }, []);

  const exit = useCallback(() => {
    endGesture(); setSelecting(false); setSelected(new Set()); setAnchor(null);
  }, [endGesture]);
  const enter = (i?: number) => {
    setDrawer(false); setSelecting(true); setAnchor(i ?? null);
    setSelected(new Set(i == null ? [] : [messages[i].id]));
    setPressed(-1); triggerHaptic('medium');
  };
  const toggle = (i: number) => {
    const id = messages[i].id;
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setAnchor(selected.has(id) ? null : i);
    triggerHaptic('tick');
  };
  const range = (a: number, b: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      for (let i = Math.min(a,b); i <= Math.max(a,b); i++) next.add(messages[i].id);
      return next;
    });
    setAnchor(b); setPreview(null); triggerHaptic('light');
  };

  useLayoutEffect(() => {
    const el = stream.current!;
    if (messages.length > previous.current) {
      pinned.current = true;
      pinEnd(el);
    }
    previous.current = messages.length;
  }, [messages.length]);
  useLayoutEffect(() => {
    const el = stream.current!;
    const observer = new ResizeObserver(() => {
      if (pinned.current && !pointer.current && !selecting) pinEnd(el);
    });
    observer.observe(el); observer.observe(body.current!);
    return () => observer.disconnect();
  }, [selecting]);
  useEffect(() => {
    if (!active) { setBusy(false); return; }
    window.addEventListener('blur', endGesture);
    return () => {
      importing.current++;
      window.removeEventListener('blur', endGesture);
      endGesture();
    };
  }, [active, endGesture]);
  useEffect(() => {
    if (!active) return;
    function key(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.repeat || toDelete.length) return;
      if (selecting) exit();
      else if (drawer) setDrawer(false);
      else onBack();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [active, onBack, drawer, selecting, exit, toDelete.length]);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary || pointer.current) return;
    const target = e.target as HTMLElement;
    const row = target.closest<HTMLElement>('[data-msg-index]');
    if (!row || target.closest('button')) return;
    const start = Number(row.dataset.msgIndex);
    const g: Gesture = { id: e.pointerId, start, end: start, x: e.clientX, y: e.clientY, long: false, timer: 0, raf: 0, direction: 0 };
    pointer.current = g;
    e.currentTarget.setPointerCapture(g.id);
    if (!selecting) {
      setPressed(start);
      g.timer = window.setTimeout(() => {
        if (pointer.current !== g) return;
        g.long = true; enter(start);
      }, 400);
    }
  }

  function track(g: Gesture) {
    const el = stream.current!;
    const bounds = el.getBoundingClientRect();
    const y = Math.max(bounds.top + 1, Math.min(g.y, bounds.bottom - 1));
    const x = Math.max(bounds.left + 1, Math.min(g.x, bounds.right - 1));
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-msg-index]');
    if (!row || !el.contains(row)) return;
    const i = Number(row.dataset.msgIndex);
    if (i !== g.end) {
      g.end = i;
      triggerHaptic('tick');
      setPreview([Math.min(i, g.start), Math.max(i, g.start)]);
    }
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = pointer.current;
    if (!g || g.id !== e.pointerId) return;
    if (!selecting && !g.long) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 9) endGesture();
      return;
    }
    g.x = e.clientX; g.y = e.clientY;
    track(g);
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    g.direction = g.y < rect.top + 25 ? -1 : g.y > rect.bottom - 25 ? 1 : 0;
    function step() {
      if (!g || g !== pointer.current) return;
      g.raf = 0;
      if (!g.direction) return;
      const top = el.scrollTop;
      el.scrollTop += g.direction * 8;
      if (top !== el.scrollTop) { track(g); g.raf = requestAnimationFrame(step); }
    }
    if (!g.raf && g.direction) g.raf = requestAnimationFrame(step);
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const g = pointer.current;
    if (!g || g.id !== e.pointerId) return;
    if (selecting || g.long) {
      track(g);
      if (g.end !== g.start) range(g.start, g.end);
      else if (!g.long) toggle(g.start);
    }
    endGesture();
  }

  async function upload(input: HTMLInputElement, asSticker = false) {
    const item = input.files?.[0];
    input.value = '';
    if (!item || busy) return;
    const token = ++importing.current;
    setBusy(true);
    try {
      const { dataUrl, isGif } = await storageSlot.compressImage(item, asSticker ? 320 : 800);
      if (token !== importing.current) return;
      if (asSticker) props.onAddSticker(dataUrl, isGif);
      else { setDrawer(false); props.onSendImage(dataUrl, isGif); }
      triggerHaptic('light');
    } catch (e) {
      if (token === importing.current) notify(e instanceof Error && !(e instanceof DOMException) ? e.message : '无法读取这张图片，请换一张试试。');
    } finally { if (token === importing.current) setBusy(false); }
  }

  return <section className="view-shell chat-view" aria-label={'与 ' + contact.name + ' 的思念切片'}>
    <header className="topbar chat-header">
      <div className="chat-controls" inert={selecting}>
        <div className="topbar-left">
          <button className="icon-btn back-btn" onClick={onBack} aria-label="返回联系人列表"><IconBack size={23} /></button>
          <h1 className="view-title-sm">{contact.name}</h1>
        </div>
        <button className="icon-btn select-btn" aria-label="进入多选切片模式" onClick={() => enter()} disabled={!messages.length}
          title="多选并导出，也可长按或右键消息"><IconSelectMode size={21} /></button>
      </div>
      <div className="chat-controls" inert={!selecting}>
        <button className="text-action-btn" onClick={exit}>取消</button>
        <button className="text-action-btn" onClick={() => {
          endGesture(); setAnchor(null); triggerHaptic('light');
          setSelected(new Set(chosen.length === messages.length ? [] : messages.map(m => m.id)));
        }}>{chosen.length === messages.length ? '清空' : '全选'}</button>
      </div>
    </header>

    <div className={'chat-stream' + (selecting ? ' selecting' : '')} ref={stream} role="log"
      onScroll={e => {
        const el = e.currentTarget;
        // A decoded image can increase scrollHeight before the previous scroll event arrives.
        // Only a real scroll toward older entries should release the bottom anchor.
        if (el.scrollHeight - el.scrollTop - el.clientHeight <= 2) pinned.current = true;
        else if (el.scrollTop < lastScroll.current - .5) pinned.current = false;
        lastScroll.current = el.scrollTop;
      }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerCancel={e => { if (e.pointerId === pointer.current?.id) endGesture(); }} onLostPointerCapture={e => { if (e.pointerId === pointer.current?.id) endGesture(); }}>
      <div ref={body} className="stream-body">
        {!messages.length && <p className="contacts-empty">写给{contact.name}的话，先留在这里。</p>}
        {messages.map((m,i) => {
          const checked = selected.has(m.id);
          const hover = preview && i >= preview[0] && i <= preview[1];
          const showDate = !i || dateKey(m.createdAt) !== dateKey(messages[i - 1].createdAt);
          return <div key={m.id}>
            {showDate && <div className="day-line">{dayLabel(m.createdAt)}</div>}
            <div data-msg-index={i} className={'msg-row' + (pressed === i ? ' pressing' : '') +
              (checked ? ' is-selected' : hover ? ' preview-selected' : '')}
              onContextMenu={e => { e.preventDefault(); endGesture(); if (!selecting) enter(i); }}>
              <div className="msg-body" role={selecting ? 'checkbox' : undefined}
                aria-checked={selecting ? checked : undefined} tabIndex={selecting ? 0 : undefined}
                onClick={e => { if (selecting && !e.detail) toggle(i); }}
                onKeyDown={e => {
                  if (!selecting || e.repeat || !['Enter',' '].includes(e.key)) return;
                  e.preventDefault();
                  if (e.shiftKey && anchor !== null) range(anchor, i); else toggle(i);
                }}>
                {m.text && <p className="msg-text">{m.text}</p>}
                {m.mediaDataUrl && <img src={m.mediaDataUrl} alt={m.kind === 'sticker' ? '收藏表情' : '切片照片'}
                  className={m.kind === 'sticker' ? 'msg-sticker' : 'msg-media'} draggable={false} />}
              </div>
              <div className="msg-meta">
                <time dateTime={new Date(m.createdAt).toISOString()}>{clock(m.createdAt)}</time>
                {!selecting && m.exportedAt && <span className="msg-exported-mark">已寄</span>}
                {!selecting && <button className="msg-quick-del" title="删除消息" aria-label="删除此消息"
                  onClick={() => setToDelete([m.id])}><IconTrash size={15} /></button>}
                {selecting && anchor !== null && anchor !== i && !checked && <button className="select-to-here-btn"
                  onPointerEnter={e => { if (e.pointerType === 'mouse' && !pointer.current) setPreview([Math.min(anchor,i), Math.max(anchor,i)]); }}
                  onPointerLeave={() => { if (!pointer.current) setPreview(null); }} onClick={() => range(anchor,i)}>选到这里</button>}
              </div>
            </div>
          </div>;
        })}
      </div>
    </div>

    <div className="drawer-wrap" inert={!drawer}>
      <div className="sticker-drawer">
        <div className="sticker-drawer-head"><span>表情收藏夹</span><span className="meta">{stickers.length} 枚</span></div>
        <div className="sticker-grid">
          {stickers.map(s => <button key={s.id} className="sticker-cell" aria-label={'发送表情 ' + s.label}
            onClick={() => { triggerHaptic('light'); props.onSendSticker(s); setDrawer(false); }}>
            <img src={s.dataUrl} alt={s.label} loading="lazy" />
          </button>)}
          <button className="sticker-cell" onClick={() => sticker.current?.click()} disabled={busy}
            aria-label="从相册添加到表情收藏夹"><IconPlus /></button>
        </div>
      </div>
    </div>
    <footer className="chat-footer">
      <div className="chat-controls" inert={selecting}>
        <Composer props={props} drawer={drawer} toggle={setDrawer} busy={busy} pick={() => photo.current?.click()} />
      </div>
      <div className="chat-controls select-actions-row" inert={!selecting}>
        <button type="button" className="delete-line-btn" aria-label="删除选中消息" title="删除选中消息"
          disabled={!chosen.length} onClick={() => setToDelete(chosen.map(m => m.id))}><IconTrash /></button>
        <button className="pill-cta" disabled={!chosen.length} onClick={e => {
          triggerHaptic('light');
          onProceedExport(chosen, e.detail ? { x: e.clientX, y: e.clientY, time: e.timeStamp } : undefined);
        }}>导出 · {chosen.length}</button>
      </div>
    </footer>
    <input hidden type="file" ref={photo} accept="image/*" onChange={e => upload(e.target)} />
    <input hidden type="file" ref={sticker} accept="image/*" onChange={e => upload(e.target, true)} />
    <Sheet title={'删除 ' + toDelete.length + ' 条记录？'} open={toDelete.length > 0} close={() => setToDelete([])}>
      <div className="edit-form">
        <p>删除后无法恢复，已保存的长图不受影响。</p>
        <div className="sheet-footer">
          <button className="text-action-btn" onClick={() => setToDelete([])}>取消</button>
          <button className="pill-cta danger-cta" onClick={() => {
            onDeleteMessages(toDelete); exit(); setToDelete([]); triggerHaptic('medium');
          }}>确认删除</button>
        </div>
      </div>
    </Sheet>
  </section>;
}
