'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, RefreshCw, ChevronDown, CalendarDays, Loader2, Newspaper, FileText, MonitorPlay, UserRound, Users } from 'lucide-react';
import { SyncStatus, UserSession } from '@/lib/types';
import { formatTeluguDate, formatEnglishDate } from '@/lib/dateUtils';
import { useLang } from '@/contexts/LanguageContext';
import { LanguageToggle } from './LanguageToggle';

interface HeaderProps {
  user: UserSession | null;
  syncStatus?: SyncStatus | null;
  /** Omit on pages that don't show the website status button. */
  onRefreshSync?: () => void;
  isSyncing?: boolean;
}

function StatusDot({ online, checking }: { online: boolean | undefined; checking: boolean }) {
  if (checking || online === undefined) {
    return <span className="inline-flex h-2.5 w-2.5 rounded-full bg-slate-300" />;
  }
  return (
    <span className="relative flex h-2.5 w-2.5">
      {online && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />}
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${online ? 'bg-emerald-500' : 'bg-rose-500'}`} />
    </span>
  );
}

export function Header({ user, syncStatus = null, onRefreshSync, isSyncing = false }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, lang } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const now = new Date().toISOString();
  const today = lang === 'te' ? formatTeluguDate(now) : formatEnglishDate(now);
  const username = user?.username || 'admin';
  const online = syncStatus?.online;

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-navy text-white shadow-[0_1px_0_rgba(255,255,255,0.06),0_8px_24px_-12px_rgba(10,31,68,0.6)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-[88px] sm:w-[104px] rounded-lg bg-white p-1 shrink-0 flex items-center justify-center shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo.jpg" alt="జనసైన్యం" className="max-h-full max-w-full object-contain" />
            </div>
            <div className="hidden min-[420px]:block min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold font-serif-telugu leading-none truncate">
                  {lang === 'te' ? 'జనసైన్యం' : 'Janasainyam'}
                </span>
                <span className="bg-brand text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-blue-200/90 mt-1 truncate">{t('epaper')}</p>
            </div>
          </div>

          {/* Right cluster */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-lg bg-white/7 text-xs text-blue-100">
              <CalendarDays className="w-4 h-4 text-blue-300" />
              <span className="font-medium">{today}</span>
            </div>

            {onRefreshSync && (
            <button
              onClick={onRefreshSync}
              title={t('checkAgain')}
              className="flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-lg bg-white/7 hover:bg-white/12 transition-colors text-xs"
            >
              <StatusDot online={online} checking={isSyncing && !syncStatus} />
              <span className="hidden md:inline font-semibold">
                {online ? t('websiteLive') : online === false ? t('websiteDown') : t('loading')}
              </span>
              <RefreshCw className={`w-3.5 h-3.5 text-blue-300 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>
            )}

            <LanguageToggle variant="header" compact />

            {/* Account menu */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-2 h-9 pl-1 pr-1.5 sm:pr-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                <span className="w-7 h-7 rounded-md bg-brand flex items-center justify-center text-xs font-bold uppercase">
                  {username.charAt(0)}
                </span>
                <span className="hidden xl:block text-left leading-tight">
                  <span className="block text-xs font-semibold">{username}</span>
                  <span className="block text-[10px] text-blue-200">{t('chiefEditor')}</span>
                </span>
                <ChevronDown className={`hidden sm:block w-4 h-4 text-blue-200 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-white text-slate-800 shadow-2xl ring-1 ring-slate-200 overflow-hidden animate-pop-in origin-top-right"
                >
                  <div className="px-4 py-3.5 border-b border-slate-100">
                    <p className="text-[11px] text-slate-500">{t('signedInAs')}</p>
                    <p className="text-sm font-bold text-slate-900">{username}</p>
                    <p className="text-xs text-slate-500">{t('chiefEditor')}</p>
                  </div>
                  <div className="px-4 py-3 border-b border-slate-100 lg:hidden flex items-center gap-2 text-xs text-slate-600">
                    <CalendarDays className="w-4 h-4 text-slate-400" />
                    {today}
                  </div>
                  <button
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-60"
                  >
                    {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                    {t('logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section tabs */}
        <nav className="flex gap-1 -mb-px overflow-x-auto no-scrollbar" aria-label="Sections">
          {[
            { href: '/', label: t('navEditions'), icon: Newspaper, active: pathname === '/' },
            { href: '/articles', label: t('navArticles'), icon: FileText, active: pathname.startsWith('/articles') },
            { href: '/videos', label: t('navVideos'), icon: MonitorPlay, active: pathname.startsWith('/videos') },
            { href: '/editor', label: t('navEditor'), icon: UserRound, active: pathname.startsWith('/editor') },
            { href: '/subscribers', label: t('navSubscribers'), icon: Users, active: pathname.startsWith('/subscribers') },
          ].map(({ href, label, icon: Icon, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center gap-2 h-11 px-4 border-b-[3px] text-sm font-semibold font-sans-telugu transition-colors ${
                active ? 'border-brand text-white' : 'border-transparent text-blue-200 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
