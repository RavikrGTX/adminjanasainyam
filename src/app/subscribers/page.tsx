'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, Mail, RefreshCw, Search, Trash2, Users } from 'lucide-react';
import { Header } from '@/components/Header';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useLang } from '@/contexts/LanguageContext';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { formatRelativeTime } from '@/lib/dateUtils';
import type { Subscriber } from '@/lib/subscribers';

const PAGE_SIZE = 50;

export default function SubscribersPage() {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const user = useCurrentUser();

  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'plugin' | 'load' | null>(null);
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [pendingDelete, setPendingDelete] = useState<Subscriber | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/subscribers', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.pluginMissing ? 'plugin' : 'load');
        return;
      }
      setSubscribers(data.subscribers || []);
      setError(null);
    } catch {
      setError('load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    let week = 0;
    let month = 0;
    for (const s of subscribers) {
      const age = now - new Date(s.createdAt).getTime();
      if (age < 7 * day) week++;
      if (age < 30 * day) month++;
    }
    return { total: subscribers.length, week, month };
  }, [subscribers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? subscribers.filter((s) => s.email.includes(q)) : subscribers;
  }, [subscribers, query]);

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString(lang === 'te' ? 'te-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  const exportCsv = () => {
    const rows = [['Email', 'Subscribed on', 'Source'], ...filtered.map((s) => [s.email, s.createdAt, s.source])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `janasainyam-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Comma-separated, ready to paste into Gmail's BCC field.
  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(filtered.map((s) => s.email).join(', '));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(t('copyFailed'), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/subscribers/${pendingDelete.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setSubscribers((list) => list.filter((s) => s.id !== pendingDelete.id));
      toast(t('subscriberRemoved'));
      setPendingDelete(null);
    } catch {
      toast(t('deleteFailed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t('subscribersTitle')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t('subscribersDesc')}</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {t('refresh')}
          </button>
        </div>

        {error === 'plugin' && (
          <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-200 p-4 text-sm text-amber-900 flex gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
            <p>{t('pluginMissing')}</p>
          </div>
        )}
        {error === 'load' && (
          <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-4 text-sm text-rose-800">{t('subscribersLoadFailed')}</div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {[
            { label: t('totalSubscribers'), value: stats.total, cls: 'bg-rose-50 text-brand' },
            { label: t('last7Days'), value: stats.week, cls: 'bg-sky-50 text-sky-700' },
            { label: t('last30DaysShort'), value: stats.month, cls: 'bg-emerald-50 text-emerald-700' },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-sm p-3 sm:p-5">
              <span className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center ${s.cls}`}>
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900">{loading ? '—' : s.value}</p>
              <p className="mt-1 text-[11px] sm:text-xs font-semibold text-slate-500 leading-snug">{s.label}</p>
            </div>
          ))}
        </div>

        {/* List */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-sm">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisible(PAGE_SIZE);
                }}
                placeholder={t('searchEmail')}
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 ring-1 ring-slate-200 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy focus:bg-white"
              />
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2">
              <button
                onClick={copyEmails}
                disabled={!filtered.length}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-40"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? t('copied') : t('copyEmails')}
              </button>
              <button
                onClick={exportCsv}
                disabled={!filtered.length}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light disabled:opacity-40"
              >
                <Download className="w-4 h-4" />
                {t('exportCsv')}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-5 space-y-3" aria-busy="true">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-14 px-6">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Mail className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-slate-800">{query ? t('noMatchingEmails') : t('noSubscribers')}</p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-slate-100">
                {filtered.slice(0, visible).map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-slate-50/80">
                    <span className="hidden sm:block w-8 text-xs text-slate-400 tabular-nums">{i + 1}</span>
                    <span className="w-9 h-9 rounded-full bg-navy/5 text-navy flex items-center justify-center text-sm font-bold uppercase shrink-0">
                      {s.email.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <a href={`mailto:${s.email}`} className="block text-sm font-semibold text-slate-900 truncate hover:text-navy">
                        {s.email}
                      </a>
                      <p className="text-xs text-slate-500" title={fmtDate(s.createdAt)}>
                        {formatRelativeTime(s.createdAt, lang)}
                        <span className="hidden sm:inline"> · {fmtDate(s.createdAt)}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => setPendingDelete(s)}
                      aria-label={t('removeSubscriber')}
                      title={t('removeSubscriber')}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-rose-600 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
              {visible < filtered.length && (
                <div className="p-4 border-t border-slate-100 text-center">
                  <button
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                    className="h-10 px-5 rounded-xl text-sm font-semibold text-navy bg-slate-100 hover:bg-slate-200"
                  >
                    {t('showMore')} ({filtered.length - visible})
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('removeSubscriber')}
        description={<span className="block font-semibold text-slate-800">{pendingDelete?.email}</span>}
        confirmLabel={t('deleteAction')}
        cancelLabel={t('cancel')}
        busyLabel={t('deleting')}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
