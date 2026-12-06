'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, UploadCloud, FileText, AlertCircle, Loader2, Layers, AlertTriangle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { Edition } from '@/lib/types';
import { addDays, formatBytes, formatShortTeluguDate, toLocalDateStr } from '@/lib/dateUtils';
import { getPdfMetadata } from '@/lib/pdfClient';
import { useLang } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { EDITION_KEYS, EDITION_NAMES, type EditionKey } from '@/lib/editionCatalog';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void | Promise<void>;
  editions: Edition[];
  /** Pre-select a publication date (e.g. from the calendar strip). */
  initialDate?: string;
  /** A file dropped onto the page before the modal opened. */
  initialFile?: File | null;
  /** Pre-select an edition (e.g. from today's district checklist). */
  initialEdition?: EditionKey;
}

const MAX_BYTES = 100 * 1024 * 1024;
const LARGE_BYTES = 25 * 1024 * 1024;


type Phase = 'idle' | 'sending' | 'publishing';

const autoTitle = (date: string, edition: EditionKey = 'main') =>
  `జనసైన్యం దినపత్రిక${edition === 'main' ? '' : ` (${EDITION_NAMES[edition].te})`} - ${formatShortTeluguDate(date)}`;

export function UploadModal({ isOpen, onClose, onUploadSuccess, editions, initialDate, initialFile, initialEdition }: UploadModalProps) {
  const { t, lang } = useLang();
  const { toast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [date, setDate] = useState(toLocalDateStr());
  const [title, setTitle] = useState(autoTitle(toLocalDateStr()));
  const [titleTouched, setTitleTouched] = useState(false);
  const [edition, setEdition] = useState<EditionKey>('main');
  const [dragActive, setDragActive] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const busy = phase !== 'idle';

  const todayStr = toLocalDateStr();
  const quickDates = [
    { label: t('today'), value: todayStr },
    { label: t('yesterday'), value: toLocalDateStr(addDays(new Date(), -1)) },
    { label: t('tomorrow'), value: toLocalDateStr(addDays(new Date(), 1)) },
  ];
  const duplicate = editions.some((e) => e.date === date && (e.edition ?? 'main') === edition);

  const selectFile = useCallback(
    async (f: File) => {
      if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
        setError(t('onlyPdf'));
        return;
      }
      if (f.size > MAX_BYTES) {
        setError(t('fileTooLarge'));
        return;
      }
      setError(null);
      setFile(f);
      setThumb(null);
      setPageCount(null);
      setAnalyzing(true);
      try {
        const meta = await getPdfMetadata(f);
        setPageCount(meta.pageCount);
        if (meta.thumbnailUrl) setThumb(meta.thumbnailUrl);
      } catch (err) {
        console.warn('PDF analysis:', err);
      } finally {
        setAnalyzing(false);
      }
    },
    [t]
  );

  // Reset every time the modal opens.
  useEffect(() => {
    if (!isOpen) return;
    const d = initialDate || toLocalDateStr();
    setDate(d);
    setTitle(autoTitle(d, initialEdition ?? 'main'));
    setTitleTouched(false);
    setEdition(initialEdition ?? 'main');
    setFile(null);
    setThumb(null);
    setPageCount(null);
    setError(null);
    setPhase('idle');
    setProgress(0);
    if (initialFile) selectFile(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Escape to close + lock background scroll.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, busy, onClose]);

  if (!isOpen) return null;

  const changeDate = (d: string) => {
    setDate(d);
    if (!titleTouched) setTitle(autoTitle(d, edition));
  };

  const onDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0];
    if (f) selectFile(f);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError(t('fileRequired'));
      return;
    }
    setError(null);
    setPhase('sending');
    setProgress(0);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', title.trim() || autoTitle(date, edition));
    fd.append('date', date);
    fd.append('edition', edition);
    if (pageCount) fd.append('pageCount', String(pageCount));

    // XHR (not fetch) so we can show real upload progress.
    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.open('POST', '/api/editions/upload');
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.upload.onload = () => {
      setProgress(100);
      setPhase('publishing');
    };
    xhr.onload = async () => {
      xhrRef.current = null;
      let data: { error?: string; storage?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) {
        toast(data.storage === 'local' ? t('uploadSavedLocal') : t('uploadSuccess'), data.storage === 'local' ? 'info' : 'success');
        setPhase('idle');
        onClose();
        await onUploadSuccess();
      } else {
        setPhase('idle');
        setError(data.error || `${t('uploadFailed')} (${xhr.status})`);
      }
    };
    xhr.onerror = () => {
      xhrRef.current = null;
      setPhase('idle');
      setError(t('uploadFailed'));
    };
    xhr.send(fd);
  };

  const inputCls =
    'w-full h-11 px-3.5 rounded-xl bg-white ring-1 ring-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-navy transition disabled:bg-slate-50';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" onClick={() => !busy && onClose()} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
        className="relative w-full sm:max-w-xl max-h-[94dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl animate-slide-up sm:animate-pop-in"
      >
        {/* Grab handle (mobile) */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 id="upload-title" className="text-lg font-bold text-slate-900">
              {t('uploadTitle')}
            </h2>
            <p className="text-sm text-slate-500">{t('uploadDesc')}</p>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            aria-label={t('close')}
            className="p-2 -mr-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 ring-1 ring-rose-200 text-rose-700 text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* 1 · File */}
            <div>
              <StepLabel n={1} text={t('step1')} done={Boolean(file)} />
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) selectFile(f);
                  e.target.value = '';
                }}
              />
              {!file ? (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragEnter={onDrag}
                  onDragOver={onDrag}
                  onDragLeave={onDrag}
                  onDrop={onDrop}
                  className={`w-full rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                    dragActive ? 'border-brand bg-rose-50 scale-[1.01]' : 'border-slate-300 hover:border-navy hover:bg-slate-50'
                  }`}
                >
                  <span className="mx-auto w-14 h-14 rounded-2xl bg-navy/5 text-navy flex items-center justify-center mb-3">
                    <UploadCloud className="w-7 h-7" />
                  </span>
                  <span className="block text-base font-semibold text-slate-800">
                    <span className="sm:hidden">{t('tapToChoose')}</span>
                    <span className="hidden sm:inline">{t('dragDrop')}</span>
                  </span>
                  <span className="block text-sm text-slate-500 mt-1">
                    <span className="hidden sm:inline">{t('orClick')} · </span>
                    {t('pdfOnly')} · max 100MB
                  </span>
                </button>
              ) : (
                <div className="rounded-2xl ring-1 ring-slate-200 bg-slate-50 p-3 sm:p-4 flex gap-4">
                  <div className="w-16 sm:w-20 aspect-[3/4] rounded-lg overflow-hidden ring-1 ring-slate-200 bg-white shrink-0 flex items-center justify-center">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="w-full h-full object-cover object-top" />
                    ) : analyzing ? (
                      <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
                    ) : (
                      <FileText className="w-7 h-7 text-brand" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{file.name}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <Chip>{formatBytes(file.size)}</Chip>
                      <Chip>
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        {analyzing ? t('analyzing') : `${pageCount ?? '—'} ${t('pages')}`}
                      </Chip>
                    </div>
                    {file.size > LARGE_BYTES && <p className="mt-2 text-xs text-amber-700">{t('largeFileNote')}</p>}
                    {!busy && (
                      <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {t('change')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 2 · Details */}
            <div className="space-y-4">
              <StepLabel n={2} text={t('step2')} done={false} />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('pubDate')}</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {quickDates.map((q) => (
                    <button
                      key={q.value}
                      type="button"
                      disabled={busy}
                      onClick={() => changeDate(q.value)}
                      className={`h-9 px-3.5 rounded-full text-sm font-semibold transition-colors ${
                        date === q.value ? 'bg-navy text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
                <input type="date" required value={date} disabled={busy} onChange={(e) => changeDate(e.target.value)} className={inputCls} />
                {duplicate && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 bg-amber-50 ring-1 ring-amber-200 rounded-lg px-2.5 py-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                    {t('duplicateWarning')}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('editionTitle')}</label>
                  <input
                    type="text"
                    required
                    value={title}
                    disabled={busy}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setTitleTouched(true);
                    }}
                    className={`${inputCls} font-sans-telugu`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('region')}</label>
                  <select
                    value={edition}
                    disabled={busy}
                    onChange={(e) => {
                      const next = e.target.value as EditionKey;
                      setEdition(next);
                      if (!titleTouched) setTitle(autoTitle(date, next));
                    }}
                    className={`${inputCls} font-sans-telugu`}
                  >
                    {EDITION_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {EDITION_NAMES[k][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 px-5 sm:px-6 py-4 safe-bottom sm:pb-4">
            {busy ? (
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="flex items-center gap-2 font-semibold text-slate-700">
                    <Loader2 className="w-4 h-4 animate-spin text-navy" />
                    {phase === 'sending' ? t('sendingFile') : t('publishingToSite')}
                  </span>
                  {phase === 'sending' && <span className="tabular-nums text-slate-500">{progress}%</span>}
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-navy transition-[width] duration-300 ${phase === 'publishing' ? 'animate-pulse' : ''}`}
                    style={{ width: `${phase === 'publishing' ? 100 : progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-12 sm:h-11 px-5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!file || analyzing}
                  className="h-12 sm:h-11 px-6 rounded-xl text-sm font-bold bg-brand hover:bg-brand-dark text-white inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <UploadCloud className="w-4 h-4" />
                  {t('publish')}
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function StepLabel({ n, text, done }: { n: number; text: string; done: boolean }) {
  return (
    <p className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-2.5">
      {done ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
      ) : (
        <span className="w-5 h-5 rounded-full bg-navy text-white text-[11px] flex items-center justify-center">{n}</span>
      )}
      {text}
    </p>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-white ring-1 ring-slate-200 px-2 py-1 font-medium text-slate-600">
      {children}
    </span>
  );
}
