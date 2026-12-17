import React, { Dispatch, SetStateAction } from 'react';
import { TarteelTrainingOverlay } from '../components/TarteelTrainingOverlay';
import { PageAyah } from './mushafData';

/**
 * طبقة تسميع صفحة المصحف ورسالة فشل تحميلها (الخطوة 24
 * المرحلة السادسة، سطح الصفحة المرحلة الثالثة،
 * 2026-12-15): نقل حرفي من mushafPageFrame دون تغيير
 * شكل أو سلوك أو أسماء خصائص، بمكوّنين مصدّرين
 * يستدعى كل منهما في موضعه الحالي داخل صندوق الصفحة
 * حتى لا يتغير ترتيب الطبقات: التسميع أول أبناء
 * الصندوق قبل طبقة النص، ورسالة فشل التحميل بعد طبقة
 * النص وقبل صورة الصفحة ومقاطع التمييز. الحالة كلها
 * باقية في الأب MushafView وتمرر عبر الإطار خصائص
 * ونداءات بنفس أسمائها.
 */

export const MushafTarteelLayer: React.FC<{
  isTarteelMode: boolean;
  currentPage: number;
  pageAyahsPageNum: number;
  pageAyahs: PageAyah[];
  isDark: boolean;
  setIsTarteelMode: Dispatch<SetStateAction<boolean>>;
  goToPage: (newPage: number, targetAyahNumInSurah?: number, targetSurahNum?: number, targetPosition?: 'first' | 'last') => void;
}> = ({
  isTarteelMode,
  currentPage,
  pageAyahsPageNum,
  pageAyahs,
  isDark,
  setIsTarteelMode,
  goToPage,
}) => {
  return (
    <>
      {/* Free Tarteel Recitation Training Mode Overlay (blank page start -> voice reveals ayahs sequentially) */}
      {isTarteelMode && (
        <TarteelTrainingOverlay
          currentPage={currentPage}
          pageAyahs={pageAyahsPageNum === currentPage ? pageAyahs : []}
          isLoadingPage={pageAyahsPageNum !== currentPage || pageAyahs.length === 0}
          isDark={isDark}
          onExit={() => setIsTarteelMode(false)}
          onGoToPage={(targetPage) => goToPage(targetPage)}
        />
      )}
    </>
  );
};

export const MushafLoadErrorLayer: React.FC<{
  mushafLoadError: boolean;
  pageAyahs: PageAyah[];
  pageImageError: boolean;
  pageImageLoaded: boolean;
  isDark: boolean;
  pagePaperColor: string;
  pageInkColor: string;
  setMushafLoadError: Dispatch<SetStateAction<boolean>>;
  setMushafRetryTick: Dispatch<SetStateAction<number>>;
}> = ({
  mushafLoadError,
  pageAyahs,
  pageImageError,
  pageImageLoaded,
  isDark,
  pagePaperColor,
  pageInkColor,
  setMushafLoadError,
  setMushafRetryTick,
}) => {
  return (
    <>
      {mushafLoadError && pageAyahs.length === 0 && (pageImageError || !pageImageLoaded) && (
        <div
          role="alert"
          dir="rtl"
          style={{ backgroundColor: pagePaperColor, color: pageInkColor }}
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 px-6 text-center"
        >
          <p className="text-lg font-bold">تعذّر تحميل بيانات المصحف حالياً</p>
          <p className="text-sm opacity-80">اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMushafLoadError(false);
              setMushafRetryTick((v) => v + 1);
            }}
            className="rounded-xl border px-6 py-2.5 font-bold"
          >
            إعادة المحاولة
          </button>
        </div>
      )}
    </>
  );
};
