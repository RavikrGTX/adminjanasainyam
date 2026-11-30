'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ClipboardPaste, Link2, Loader2, Play, Send, X } from 'lucide-react';
import { useLang } from '@/contexts/LanguageContext';
import { parseYouTubeId, youTubeThumb } from '@/lib/youtube';
import type { Video, VideoStatus } from '@/lib/videos';

export interface VideoFormValues {
  url: string;
  title: string;
  description: string;
}

// To clear the form after saving, the parent remounts it with a new `key`.
interface VideoFormProps {
  /** Existing video when editing; omit to add a new one. */
  initial?: Video;
  /** Videos already added, to warn about duplicates. */
  existing: Video[];
  saving: boolean;
  onSubmit: (values: VideoFormValues, status: VideoStatus) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}

type Lookup = { state: 'idle' } | { state: 'loading' } | { state: 'ok'; channel: string } | { state: 'error'; message: string };

export function VideoForm({ initial, existing, saving, onSubmit, onCancel, autoFocus }: VideoFormProps) {
  const { t } = useLang();
  const [url, setUrl] = useState(initial?.url ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' });
  const [playing, setPlaying] = useState(false);
  // Once the author edits the title we stop replacing it with YouTube's.
  const titleTouched = useRef(Boolean(initial));
  const lastLooked = useRef(initial?.youtubeId ?? '');

  const youtubeId = parseYouTubeId(url);
  const invalid = url.trim().length > 0 && !youtubeId;
  const duplicate = youtubeId ? existing.find((v) => v.youtubeId === youtubeId && v.id !== initial?.id) : undefined;

  useEffect(() => {
    setPlaying(false);
    if (!youtubeId || youtubeId === lastLooked.current) return;
    const ctrl = new AbortController();
    setLookup({ state: 'loading' });
    fetch(`/api/videos/lookup?url=${encodeURIComponent(youtubeId)}`, { signal: ctrl.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t('invalidYoutube'));
        lastLooked.current = youtubeId;
        setLookup({ state: 'ok', channel: data.info.channel });
        if (!titleTouched.current && data.info.title) setTitle(data.info.title);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setLookup({ state: 'error', message: err instanceof Error ? err.message : t('invalidYoutube') });
      });
    return () => ctrl.abort();
  }, [youtubeId, t]);

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text.trim());
    } catch {
      /* clipboard blocked – the author can paste manually */
    }
  };

  const reset = () => {
    setUrl('');
    setTitle('');
    setDescription('');
    setLookup({ state: 'idle' });
    titleTouched.current = false;
    lastLooked.current = '';
  };

  const canSave = Boolean(youtubeId) && title.trim().length > 0 && lookup.state !== 'error' && !saving;
  const submit = (status: VideoStatus) => {
    if (!canSave) return;
    onSubmit({ url: url.trim(), title: title.trim(), description: description.trim() }, status);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit('publish');
      }}
      className="space-y-4"
    >
      {/* Link */}
      <div>
        <label htmlFor="video-url" className="block text-xs font-semibold text-slate-500 mb-1.5 font-sans-telugu">
          {t('youtubeLink')}
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="video-url"
              type="url"
              inputMode="url"
              autoComplete="off"
              autoFocus={autoFocus}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t('pasteYoutubeLink')}
              aria-invalid={invalid}
              className={`w-full h-12 pl-10 pr-10 rounded-xl bg-slate-50 ring-1 outline-none text-sm focus:bg-white focus:ring-2 ${
                invalid ? 'ring-rose-300 focus:ring-rose-400' : 'ring-slate-200 focus:ring-navy-light'
              }`}
            />
            {url && (
              <button
                type="button"
                onClick={reset}
                aria-label={t('clearFilters')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={pasteFromClipboard}
            className="shrink-0 inline-flex items-center gap-2 h-12 px-4 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light transition-colors font-sans-telugu"
          >
            <ClipboardPaste className="w-4 h-4" />
            <span className="hidden min-[400px]:inline">{t('paste')}</span>
          </button>
        </div>
        {invalid && <p className="mt-1.5 text-xs font-medium text-rose-600 font-sans-telugu">{t('invalidYoutube')}</p>}
        {lookup.state === 'error' && !invalid && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{lookup.message}</p>
        )}
        {duplicate && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 font-sans-telugu">
            <AlertTriangle className="w-3.5 h-3.5" />
            {t('alreadyAdded')}
          </p>
        )}
      </div>

      {/* Preview + details, once the link is valid */}
      {youtubeId && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr] animate-fade-in">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 ring-1 ring-slate-200">
            {playing ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
                title={title || 'YouTube'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 w-full h-full"
              />
            ) : (
              <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0" aria-label={t('play')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={youTubeThumb(youtubeId)} alt="" className="w-full h-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/25 transition-colors">
                  <span className="w-14 h-10 rounded-xl bg-[#ff0000] flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 text-white fill-white" />
                  </span>
                </span>
              </button>
            )}
            {lookup.state === 'loading' && (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/60 text-white text-xs font-sans-telugu">
                <Loader2 className="w-3 h-3 animate-spin" />
                {t('checkingVideo')}
              </span>
            )}
          </div>

          <div className="space-y-3 min-w-0">
            <div>
              <label htmlFor="video-title" className="block text-xs font-semibold text-slate-500 mb-1.5 font-sans-telugu">
                {t('videoTitle')}
              </label>
              <textarea
                id="video-title"
                rows={2}
                value={title}
                onChange={(e) => {
                  titleTouched.current = true;
                  setTitle(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-navy-light outline-none text-sm font-semibold font-sans-telugu resize-none"
              />
              <p className="mt-1 text-[11px] text-slate-400 font-sans-telugu">
                {lookup.state === 'ok' && lookup.channel ? `${lookup.channel} · ` : ''}
                {t('videoTitleHint')}
              </p>
            </div>
            <div>
              <label htmlFor="video-desc" className="block text-xs font-semibold text-slate-500 mb-1.5 font-sans-telugu">
                {t('videoDescription')}
              </label>
              <textarea
                id="video-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('videoDescriptionPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-navy-light outline-none text-sm font-sans-telugu resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {(youtubeId || initial) && (
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="h-11 px-5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 font-sans-telugu"
            >
              {t('cancel')}
            </button>
          )}
          <button
            type="button"
            onClick={() => submit('draft')}
            disabled={!canSave}
            className="h-11 px-5 rounded-xl text-sm font-semibold text-navy ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50 font-sans-telugu"
          >
            {initial?.status === 'publish' ? t('unpublish') : t('saveDraft')}
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="h-11 px-5 rounded-xl bg-brand text-white text-sm font-bold shadow-lg shadow-brand/20 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none inline-flex items-center justify-center gap-2 font-sans-telugu"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {saving ? t('saving') : initial?.status === 'publish' ? t('update') : t('publishVideo')}
          </button>
        </div>
      )}
    </form>
  );
}
