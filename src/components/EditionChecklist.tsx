'use client';

import React, { useMemo } from 'react';
import { Check, Plus } from 'lucide-react';
import { Edition } from '@/lib/types';
import { toLocalDateStr } from '@/lib/dateUtils';
import { EDITION_KEYS, EDITION_NAMES, type EditionKey } from '@/lib/editionCatalog';
import { useLang } from '@/contexts/LanguageContext';

interface EditionChecklistProps {
  editions: Edition[];
  onPreview: (edition: Edition) => void;
  onUpload: (date: string, edition: EditionKey) => void;
}

/** Today's main + district editions: which are uploaded, one tap to add the rest. */
export function EditionChecklist({ editions, onPreview, onUpload }: EditionChecklistProps) {
  const { t, lang } = useLang();
  const today = toLocalDateStr();

  const byEdition = useMemo(() => {
    const map = new Map<EditionKey, Edition>();
    for (const e of editions) {
      if (e.date === today && !map.has(e.edition ?? 'main')) map.set(e.edition ?? 'main', e);
    }
    return map;
  }, [editions, today]);

  const done = byEdition.size;
  const total = EDITION_KEYS.length;

  return (
    <section className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-sm p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{t('todaysEditions')}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{t('checklistHint')}</p>
        </div>
        <span
          className={`text-xs font-bold px-2.5 py-1 rounded-full tabular-nums ${
            done === total ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
          }`}
        >
          {done}/{total} {t('uploadedShort')}
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(done / total) * 100}%` }} />
      </div>

      <div className="grid grid-cols-2 min-[480px]:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
        {EDITION_KEYS.map((key) => {
          const edition = byEdition.get(key);
          return (
            <button
              key={key}
              onClick={() => (edition ? onPreview(edition) : onUpload(today, key))}
              className={`flex items-center gap-2 h-11 px-3 rounded-xl text-left text-sm font-semibold font-sans-telugu transition-colors ${
                edition
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100'
                  : 'border border-dashed border-slate-300 text-slate-600 hover:border-navy hover:text-navy hover:bg-slate-50'
              } ${key === 'main' ? 'col-span-2 min-[480px]:col-span-1' : ''}`}
              title={edition ? t('preview') : t('uploadEdition')}
            >
              <span
                className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ${
                  edition ? 'bg-emerald-500 text-white' : 'bg-slate-100'
                }`}
              >
                {edition ? <Check className="w-3 h-3" strokeWidth={3} /> : <Plus className="w-3.5 h-3.5" />}
              </span>
              <span className="truncate">{EDITION_NAMES[key][lang]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
