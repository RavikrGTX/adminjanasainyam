'use client';

import React, { useMemo, useState } from 'react';
import { Eye, Download, Link2, Trash2, Search, LayoutGrid, List, X, FileSearch, ChevronDown } from 'lucide-react';
import { Edition } from '@/lib/types';
import { formatTeluguDate, formatEnglishDate, formatBytes, monthName, toLocalDateStr } from '@/lib/dateUtils';
import { useLang } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { copyEditionLink, whatsappShareUrl } from '@/lib/share';
import { EditionCover } from './EditionCover';
import { WhatsAppIcon } from './icons/WhatsAppIcon';
import { EDITION_KEYS, EDITION_NAMES, type EditionKey } from '@/lib/editionCatalog';

interface EditionsTableProps {
  editions: Edition[];
  onPreview: (edition: Edition) => void;
  onRefresh: () => Promise<void> | void;
}

const PAGE_SIZE = 20;

export function EditionsTable({ editions, onPreview, onRefresh }: EditionsTableProps) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState('');
  const [district, setDistrict] = useState<EditionKey | ''>('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [pendingDelete, setPendingDelete] = useState<Edition | null>(null);
  const [deleting, setDeleting] = useState(false);

  const todayStr = toLocalDateStr();
  const fmtDate = (d: string) => (lang === 'te' ? formatTeluguDate(d) : formatEnglishDate(d));

  const months = useMemo(() => {
    const set = new Set(editions.map((e) => e.date.slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)));
    return [...set].sort().reverse();
  }, [editions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return editions.filter((e) => {
      if (month && !e.date.startsWith(month)) return false;
      if (district && (e.edition ?? 'main') !== district) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.date.includes(q) ||
        fmtDate(e.date).toLowerCase().includes(q) ||
        (e.region?.toLowerCase().includes(q) ?? false) ||
        e.fileName.toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editions, query, month, district, lang]);

  const shown = filtered.slice(0, visible);
  const hasFilters = Boolean(query || month || district);
  const editionName = (e: Edition) => EDITION_NAMES[e.edition ?? 'main'][lang];

  const handleCopy = async (edition: Edition) => {
    const ok = await copyEditionLink(edition);
    toast(ok ? t('linkCopied') : t('uploadFailed'), ok ? 'success' : 'error');
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/editions/${encodeURIComponent(String(pendingDelete.id))}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('deleteFailed'));
      toast(t('editionDeleted'));
      setPendingDelete(null);
      await onRefresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : t('deleteFailed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const actions = { onPreview, onCopy: handleCopy, onDelete: setPendingDelete, fmtDate };

  return (
    <section className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-sm">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          {t('allEditions')}
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">
            {filtered.length}
          </span>
        </h2>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder={t('searchPlaceholder')}
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 ring-1 ring-slate-200 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy focus:bg-white transition"
            />
          </div>

          <div className="relative">
            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value as EditionKey | '');
                setVisible(PAGE_SIZE);
              }}
              aria-label={t('allDistricts')}
              className="appearance-none h-10 pl-3 pr-8 rounded-xl bg-slate-50 ring-1 ring-slate-200 text-sm font-medium font-sans-telugu text-slate-700 focus:outline-none focus:ring-2 focus:ring-navy max-w-[8.5rem] sm:max-w-none"
            >
              <option value="">{t('allDistricts')}</option>
              {EDITION_KEYS.map((k) => (
                <option key={k} value={k}>
                  {EDITION_NAMES[k][lang]}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              aria-label={t('allMonths')}
              className="appearance-none h-10 pl-3 pr-8 rounded-xl bg-slate-50 ring-1 ring-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-navy max-w-[9.5rem] sm:max-w-none"
            >
              <option value="">{t('allMonths')}</option>
              {months.map((m) => {
                const [y, mm] = m.split('-').map(Number);
                return (
                  <option key={m} value={m}>
                    {monthName(mm - 1, lang)} {y}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="hidden lg:flex items-center bg-slate-100 p-1 rounded-xl">
            {(['table', 'grid'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                aria-label={mode}
                aria-pressed={viewMode === mode}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === mode ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {mode === 'table' ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="text-center py-16 px-6">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <FileSearch className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">{t('noResults')}</h3>
          <p className="text-sm text-slate-500 mt-1">{hasFilters ? t('noResultsDesc') : t('noEditionsDesc')}</p>
          {hasFilters && (
            <button
              onClick={() => {
                setQuery('');
                setMonth('');
                setDistrict('');
              }}
              className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-sm font-semibold text-navy bg-slate-100 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
              {t('clearFilters')}
            </button>
          )}
        </div>
      )}

      {filtered.length > 0 && (
        <>
          {/* Phone + tablet: card list */}
          <ul className="lg:hidden divide-y divide-slate-100 md:divide-y-0 md:grid md:grid-cols-2 md:gap-3 md:p-4">
            {shown.map((e) => (
              <li key={e.id} className="p-4 md:rounded-xl md:ring-1 md:ring-slate-200">
                <div className="flex gap-3">
                  <button
                    onClick={() => onPreview(e)}
                    className="w-14 aspect-[3/4] rounded-lg overflow-hidden ring-1 ring-slate-200 shrink-0 relative"
                    aria-label={t('preview')}
                  >
                    <EditionCover edition={e} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button onClick={() => onPreview(e)} className="text-left">
                      <p className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">{e.title}</p>
                    </button>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
                      {e.date === todayStr && <TodayBadge />}
                      <span>{fmtDate(e.date)}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      <span className="font-semibold text-navy">{editionName(e)}</span>
                      {` · ${formatBytes(e.fileSize)}`}
                      {e.pageCount ? ` · ${e.pageCount} ${t('pages')}` : ''}
                      {typeof e.views === 'number' ? ` · 👁 ${e.views.toLocaleString('en-IN')}` : ''}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5">
                  <button
                    onClick={() => onPreview(e)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-navy text-white text-sm font-semibold"
                  >
                    <Eye className="w-4 h-4" /> {t('open')}
                  </button>
                  <IconLink href={whatsappShareUrl(e, fmtDate(e.date))} label={t('shareWhatsApp')} className="text-[#1aa851] bg-emerald-50">
                    <WhatsAppIcon className="w-[18px] h-[18px]" />
                  </IconLink>
                  <IconBtn onClick={() => handleCopy(e)} label={t('copyLink')} className="bg-slate-100 text-slate-700">
                    <Link2 className="w-[18px] h-[18px]" />
                  </IconBtn>
                  <IconLink href={e.pdfUrl} download={e.fileName} label={t('download')} className="bg-slate-100 text-slate-700">
                    <Download className="w-[18px] h-[18px]" />
                  </IconLink>
                  <IconBtn onClick={() => setPendingDelete(e)} label={t('deleteEdition')} className="bg-rose-50 text-rose-600">
                    <Trash2 className="w-[18px] h-[18px]" />
                  </IconBtn>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          {viewMode === 'table' && (
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/70">
                    <th className="py-3 pl-5 pr-3 font-semibold">{t('title')}</th>
                    <th className="py-3 px-3 font-semibold">{t('pubDateCol')}</th>
                    <th className="py-3 px-3 font-semibold">{t('sizeCol')}</th>
                    <th className="py-3 px-3 font-semibold text-right">{t('readers')}</th>
                    <th className="py-3 pl-3 pr-5 font-semibold text-right">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shown.map((e) => (
                    <tr key={e.id} className="group hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-5 pr-3">
                        <button onClick={() => onPreview(e)} className="flex items-center gap-3.5 text-left min-w-0">
                          <span className="relative w-10 aspect-[3/4] rounded-md overflow-hidden ring-1 ring-slate-200 shrink-0 group-hover:ring-navy/40 transition">
                            <EditionCover edition={e} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-slate-900 group-hover:text-navy line-clamp-1">{e.title}</span>
                            <span className="block text-xs font-semibold text-navy/80 truncate max-w-xs font-sans-telugu">{editionName(e)}</span>
                          </span>
                        </button>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="flex items-center gap-2 text-sm text-slate-700">
                          {fmtDate(e.date)}
                          {e.date === todayStr && <TodayBadge />}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-sm text-slate-600 tabular-nums">
                        {formatBytes(e.fileSize)}
                        {e.pageCount ? <span className="block text-xs text-slate-400">{e.pageCount} {t('pages')}</span> : null}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-sm text-right font-semibold text-slate-700 tabular-nums">
                        {typeof e.views === 'number' ? e.views.toLocaleString('en-IN') : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-5">
                        <RowActions edition={e} {...actions} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Desktop: grid */}
          {viewMode === 'grid' && (
            <div className="hidden lg:grid grid-cols-4 xl:grid-cols-5 gap-4 p-5">
              {shown.map((e) => (
                <div key={e.id} className="group rounded-xl ring-1 ring-slate-200 overflow-hidden bg-white hover:shadow-lg hover:ring-navy/30 transition-all flex flex-col">
                  <button onClick={() => onPreview(e)} className="relative aspect-[3/4] bg-slate-100 overflow-hidden">
                    <EditionCover edition={e} size="lg" className="group-hover:scale-[1.03] transition-transform duration-300" />
                    {e.date === todayStr && (
                      <span className="absolute top-2 left-2">
                        <TodayBadge />
                      </span>
                    )}
                  </button>
                  <div className="p-3 flex-1 flex flex-col">
                    <p className="text-sm font-semibold text-slate-900 line-clamp-1">{e.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {fmtDate(e.date)} · <span className="font-semibold text-navy/80">{editionName(e)}</span>
                    </p>
                    <div className="mt-2 pt-2 border-t border-slate-100">
                      <RowActions edition={e} {...actions} compact />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {visible < filtered.length && (
            <div className="p-4 border-t border-slate-100 text-center">
              <button
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="h-10 px-5 rounded-xl text-sm font-semibold text-navy bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                {t('showMore')} ({filtered.length - visible})
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('deleteTitle')}
        description={
          <>
            <span className="block font-semibold text-slate-800 mb-1">{pendingDelete?.title}</span>
            {t('deleteBody')}
          </>
        }
        confirmLabel={t('deleteAction')}
        cancelLabel={t('cancel')}
        busyLabel={t('deleting')}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}

function TodayBadge() {
  const { t } = useLang();
  return (
    <span className="inline-flex items-center rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
      {t('today')}
    </span>
  );
}

function RowActions({
  edition,
  onPreview,
  onCopy,
  onDelete,
  fmtDate,
  compact = false,
}: {
  edition: Edition;
  onPreview: (e: Edition) => void;
  onCopy: (e: Edition) => void;
  onDelete: (e: Edition) => void;
  fmtDate: (d: string) => string;
  compact?: boolean;
}) {
  const { t } = useLang();
  const btn = 'p-2 rounded-lg transition-colors';
  return (
    <div className={`flex items-center gap-0.5 ${compact ? 'justify-between' : 'justify-end'}`}>
      <button onClick={() => onPreview(edition)} className={`${btn} text-slate-500 hover:text-navy hover:bg-sky-50`} title={t('preview')} aria-label={t('preview')}>
        <Eye className="w-4 h-4" />
      </button>
      <a
        href={whatsappShareUrl(edition, fmtDate(edition.date))}
        target="_blank"
        rel="noopener noreferrer"
        className={`${btn} text-slate-500 hover:text-[#1aa851] hover:bg-emerald-50`}
        title={t('shareWhatsApp')}
        aria-label={t('shareWhatsApp')}
      >
        <WhatsAppIcon className="w-4 h-4" />
      </a>
      <button onClick={() => onCopy(edition)} className={`${btn} text-slate-500 hover:text-violet-700 hover:bg-violet-50`} title={t('copyLink')} aria-label={t('copyLink')}>
        <Link2 className="w-4 h-4" />
      </button>
      <a
        href={edition.pdfUrl}
        target="_blank"
        rel="noopener noreferrer"
        download={edition.fileName}
        className={`${btn} text-slate-500 hover:text-emerald-700 hover:bg-emerald-50`}
        title={t('download')}
        aria-label={t('download')}
      >
        <Download className="w-4 h-4" />
      </a>
      <button onClick={() => onDelete(edition)} className={`${btn} text-slate-400 hover:text-rose-600 hover:bg-rose-50`} title={t('deleteEdition')} aria-label={t('deleteEdition')}>
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

function IconBtn({ onClick, label, className, children }: { onClick: () => void; label: string; className: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${className}`}>
      {children}
    </button>
  );
}

function IconLink({
  href,
  label,
  className,
  download,
  children,
}: {
  href: string;
  label: string;
  className: string;
  download?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      download={download}
      aria-label={label}
      title={label}
      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${className}`}
    >
      {children}
    </a>
  );
}
