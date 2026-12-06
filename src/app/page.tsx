'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, UploadCloud, RefreshCw, CloudOff } from 'lucide-react';
import { Header } from '@/components/Header';
import { TodayCard } from '@/components/TodayCard';
import { StatsCards } from '@/components/StatsCards';
import { CalendarStrip } from '@/components/CalendarStrip';
import { EditionsTable } from '@/components/EditionsTable';
import { EditionChecklist } from '@/components/EditionChecklist';
import type { EditionKey } from '@/lib/editionCatalog';
import { UploadModal } from '@/components/UploadModal';
import { PdfPreviewModal } from '@/components/PdfPreviewModal';
import { Edition, SyncStatus, UserSession } from '@/lib/types';
import { toLocalDateStr } from '@/lib/dateUtils';
import { useLang } from '@/contexts/LanguageContext';

export default function DashboardPage() {
  const { t } = useLang();
  const [user, setUser] = useState<UserSession | null>(null);
  const [editions, setEditions] = useState<Edition[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [upload, setUpload] = useState<{ open: boolean; date?: string; file?: File | null; edition?: EditionKey }>({
    open: false,
  });
  const [previewEdition, setPreviewEdition] = useState<Edition | null>(null);
  const [pageDrag, setPageDrag] = useState(false);
  const dragDepth = useRef(0);

  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) setUser((await res.json()).user);
    } catch (err) {
      console.warn('Error fetching user:', err);
    }
  }, []);

  const checkSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync');
      if (res.ok) setSyncStatus(await res.json());
    } catch (err) {
      console.warn('Sync ping failed:', err);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const loadEditions = useCallback(async () => {
    try {
      const res = await fetch('/api/editions', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setEditions(data.editions || []);
      setLoadError(false);
    } catch (err) {
      console.error('Failed to load editions:', err);
      setLoadError(true);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchUser(), checkSync(), loadEditions()]);
    setIsLoading(false);
  }, [fetchUser, checkSync, loadEditions]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openUpload = useCallback((date?: string, file?: File | null, edition?: EditionKey) => {
    setUpload({ open: true, date, file, edition });
  }, []);

  const handleUploadSuccess = async () => {
    await Promise.all([loadEditions(), checkSync()]);
  };

  // Drop a PDF anywhere on the dashboard to start an upload.
  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
    const onEnter = (e: DragEvent) => {
      if (!hasFiles(e) || upload.open) return;
      dragDepth.current++;
      setPageDrag(true);
    };
    const onLeave = () => {
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setPageDrag(false);
    };
    const onOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth.current = 0;
      setPageDrag(false);
      if (upload.open) return;
      const f = e.dataTransfer?.files?.[0];
      if (f) openUpload(toLocalDateStr(), f);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [upload.open, openUpload]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} syncStatus={syncStatus} onRefreshSync={checkSync} isSyncing={isSyncing} />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 sm:pb-10 space-y-5 sm:space-y-6">
        {isLoading ? (
          <DashboardSkeleton />
        ) : loadError && editions.length === 0 ? (
          <div className="rounded-3xl bg-white ring-1 ring-slate-200 p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <CloudOff className="w-7 h-7" />
            </div>
            <p className="font-bold text-slate-900">{t('loadFailed')}</p>
            <button
              onClick={loadAll}
              className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light"
            >
              <RefreshCw className="w-4 h-4" />
              {t('retry')}
            </button>
          </div>
        ) : (
          <>
            <TodayCard editions={editions} username={user?.username} onUpload={openUpload} onPreview={setPreviewEdition} />

            <EditionChecklist editions={editions} onPreview={setPreviewEdition} onUpload={(d, ed) => openUpload(d, null, ed)} />

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 sm:gap-6">
              <div className="xl:col-span-3">
                <CalendarStrip editions={editions} onPreview={setPreviewEdition} onUpload={(d) => openUpload(d)} />
              </div>
              <div className="xl:col-span-2">
                <StatsCards editions={editions} />
              </div>
            </div>

            <EditionsTable editions={editions} onPreview={setPreviewEdition} onRefresh={loadEditions} />
          </>
        )}
      </main>

      <footer className="hidden sm:block py-6 text-center text-xs text-slate-400 font-sans-telugu">{t('footer')}</footer>

      {/* Mobile floating upload button */}
      {!isLoading && !upload.open && (
        <button
          onClick={() => openUpload()}
          aria-label={t('uploadNewEdition')}
          className="sm:hidden fixed z-30 right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] h-14 pl-5 pr-6 rounded-2xl bg-brand text-white font-bold text-sm shadow-xl shadow-brand/30 inline-flex items-center gap-2 active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" />
          {t('uploadEdition')}
        </button>
      )}

      {/* Whole-page drop overlay */}
      {pageDrag && (
        <div className="fixed inset-0 z-[55] bg-navy/85 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl border-2 border-dashed border-white/50 p-12 text-center text-white">
            <UploadCloud className="w-14 h-14 mx-auto mb-4" />
            <p className="text-xl font-bold">{t('dropToUpload')}</p>
            <p className="text-sm text-blue-100 mt-1">{t('pdfOnly')}</p>
          </div>
        </div>
      )}

      <UploadModal
        isOpen={upload.open}
        initialDate={upload.date}
        initialFile={upload.file}
        initialEdition={upload.edition}
        editions={editions}
        onClose={() => setUpload({ open: false })}
        onUploadSuccess={handleUploadSuccess}
      />

      <PdfPreviewModal edition={previewEdition} isOpen={Boolean(previewEdition)} onClose={() => setPreviewEdition(null)} />
    </div>
  );
}

function DashboardSkeleton() {
  const block = 'rounded-2xl bg-slate-200/60 animate-pulse';
  return (
    <div className="space-y-5 sm:space-y-6" aria-busy="true">
      <div className={`${block} h-5 w-48`} />
      <div className={`${block} h-44 rounded-3xl`} />
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <div className={`${block} h-36 xl:col-span-3`} />
        <div className={`${block} h-36 xl:col-span-2`} />
      </div>
      <div className={`${block} h-80`} />
    </div>
  );
}
