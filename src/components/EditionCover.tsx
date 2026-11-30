'use client';

import React, { useState } from 'react';
import { Edition } from '@/lib/types';
import { parseLocalDate } from '@/lib/dateUtils';

interface EditionCoverProps {
  edition: Edition;
  className?: string;
  /** Visual density: small = list thumbnails, large = hero/grid. */
  size?: 'sm' | 'lg';
}

/**
 * Real thumbnail when WordPress provides one; otherwise a stylised
 * front-page mock (masthead + date + column lines) so every edition
 * is recognisable at a glance instead of showing a generic file icon.
 */
export function EditionCover({ edition, className = '', size = 'sm' }: EditionCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (edition.thumbnailUrl && !imgFailed) {
    return (
      <div className={`absolute inset-0 overflow-hidden bg-white ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={edition.thumbnailUrl}
          alt={edition.title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  const d = parseLocalDate(edition.date);
  const dayNum = isNaN(d.getTime()) ? '' : d.getDate();
  const mon = isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();
  const lg = size === 'lg';

  return (
    <div className={`absolute inset-0 overflow-hidden bg-white flex flex-col ${lg ? 'p-3 gap-2' : 'p-1.5 gap-1'} ${className}`}>
      {/* Masthead */}
      <div className={`flex items-center justify-center ${lg ? 'h-7' : 'h-3.5'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.jpg" alt="" className="max-h-full max-w-full object-contain" />
      </div>
      <div className={`bg-brand ${lg ? 'h-[3px]' : 'h-[1.5px]'}`} />
      {/* Headline block + date stamp */}
      <div className={`flex ${lg ? 'gap-2' : 'gap-1'}`}>
        <div className="flex-1 flex flex-col gap-[3px]">
          <div className={`bg-slate-800/80 rounded-[1px] ${lg ? 'h-2' : 'h-1'}`} />
          <div className={`bg-slate-800/80 rounded-[1px] w-4/5 ${lg ? 'h-2' : 'h-1'}`} />
        </div>
        <div
          className={`shrink-0 rounded bg-navy text-white flex flex-col items-center justify-center leading-none ${
            lg ? 'w-10 h-10' : 'w-5 h-5'
          }`}
        >
          <span className={`font-extrabold ${lg ? 'text-base' : 'text-[8px]'}`}>{dayNum}</span>
          {lg && <span className="text-[8px] font-semibold tracking-wide opacity-80">{mon}</span>}
        </div>
      </div>
      {/* Columns */}
      <div className={`flex-1 grid grid-cols-3 ${lg ? 'gap-2' : 'gap-1'}`}>
        {[0, 1, 2].map((col) => (
          <div key={col} className="flex flex-col gap-[3px]">
            {col === 0 && <div className={`bg-slate-200 rounded-[1px] ${lg ? 'h-8' : 'h-3'}`} />}
            {Array.from({ length: lg ? 9 : 5 }).map((_, i) => (
              <div
                key={i}
                className={`bg-slate-200 rounded-[1px] ${lg ? 'h-[3px]' : 'h-[1.5px]'}`}
                style={{ width: `${70 + ((i * 37 + col * 13) % 30)}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
