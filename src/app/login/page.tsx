'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, AlertCircle, Loader2, ArrowRight, Eye, EyeOff, UploadCloud, Globe2, Share2 } from 'lucide-react';
import { useLang } from '@/contexts/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';

export default function LoginPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 401 ? t('invalidCredentials') : data.error || t('invalidCredentials'));
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : t('invalidCredentials'));
      setIsLoading(false);
    }
  };

  const features = [
    { icon: <UploadCloud className="w-5 h-5" />, text: t('loginFeature1') },
    { icon: <Globe2 className="w-5 h-5" />, text: t('loginFeature2') },
    { icon: <Share2 className="w-5 h-5" />, text: t('loginFeature3') },
  ];

  const inputCls =
    'w-full h-12 pl-11 pr-4 rounded-xl bg-white ring-1 ring-slate-300 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy transition';

  return (
    <div className="min-h-dvh grid lg:grid-cols-2 bg-white">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-navy text-white p-12">
        <div className="pointer-events-none absolute -left-24 -bottom-24 w-[28rem] h-[28rem] rounded-full bg-white/4" />
        <div className="pointer-events-none absolute right-0 top-1/3 w-80 h-80 rounded-full bg-brand/25 blur-3xl" />

        <div className="relative">
          <div className="inline-flex h-14 w-40 rounded-xl bg-white p-2 items-center justify-center shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.jpg" alt="Janasainyam" className="max-h-full max-w-full object-contain" />
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300 mb-4">{t('loginSubtitle')}</p>
          <h1 className="text-4xl xl:text-5xl font-bold font-serif-telugu leading-tight">{t('loginTagline')}</h1>
          <ul className="mt-10 space-y-4">
            {features.map((f, i) => (
              <li key={i} className="flex items-center gap-3.5 text-blue-100">
                <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">{f.icon}</span>
                <span className="text-[15px]">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-blue-200/70 font-sans-telugu">{t('footer')}</p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <div className="lg:hidden h-10 w-28 flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.jpg" alt="Janasainyam" className="max-h-full max-w-full object-contain" />
          </div>
          <LanguageToggle variant="light" className="ml-auto" />
        </div>

        <div className="flex-1 flex items-center justify-center px-5 sm:px-6 pb-12">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-brand text-xs font-bold px-2.5 py-1 mb-4">
                {lang === 'te' ? 'జనసైన్యం' : 'Janasainyam'} · {t('adminPortal')}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t('loginWelcome')}</h2>
              <p className="mt-1.5 text-slate-500">{t('loginWelcomeDesc')}</p>
            </div>

            <form className="space-y-4" onSubmit={handleLogin}>
              {errorMessage && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 ring-1 ring-rose-200 text-rose-700 text-sm flex items-start gap-2 animate-pop-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t('username')}
                </label>
                <div className="relative">
                  <User className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="username"
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t('password')}
                </label>
                <div className="relative">
                  <Lock className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputCls} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? t('hidePassword') : t('showPassword')}
                    title={showPw ? t('hidePassword') : t('showPassword')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  >
                    {showPw ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 mt-2 rounded-xl bg-navy hover:bg-navy-light text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-navy/20 active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('signingIn')}
                  </>
                ) : (
                  <>
                    {t('signIn')}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <p className="lg:hidden pb-6 text-center text-xs text-slate-400 font-sans-telugu">{t('footer')}</p>
      </main>
    </div>
  );
}
