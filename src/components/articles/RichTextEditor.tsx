'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bold, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Pilcrow, Quote } from 'lucide-react';
import { useLang } from '@/contexts/LanguageContext';

interface RichTextEditorProps {
  /** Initial HTML. The editor is uncontrolled after mount. */
  initialHtml: string;
  onChange: (html: string) => void;
  placeholder: string;
  /** Uploads an image and resolves to its URL (inline photos). */
  onUploadImage: (file: File) => Promise<string>;
}

const BLOCK_TAGS = new Set(['P', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL', 'FIGURE', 'DIV']);

/**
 * Tidies editor HTML before saving: wraps stray top-level text in <p>, turns
 * <div> lines into <p>, and drops empty paragraphs.
 */
export function normalizeBody(html: string): string {
  const root = document.createElement('div');
  root.innerHTML = html;
  const out = document.createElement('div');
  let loose: HTMLParagraphElement | null = null;
  for (const node of Array.from(root.childNodes)) {
    const isBlock = node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has((node as Element).tagName);
    if (isBlock) {
      loose = null;
      let el = node as Element;
      if (el.tagName === 'DIV') {
        const p = document.createElement('p');
        p.innerHTML = el.innerHTML;
        el = p;
      }
      out.appendChild(el);
    } else {
      if (node.nodeType === Node.TEXT_NODE && !node.textContent?.trim() && !loose) continue;
      if (!loose) {
        loose = document.createElement('p');
        out.appendChild(loose);
      }
      loose.appendChild(node);
    }
  }
  out.querySelectorAll('p').forEach((p) => {
    if (!p.textContent?.trim() && !p.querySelector('img')) p.remove();
  });
  return out.innerHTML;
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/**
 * A small formatting editor for news copy (contentEditable + the browser's
 * built-in editing commands). Pasted text is cleaned to plain paragraphs so
 * Word / WhatsApp formatting doesn't leak into the website.
 */
export function RichTextEditor({ initialHtml, onChange, placeholder, onUploadImage }: RichTextEditorProps) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [uploading, setUploading] = useState(false);
  const [active, setActive] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initialHtml || '';
    // Only on mount: afterwards the DOM is the source of truth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => onChange(ref.current?.innerHTML ?? '');

  const refreshActive = () => {
    const block = (document.queryCommandValue('formatBlock') || '').toLowerCase();
    setActive({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      ul: document.queryCommandState('insertUnorderedList'),
      ol: document.queryCommandState('insertOrderedList'),
      h2: block === 'h2',
      quote: block === 'blockquote',
    });
  };

  const run = (command: string, value?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, value);
    emit();
    refreshActive();
  };

  const toggleBlock = (tag: 'h2' | 'blockquote') => {
    const current = (document.queryCommandValue('formatBlock') || '').toLowerCase();
    run('formatBlock', current === tag ? '<p>' : `<${tag}>`);
  };

  const addLink = () => {
    const url = window.prompt(t('linkPrompt'), 'https://');
    if (url && /^https?:\/\/\S+$/i.test(url.trim())) run('createLink', url.trim());
  };

  const pickImage = () => {
    const sel = window.getSelection();
    savedRange.current = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    fileRef.current?.click();
  };

  const onImageChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      ref.current?.focus();
      const sel = window.getSelection();
      if (savedRange.current && sel) {
        sel.removeAllRanges();
        sel.addRange(savedRange.current);
      }
      document.execCommand('insertHTML', false, `<p><img src="${escapeHtml(url)}" alt=""></p><p><br></p>`);
      emit();
    } catch {
      // the parent shows a toast
    } finally {
      setUploading(false);
    }
  };

  // Paste as plain text, one paragraph per line. insertText (unlike
  // insertHTML) never carries fonts/colours over from the source.
  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    const paragraphs = text
      .replace(/\r\n?/g, '\n')
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    paragraphs.forEach((para, i) => {
      if (i > 0) document.execCommand('insertParagraph');
      document.execCommand('insertText', false, para);
    });
    emit();
  };

  // Start an empty editor inside a paragraph so the first line is a <p>.
  const onFocus = () => {
    document.execCommand('defaultParagraphSeparator', false, 'p');
    const el = ref.current;
    if (el && !el.innerHTML.trim()) {
      el.innerHTML = '<p><br></p>';
      const range = document.createRange();
      range.setStart(el.firstChild!, 0);
      range.collapse(true);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  };

  const tools: { key: string; label: string; icon: React.ElementType; onClick: () => void }[] = [
    { key: 'bold', label: t('tbBold'), icon: Bold, onClick: () => run('bold') },
    { key: 'italic', label: t('tbItalic'), icon: Italic, onClick: () => run('italic') },
    { key: 'h2', label: t('tbHeading'), icon: Heading2, onClick: () => toggleBlock('h2') },
    { key: 'quote', label: t('tbQuote'), icon: Quote, onClick: () => toggleBlock('blockquote') },
    { key: 'ul', label: t('tbBullets'), icon: List, onClick: () => run('insertUnorderedList') },
    { key: 'ol', label: t('tbNumbers'), icon: ListOrdered, onClick: () => run('insertOrderedList') },
    { key: 'link', label: t('tbLink'), icon: Link2, onClick: addLink },
    { key: 'p', label: t('tbPlain'), icon: Pilcrow, onClick: () => run('formatBlock', '<p>') },
  ];

  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-navy-light">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="sticky top-[108px] z-10 flex items-center gap-0.5 px-2 py-1.5 border-b border-slate-100 bg-white rounded-t-2xl overflow-x-auto no-scrollbar"
      >
        {tools.map(({ key, label, icon: Icon, onClick }) => (
          <button
            key={key}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active[key] || undefined}
            // keep the text selection while clicking the toolbar
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
            className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
              active[key] ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="w-4 h-4" />
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-slate-200 shrink-0" />
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={pickImage}
          disabled={uploading}
          className="shrink-0 inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-60 font-sans-telugu"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          {t('tbImage')}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={onImageChosen} />
      </div>

      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder}
        data-placeholder={placeholder}
        onInput={emit}
        onPaste={onPaste}
        onKeyUp={refreshActive}
        onMouseUp={refreshActive}
        onFocus={onFocus}
        className="rte min-h-[360px] px-5 sm:px-7 py-5 outline-none font-sans-telugu text-[17px] leading-[1.85] text-slate-800"
      />
    </div>
  );
}
