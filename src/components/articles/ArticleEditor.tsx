'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, ExternalLink, ImagePlus, Loader2, Plus, Send, Trash2, Undo2, X } from 'lucide-react';
import { useLang } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import type { Article, ArticleCategory, ArticleStatus } from '@/lib/articles';
import { RichTextEditor, normalizeBody } from './RichTextEditor';

interface Draft {
  title: string;
  excerpt: string;
  content: string;
  categoryIds: number[];
  featured: { id: number; url: string } | null;
}

function fromArticle(a: Article | null): Draft {
  return {
    title: a?.title ?? '',
    excerpt: a?.excerpt ?? '',
    content: a?.content ?? '',
    categoryIds: a?.categories.map((c) => c.id) ?? [],
    featured: a?.featuredImage ?? null,
  };
}

const snapshot = (d: Draft) =>
  JSON.stringify({ ...d, featured: d.featured?.id ?? null, categoryIds: [...d.categoryIds].sort() });

async function uploadImageFile(file: File): Promise<{ id: number; url: string }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/media', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data.media;
}

function wordCount(html: string) {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim();
  return text ? text.split(/\s+/).length : 0;
}

export function ArticleEditor({ article }: { article: Article | null }) {
  const { t } = useLang();
  const { toast } = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState<Draft>(() => fromArticle(article));
  const [savedSnap, setSavedSnap] = useState(() => snapshot(fromArticle(article)));
  const [status, setStatus] = useState<ArticleStatus>(article?.status ?? 'draft');
  const [publicUrl, setPublicUrl] = useState(article?.publicUrl ?? null);
  const [saving, setSaving] = useState<ArticleStatus | null>(null);
  const [errors, setErrors] = useState<{ title?: string; content?: string }>({});

  const [categories, setCategories] = useState<ArticleCategory[]>(article?.categories ?? []);
  const [newCat, setNewCat] = useState('');
  const [addingCat, setAddingCat] = useState(false);
  const [showNewCat, setShowNewCat] = useState(false);

  const [coverUploading, setCoverUploading] = useState(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const isNew = !article;
  const dirty = snapshot(draft) !== savedSnap;
  const words = useMemo(() => wordCount(draft.content), [draft.content]);

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  // Categories
  useEffect(() => {
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((data) =>
        setCategories((current) => {
          const byId = new Map<number, ArticleCategory>();
          for (const c of [...(data.categories || []), ...current]) byId.set(c.id, c);
          return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
        })
      )
      .catch(() => {});
  }, []);

  const toggleCategory = (id: number) =>
    update('categoryIds', draft.categoryIds.includes(id) ? draft.categoryIds.filter((c) => c !== id) : [...draft.categoryIds, id]);

  const addCategory = async () => {
    const name = newCat.trim();
    if (!name) return;
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      if (!draft.categoryIds.includes(existing.id)) toggleCategory(existing.id);
      setNewCat('');
      setShowNewCat(false);
      return;
    }
    setAddingCat(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCategories((list) => [...list, data.category]);
      update('categoryIds', [...draft.categoryIds, data.category.id]);
      setNewCat('');
      setShowNewCat(false);
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : t('saveFailed'), 'error');
    } finally {
      setAddingCat(false);
    }
  };

  // Cover photo
  const onCoverChosen = async (file: File | undefined) => {
    if (!file) return;
    setCoverUploading(true);
    try {
      update('featured', await uploadImageFile(file));
    } catch (err) {
      toast(err instanceof Error ? err.message : t('photoFailed'), 'error');
    } finally {
      setCoverUploading(false);
    }
  };

  const uploadInline = useCallback(
    async (file: File) => {
      try {
        return (await uploadImageFile(file)).url;
      } catch (err) {
        toast(err instanceof Error ? err.message : t('photoFailed'), 'error');
        throw err;
      }
    },
    [t, toast]
  );

  // Save
  const save = useCallback(
    async (target: ArticleStatus) => {
      const nextErrors: typeof errors = {};
      if (!draft.title.trim()) nextErrors.title = t('headlineRequired');
      if (target === 'publish' && wordCount(draft.content) === 0 && !/<img/i.test(draft.content))
        nextErrors.content = t('bodyRequired');
      setErrors(nextErrors);
      if (nextErrors.title) {
        titleRef.current?.focus();
        return;
      }
      if (nextErrors.content) return;

      setSaving(target);
      try {
        const res = await fetch(isNew ? '/api/articles' : `/api/articles/${article!.id}`, {
          method: isNew ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: draft.title,
            excerpt: draft.excerpt,
            content: normalizeBody(draft.content),
            status: target,
            categoryIds: draft.categoryIds,
            featuredMediaId: draft.featured?.id ?? null,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t('saveFailed'));

        const saved: Article = data.article;
        setSavedSnap(snapshot(draft));
        setStatus(saved.status);
        setPublicUrl(saved.publicUrl);
        toast(
          target === 'publish'
            ? t('articlePublished')
            : status === 'publish'
              ? t('unpublished')
              : t('savedDraft')
        );
        if (isNew) router.replace(`/articles/${saved.id}`);
      } catch (err) {
        toast(err instanceof Error ? err.message : t('saveFailed'), 'error');
      } finally {
        setSaving(null);
      }
    },
    [draft, isNew, article, status, router, t, toast]
  );

  // Ctrl/Cmd+S keeps the current status.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!saving) save(status);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save, saving, status]);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Auto-grow headline
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.title]);

  const published = status === 'publish';

  const primaryButton = (
    <button
      onClick={() => save('publish')}
      disabled={Boolean(saving)}
      className="flex-1 inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-brand text-white font-bold text-sm shadow-lg shadow-brand/20 hover:bg-brand-dark disabled:opacity-60 font-sans-telugu"
    >
      {saving === 'publish' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
      {saving === 'publish' ? t('saving') : published ? t('update') : t('publish')}
    </button>
  );
  const secondaryButton = (
    <button
      onClick={() => save('draft')}
      disabled={Boolean(saving)}
      className="inline-flex items-center justify-center gap-2 h-12 px-4 rounded-xl bg-white ring-1 ring-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50 disabled:opacity-60 font-sans-telugu"
    >
      {saving === 'draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : published ? <Undo2 className="w-4 h-4" /> : null}
      {saving === 'draft' ? t('saving') : published ? t('unpublish') : t('saveDraft')}
    </button>
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-32 lg:pb-10">
      {/* Top row */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <Link
          href="/articles"
          className="inline-flex items-center gap-2 h-10 pl-2 pr-3 rounded-lg text-sm font-semibold text-slate-600 hover:bg-white hover:text-slate-900 font-sans-telugu"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('backToArticles')}
        </Link>
        <div className="flex items-center gap-3 text-xs font-sans-telugu">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold ${
              published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${published ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {published ? t('statusPublished') : t('statusDraft')}
          </span>
          <span className={`hidden sm:inline-flex items-center gap-1 ${dirty ? 'text-amber-600' : 'text-slate-400'}`}>
            {dirty ? '●' : <Check className="w-3.5 h-3.5" />}
            {dirty ? t('unsavedChanges') : t('allSaved')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
        {/* Writing column */}
        <div className="space-y-5 min-w-0">
          <div>
            <label htmlFor="headline" className="sr-only">
              {t('headline')}
            </label>
            <textarea
              id="headline"
              ref={titleRef}
              rows={1}
              value={draft.title}
              onChange={(e) => update('title', e.target.value.replace(/\n/g, ' '))}
              placeholder={t('headlinePlaceholder')}
              className={`w-full resize-none overflow-hidden bg-transparent outline-none font-serif-telugu font-bold text-2xl sm:text-4xl leading-snug text-slate-900 placeholder:text-slate-300 ${
                errors.title ? 'ring-2 ring-rose-400 rounded-lg px-2' : ''
              }`}
            />
            {errors.title && <p className="mt-1 text-sm text-rose-600 font-sans-telugu">{errors.title}</p>}
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="summary" className="text-sm font-bold text-slate-700 font-sans-telugu">
                {t('summary')}
              </label>
              <span className="text-xs text-slate-400 font-sans-telugu">{t('summaryHint')}</span>
            </div>
            <textarea
              id="summary"
              rows={2}
              maxLength={600}
              value={draft.excerpt}
              onChange={(e) => update('excerpt', e.target.value)}
              className="w-full rounded-2xl bg-white ring-1 ring-slate-200 focus:ring-2 focus:ring-navy-light outline-none px-4 py-3 text-[15px] leading-relaxed font-sans-telugu resize-y"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-sm font-bold text-slate-700 font-sans-telugu">{t('body')}</span>
              <span className="text-xs text-slate-400">
                {words} {t('words')}
              </span>
            </div>
            <RichTextEditor
              initialHtml={draft.content}
              onChange={(html) => {
                update('content', html);
                if (errors.content) setErrors((e) => ({ ...e, content: undefined }));
              }}
              placeholder={t('bodyPlaceholder')}
              onUploadImage={uploadInline}
            />
            {errors.content && <p className="mt-1 text-sm text-rose-600 font-sans-telugu">{errors.content}</p>}
          </div>
        </div>

        {/* Side column */}
        <aside className="space-y-5 lg:sticky lg:top-[124px] lg:self-start">
          {/* Publish card (desktop) */}
          <div className="hidden lg:block rounded-2xl bg-white ring-1 ring-slate-200 p-4 space-y-3">
            <div className="flex gap-2">{primaryButton}</div>
            <div className="flex">{secondaryButton}</div>
            {publicUrl && published && (
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 text-sm font-semibold text-navy-light hover:underline font-sans-telugu"
              >
                <ExternalLink className="w-4 h-4" />
                {t('viewOnSite')}
              </a>
            )}
          </div>

          {/* Cover photo */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-4">
            <p className="text-sm font-bold text-slate-700 mb-3 font-sans-telugu">{t('coverPhoto')}</p>
            {draft.featured ? (
              <div className="space-y-2">
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={draft.featured.url} alt="" className="w-full h-full object-cover" />
                  {coverUploading && (
                    <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-navy" />
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => coverInput.current?.click()}
                    className="flex-1 h-9 rounded-lg ring-1 ring-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 font-sans-telugu"
                  >
                    {t('changePhoto')}
                  </button>
                  <button
                    onClick={() => update('featured', null)}
                    className="h-9 px-3 rounded-lg text-sm font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 font-sans-telugu"
                  >
                    <Trash2 className="w-4 h-4" />
                    {t('removePhoto')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => coverInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  onCoverChosen(e.dataTransfer.files?.[0]);
                }}
                disabled={coverUploading}
                className="w-full aspect-[16/10] rounded-xl border-2 border-dashed border-slate-300 hover:border-navy-light hover:bg-slate-50 flex flex-col items-center justify-center gap-2 text-slate-500 font-sans-telugu text-sm transition-colors"
              >
                {coverUploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ImagePlus className="w-7 h-7" />}
                {coverUploading ? t('uploadingPhoto') : t('addCoverPhoto')}
              </button>
            )}
            <input
              ref={coverInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              onChange={(e) => {
                onCoverChosen(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          {/* Categories */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-4">
            <p className="text-sm font-bold text-slate-700 mb-3 font-sans-telugu">{t('category')}</p>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const on = draft.categoryIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleCategory(c.id)}
                    aria-pressed={on}
                    className={`h-9 px-3 rounded-full text-sm font-semibold font-sans-telugu transition-colors ${
                      on ? 'bg-navy text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {on && <Check className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />}
                    {c.name}
                  </button>
                );
              })}
              {!showNewCat && (
                <button
                  onClick={() => setShowNewCat(true)}
                  className="h-9 px-3 rounded-full text-sm font-semibold text-navy-light ring-1 ring-dashed ring-slate-300 hover:bg-slate-50 inline-flex items-center gap-1 font-sans-telugu"
                >
                  <Plus className="w-4 h-4" />
                  {t('newCategory')}
                </button>
              )}
            </div>
            {showNewCat && (
              <div className="mt-3 flex gap-2">
                <input
                  autoFocus
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCategory();
                    } else if (e.key === 'Escape') setShowNewCat(false);
                  }}
                  placeholder={t('newCategoryPlaceholder')}
                  className="min-w-0 flex-1 h-10 px-3 rounded-lg ring-1 ring-slate-200 focus:ring-2 focus:ring-navy-light outline-none text-sm font-sans-telugu"
                />
                <button
                  onClick={addCategory}
                  disabled={addingCat || !newCat.trim()}
                  className="h-10 px-3 rounded-lg bg-navy text-white text-sm font-semibold disabled:opacity-50 font-sans-telugu"
                >
                  {addingCat ? <Loader2 className="w-4 h-4 animate-spin" /> : t('add')}
                </button>
                <button
                  onClick={() => setShowNewCat(false)}
                  aria-label={t('cancel')}
                  className="h-10 w-10 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile action bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2">
        {secondaryButton}
        {primaryButton}
      </div>
    </div>
  );
}
