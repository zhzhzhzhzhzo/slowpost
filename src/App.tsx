import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Activation, Message, ThemeMode, ViewId } from './types';
import { applyTheme, loadSavedMode } from './slots/slot01-theme';
import { openLibrary, persist } from './slots/slot02-storage';
import { ContactsView } from './views/ContactsView';
import { ChatView } from './views/ChatView';
import { ExportView } from './views/ExportView';

type Session = Awaited<ReturnType<typeof openLibrary>>;
function id() {
  return crypto.getRandomValues(new Uint32Array(3)).join('-');
}

export function App() {
  const [mode, setMode] = useState<ThemeMode>(loadSavedMode);
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState('');
  const opening = useRef<Promise<Session> | null>(null);

  useLayoutEffect(() => { applyTheme(mode); }, [mode]);
  useEffect(() => {
    opening.current ??= openLibrary();
    opening.current.then(setSession).catch(e => setError(
      e instanceof Error && !(e instanceof DOMException) ? e.message : '无法打开本地资料，请检查存储权限和剩余空间。'));
  }, []);

  return <main className="app-stage">
    {session ? <Workspace session={session} mode={mode}
      toggle={() => setMode(prev => prev === 'day' ? 'night' : 'day')} /> :
      error ? <div className="notice" role="alert">{error}<button onClick={() => location.reload()}>重试</button></div>
      : <div className="proof-loading" role="status">正在打开慢递…</div>}
  </main>;
}

// Immediately reflect input. At most one database transaction runs at a time.
// If a write fails, the next attempt starts at the last confirmed snapshot.
function useLibrary({ db, library }: Session) {
  const [data, setData] = useState(library);
  const [warning, setWarning] = useState('');
  const stored = useRef(library);
  const pending = useRef(library);
  const writing = useRef(false);
  const flush = useCallback(async () => {
    if (writing.current) return;
    writing.current = true;
    try {
      while (pending.current !== stored.current) {
        const next = pending.current;
        await persist(db, stored.current, next);
        stored.current = next;
      }
      setWarning('');
    } catch (e) {
      setWarning(e instanceof DOMException && e.name === 'QuotaExceededError'
        ? '本地空间不足，更改暂未保存。请释放空间后重试。' : '更改暂未写入本地，请保留窗口并重试。');
    } finally { writing.current = false; }
  }, [db]);
  useLayoutEffect(() => { pending.current = data; void flush(); }, [data, flush]);
  useEffect(() => {
    const check = (e: BeforeUnloadEvent) => {
      if (pending.current !== stored.current) { e.preventDefault(); e.returnValue = true; }
    };
    window.addEventListener('beforeunload', check);
    return () => window.removeEventListener('beforeunload', check);
  }, []);
  return { data, setData, warning, flush };
}

function Workspace({ session, mode, toggle }: { session: Session; mode: ThemeMode; toggle: () => void }) {
  const { data: { contacts, messages, stickers }, setData, warning, flush } = useLibrary(session);
  const [view, setView] = useState<ViewId>('contacts');
  const [activeId, setActiveId] = useState('');
  const [selection, setSelection] = useState<Message[]>([]);
  const [trigger, setTrigger] = useState<Activation>();
  const [notice, setNotice] = useState('');
  const [visible, setVisible] = useState(false);
  const timeout = useRef<number>(0);
  const drafts = useRef(new Map<string, string>());
  const show = useCallback((text: string) => {
    clearTimeout(timeout.current);
    setNotice(text);
    setVisible(true);
    timeout.current = window.setTimeout(() => setVisible(false), 3100);
  }, []);
  useEffect(() => () => clearTimeout(timeout.current), []);
  useEffect(() => {
    if (view !== 'contacts') return;
    const timer = setTimeout(() => { setActiveId(''); setSelection([]); }, 300);
    return () => clearTimeout(timer);
  }, [view]);

  const hours = useMemo(() => {
    const map: Record<string, number[]> = Object.create(null);
    for (const m of messages) {
      if (m.exportedAt) continue;
      const counts = map[m.contactId] ??= Array(24).fill(0);
      counts[new Date(m.createdAt).getHours()]++;
    }
    return map;
  }, [messages]);

  const contact = contacts.find(c => c.id === activeId);
  const stream = useMemo(() => messages.filter(m => m.contactId === activeId)
    .sort((a,b) => a.createdAt - b.createdAt), [messages, activeId]);
  const append = (entry: Pick<Message, 'kind' | 'text' | 'mediaDataUrl' | 'isGif'>) => {
    const message = { ...entry, id: id(), createdAt: Date.now(), contactId: activeId };
    setData(old => old.contacts.some(c => c.id === message.contactId)
      ? { ...old, messages: [...old.messages, message] } : old);
  };

  return <>
    {warning && <div role="alert" className="notice storage-warning">{warning}<button onClick={flush}>重试</button></div>}
    <div className="app-frame">
      <div className="view-layer" inert={view !== 'contacts'} data-position={view === 'contacts' ? 'active' : 'before'}>
        <ContactsView contacts={contacts} unexportedHoursByContact={hours} mode={mode} onToggleMode={toggle}
          onSelectContact={next => {
            setSelection([]); setActiveId(next); setView('chat'); setVisible(false);
          }}
          onCreateContact={values => {
            const added = { ...values, createdAt: Date.now(), id: id() };
            setData(old => ({ ...old, contacts: [added, ...old.contacts] }));
          }}
          onUpdateContact={updated => setData(old => ({ ...old,
            contacts: old.contacts.map(c => c.id === updated.id ? updated : c) }))}
          onDeleteContact={target => {
            drafts.current.delete(target);
            setData(old => ({ ...old, contacts: old.contacts.filter(c => c.id !== target),
              messages: old.messages.filter(m => m.contactId !== target) }));
            show('联系人及记录已删除');
          }}
        />
      </div>
      {contact && <div className="view-layer" inert={view !== 'chat'}
        data-position={view === 'contacts' ? 'after' : view === 'export' ? 'before' : 'active'}>
        <ChatView key={contact.id} contact={contact} active={view === 'chat'} messages={stream}
          stickers={stickers} drafts={drafts.current} notify={show} onBack={() => setView('contacts')}
          onSendText={text => append({ kind: 'text', text })}
          onSendImage={(mediaDataUrl, isGif) => append({ kind: 'image', mediaDataUrl, isGif })}
          onSendSticker={s => append({ kind: 'sticker', mediaDataUrl: s.dataUrl, isGif: s.isGif })}
          onAddSticker={(dataUrl, isGif) => {
            const sticker = { id: id(), label: '表情 ' + (stickers.length + 1), dataUrl, isGif };
            setData(old => ({ ...old, stickers: [...old.stickers, sticker] }));
            show('已加入表情收藏夹');
          }}
          onDeleteMessages={ids => {
            const removed = new Set(ids);
            setData(old => ({ ...old, messages: old.messages.filter(m => !removed.has(m.id)) }));
            setSelection([]);
            show('已删除 ' + ids.length + ' 条记录');
          }}
          onProceedExport={(selected, origin) => {
            setTrigger(origin);
            setSelection(old => old.length === selected.length && old.every((m, i) => m.id === selected[i].id) ? old : selected);
            setView('export'); setVisible(false);
          }} />
      </div>}
      {contact && selection.length > 0 && <div className="view-layer" inert={view !== 'export'}
        data-position={view === 'export' ? 'active' : 'after'}>
        <ExportView contact={contact} trigger={trigger} active={view === 'export'} messages={selection} mode={mode}
          onBack={() => setView('chat')} onExportSaved={(ids, path) => {
            const selected = new Set(ids);
            const exportedAt = Date.now();
            setData(old => ({ ...old, messages: old.messages.map(m => selected.has(m.id) ? { ...m, exportedAt } : m) }));
            show(path ? '已保存到 ' + path.slice(0, Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))) : '已开始下载长图');
          }} />
      </div>}
      <div className="toast-banner" aria-live="polite" role="status" aria-hidden={!visible}>{notice}</div>
    </div>
  </>;
}
