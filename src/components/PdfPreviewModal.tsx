'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, Minimize2, Download, Loader2, Link2, MoveHorizontal } from 'lucide-react';
import { Edition } from '@/lib/types';
import { formatTeluguDate, formatEnglishDate } from '@/lib/dateUtils';
import { getPdfJs } from '@/lib/pdfClient';
import { useLang } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { copyEditionLink, whatsappShareUrl } from '@/lib/share';
import { WhatsAppIcon } from './icons/WhatsAppIcon';

interface PdfPreviewModalProps {
  edition: Edition | null;
  isOpen: boolean;
  onClose: () => void;
}

const MIN_SCALE = 0.4;
const MAX_SCALE = 3;

export function PdfPreviewModal({ edition, isOpen, onClose }: PdfPreviewModalProps) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const fmtDate = (d: string) => (lang === 'te' ? formatTeluguDate(d) : formatEnglishDate(d));

  /** Scale at which page 1 exactly fills the available width (capped for big screens). */
  const computeFitScale = useCallback(async () => {
    const doc = pdfDocRef.current;
    const box = scrollRef.current;
    if (!doc || !box) return 1;
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 1 });
    const pad = window.innerWidth < 640 ? 16 : 64;
    const fit = (box.clientWidth - pad) / vp.width;
    return Math.max(MIN_SCALE, Math.min(fit, 1.6));
  }, []);

  // Load document
  useEffect(() => {
    if (!isOpen || !edition) return;
    let cancelled = false;
    setIsLoading(true);
    setHasError(false);
    setCurrentPage(1);
    setPageInput('1');
    setNumPages(0);

    (async () => {
      try {
        const pdfjs = await getPdfJs();
        const doc = await pdfjs.getDocument({
          url: `/api/pdf-proxy?url=${encodeURIComponent(edition.pdfUrl)}`,
          withCredentials: false,
        }).promise;
        if (cancelled) {
          doc.destroy?.();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setScale(await computeFitScale());
        setIsLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load PDF in viewer:', err);
        setHasError(true);
        setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel?.();
      pdfDocRef.current?.destroy?.();
      pdfDocRef.current = null;
    };
  }, [isOpen, edition, computeFitScale]);

  const renderPage = useCallback(
    async (pageNum: number) => {
      if (!pdfDocRef.current || !canvasRef.current) return;
      try {
        renderTaskRef.current?.cancel();
        const page = await pdfDocRef.current.getPage(pageNum);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const task = page.render({
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== 'RenderingCancelledException') console.warn('Canvas render error:', err);
      }
    },
    [scale]
  );

  useEffect(() => {
    if (!isLoading && numPages > 0) {
      renderPage(currentPage);
      scrollRef.current?.scrollTo({ top: 0 });
    }
  }, [isLoading, currentPage, numPages, renderPage]);

  useEffect(() => setPageInput(String(currentPage)), [currentPage]);

  const goTo = useCallback((p: number) => setCurrentPage(Math.min(Math.max(p, 1), numPages || 1)), [numPages]);

  // Keyboard + scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') setCurrentPage((p) => Math.min(p + 1, numPages || 1));
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') setCurrentPage((p) => Math.max(p - 1, 1));
      else if (e.key === '+' || e.key === '=') setScale((s) => Math.min(MAX_SCALE, s + 0.2));
      else if (e.key === '-') setScale((s) => Math.max(MIN_SCALE, s - 0.2));
      else if (e.key === 'Escape' && !document.fullscreenElement) onClose();
    };
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      document.body.style.overflow = prev;
    };
  }, [isOpen, numPages, onClose]);

  if (!isOpen || !edition) return null;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) rootRef.current?.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const onCopy = async () => {
    const ok = await copyEditionLink(edition);
    toast(ok ? t('linkCopied') : t('uploadFailed'), ok ? 'success' : 'error');
  };

  // Swipe between pages on touch screens (only when the page isn't wider than the screen).
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    const box = scrollRef.current;
    if (!start || !box || box.scrollWidth > box.clientWidth + 4) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(currentPage + (dx < 0 ? 1 : -1));
  };

  const tb = 'h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors';

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white animate-fade-in">
      {/* Top bar */}
      <div className="shrink-0 flex items-center gap-2 h-16 px-2 sm:px-4 bg-slate-900 border-b border-white/5">
        <button onClick={onClose} className={`${tb} inline-flex`} aria-label={t('close')} title={t('close')}>
          <X className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm sm:text-base font-semibold truncate font-sans-telugu">{edition.title}</h3>
          <p className="text-[11px] sm:text-xs text-slate-400 truncate">
            {fmtDate(edition.date)}
            {numPages > 0 && ` · ${numPages} ${t('pages')}`}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <a
            href={whatsappShareUrl(edition, fmtDate(edition.date))}
            target="_blank"
            rel="noopener noreferrer"
            className={`${tb} inline-flex hover:text-[#25D366]!`}
            aria-label={t('shareWhatsApp')}
            title={t('shareWhatsApp')}
          >
            <WhatsAppIcon className="w-[18px] h-[18px]" />
          </a>
          <button onClick={onCopy} className={`${tb} hidden min-[420px]:inline-flex`} aria-label={t('copyLink')} title={t('copyLink')}>
            <Link2 className="w-[18px] h-[18px]" />
          </button>
          <button onClick={toggleFullscreen} className={`${tb} hidden sm:inline-flex`} aria-label="Fullscreen" title="Fullscreen">
            {isFullscreen ? <Minimize2 className="w-[18px] h-[18px]" /> : <Maximize2 className="w-[18px] h-[18px]" />}
          </button>
          <a
            href={edition.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={edition.fileName || 'janasainyam-edition.pdf'}
            className="ml-1 h-10 px-3 sm:px-4 inline-flex items-center gap-2 rounded-xl bg-brand hover:bg-brand-dark text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span className="hidden md:inline">{t('download')}</span>
          </a>
        </div>
      </div>

      {/* Page area */}
      <div
        ref={scrollRef}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="flex-1 overflow-auto relative bg-slate-950"
      >
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-brand animate-spin" />
            <p className="text-sm text-slate-400 font-sans-telugu">{t('loading')}</p>
          </div>
        )}

        {hasError && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="max-w-sm p-6 bg-slate-900 rounded-2xl text-center ring-1 ring-white/10">
              <p className="text-rose-300 text-sm mb-4">{t('pdfError')}</p>
              <a
                href={edition.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-brand text-sm font-semibold"
              >
                <Download className="w-4 h-4" /> {t('openInBrowser')}
              </a>
            </div>
          </div>
        )}

        <div className={`min-w-fit flex justify-center p-2 sm:p-8 transition-opacity duration-300 ${isLoading || hasError ? 'opacity-0' : 'opacity-100'}`}>
          <canvas ref={canvasRef} className="bg-white shadow-2xl shadow-black/50 rounded-sm" />
        </div>
      </div>

      {/* Bottom bar: page nav + zoom */}
      {numPages > 0 && (
        <div className="shrink-0 bg-slate-900 border-t border-white/5 safe-bottom pt-2 sm:pt-0 sm:pb-0">
          <div className="sm:h-16 flex items-center justify-between gap-2 px-2 sm:px-4 max-w-3xl mx-auto">
            <button
              disabled={currentPage <= 1}
              onClick={() => goTo(currentPage - 1)}
              className="h-11 px-3 sm:px-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-30 text-sm font-semibold"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">{t('prevPage')}</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = parseInt(pageInput, 10);
                  if (!isNaN(v)) goTo(v);
                  else setPageInput(String(currentPage));
                }}
                className="flex items-center gap-1.5 text-sm text-slate-300"
              >
                <span className="hidden min-[400px]:inline">{t('page')}</span>
                <input
                  inputMode="numeric"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
                  onBlur={() => {
                    const v = parseInt(pageInput, 10);
                    if (!isNaN(v)) goTo(v);
                    else setPageInput(String(currentPage));
                  }}
                  className="w-11 h-9 bg-slate-800 ring-1 ring-white/10 text-white text-center rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  aria-label={t('page')}
                />
                <span className="tabular-nums">/ {numPages}</span>
              </form>

              <div className="flex items-center rounded-xl bg-white/5">
                <button onClick={() => setScale((s) => Math.max(MIN_SCALE, s - 0.2))} className={`${tb} inline-flex`} aria-label="Zoom out" title="Zoom out">
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="hidden sm:inline text-xs tabular-nums w-11 text-center text-slate-300">{Math.round(scale * 100)}%</span>
                <button
                  onClick={async () => setScale(await computeFitScale())}
                  className={`${tb} inline-flex`}
                  aria-label={t('fitWidth')}
                  title={t('fitWidth')}
                >
                  <MoveHorizontal className="w-4 h-4" />
                </button>
                <button onClick={() => setScale((s) => Math.min(MAX_SCALE, s + 0.2))} className={`${tb} inline-flex`} aria-label="Zoom in" title="Zoom in">
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              disabled={currentPage >= numPages}
              onClick={() => goTo(currentPage + 1)}
              className="h-11 px-3 sm:px-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-30 text-sm font-semibold"
            >
              <span className="hidden sm:inline">{t('nextPage')}</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
