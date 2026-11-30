'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CloudOff, ExternalLink, MonitorPlay, PenLine, Play, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { Header } from '@/components/Header';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { VideoForm, type VideoFormValues } from '@/components/videos/VideoForm';
import { useLang } from '@/contexts/LanguageContext';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { formatRelativeTime } from '@/lib/dateUtils';
import type { Video, VideoStatus } from '@/lib/videos';

type Filter = 'all' | 'publish' | 'draft';

export default function VideosPage() {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const user = useCurrentUser();

  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const [saving, setSaving] = useState(false);
  const [addFormKey, setAddFormKey] = useState(0);
  const [editing, setEditing] = useState<Video | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Video | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/videos', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      setVideos((await res.json()).videos || []);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Lock page scroll + Escape while the edit sheet is open
  useEffect(() => {
    if (!editing) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !saving && setEditing(null);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [editing, saving]);

  const save = async (values: VideoFormValues, status: VideoStatus, id?: number) => {
    setSaving(true);
    try {
      const res = await fetch(id ? `/api/videos/${id}` : '/api/videos', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('saveFailed'));
      const saved: Video = data.video;
      setVideos((list) => (id ? list.map((v) => (v.id === id ? saved : v)) : [saved, ...list]));
      toast(status === 'publish' ? t('videoPublished') : t('videoSaved'));
      if (id) setEditing(null);
      else setAddFormKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : t('saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/videos/${pendingDelete.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || t('deleteFailed'));
      setVideos((list) => list.filter((v) => v.id !== pendingDelete.id));
      toast(t('videoDeleted'));
      setPendingDelete(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : t('deleteFailed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const counts = useMemo(
    () => ({
      all: videos.length,
      publish: videos.filter((v) => v.status === 'publish').length,
      draft: videos.filter((v) => v.status === 'draft').length,
    }),
    [videos]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => (filter === 'all' || v.status === filter) && (!q || v.title.toLowerCase().includes(q)));
  }, [videos, query, filter]);

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: t('filterAll') },
    { value: 'publish', label: t('filterPublished') },
    { value: 'draft', label: t('filterDrafts') },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-16 space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif-telugu">{t('videos')}</h1>
          <p className="text-sm text-slate-500 mt-1 font-sans-telugu">{t('videosSubtitle')}</p>
        </div>

        {/* Quick add */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3 font-sans-telugu">
            <span className="w-7 h-7 rounded-lg bg-rose-50 text-brand flex items-center justify-center">
              <MonitorPlay className="w-4 h-4" />
            </span>
            {t('addVideo')}
          </h2>
          <VideoForm
            key={addFormKey}
            existing={videos}
            saving={saving && !editing}
            onSubmit={(values, status) => save(values, status)}
          />
        </section>

        {/* Filters */}
        {videos.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('searchVideos')}
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-white ring-1 ring-slate-200 focus:ring-2 focus:ring-navy-light outline-none text-sm font-sans-telugu"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  aria-label={t('clearFilters')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="inline-flex p-1 rounded-xl bg-white ring-1 ring-slate-200 self-start">
              {filters.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFilter(f.value)}
                  aria-pressed={filter === f.value}
                  className={`h-9 px-3.5 rounded-lg text-sm font-semibold font-sans-telugu transition-colors ${
                    filter === f.value ? 'bg-navy text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                  <span className={`ml-1.5 text-xs ${filter === f.value ? 'text-blue-200' : 'text-slate-400'}`}>{counts[f.value]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl bg-white ring-1 ring-slate-200 overflow-hidden">
                <div className="aspect-video bg-slate-200/60 animate-pulse" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-4/5 rounded bg-slate-200/60 animate-pulse" />
                  <div className="h-3 w-1/3 rounded bg-slate-200/60 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-3xl bg-white ring-1 ring-slate-200 p-10 text-center">
            <CloudOff className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <p className="font-bold text-slate-900">{t('loadFailed')}</p>
            <button
              onClick={load}
              className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-navy text-white text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" />
              {t('retry')}
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-3xl bg-white border-2 border-dashed border-slate-200 p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <MonitorPlay className="w-7 h-7" />
            </div>
            <p className="font-bold text-slate-900 font-sans-telugu">{videos.length === 0 ? t('noVideos') : t('noVideoMatches')}</p>
            {videos.length === 0 && <p className="text-sm text-slate-500 mt-1 font-sans-telugu">{t('noVideosHint')}</p>}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v) => (
              <li
                key={v.id}
                className="group flex flex-col rounded-2xl bg-white ring-1 ring-slate-200 overflow-hidden hover:ring-slate-300 hover:shadow-md transition"
              >
                <a
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t('watchOnYoutube')}
                  className="relative aspect-video bg-slate-900 block"
                >
                  {v.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={v.thumbnail} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/20 transition-colors">
                    <span className="w-12 h-9 rounded-xl bg-[#ff0000]/90 flex items-center justify-center shadow-lg">
                      <Play className="w-4 h-4 text-white fill-white" />
                    </span>
                  </span>
                  <span
                    className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold font-sans-telugu shadow-sm ${
                      v.status === 'publish' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${v.status === 'publish' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {v.status === 'publish' ? t('statusPublished') : t('statusDraft')}
                  </span>
                </a>
                <div className="flex-1 flex flex-col p-3.5 sm:p-4">
                  <p className="font-bold text-slate-900 font-sans-telugu leading-snug line-clamp-2">{v.title || '—'}</p>
                  {v.description && <p className="mt-1 text-xs text-slate-500 font-sans-telugu line-clamp-2">{v.description}</p>}
                  <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">
                      {t('addedOn')} · {formatRelativeTime(v.date, lang)}
                    </span>
                    <div className="flex items-center gap-0.5 -mr-1.5">
                      {v.publicUrl && (
                        <a
                          href={v.publicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('viewOnSite')}
                          aria-label={t('viewOnSite')}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        onClick={() => setEditing(v)}
                        title={t('edit')}
                        aria-label={t('edit')}
                        className="p-2 rounded-lg text-navy hover:bg-slate-100"
                      >
                        <PenLine className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPendingDelete(v)}
                        title={t('deleteAction')}
                        aria-label={t('deleteAction')}
                        className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      {/* Edit sheet */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in" onClick={() => !saving && setEditing(null)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-video-title"
            className="relative w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-6 safe-bottom animate-slide-up sm:animate-pop-in"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="edit-video-title" className="text-lg font-bold text-slate-900 font-sans-telugu">
                {t('editVideo')}
              </h2>
              <button
                onClick={() => setEditing(null)}
                disabled={saving}
                aria-label={t('cancel')}
                className="p-2 -mr-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <VideoForm
              initial={editing}
              existing={videos}
              saving={saving}
              onSubmit={(values, status) => save(values, status, editing.id)}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('deleteVideoTitle')}
        description={
          <>
            <span className="block font-semibold text-slate-800 mb-1">{pendingDelete?.title}</span>
            {t('deleteVideoBody')}
          </>
        }
        confirmLabel={t('deleteAction')}
        cancelLabel={t('cancel')}
        busyLabel={t('deleting')}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
