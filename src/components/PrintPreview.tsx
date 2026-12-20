import { useLayoutEffect, useRef } from 'react';
import { BAND, SCALE, WIDTH, type Field, type Paper } from '../slots/slot03-exporter/paper';

interface Props {
  paper: Paper;
  fit: boolean;
  busy: boolean;
  edit: (field: Field) => void;
  onFit: () => void;
  onError: (e: unknown) => void;
}

const labels = { caption: '编辑配文', stamp: '编辑印章', sender: '编辑寄件人称呼' };

export function PrintPreview({ paper, fit, busy, edit, onFit, onError }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const last = useRef<Paper | null>(null);
  const position = useRef(0);
  const lastFit = useRef(fit);

  useLayoutEffect(() => {
    const viewport = stage.current!;
    const root = holder.current!;
    const oldBox = root.getBoundingClientRect();
    root.getAnimations().forEach(animation => animation.cancel());
    const before = root.querySelector<HTMLElement>('.bands');
    if (before) {
      before.style.width = root.offsetWidth + 'px';
      before.style.height = root.offsetHeight + 'px';
    }
    const layer = document.createElement('div');
    layer.className = 'bands';
    root.appendChild(layer);
    const tiles = new Map<number, HTMLCanvasElement>();
    let raf = 0;
    let ratio = 1;
    const overview = fit && paper.height > BAND * 2;
    const slice = overview ? paper.height : BAND;
    const scale = overview ? Math.min(SCALE, 2560 / paper.height) : SCALE;

    // Rasterize only the viewport and its neighboring strips. In overview mode
    // paint a low-memory proof at screen resolution instead of retaining every tile.
    function paint() {
      raf = 0;
      const y = (viewport.scrollTop - root.offsetTop) / ratio;
      const start = Math.max(0, Math.floor(y / slice) - 1);
      const end = Math.min(Math.ceil(paper.height / slice), Math.ceil((y + viewport.clientHeight / ratio) / slice) + 1);
      for (const [index, node] of tiles) {
        if (index >= start && index < end) continue;
        node.remove(); node.width = node.height = 0;
        tiles.delete(index);
      }
      for (let i = start; i < end; i++) {
        if (tiles.has(i)) continue;
        const canvas = document.createElement('canvas');
        const top = i * slice;
        const height = Math.min(slice, paper.height - top);
        try {
          paper.draw(canvas, top, height, scale);
        } catch (e) { onError(e); return; }
        canvas.style.top = (100 * top / paper.height) + '%';
        canvas.style.height = (100 * height / paper.height) + '%';
        layer.appendChild(canvas);
        tiles.set(i, canvas);
      }
      if (!fit) position.current = viewport.scrollTop / Math.max(1, viewport.scrollHeight - viewport.clientHeight);
    }
    function resize() {
      const pad = parseFloat(getComputedStyle(viewport).paddingTop);
      const maxWidth = Math.min(viewport.clientWidth - 2 * pad, 470);
      const available = Math.max(1, viewport.clientHeight - pad * 2);
      const natural = maxWidth / WIDTH;
      const whole = available / paper.height;
      // Keep the signature on screen if it costs less than 12% of the reading size.
      const closeFit = whole >= natural * .88 && whole >= .62;
      ratio = Math.max(.001, Math.min(natural, fit || closeFit ? whole : Infinity));
      root.style.width = WIDTH * ratio + 'px';
      root.style.height = paper.height * ratio + 'px';
      viewport.scrollTop = fit ? 0 : (viewport.scrollHeight - viewport.clientHeight) * position.current;
      paint();
    }
    const previous = last.current;
    last.current = paper;
    if (previous && previous.data.caption !== paper.data.caption) position.current = 0;
    resize();
    if (previous && lastFit.current !== fit && oldBox.width) {
      const next = root.getBoundingClientRect();
      const zoom = oldBox.width / next.width;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduced && zoom > .14 && zoom < 7) {
        const dx = oldBox.left - next.left, dy = oldBox.top - next.top;
        root.animate([
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + zoom + ')' },
          { transform: 'none' }
        ], { duration: 320, easing: 'cubic-bezier(.2,0,0,1)' });
      } else {
        root.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 125, easing: 'ease-out' });
      }
    }
    lastFit.current = fit;
    const reflow = new ResizeObserver(resize);
    reflow.observe(viewport);
    const scroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    viewport.addEventListener('scroll', scroll, { passive: true });
    if (before) {
      before.className = 'retiring-bands';
      if (!previous || previous === paper || before.childElementCount === 0) before.remove();
      else {
        root.querySelectorAll('.retiring-bands').forEach(el => { if (el !== before) el.remove(); });
        const transition = before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 135, easing: 'ease-out' });
        transition.onfinish = transition.oncancel = () => before.remove();
      }
    }
    return () => {
      reflow.disconnect();
      cancelAnimationFrame(raf);
      viewport.removeEventListener('scroll', scroll);
    };
  }, [paper, fit, onError]);

  return (
    <div className="proof-scroll" ref={stage} aria-label="长图预览" tabIndex={0} aria-busy={busy}>
      <div className="print-paper" ref={holder} data-template={paper.data.templateId}>
        {fit ? <button className="zoom-paper" aria-label="放大长图" onClick={onFit} /> :
          paper.hits.map(hit => <button type="button" className="paper-field" key={hit.field}
            aria-label={labels[hit.field]} title={labels[hit.field]} disabled={busy}
            style={{ left: 100 * hit.x / WIDTH + '%', top: 100 * hit.y / paper.height + '%',
              width: 100 * hit.w / WIDTH + '%', height: 100 * hit.h / paper.height + '%' }}
            onClick={() => edit(hit.field)} />)}
      </div>
    </div>
  );
}
