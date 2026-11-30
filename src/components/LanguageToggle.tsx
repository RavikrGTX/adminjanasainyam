'use client';

import React from 'react';
import { useLang } from '@/contexts/LanguageContext';

interface LanguageToggleProps {
  className?: string;
  variant?: 'header' | 'light';
  /** Show "తె / EN" instead of full names — for tight mobile headers. */
  compact?: boolean;
}

export function LanguageToggle({ className = '', variant = 'header', compact = false }: LanguageToggleProps) {
  const { lang, setLang } = useLang();
  const dark = variant === 'header';

  const options: { value: 'te' | 'en'; full: string; short: string }[] = [
    { value: 'te', full: 'తెలుగు', short: 'తె' },
    { value: 'en', full: 'English', short: 'EN' },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={`inline-flex items-center p-0.5 rounded-lg select-none ${
        dark ? 'bg-white/8' : 'bg-slate-100 ring-1 ring-slate-200'
      } ${className}`}
    >
      {options.map((opt) => {
        const active = lang === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLang(opt.value)}
            className={`h-8 px-2.5 rounded-md text-xs font-bold transition-all ${
              opt.value === 'te' ? 'font-sans-telugu' : ''
            } ${
              active
                ? 'bg-white text-navy shadow-sm'
                : dark
                ? 'text-blue-100 hover:text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {compact ? (
              <>
                <span className="sm:hidden">{opt.short}</span>
                <span className="hidden sm:inline">{opt.full}</span>
              </>
            ) : (
              opt.full
            )}
          </button>
        );
      })}
    </div>
  );
}
