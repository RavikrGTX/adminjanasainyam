'use client';

import React, { useMemo } from 'react';
import { CalendarCheck2, CalendarX2, Newspaper } from 'lucide-react';
import { Edition } from '@/lib/types';
import { addDays, monthName, toLocalDateStr } from '@/lib/dateUtils';
import { useLang } from '@/contexts/LanguageContext';

interface StatsCardsProps {
  editions: Edition[];
}

export function StatsCards({ editions }: StatsCardsProps) {
  const { t, lang } = useLang();

  const stats = useMemo(() => {
    const now = new Date();
    const dates = new Set(editions.map((e) => e.date));
    const monthPrefix = toLocalDateStr(now).slice(0, 7);

    // Days elapsed this month (today counts only once it's published)
    const todayDone = dates.has(toLocalDateStr(now));
    const daysSoFar = now.getDate() - (todayDone ? 0 : 1);
    const monthDays = [...dates].filter((d) => d.startsWith(monthPrefix)).length;

    // Missed days in the 30 days before today
    let missed = 0;
    for (let i = 1; i <= 30; i++) {
      if (!dates.has(toLocalDateStr(addDays(now, -i)))) missed++;
    }

    return { monthDays, daysSoFar: Math.max(daysSoFar, monthDays, 1), missed, total: editions.length, month: now.getMonth() };
  }, [editions]);

  const pct = Math.min(100, Math.round((stats.monthDays / stats.daysSoFar) * 100));

  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-4 h-full">
      <Tile
        icon={<CalendarCheck2 className="w-4 h-4 sm:w-5 sm:h-5" />}
        iconClass="bg-sky-50 text-sky-700"
        label={`${t('thisMonth')} · ${monthName(stats.month, lang)}`}
        shortLabel={t('thisMonth')}
        value={
          <>
            {stats.monthDays}
            <span className="text-sm sm:text-base font-semibold text-slate-400">/{stats.daysSoFar}</span>
          </>
        }
        footer={
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        }
        showFooterOnMobile
      />
      <Tile
        icon={<CalendarX2 className="w-4 h-4 sm:w-5 sm:h-5" />}
        iconClass={stats.missed > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}
        label={t('last30Days')}
        shortLabel={stats.missed > 0 ? t('daysMissed') : t('allCaughtUp')}
        value={stats.missed > 0 ? stats.missed : '✓'}
        valueClass={stats.missed > 0 ? 'text-amber-700' : 'text-emerald-600'}
        footer={
          <p className={`text-xs font-medium ${stats.missed > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {stats.missed > 0 ? t('daysMissed') : t('allCaughtUp')}
          </p>
        }
      />
      <Tile
        icon={<Newspaper className="w-4 h-4 sm:w-5 sm:h-5" />}
        iconClass="bg-rose-50 text-brand"
        label={t('totalEditions')}
        shortLabel={t('totalEditions')}
        value={stats.total}
        footer={<p className="text-xs text-slate-500">{t('allTime')}</p>}
      />
    </div>
  );
}

function Tile({
  icon,
  iconClass,
  label,
  shortLabel,
  value,
  valueClass = 'text-slate-900',
  footer,
  showFooterOnMobile = false,
}: {
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  shortLabel: string;
  value: React.ReactNode;
  valueClass?: string;
  footer: React.ReactNode;
  showFooterOnMobile?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-sm p-3 sm:p-5 flex flex-col min-w-0">
      <div className="flex items-center gap-3 mb-2 sm:mb-3">
        <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}>{icon}</div>
        <p className="hidden sm:block text-xs font-semibold text-slate-500 leading-tight">{label}</p>
      </div>
      <p className={`text-2xl sm:text-3xl font-extrabold tabular-nums leading-none ${valueClass}`}>{value}</p>
      <p className="sm:hidden mt-1.5 text-[11px] font-medium text-slate-500 leading-snug line-clamp-2">{shortLabel}</p>
      <div className={`mt-auto pt-2 ${showFooterOnMobile ? '' : 'hidden sm:block'}`}>{footer}</div>
    </div>
  );
}
