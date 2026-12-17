import React from 'react';
import { PageAyah, AyahLineSegment } from './mushafData';
import { MushafDisplayPrefs } from './mushafLogic';
import { renderTextWithOrnateMedallions } from './mushafOrnaments';
import { MUSHAF_FAST_FALLBACK_FONT } from '../utils/mushafFontLoader';
import { AyahHighlightRecord } from '../utils/ayahHighlights';

/**
 * طبقة نص صفحة المصحف ومقاطع تمييز آياتها (الخطوة 24
 * المرحلة السادسة، سطح الصفحة المرحلة الثانية،
 * 2026-12-15): نقل حرفي من mushafPageFrame دون تغيير
 * شكل أو سلوك أو أسماء خصائص، بمكوّنين مصدّرين
 * يستدعى كل منهما في موضعه الحالي داخل صندوق الصفحة
 * حتى لا يتغير ترتيب الطبقات: طبقة النص العثماني
 * الخمسة عشر سطراً قبل رسالة فشل التحميل وصورة
 * الصفحة، ومقاطع التمييز بعدهما أخيراً. الحالة
 * والمقاطع كلها باقية في الأب MushafView وتمرر عبر
 * الإطار خصائص بنفس أسمائها.
 */

export const MushafTextLayer: React.FC<{
  isTarteelMode: boolean;
  showTajweedTextLayer: boolean;
  pageImageLoaded: boolean;
  pageImageError: boolean;
  pageAyahsPageNum: number;
  currentPage: number;
  pagePaperColor: string;
  pageInkColor: string;
  pageAyahs: PageAyah[];
  grouped15Lines: Map<number, AyahLineSegment[]>;
  isUthmaniFontReady: boolean;
  mushafPrefs: MushafDisplayPrefs;
  isDark: boolean;
}> = ({
  isTarteelMode,
  showTajweedTextLayer,
  pageImageLoaded,
  pageImageError,
  pageAyahsPageNum,
  currentPage,
  pagePaperColor,
  pageInkColor,
  pageAyahs,
  grouped15Lines,
  isUthmaniFontReady,
  mushafPrefs,
  isDark,
}) => {
  return (
    <>
      {/* 0ms Instant Progressive & Offline 15-Line Vector Layer (immediate fallback Arabic font -> seamless swap to UthmanicHafs, NEVER fake «آية» text) */}
      {!isTarteelMode && (showTajweedTextLayer || !pageImageLoaded || pageImageError) && pageAyahsPageNum === currentPage && (
        <div
          data-quran-preserve="true"
          dir="rtl"
          style={{ backgroundColor: pagePaperColor, color: pageInkColor }}
          className="absolute inset-0 flex flex-col justify-between py-[1.4%] px-[3.2%] pointer-events-none z-10"
        >
          {pageAyahs.length > 0 ? (
            Array.from({ length: 15 }, (_, idx) => {
              const lineNum = idx + 1;
              const segs = grouped15Lines.get(lineNum) || [];
              return (
                <div
                  key={lineNum}
                  data-testid="mushaf-text-line"
                  className={`mushaf-text-line w-full flex items-center justify-between leading-[1.75] whitespace-nowrap overflow-visible ${
                    isUthmaniFontReady ? 'font-mushaf-uthmani' : ''
                  }`}
                  style={{
                    height: '6.45%',
                    color: pageInkColor,
                    fontFamily: isUthmaniFontReady ? undefined : MUSHAF_FAST_FALLBACK_FONT
                  }}
                >
                  <div
                    className="w-full text-justify"
                    style={{ textAlignLast: 'justify', wordSpacing: '0.04em' }}
                  >
                    {segs.map((s) => (
                      <span key={s.key}>
                        {renderTextWithOrnateMedallions(s.textUthmani, mushafPrefs.tajweedEnabled)}{' '}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            /* Subtle clean shimmer lines during brief initial fetch — NEVER displays fake «آية» text */
            Array.from({ length: 15 }, (_, idx) => (
              <div
                key={`skel-${idx}`}
                className="w-full flex items-center"
                style={{ height: '6.45%' }}
              >
                <div
                  className={`h-3.5 rounded-full animate-pulse ${
                    isDark ? 'bg-[#2a251d]' : 'bg-[#d6e2cc]'
                  }`}
                  style={{ width: idx === 0 || idx === 14 ? '72%' : '96%' }}
                />
              </div>
            ))
          )}
        </div>
      )}
    </>
  );
};

export const MushafAyahHighlightSegments: React.FC<{
  isTarteelMode: boolean;
  pageLineSegments: AyahLineSegment[];
  isHighlightVisible: boolean;
  selectedVerseKey: string;
  ayahHighlights: Record<string, AyahHighlightRecord>;
  isDark: boolean;
}> = ({
  isTarteelMode,
  pageLineSegments,
  isHighlightVisible,
  selectedVerseKey,
  ayahHighlights,
  isDark,
}) => {
  return (
    <>
      {/* EXACT PER-LINE, PER-AYAH BOUNDING SEGMENTS (AyahLineSegment[])
          CRITICAL: pointer-events-none ensures these dynamic overlays NEVER capture touchstart e.target
          or abort browser touch streams when unmounted on page flip! */}
      {!isTarteelMode && pageLineSegments.map((seg) => {
        const isThisAyahSelected =
          isHighlightVisible && seg.verseKey === selectedVerseKey;
        const savedHighlight = ayahHighlights[seg.verseKey]?.color;
        if (!isThisAyahSelected && !savedHighlight) return null;
        const highlightRgba = savedHighlight === 'yellow'
          ? (isDark ? 'rgba(234, 179, 8, 0.30)' : 'rgba(253, 224, 71, 0.48)')
          : savedHighlight === 'green'
            ? (isDark ? 'rgba(16, 185, 129, 0.30)' : 'rgba(52, 211, 153, 0.40)')
            : savedHighlight === 'blue'
              ? (isDark ? 'rgba(14, 165, 233, 0.30)' : 'rgba(56, 189, 248, 0.36)')
              : null;
        return (
          <div
            key={seg.key}
            data-verse-key={seg.verseKey}
            data-surah={seg.surahNumber}
            data-ayah={seg.ayahNumberInSurah}
            data-ayah-highlight={savedHighlight || undefined}
            {...(isThisAyahSelected
              ? { tabIndex: -1, 'data-ayah-focus-target': '' }
              : {})}
            style={{
              top: `${seg.topPct}%`,
              height: `${seg.heightPct}%`,
              right: `${seg.rightPct}%`,
              width: `${seg.widthPct}%`,
              backgroundColor: isThisAyahSelected
                ? (isDark ? 'rgba(214, 180, 98, 0.24)' : 'rgba(196, 174, 120, 0.34)')
                : (highlightRgba as string),
              mixBlendMode: isDark ? 'normal' : 'multiply',
              boxShadow: isThisAyahSelected
                ? (isDark
                  ? 'inset 0 0 0 1px rgba(214, 180, 98, 0.36)'
                  : 'inset 0 0 0 1px rgba(168, 142, 85, 0.32)')
                : `inset 0 0 0 1px ${highlightRgba}`
            }}
            className={`absolute rounded-[5px] transition-colors duration-100 pointer-events-none ${isThisAyahSelected ? 'z-20' : 'z-10'}`}
          />
        );
      })}
    </>
  );
};
