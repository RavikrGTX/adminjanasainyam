'use client';

import React from 'react';
import { CheckCircle2, Eye, Link2, Plus, UploadCloud, Clock, FileText } from 'lucide-react';
import { Edition } from '@/lib/types';
import {
  formatTeluguDate,
  formatEnglishDate,
  formatBytes,
  formatRelativeTime,
  toLocalDateStr,
} from '@/lib/dateUtils';
import { useLang } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { copyEditionLink, whatsappShareUrl } from '@/lib/share';
import { EditionCover } from './EditionCover';
import { WhatsAppIcon } from './icons/WhatsAppIcon';
import { EDITION_NAMES } from '@/lib/editionCatalog';

interface TodayCardProps {
  editions: Edition[];
  username?: string;
  onUpload: (date?: string) => void;
  onPreview: (edition: Edition) => void;
}

export function TodayCard({ editions, username, onUpload, onPreview }: TodayCardProps) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const todayStr = toLocalDateStr();
  const todays = editions.filter((e) => e.date === todayStr);
  // The main edition leads; the district checklist below covers the rest.
  const edition = todays.find((e) => (e.edition ?? 'main') === 'main') ?? todays[0];
  const fmtDate = (d: string) => (lang === 'te' ? formatTeluguDate(d) : formatEnglishDate(d));
  const latest = editions[0];

  const greeting = (
    <p className="text-sm text-slate-500">
      {t('greeting')}, <span className="font-semibold text-slate-700">{username || t('bannerEditorialTeam')}</span> 👋
    </p>
  );

  /* ─────────── Not uploaded yet ─────────── */
  if (!edition) {
    return (
      <section className="space-y-3">
        {greeting}
        <div className="relative overflow-hidden rounded-3xl bg-navy text-white p-6 sm:p-8 shadow-xl shadow-navy/20">
          <div className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/4" />
          <div className="pointer-events-none absolute right-24 -bottom-24 w-64 h-64 rounded-full bg-brand/20 blur-2xl" />

          <div className="relative flex flex-col md:flex-row md:items-center gap-6">
            <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-white/10 items-center justify-center shrink-0">
              <UploadCloud className="w-8 h-8 text-blue-100" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Clock className="w-3.5 h-3.5" />
                {t('todaysEdition')} · {fmtDate(todayStr)}
              </span>
              <h2 className="mt-2 text-xl sm:text-2xl font-bold leading-snug">{t('todayMissing')}</h2>
              <p className="mt-1.5 text-sm text-blue-100/80 max-w-xl">{t('todayMissingDesc')}</p>
              {latest && (
                <button
                  onClick={() => onPreview(latest)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs text-blue-200 hover:text-white underline-offset-4 hover:underline"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t('latestEdition')}: {fmtDate(latest.date)}
                </button>
              )}
            </div>
            <button
              onClick={() => onUpload(todayStr)}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 h-14 px-7 rounded-2xl bg-brand hover:bg-brand-dark text-white text-base font-bold shadow-lg shadow-black/20 active:scale-[0.98] transition-all shrink-0"
            >
              <UploadCloud className="w-5 h-5" />
              {t('uploadTodayEdition')}
            </button>
          </div>
        </div>
      </section>
    );
  }

  /* ─────────── Published ─────────── */
  const onCopy = async () => {
    const ok = await copyEditionLink(edition);
    toast(ok ? t('linkCopied') : t('uploadFailed'), ok ? 'success' : 'error');
  };

  return (
    <section className="space-y-3">
      {greeting}
      <div className="rounded-3xl bg-white ring-1 ring-slate-200/80 shadow-sm p-4 sm:p-6">
        <div className="flex gap-4 sm:gap-6">
          <button
            onClick={() => onPreview(edition)}
            className="group relative w-24 sm:w-32 aspect-[3/4] rounded-xl overflow-hidden ring-1 ring-slate-200 shadow-md shrink-0"
            aria-label={t('preview')}
          >
            <EditionCover edition={edition} size="lg" />
            <span className="absolute inset-0 bg-navy/0 group-hover:bg-navy/50 transition-colors flex items-center justify-center">
              <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </span>
          </button>

          <div className="flex-1 min-w-0 flex flex-col">
            <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 px-2.5 py-1 text-[11px] font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('todayPublished')}
            </span>
            <h2 className="mt-2.5 text-lg sm:text-xl font-bold text-slate-900 leading-snug line-clamp-2">{edition.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {fmtDate(edition.date)}
              {` · ${EDITION_NAMES[edition.edition ?? 'main'][lang]}`}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {[
                typeof edition.views === 'number' ? `👁 ${edition.views.toLocaleString('en-IN')} ${t('readers')}` : null,
                edition.pageCount ? `${edition.pageCount} ${t('pages')}` : null,
                edition.fileSize ? formatBytes(edition.fileSize) : null,
                `${t('uploadedAgo')} ${formatRelativeTime(edition.uploadedAt, lang)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="hidden sm:block mt-2 text-sm text-slate-600">{t('todayPublishedDesc')}</p>

            {/* Desktop actions */}
            <div className="hidden sm:flex flex-wrap items-center gap-2 mt-auto pt-4">
              <ActionButtons
                edition={edition}
                dateLabel={fmtDate(edition.date)}
                onPreview={onPreview}
                onCopy={onCopy}
                onUpload={() => onUpload(todayStr)}
              />
            </div>
          </div>
        </div>

        {/* Mobile actions — full width, thumb-friendly */}
        <div className="sm:hidden grid grid-cols-2 gap-2 mt-4">
          <ActionButtons
            edition={edition}
            dateLabel={fmtDate(edition.date)}
            onPreview={onPreview}
            onCopy={onCopy}
            onUpload={() => onUpload(todayStr)}
          />
        </div>

      </div>
    </section>
  );
}

function ActionButtons({
  edition,
  dateLabel,
  onPreview,
  onCopy,
  onUpload,
}: {
  edition: Edition;
  dateLabel: string;
  onPreview: (e: Edition) => void;
  onCopy: () => void;
  onUpload: () => void;
}) {
  const { t } = useLang();
  const base = 'inline-flex items-center justify-center gap-2 h-11 px-3 sm:px-4 rounded-xl text-sm font-semibold whitespace-nowrap min-w-0 transition-colors';
  return (
    <>
      <button onClick={() => onPreview(edition)} className={`${base} bg-navy text-white hover:bg-navy-light`}>
        <Eye className="w-4 h-4" />
        {t('view')}
      </button>
      <a
        href={whatsappShareUrl(edition, dateLabel)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} bg-[#25D366] text-white hover:bg-[#1ebe5b]`}
      >
        <WhatsAppIcon className="w-4 h-4" />
        {t('shareWhatsApp')}
      </a>
      <button onClick={onCopy} className={`${base} bg-slate-100 text-slate-700 hover:bg-slate-200`}>
        <Link2 className="w-4 h-4" />
        {t('copyLink')}
      </button>
      <button onClick={onUpload} className={`${base} text-slate-600 hover:bg-slate-100 ring-1 ring-slate-200`}>
        <Plus className="w-4 h-4" />
        <span className="sm:hidden">{t('addShort')}</span>
        <span className="hidden sm:inline">{t('addAnother')}</span>
      </button>
    </>
  );
}
