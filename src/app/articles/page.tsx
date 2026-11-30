'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CloudOff, ExternalLink, FileText, ImageIcon, PenLine, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { Header } from '@/components/Header';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useLang } from '@/contexts/LanguageContext';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { formatRelativeTime } from '@/lib/dateUtils';
import type { Article } from '@/lib/articles';

type Filter = 'all' | 'publish' | 'draft';

export default function ArticlesPage() {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const user = useCurrentUser();

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [pendingDelete, setPendingDelete] = useState<Article | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/articles', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      setArticles((await res.json()).articles || []);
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

  const counts = useMemo(
    () => ({
      all: articles.length,
      publish: articles.filter((a) => a.status === 'publish').length,
      draft: articles.filter((a) => a.status === 'draft').length,
    }),
    [articles]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter(
      (a) =>
        (filter === 'all' || a.status === filter) &&
        (!q || a.title.toLowerCase().includes(q) || a.categories.some((c) => c.name.toLowerCase().includes(q)))
    );
  }, [articles, query, filter]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/articles/${pendingDelete.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || t('deleteFailed'));
      setArticles((list) => list.filter((a) => a.id !== pendingDelete.id));
      toast(t('articleDeleted'));
      setPendingDelete(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : t('deleteFailed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: t('filterAll') },
    { value: 'publish', label: t('filterPublished') },
    { value: 'draft', label: t('filterDrafts') },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 sm:pb-10 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif-telugu">{t('articles')}</h1>
            <p className="text-sm text-slate-500 mt-1 font-sans-telugu">{t('articlesSubtitle')}</p>
          </div>
          <Link
            href="/articles/new"
            className="hidden sm:inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-brand text-white text-sm font-bold shadow-lg shadow-brand/20 hover:bg-brand-dark transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t('newArticle')}
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchArticles')}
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
                <span className={`ml-1.5 text-xs ${filter === f.value ? 'text-blue-200' : 'text-slate-400'}`}>
                  {counts[f.value]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-200/60 animate-pulse" />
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
          <div className="rounded-3xl bg-white ring-1 ring-slate-200 p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <FileText className="w-7 h-7" />
            </div>
            <p className="font-bold text-slate-900 font-sans-telugu">
              {articles.length === 0 ? t('noArticles') : t('noMatches')}
            </p>
            {articles.length === 0 && (
              <>
                <p className="text-sm text-slate-500 mt-1 font-sans-telugu">{t('noArticlesHint')}</p>
                <Link
                  href="/articles/new"
                  className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-brand text-white text-sm font-bold"
                >
                  <Plus className="w-4 h-4" />
                  {t('newArticle')}
                </Link>
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((a) => (
              <li
                key={a.id}
                className="group flex gap-4 rounded-2xl bg-white ring-1 ring-slate-200 p-3 sm:p-4 hover:ring-slate-300 hover:shadow-md transition"
              >
                <Link href={`/articles/${a.id}`} className="shrink-0">
                  <div className="w-24 h-20 sm:w-32 sm:h-24 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                    {a.featuredImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.featuredImage.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                </Link>
                <div className="min-w-0 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-semibold font-sans-telugu ${
                        a.status === 'publish' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${a.status === 'publish' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      {a.status === 'publish' ? t('statusPublished') : t('statusDraft')}
                    </span>
                    <span className="text-slate-500 font-sans-telugu truncate">
                      {a.categories.length ? a.categories.map((c) => c.name).join(', ') : t('uncategorized')}
                    </span>
                  </div>
                  <Link
                    href={`/articles/${a.id}`}
                    className="mt-1 font-bold text-slate-900 font-sans-telugu leading-snug line-clamp-2 hover:text-navy-light"
                  >
                    {a.title || '—'}
                  </Link>
                  <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">
                      {t('updatedOn')} · {formatRelativeTime(a.modified, lang)}
                    </span>
                    <div className="flex items-center gap-1">
                      {a.publicUrl && (
                        <a
                          href={a.publicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('viewOnSite')}
                          aria-label={t('viewOnSite')}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <Link
                        href={`/articles/${a.id}`}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-semibold text-navy hover:bg-slate-100 font-sans-telugu"
                      >
                        <PenLine className="w-4 h-4" />
                        <span className="hidden sm:inline">{t('edit')}</span>
                      </Link>
                      <button
                        onClick={() => setPendingDelete(a)}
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

      {/* Mobile floating "new article" button */}
      <Link
        href="/articles/new"
        className="sm:hidden fixed z-30 right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] h-14 pl-5 pr-6 rounded-2xl bg-brand text-white font-bold text-sm shadow-xl shadow-brand/30 inline-flex items-center gap-2 active:scale-95 transition-transform"
      >
        <Plus className="w-5 h-5" />
        {t('newArticleShort')}
      </Link>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('deleteArticleTitle')}
        description={
          <>
            <span className="block font-semibold text-slate-800 mb-1">{pendingDelete?.title}</span>
            {t('deleteArticleBody')}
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
