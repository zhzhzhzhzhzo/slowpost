import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Contact, ThemeMode } from '../types';
import { graphemes } from '../format';
import { DOT_COLOR_PRESETS, triggerHaptic } from '../slots/slot01-theme';
import { storageSlot } from '../slots/slot02-storage';
import { IconPlus, IconPost, IconSunMoon, IconTrash } from '../components/Icons';
import { Sheet } from '../components/Sheet';

type Values = Pick<Contact, 'name' | 'dotColor' | 'avatarDataUrl'>;
interface Props {
  contacts: Contact[];
  unexportedHoursByContact: Record<string, number[]>;
  mode: ThemeMode;
  onToggleMode: () => void;
  onSelectContact: (contactId: string) => void;
  onCreateContact: (data: Values) => void;
  onUpdateContact: (contact: Contact) => void;
  onDeleteContact: (contactId: string) => void;
}

function Avatar({ person }: { person: Values }) {
  return <span className="contact-avatar" style={{ '--tint': person.dotColor } as CSSProperties} aria-hidden>
    {person.avatarDataUrl ? <img src={person.avatarDataUrl} alt="" draggable={false} /> :
      <span>{graphemes(person.name.trim())[0] || <IconPlus />}</span>}
  </span>;
}

const empty = { name: '', dotColor: DOT_COLOR_PRESETS[0].hex };

export function ContactsView({ contacts, unexportedHoursByContact: hours, mode, onToggleMode,
  onSelectContact, onCreateContact, onUpdateContact, onDeleteContact }: Props) {
  const [open, setOpen] = useState(false);
  const [original, setOriginal] = useState<Contact>();
  const [values, setValues] = useState<Values>(empty);
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [press, setPress] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const timer = useRef(0);
  const held = useRef(false);
  const origin = useRef({ x: 0, y: 0 });

  function clear() { clearTimeout(timer.current); setPress(''); }
  useEffect(() => {
    window.addEventListener('blur', clear);
    return () => { clearTimeout(timer.current); window.removeEventListener('blur', clear); };
  }, []);
  function edit(target?: Contact) {
    clear();
    setOriginal(target);
    setValues(target ?? { ...empty, dotColor: DOT_COLOR_PRESETS[mode === 'day' ? 0 : 1].hex });
    setError(''); setConfirm(false); setLoading(false); setOpen(true);
    triggerHaptic(target ? 'medium' : 'light');
  }
  function close() { request.current++; setOpen(false); }
  const label = original ? '编辑联系人' : '添加联系人';

  return <section className="view-shell contacts-view" aria-label="联系人列表">
    <header className="topbar">
      <div className="topbar-left"><IconPost /><h1 className="view-title">慢递</h1></div>
      <div className="topbar-right">
        <button className="icon-btn theme-switch" aria-label={mode === 'day' ? '切换到夜间模式' : '切换到日间模式'}
          title="切换日夜模式" onClick={() => { triggerHaptic('light'); onToggleMode(); }}><IconSunMoon size={24} /></button>
        <button className="add-accent-pill" onClick={() => edit()} aria-label="添加联系人" title="添加联系人"><IconPlus size={22} /></button>
      </div>
    </header>
    <div className="contacts-list" role="list">
      {!contacts.length && <p className="contacts-empty">点右上角的加号，添加想写给的人。</p>}
      {contacts.map(c => {
        const counts = hours[c.id] ?? [];
        const total = counts.reduce((sum, count) => sum + count, 0);
        const tint = open && original?.id === c.id ? values.dotColor : c.dotColor;
        return <div role="listitem" key={c.id}>
          <button className={'contact-row' + (press === c.id ? ' pressing' : '')}
            aria-label={c.name + '，' + total + ' 条未寄。长按、右键或按 F2 编辑'} title="长按、右键或按 F2 编辑"
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              clear(); held.current = false;
              origin.current = { x: e.clientX, y: e.clientY };
              setPress(c.id);
              timer.current = window.setTimeout(() => { held.current = true; edit(c); }, 430);
            }}
            onPointerMove={e => {
              if (press && Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 9) {
                held.current = true; clear();
              }
            }}
            onPointerUp={clear} onPointerLeave={clear} onPointerCancel={clear}
            onContextMenu={e => { e.preventDefault(); if (!open) edit(c); }}
            onKeyDown={e => { if (e.key === 'F2') { e.preventDefault(); edit(c); } }}
            onClick={e => {
              if (open || (held.current && e.detail)) return;
              triggerHaptic('light'); onSelectContact(c.id);
            }}>
            <span className="contact-left"><Avatar person={c} /><span className="contact-name">{c.name}</span></span>
            <span className="dot-matrix" aria-hidden title={total + ' 条未寄 · 每点代表一个小时，按 0 至 23 时排列'}>
              {Array.from({ length: 24 }, (_, i) => <span key={i} className={'dot-cell' + (counts[i] ? ' lit' : '')}
                style={counts[i] ? { backgroundColor: tint, opacity: counts[i] > 1 ? 1 : .64 } : undefined} />)}
            </span>
          </button>
        </div>;
      })}
    </div>
    <Sheet title={confirm ? '删除联系人？' : label} open={open} close={close}>
      {confirm && original ? <div className="edit-form">
        <p className="dialog-message">将同时删除与「{original.name}」的全部本地记录，删除后无法恢复。</p>
        <div className="sheet-footer">
          <button className="text-action-btn" onClick={() => setConfirm(false)}>取消</button>
          <button className="pill-cta danger-cta" onClick={() => { onDeleteContact(original.id); close(); }}>确认删除</button>
        </div>
      </div> : <form className="edit-form" onSubmit={e => {
        e.preventDefault();
        const name = values.name.trim();
        if (!name || loading || !open) return;
        if (original) onUpdateContact({ ...original, ...values, name });
        else onCreateContact({ ...values, name });
        triggerHaptic('light'); close();
      }}>
        <div className="identity">
          <button type="button" className="avatar-picker" onClick={() => file.current?.click()} disabled={loading}>
            <Avatar person={values}/>{loading ? '读取中' : '换头像'}
          </button>
          <input ref={file} type="file" accept="image/*" hidden onChange={async e => {
            const item = e.target.files?.[0]; e.target.value = '';
            if (!item) return;
            const token = ++request.current;
            setLoading(true); setError('');
            try {
              const { dataUrl } = await storageSlot.compressImage(item, 320);
              if (token === request.current) setValues(prev => ({ ...prev, avatarDataUrl: dataUrl }));
            } catch { if (token === request.current) setError('无法读取头像，请换一张图片。'); }
            finally { if (token === request.current) setLoading(false); }
          }} />
          <label className="form-field">姓名
            <input data-focus id="contact-name-input" maxLength={16} value={values.name} required placeholder="怎么称呼对方"
              onChange={e => setValues({ ...values, name: e.target.value })} />
          </label>
        </div>
        {error && <span className="danger" role="alert">{error}</span>}
        <div className="form-field">点阵色
          <div className="color-palette-row" role="group" aria-label="点阵主题色">
            {DOT_COLOR_PRESETS.map(c => <button type="button" className="color-swatch" key={c.hex} title={c.name}
              aria-label={c.name} aria-pressed={values.dotColor === c.hex} style={{ '--color': c.hex } as CSSProperties}
              onClick={() => { triggerHaptic('tick'); setValues({ ...values, dotColor: c.hex }); }} />)}
          </div>
        </div>
        <footer className="sheet-footer">
          {original && <button type="button" className="delete-line-btn" onClick={() => setConfirm(true)}
            aria-label="删除联系人" title="删除联系人"><IconTrash /></button>}
          <button type="submit" className="pill-cta" disabled={!values.name.trim() || loading}>完成</button>
        </footer>
      </form>}
    </Sheet>
  </section>;
}
