import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { IconClose } from './Icons';

interface SheetProps {
  title: string;
  open: boolean;
  close: () => void;
  children: ReactNode;
}

export function Sheet({ title, open, close, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
    } else dialog.close();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} aria-label={title} className="sheet"
      onCancel={e => { e.preventDefault(); close(); }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="sheet-body">
        <header className="sheet-header">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="关闭"><IconClose /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
