import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Activation, Contact, ExportPayload, ExportTemplateId, FontPresetId, Message, SceneTag, ThemeMode } from '../types';
import { dateKey } from '../format';
import { triggerHaptic } from '../slots/slot01-theme';
import { exportLongImagePng, prepareMedia, preparePaper, savePng } from '../slots/slot03-exporter';
import { SCALE, WIDTH, type Field, type Paper } from '../slots/slot03-exporter/paper';
import { EXPORT_TEMPLATES, fontPresetsFor, getTemplateSpec } from '../slots/slot03-exporter/templates';
import { SCENES, buildCaption, computeSliceStats, evaluateEasterEggs, getSceneVariantCount } from '../slots/slot04-copywriter';
import { IconBack, IconCheck, IconDownload, IconEdit, IconFit, IconShuffle } from '../components/Icons';
import { Sample } from '../components/Samples';
import { PrintPreview } from '../components/PrintPreview';
import { Sheet } from '../components/Sheet';

interface Props {
  trigger?: Activation;
  active: boolean;
  contact: Contact;
  messages: Message[];
  mode: ThemeMode;
  onBack: () => void;
  onExportSaved: (messageIds: string[], savedPath?: string) => void;
}

const tabs = ['模板', '字体', '配文'];
const describe = (error: unknown) => error instanceof Error ? error.message : String(error);

function useProof(data: ExportPayload) {
  const [paper, setPaper] = useState<Paper | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const failed = useCallback((error: unknown) => {
    setError(describe(error) || '无法生成长图，请重新尝试。');
  }, []);
  const photos = useRef<ReturnType<typeof prepareMedia> | null>(null);
  useEffect(() => {
    const control = new AbortController();
    photos.current = prepareMedia(data.messages, control.signal);
    // The render frame may be cancelled before it awaits a fast decode failure.
    photos.current.catch(() => {});
    return () => control.abort();
  }, [data.messages, attempt]);
  useEffect(() => {
    const control = new AbortController();
    setError('');
    const frame = requestAnimationFrame(async () => {
      try {
        const images = await photos.current!;
        const result = await preparePaper(data, images, control.signal);
        if (!control.signal.aborted) setPaper(result);
      } catch (e) {
        if (!control.signal.aborted) failed(e);
      }
    });
    return () => { control.abort(); cancelAnimationFrame(frame); };
  }, [data, attempt, failed]);
  return { paper, error, failed, retry: () => setAttempt(n => n + 1) };
}

export function ExportView({ active, trigger, contact, messages, mode, onBack, onExportSaved }: Props) {
  const stats = useMemo(() => computeSliceStats(messages), [messages]);
  const stamps = useMemo(() => evaluateEasterEggs(messages, stats), [messages, stats]);
  const [templateId, setTemplateId] = useState<ExportTemplateId>('receipt');
  const [fonts, setFonts] = useState<Partial<Record<ExportTemplateId, FontPresetId>>>({});
  const [scene, setScene] = useState<SceneTag>('general');
  const [events, setEvents] = useState<Partial<Record<SceneTag, string>>>({});
  const [sender, setSender] = useState('我');
  const [seals, setSeals] = useState<Partial<Record<ExportTemplateId, string>>>({});
  const [variants, setVariants] = useState<Partial<Record<SceneTag, number>>>({});
  const variant = variants[scene] ?? 0;
  const [captions, setCaptions] = useState<Partial<Record<SceneTag, string>>>({});
  const [tab, setTab] = useState(0);
  const [fit, setFit] = useState(false);
  const [editor, setEditor] = useState<Field | null>(null);
  const [fields, setFields] = useState({ caption: '', sender: '', stamp: '' });
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState<Paper | null>(null);
  const lock = useRef(false);

  const template = getTemplateSpec(templateId);
  const fontId = fonts[templateId] ?? template.defaultFont;
  const eventLabel = events[scene] ?? '';
  const stampText = seals[templateId] ?? (stamps[0]?.title || template.defaultStamp);
  const caption = scene === 'none' ? '' : captions[scene] ?? buildCaption(scene, stats, variant, eventLabel);
  const data = useMemo<ExportPayload>(() => ({
    contact, messages, templateId, fontId, scene, eventLabel, senderName: sender,
    stampText, caption, stats, stamps, mode,
  }), [contact, messages, templateId, fontId, scene, eventLabel, sender, stampText, caption, stats, stamps, mode]);
  const { paper, error, failed, retry } = useProof(data);
  const ready = paper?.data === data && !error;
  const savedNow = saved === paper && ready;

  useEffect(() => { setSaveError(''); }, [data]);
  useEffect(() => {
    if (!active) return;
    const back = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || editor || lock.current || e.repeat) return;
      if (fit) setFit(false);
      else onBack();
    };
    window.addEventListener('keydown', back);
    return () => window.removeEventListener('keydown', back);
  }, [active, editor, fit, onBack]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(null), 2200);
    return () => clearTimeout(timer);
  }, [saved]);

  const edit = (field: Field) => {
    if (lock.current) return;
    setFields({ caption, sender, stamp: stampText });
    setEditor(field);
  };

  const save = async () => {
    if (lock.current || !paper || !ready || savedNow) return;
    lock.current = true;
    setSaving(true);
    setProgress(0);
    setSaveError('');
    try {
      const image = await exportLongImagePng(paper, setProgress);
      const name = ['慢递', contact.name, template.label, dateKey(stats.startTimestamp)].join('_') + '.png';
      const path = await savePng(image, name);
      triggerHaptic('success');
      setSaved(paper);
      onExportSaved(messages.map(m => m.id), path);
    } catch (e) {
      setSaveError(describe(e) || '保存失败，请重试。');
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };

  return (
    <section className="view-shell export-view" aria-label="导出工作台">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-btn back-btn" aria-label="返回聊天流" onClick={onBack} disabled={saving}><IconBack size={23} /></button>
          <h1 className="view-title-sm">导出长图</h1>
        </div>
        <div className="topbar-right">
          <span className="meta">{stats.count} 条 · {stats.charCount} 字</span>
          <button className="icon-btn fit-btn" disabled={!paper} onClick={() => setFit(v => !v)}
            aria-pressed={fit} aria-label={fit ? '适应宽度' : '查看全图'} title={fit ? '适应宽度' : '查看全图'}>
            <IconFit fit={fit} />
          </button>
        </div>
      </header>

      <div className="workbench">
        <div className="proof">
          {error ? <div className="notice" role="alert"><span>{error}</span><button onClick={retry}>重试</button></div>
            : paper ? <PrintPreview paper={paper} fit={fit} busy={!ready || saving} edit={edit} onFit={() => setFit(false)} onError={failed} />
              : <div className="proof-loading" role="status">正在排版…</div>}
        </div>
        <aside className="export-panel" aria-label="导出样式与配文设置">
          <div className="toolbox" inert={saving}>
            <div className="tool-head">
              <div className="tool-tabs" role="group" aria-label="调整长图">
                {tabs.map((label, i) => <button key={label} aria-pressed={tab === i} onClick={() => setTab(i)}>{label}</button>)}
                <span className="tab-line" style={{ transform: 'translateX(' + tab * 100 + '%)' }} />
              </div>
              <span className="desktop-only tools-heading">排版</span>
              <button className="edit-copy" onClick={() => edit('caption')}><IconEdit size={15} /> 编辑文字</button>
            </div>
            <div className="tool-content" data-tab={tab}>
              <div className="tool-group templates">
                <div className="choice-row" role="group" aria-label="长图排版模板">
                  {EXPORT_TEMPLATES.map(t => <button key={t.id} aria-pressed={templateId === t.id} onClick={() => {
                    if (templateId === t.id) return;
                    triggerHaptic('tick');
                    setTemplateId(t.id);
                  }}><Sample id={t.id} /><span>{t.label}</span></button>)}
                </div>
              </div>
              <div className="tool-group fonts">
                <h2>字体</h2>
                <div className="choice-row" role="group" aria-label="字体">
                  {fontPresetsFor(templateId).map(f => <button key={f.id} aria-pressed={fontId === f.id}
                    onClick={() => { triggerHaptic('tick'); setFonts({ ...fonts, [templateId]: f.id }); }}>
                    <span aria-hidden className="glyph" style={{ fontFamily: f.cssFamily }}>念</span><span className={f.id === 'yahei' ? 'font-name-long' : undefined}>{f.label}</span>
                  </button>)}
                </div>
              </div>
              <div className="tool-group scenes">
                <h2>配文</h2>
                <div className="choice-row" role="group" aria-label="情景标签">
                  {SCENES.map(s => <button key={s.id} aria-pressed={scene === s.id}
                    onClick={() => { if (scene !== s.id) { triggerHaptic('tick'); setScene(s.id); } }}>{s.label}</button>)}
                </div>
                <div className="event-row">
                  <input type="text" disabled={scene === 'none'} placeholder={scene === 'none' ? '不添加配文' : '填写事件（可选）'}
                    value={eventLabel} onChange={e => {
                      setEvents({ ...events, [scene]: e.target.value });
                      setVariants({ ...variants, [scene]: 0 });
                      setCaptions({ ...captions, [scene]: undefined });
                    }} aria-label="事件" maxLength={24} />
                  <button disabled={scene === 'none'} onClick={() => {
                    triggerHaptic('tick');
                    setVariants(old => ({ ...old, [scene]: ((old[scene] ?? 0) + 1) % getSceneVariantCount(scene) }));
                    setCaptions({ ...captions, [scene]: undefined });
                  }} aria-label="换一句配文"><IconShuffle size={17} />换一句</button>
                </div>
              </div>
            </div>
          </div>
          <footer className="export-footer">
            {saveError && <div role="alert" className="save-error">{saveError}</div>}
            <div className="dimension desktop-only meta"><span>PNG</span><span>{paper ? WIDTH * SCALE + ' × ' + paper.height * SCALE + ' px' : '…'}</span></div>
            <button className="pill-cta" disabled={!ready || saving || savedNow} data-done={savedNow} data-pending={Boolean(paper && !ready && !error)} onClick={e => {
              // On compact screens the two primary buttons share a position. Ignore
              // the trailing tap of a double-click, without delaying a different tap.
              if (trigger && e.detail && e.timeStamp - trigger.time < 360 &&
                Math.hypot(e.clientX - trigger.x, e.clientY - trigger.y) < 18) return;
              void save();
            }}>
              <span className="save-icons"><IconDownload /><IconCheck /></span>
              <span aria-live="polite">{saving ? (progress ? '正在保存 ' + progress + '%' : '正在保存…') :
                savedNow ? '已导出' : '保存长图'}</span>
            </button>
          </footer>
        </aside>
      </div>

      <Sheet title="编辑文字" open={!!editor} close={() => setEditor(null)}>
        <form className="edit-form" onSubmit={e => {
          e.preventDefault();
          if (fields.caption !== caption) {
            const next = scene === 'none' && fields.caption.trim() ? 'general' : scene;
            setScene(next);
            setCaptions({ ...captions, [next]: fields.caption.trim() });
          }
          if (fields.stamp !== stampText) setSeals({ ...seals, [templateId]: fields.stamp.trim() });
          setSender(fields.sender.trim() || '我');
          setEditor(null);
        }}>
          <label className="form-field">配文
            <textarea data-focus={editor === 'caption' ? '' : undefined} rows={3} placeholder="写在最前面的话" value={fields.caption}
              onChange={e => setFields({ ...fields, caption: e.target.value })} />
          </label>
          {template.supportsSender && <label className="form-field">寄件人
            <input data-focus={editor === 'sender' ? '' : undefined} maxLength={6} value={fields.sender}
              onChange={e => setFields({ ...fields, sender: e.target.value })} />
          </label>}
          <label className="form-field">{['bubbles','calendar','pager'].includes(templateId) ? '落款' : '印章'}
            <input data-focus={editor === 'stamp' ? '' : undefined} maxLength={8} placeholder="留空隐藏" value={fields.stamp}
              onChange={e => setFields({ ...fields, stamp: e.target.value })} />
          </label>
          <button className="pill-cta" type="submit">完成</button>
        </form>
      </Sheet>
    </section>
  );
}
