'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera, Loader2, Quote, Save, Trash2, UserRound } from 'lucide-react';
import { Header } from '@/components/Header';
import { useToast } from '@/components/ui/Toast';
import { useLang } from '@/contexts/LanguageContext';
import { useCurrentUser } from '@/lib/useCurrentUser';
import type { EditorSettings } from '@/lib/editorSettings';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const EMPTY_EDITOR: EditorSettings = { editor_name: '', editor_title: '', editor_photo: '', editor_message: '' };

export default function EditorPage() {
  const { t } = useLang();
  const { toast } = useToast();
  const user = useCurrentUser();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<EditorSettings>(EMPTY_EDITOR);
  const [loading, setLoading] = useState(true);
  const [pluginMissing, setPluginMissing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/settings', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok) setForm({ ...EMPTY_EDITOR, ...data.settings });
        else if (data.pluginMissing) setPluginMissing(true);
        else setLoadError(true);
      })
      .catch(() => !cancelled && setLoadError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (key: keyof EditorSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const uploadPhoto = async (file: File) => {
    if (!file.type.startsWith('image/')) return toast(t('onlyImages'), 'error');
    if (file.size > MAX_PHOTO_BYTES) return toast(t('photoTooLarge'), 'error');
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/media', { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.media?.url) throw new Error(data.error || t('uploadFailed'));
      setForm((f) => ({ ...f, editor_photo: data.media.url }));
    } catch (err) {
      toast(err instanceof Error ? err.message : t('uploadFailed'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.editor_name.trim()) return toast(t('editorNameRequired'), 'error');
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (data.pluginMissing) setPluginMissing(true);
      if (!res.ok) throw new Error(data.error || t('saveFailed'));
      setForm({ ...EMPTY_EDITOR, ...data.settings });
      toast(t('editorSaved'), 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : t('saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full h-11 px-3.5 rounded-xl bg-white ring-1 ring-slate-300 text-sm text-slate-900 font-sans-telugu focus:outline-none focus:ring-2 focus:ring-navy transition disabled:bg-slate-50';

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t('editorPageTitle')}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t('editorPageDesc')}</p>
        </div>

        {pluginMissing && (
          <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-200 p-4 text-sm text-amber-900 flex gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
            <p>{t('pluginMissing')}</p>
          </div>
        )}
        {loadError && (
          <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-4 text-sm text-rose-800">{t('saveFailed')}</div>
        )}

        {loading ? (
          <div className="h-80 rounded-3xl bg-slate-200/60 animate-pulse" aria-busy="true" />
        ) : (
          <div className="grid gap-5 lg:grid-cols-5">
            {/* Form */}
            <form onSubmit={save} className="lg:col-span-3 rounded-3xl bg-white ring-1 ring-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 rounded-full overflow-hidden bg-slate-100 ring-4 ring-slate-50 shrink-0 flex items-center justify-center">
                  {form.editor_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.editor_photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <UserRound className="w-10 h-10 text-slate-300" />
                  )}
                  {uploading && (
                    <span className="absolute inset-0 bg-white/70 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-navy" />
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPhoto(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading || saving}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4" />
                    {form.editor_photo ? t('changePhoto') : t('uploadPhoto')}
                  </button>
                  {form.editor_photo && (
                    <button
                      type="button"
                      disabled={uploading || saving}
                      onClick={() => setForm((f) => ({ ...f, editor_photo: '' }))}
                      className="inline-flex items-center gap-2 h-10 px-3 rounded-xl text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      {t('removePhoto')}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('editorName')} *</label>
                <input value={form.editor_name} onChange={set('editor_name')} required maxLength={120} disabled={saving} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('editorDesignation')}</label>
                <input
                  value={form.editor_title}
                  onChange={set('editor_title')}
                  maxLength={160}
                  disabled={saving}
                  placeholder={t('editorDesignationHint')}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('editorMessage')}</label>
                <textarea
                  value={form.editor_message}
                  onChange={set('editor_message')}
                  maxLength={600}
                  rows={4}
                  disabled={saving}
                  placeholder={t('editorMessageHint')}
                  className={`${inputCls} h-auto py-3 resize-y`}
                />
                <p className="mt-1 text-right text-xs text-slate-400 tabular-nums">{form.editor_message.length}/600</p>
              </div>

              <button
                type="submit"
                disabled={saving || uploading || pluginMissing}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-sm disabled:opacity-40"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {t('saveAndPublish')}
              </button>
            </form>

            {/* Live preview, as on the website */}
            <div className="lg:col-span-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t('websitePreview')}</p>
              <div className="rounded-3xl bg-white ring-1 ring-slate-200/80 shadow-sm p-6 text-center">
                <div className="mx-auto w-28 h-28 rounded-full overflow-hidden bg-slate-100 ring-4 ring-slate-50 flex items-center justify-center shadow-md">
                  {form.editor_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.editor_photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <UserRound className="w-12 h-12 text-slate-300" />
                  )}
                </div>
                <p className="mt-4 text-xs font-bold uppercase tracking-wide text-brand">{t('editorLabel')}</p>
                <p className="mt-1 text-2xl font-bold font-serif-telugu text-navy break-words">{form.editor_name || '—'}</p>
                {form.editor_title && <p className="text-sm text-slate-600 font-sans-telugu">{form.editor_title}</p>}
                {form.editor_message && (
                  <p className="mt-3 flex gap-2 text-left text-sm text-slate-700 font-sans-telugu leading-relaxed">
                    <Quote className="w-4 h-4 shrink-0 mt-0.5 text-brand/70" />
                    <span className="break-words">{form.editor_message}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
