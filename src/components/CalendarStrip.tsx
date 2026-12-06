'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Check, Plus } from 'lucide-react';
import { Edition } from '@/lib/types';
import { addDays, shortDayName, toLocalDateStr } from '@/lib/dateUtils';
import { useLang } from '@/contexts/LanguageContext';
import { EDITION_KEYS } from '@/lib/editionCatalog';

interface CalendarStripProps {
  editions: Edition[];
  onPreview: (edition: Edition) => void;
  onUpload: (date: string) => void;
}

const DAYS = 14;

export function CalendarStrip({ editions, onPreview, onUpload }: CalendarStripProps) {
  const { t, lang } = useLang();
  const scrollRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => {
    // Prefer the main edition as the day's preview; count distinct editions per day.
    const byDate = new Map<string, Edition>();
    const keysByDate = new Map<string, Set<string>>();
    for (const e of editions) {
      const key = e.edition ?? 'main';
      const current = byDate.get(e.date);
      if (!current || (key === 'main' && (current.edition ?? 'main') !== 'main')) byDate.set(e.date, e);
      keysByDate.set(e.date, (keysByDate.get(e.date) ?? new Set()).add(key));
    }
    const now = new Date();
    return Array.from({ length: DAYS }, (_, i) => {
      const d = addDays(now, i - (DAYS - 1));
      const key = toLocalDateStr(d);
      return { date: d, key, edition: byDate.get(key), count: keysByDate.get(key)?.size ?? 0, isToday: i === DAYS - 1 };
    });
  }, [editions]);

  // On phones the strip scrolls; start at the most recent day.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <section className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-sm p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{t('last14Days')}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{t('calendarHint')}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> {t('legendPublished')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm border border-dashed border-slate-400" /> {t('legendMissing')}
          </span>
        </div>
      </div>

      <div className="relative -mx-4 sm:mx-0">
      <div aria-hidden className="sm:hidden pointer-events-none absolute left-0 inset-y-0 w-8 z-10 bg-gradient-to-r from-white to-transparent" />
      <div ref={scrollRef} className="no-scrollbar overflow-x-auto px-4 sm:px-0 snap-x snap-mandatory scroll-px-4">
        <div className="grid grid-flow-col auto-cols-[3.25rem] sm:auto-cols-fr gap-1.5 sm:gap-2 min-w-max sm:min-w-0">
          {days.map(({ date, key, edition, count, isToday }) => {
            const published = Boolean(edition);
            return (
              <button
                key={key}
                onClick={() => (edition ? onPreview(edition) : onUpload(key))}
                title={edition ? `${edition.title} · ${count}/${EDITION_KEYS.length}` : t('uploadEdition')}
                className={`group snap-end flex flex-col items-center gap-1 rounded-xl py-2.5 border transition-all ${
                  published
                    ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                    : isToday
                    ? 'bg-rose-50 border-brand ring-1 ring-brand hover:bg-rose-100'
                    : 'border-dashed border-slate-300 hover:border-navy hover:border-solid hover:bg-slate-50'
                }`}
              >
                <span className={`text-[10px] font-semibold uppercase ${isToday ? 'text-brand' : 'text-slate-500'}`}>
                  {isToday ? t('today') : shortDayName(date, lang)}
                </span>
                <span className={`text-base font-bold tabular-nums ${published ? 'text-emerald-800' : 'text-slate-700'}`}>
                  {date.getDate()}
                </span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center ${
                    published ? 'bg-emerald-500 text-white' : 'text-slate-400 group-hover:text-navy group-hover:bg-white'
                  }`}
                >
                  {published ? <Check className="w-3 h-3" strokeWidth={3} /> : <Plus className="w-3.5 h-3.5" />}
                </span>
                {published && (
                  <span
                    className={`text-[10px] font-bold tabular-nums leading-none ${
                      count === EDITION_KEYS.length ? 'text-emerald-700' : 'text-amber-600'
                    }`}
                  >
                    {count}/{EDITION_KEYS.length}
                  </span>
                )}
              </button>
            );
          })}
      </div>
        </div>
      </div>
    </section>
  );
}
