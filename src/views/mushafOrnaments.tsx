import React, { useId } from 'react';
import { toArabicDigits } from '../utils/arabicNumbers';
import { toWesternPageNumber } from './mushafData';

/**
 * خط بسيط خارج علامة نهاية الآية وشريط رأس السورة بلون سمة أشد
 * (قرار المالك 2026-12-17). نسخة ثانية من صورة الصفحة نفسها
 * فوقها، يعزل مرشح SVG فيها الزخرفة الخضراء وحدها (ألفا من
 * هيمنة الأخضر: الحبر الأسود والورق الأبيض ألفاهما صفر)،
 * ثم يوسعها قليلاً ويطرح الأصل فيبقى خط خارجي رفيع حول
 * العلامة والشريط، يملأ بلون --theme-accent-strong. لا يمس
 * رسم حرف ولا يغير ملف الصورة، ويعمل نهاراً وليلاً لأن العزل
 * من الصورة الأصلية لا من المعروضة المقلوبة ليلاً.
 */
export const MushafOrnamentOutlineImage: React.FC<{
  src: string;
  className?: string;
}> = ({ src, className = 'absolute inset-0 w-full h-full block object-fill pointer-events-none' }) => {
  const filterId = `mushaf-ornament-outline-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <defs>
          <filter
            id={filterId}
            x="-5%"
            y="-5%"
            width="110%"
            height="110%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2 4 -2 0 0"
              result="ornamentMask"
            />
            <feComponentTransfer in="ornamentMask" result="ornamentSolid">
              <feFuncA type="discrete" tableValues="0 1 1 1" />
            </feComponentTransfer>
            <feMorphology in="ornamentSolid" operator="dilate" radius="1.5" result="ornamentDilated" />
            <feComposite in="ornamentDilated" in2="ornamentSolid" operator="out" result="ornamentRing" />
            <feFlood style={{ floodColor: 'var(--theme-accent-strong)' }} result="ornamentColor" />
            <feComposite in="ornamentColor" in2="ornamentRing" operator="in" />
          </filter>
        </defs>
      </svg>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        data-mushaf-ornament-outline="true"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        style={{ filter: `url(#${filterId})` }}
        className={className}
      />
    </>
  );
};

/**
 * Ornate Surah Circle Component (الدائرة الزخرفية لشريط السورة):
 * - Preserves the ornate double-ring golden circle in its exact position and size.
 * - First Circle (right): حرف (ف) ويرمز إلى «فضل السورة».
 * - Second Circle (left): حرف (س) ويرمز إلى «سبب نزول السورة».
 * - Uses an elegant Arabic font in a calm golden color matching the Mushaf.
 */
export const OrnateSurahInfoCircle: React.FC<{
  side: 'right' | 'left';
  revelationLabel?: 'MAKKIYYAH' | 'MADANIYYAH';
  ayatCount?: number;
  isDark: boolean;
  size?: 'sm' | 'md';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ side, isDark, size = 'sm', onClick }) => {
  const dimClass =
    size === 'md'
      ? 'w-[42px] h-[42px] sm:w-[46px] sm:h-[46px]'
      : 'w-[32px] h-[32px] sm:w-[36px] sm:h-[36px]';
  const letter = side === 'right' ? 'ف' : 'س';
  const titleText = side === 'right' ? 'فضل السورة (ف)' : 'سبب نزول السورة (س)';

  return (
    <button
      type="button"
      dir="rtl"
      data-no-dom-translate="true"
      data-no-page-tap="true"
      data-surah-ornate-circle={side}
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick(e);
      }}
      title={titleText}
      aria-label={titleText}
      className={`relative inline-flex items-center justify-center shrink-0 select-none transition-transform active:scale-95 p-0 m-0 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } ${dimClass}`}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        style={{ color: 'var(--theme-accent-strong)' }}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      >
        <circle
          cx="24"
          cy="24"
          r="22"
          fill="var(--theme-surface)"
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <circle
          cx="24"
          cy="24"
          r="18.5"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeDasharray="2 1.5"
        />
      </svg>
      <span
        style={{
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
          lineHeight: 1,
          color: 'var(--theme-primary-text)'
        }}
        className={`absolute inset-0 z-10 flex items-center justify-center text-center font-extrabold select-none pointer-events-none ${
          size === 'md'
            ? 'text-[16px] sm:text-[18px]'
            : 'text-[13.5px] sm:text-[15px]'
        }`}
      >
        {letter}
      </span>
    </button>
  );
};

/**
 * Canonical Mushaf Page Number Frame Template (قالب ترقيم صفحات المصحف الأساسي الموحّد لـ 604 صفحة):
 * - Preserves the calm golden geometric rectangle frame as-is.
 * - Completely removes the ornate circular medallions and their decorations.
 * - Renders ONLY the sequential page number in clear Western Arabic Numerals (1, 2, 3 ... 604)
 *   centered dead-center inside the rectangle across all 604 pages.
 */
export const MushafPageNumberBadge: React.FC<{
  page: number;
  isDark: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ page, isDark, onClick }) => {
  const westernPageStr = toWesternPageNumber(page);
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative inline-flex items-center justify-center w-[64px] sm:w-[102px] min-h-[44px] shrink-0 cursor-pointer group select-none"
      title="اضغط للانتقال إلى صفحة"
      aria-label={`الصفحة ${westernPageStr}، الانتقال إلى صفحة`}
    >
      <svg
        style={{ color: 'var(--theme-accent-strong)' }}
        className="w-full h-full transition-colors"
        viewBox="0 0 112 34"
        fill="none"
      >
        {/* Outer ornate Islamic geometric rectangular frame ONLY (strictly no circles or stars) */}
        <path
          d="M7 17 L16 4.5 H96 L105 17 L96 29.5 H16 L7 17 Z"
          fill="var(--theme-surface)"
          stroke="currentColor"
          strokeWidth="1.45"
        />
        {/* Subtle geometric diamond finials on right and left tips */}
        <polygon points="7,17 4.5,14.5 2,17 4.5,19.5" fill="currentColor" />
        <polygon points="105,17 107.5,14.5 110,17 107.5,19.5" fill="currentColor" />
      </svg>
      <span
        dir="ltr"
        data-no-dom-translate="true"
        style={{
          fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0',
          color: 'var(--theme-text-heading)'
        }}
        className="absolute inset-0 flex items-center justify-center text-center text-[15.5px] sm:text-[16.5px] font-bold leading-none tracking-normal"
      >
        {westernPageStr}
      </span>
    </button>
  );
};

/**
 * Ornate Uthmani Ayah End Medallion (الأقواس المزخرفة التي تحتوي على أرقام الآيات)
 * Designed to integrate inline within the 15-line Uthmani Mushaf flow without breaking line alignment.
 */
export const UthmaniAyahMedallion: React.FC<{
  ayahNumber: number | string;
  className?: string;
}> = ({ ayahNumber, className = 'w-[22px] h-[22px] sm:w-[24px] sm:h-[24px]' }) => {
  const label =
    typeof ayahNumber === 'number' ? toArabicDigits(ayahNumber) : String(ayahNumber).trim();
  return (
    <span
      className={`inline-flex items-center justify-center relative align-middle mx-[3px] select-none shrink-0 ${className}`}
      style={{ verticalAlign: 'middle' }}
      aria-label={`آية ${label}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible" fill="none">
        {/* خط بسيط خارج العلامة بلون سمة أشد (قرار المالك 2026-12-17) */}
        <circle
          cx="18"
          cy="18"
          r="17.4"
          fill="none"
          stroke="var(--theme-accent-strong)"
          strokeWidth="1.7"
          data-ayah-medallion-outer-path="true"
        />
        {/* Scalloped 8-point rosette outer frame inspired by Madinah Mushaf */}
        <path
          d="M18 1.8 L22.2 4.6 L27.2 4.2 L29.6 8.6 L33.8 11.4 L32.8 16.3 L34.8 20.9 L31.4 24.7 L30.6 29.6 L25.7 30.8 L22.2 34.4 L18 32.2 L13.8 34.4 L10.3 30.8 L5.4 29.6 L4.6 24.7 L1.2 20.9 L3.2 16.3 L2.2 11.4 L6.4 8.6 L8.8 4.2 L13.8 4.6 Z"
          fill="var(--theme-surface-alt)"
          stroke="var(--theme-accent-strong)"
          strokeWidth="1.35"
        />
        {/* Inner double ring */}
        <circle cx="18" cy="18" r="11.6" fill="var(--theme-surface)" stroke="var(--theme-accent)" strokeWidth="1.05" />
        <circle cx="18" cy="18" r="9.8" stroke="var(--theme-border)" strokeWidth="0.55" strokeDasharray="1.5 1.5" />
        {/* Four cardinal gold dots */}
        <circle cx="18" cy="4.8" r="1.1" fill="var(--theme-accent-strong)" />
        <circle cx="18" cy="31.2" r="1.1" fill="var(--theme-accent-strong)" />
        <circle cx="4.8" cy="18" r="1.1" fill="var(--theme-accent-strong)" />
        <circle cx="31.2" cy="18" r="1.1" fill="var(--theme-accent-strong)" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-quran font-extrabold text-[var(--theme-text)] text-[11px] sm:text-[12px] leading-none pt-[1px]">
        {label}
      </span>
    </span>
  );
};

/**
 * Replaces trailing Arabic-Indic verse numbers and Rub' al-Hizb markers (۞) inside a line segment
 * with compact, clearly bordered inline badges that never overlap adjacent letters or diacritics.
 */
export function renderTextWithOrnateMedallions(text: string, tajweedEnabled = false): React.ReactNode {
  // تلوين عرض فقط لعلامات ظاهرة في الرسم العثماني نفسه: مدّ وغنة وقلقلة
  // وعلامات وقف؛ لا قواعد نصية ولا تصنيف حكم غير مكتوب في النص
  const renderToken = (tok: string): React.ReactNode => {
    if (!tajweedEnabled) return tok;
    const parts = tok.split(/([قطبجد]\u0652|[نم]\u0651|\u0653|[\u06D6-\u06ED])/g);
    return parts.map((part, i) => {
      if (!part) return null;
      const color = /^[قطبجد]\u0652$/.test(part)
        ? '#C0392B'
        : /^[نم]\u0651$/.test(part)
          ? '#1B8A4E'
          : part === '\u0653'
            ? '#2563EB'
            : /^[\u06D6-\u06ED]$/.test(part)
              ? '#7C3AED'
              : undefined;
      return color ? (
        <span key={i} style={{ color }}>{part}</span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      );
    });
  };
  const tokens = text.trim().split(/\s+/);
  return tokens.map((tok, i) => {
    const isLast = i === tokens.length - 1;
    if (/^[٠-٩0-9]+$/.test(tok)) {
      return (
        <React.Fragment key={i}>
          {/* ميدالية بمقاس نسبي لخط السطر فلا تكسر ضبط
              طبقة النص على عرض صندوق الصفحة */}
          <UthmaniAyahMedallion
            ayahNumber={tok}
            className="w-[0.92em] h-[0.92em]"
          />
          {!isLast ? ' ' : ''}
        </React.Fragment>
      );
    }
    if (tok === '۞' || tok === '\u06DE') {
      return (
        <React.Fragment key={i}>
          <span
            className="inline-flex items-center justify-center w-[0.85em] h-[0.85em] mx-[4px] rounded-[6px] border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text-muted)] text-[12px] sm:text-[13px] font-bold leading-none select-none shrink-0 align-middle shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6)]"
            style={{ verticalAlign: 'middle' }}
            aria-label="علامة الحزب أو الربع"
          >
            ۞
          </span>
          {!isLast ? ' ' : ''}
        </React.Fragment>
      );
    }
    return (
      <React.Fragment key={i}>
        {renderToken(tok)}
        {!isLast ? ' ' : ''}
      </React.Fragment>
    );
  });
}
