'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, FileX } from 'lucide-react';
import { Header } from '@/components/Header';
import { ArticleEditor } from '@/components/articles/ArticleEditor';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { useLang } from '@/contexts/LanguageContext';
import type { Article } from '@/lib/articles';

export default function EditArticlePage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLang();
  const user = useCurrentUser();
  const [article, setArticle] = useState<Article | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/articles/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) return setState('missing');
        setArticle((await res.json()).article);
        setState('ready');
      })
      .catch(() => !cancelled && setState('missing'));
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />
      {state === 'loading' && (
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4" aria-busy="true">
          <div className="h-10 w-3/4 rounded-xl bg-slate-200/60 animate-pulse" />
          <div className="h-20 rounded-2xl bg-slate-200/60 animate-pulse" />
          <div className="h-96 rounded-2xl bg-slate-200/60 animate-pulse" />
        </div>
      )}
      {state === 'missing' && (
        <div className="max-w-md mx-auto mt-16 rounded-3xl bg-white ring-1 ring-slate-200 p-10 text-center">
          <FileX className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="font-bold text-slate-900 font-sans-telugu">{t('articleNotFound')}</p>
          <Link
            href="/articles"
            className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-navy text-white text-sm font-semibold font-sans-telugu"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('backToArticles')}
          </Link>
        </div>
      )}
      {state === 'ready' && article && <ArticleEditor key={article.id} article={article} />}
    </div>
  );
}
