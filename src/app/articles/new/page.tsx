'use client';

import { Header } from '@/components/Header';
import { ArticleEditor } from '@/components/articles/ArticleEditor';
import { useCurrentUser } from '@/lib/useCurrentUser';

export default function NewArticlePage() {
  const user = useCurrentUser();
  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />
      <ArticleEditor article={null} />
    </div>
  );
}
