import React, { Dispatch, SetStateAction } from 'react';
import { X, Check, Headphones, RotateCcw } from 'lucide-react';
import { toArabicDigits } from '../utils/arabicNumbers';
import { MushafDisplayPrefs } from './mushafLogic';
import {
  getSurahAudioProgress,
  markPageAsRecited,
  unmarkPageAsRecited,
  resetSurahRecitedPages,
} from '../utils/surahProgress';

/**
 * مؤشر تقدم السورة الجانبي ونافذة تفاصيله في صفحة
 * المصحف (الخطوة 24 المرحلة السادسة، تفكيك الإطار
 * الخطوة الرابعة، 2026-12-15): نقل حرفي من
 * mushafPageFrame دون تغيير شكل أو سلوك أو أسماء
 * خصائص. حساب النسبتين يبقى في الأب MushafView
 * ويمرر عبر الإطار أرقاماً جاهزة لا يعاد حسابه
 * هنا، وحالات فتح التفاصيل وتأكيد التصفير باقية
 * في الأب تمرر خصائص ونداءات بنفس أسمائها،
 * والمكوّن جزء (Fragment) داخل منفذ العرض نفسه
 * فلا تتغير بنية الصفحة.
 */

export const MushafSideProgress: React.FC<{
  mushafPrefs: MushafDisplayPrefs;
  currentSurahName: string;
  currentSurahNumber: number;
  currentPage: number;
  isPlayingAyahAudio: boolean;
  isDark: boolean;
  pagePaperColor: string;
  pageInkColor: string;
  frameColorValue: string;
  frameBandValue: string;
  sideProgressPercent: number;
  surahAudioProgress: ReturnType<typeof getSurahAudioProgress>;
  setIsConfirmingProgressReset: Dispatch<SetStateAction<boolean>>;
  setIsSideProgressDetailsOpen: Dispatch<SetStateAction<boolean>>;
  isSideProgressDetailsOpen: boolean;
  isConfirmingProgressReset: boolean;
  goToPage: (newPage: number, targetAyahNumInSurah?: number, targetSurahNum?: number, targetPosition?: 'first' | 'last') => void;
}> = ({
  mushafPrefs,
  currentSurahName,
  currentSurahNumber,
  currentPage,
  isPlayingAyahAudio,
  isDark,
  pagePaperColor,
  pageInkColor,
  frameColorValue,
  frameBandValue,
  sideProgressPercent,
  surahAudioProgress,
  setIsConfirmingProgressReset,
  setIsSideProgressDetailsOpen,
  isSideProgressDetailsOpen,
  isConfirmingProgressReset,
  goToPage,
}) => {
  return (
    <>
      {/* مؤشر تقدم السورة في الهامش الجانبي (إعداد موصول، الخطوة 23):
          قابل للنقر يفتح تفاصيل تجمع موضع القراءة وصفحات الاستماع/الحفظ */}
      {/* الخط الجانبي بسماعته أزيل نهائياً بطلب المالك؛ تفاصيل التقدم من «المزيد» في انسدال الآية */}
      {/* نافذة تفاصيل تقدم السورة: القياسان بصدق، بألوان مظهر الصفحة */}
      {isSideProgressDetailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/45 backdrop-blur-sm select-none"
          onClick={(e) => {
            e.stopPropagation();
            setIsSideProgressDetailsOpen(false);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        data-dialog-variant="modal"
          aria-label={`تفاصيل تقدم سورة ${currentSurahName}`}
        >
          <div
            dir="rtl"
            className="relative w-full max-w-sm rounded-3xl shadow-2xl p-4 space-y-3 border max-h-[90dvh] overflow-y-auto"
            style={{ backgroundColor: pagePaperColor, color: pageInkColor, borderColor: frameColorValue }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: frameColorValue }}>
              <div className="flex items-center gap-2">
                <Headphones className="w-5 h-5" style={{ color: frameColorValue }} />
                <div>
                  <h4 className="font-bold text-sm">تقدم سورة {currentSurahName}</h4>
                  <p className="text-[11px] opacity-75">
                    الصفحات {toArabicDigits(surahAudioProgress.startPage)} - {toArabicDigits(surahAudioProgress.endPage)}
                    {' '}({toArabicDigits(surahAudioProgress.totalPages)} صفحة، شاملاً الصفحات المشتركة)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSideProgressDetailsOpen(false)}
                aria-label="إغلاق تفاصيل التقدم"
                className="p-1 rounded-lg transition opacity-75 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* القياس الأول: موضع القراءة الحالي في السورة */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>موضع القراءة في السورة:</span>
                <span className="font-bold" style={{ color: frameColorValue }}>
                  {toArabicDigits(Math.round(sideProgressPercent))}٪
                </span>
              </div>
              <div
                className="w-full h-2.5 rounded-full overflow-hidden"
                style={{ backgroundColor: isDark ? 'rgba(246,242,233,0.18)' : 'rgba(15,46,38,0.16)' }}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(sideProgressPercent)}
                aria-label="موضع القراءة في السورة"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${sideProgressPercent}%`, backgroundColor: frameColorValue }}
                />
              </div>
            </div>

            {/* القياس الثاني: الصفحات المستمعة/المحفوظة من السجل */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>الصفحات المستمعة أو المحفوظة:</span>
                <span className="font-bold" style={{ color: frameColorValue }}>
                  {toArabicDigits(surahAudioProgress.percent)}٪
                </span>
              </div>
              <div
                className="w-full h-2.5 rounded-full overflow-hidden"
                style={{ backgroundColor: isDark ? 'rgba(246,242,233,0.18)' : 'rgba(15,46,38,0.16)' }}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={surahAudioProgress.percent}
                aria-label="الصفحات المستمعة أو المحفوظة"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${surahAudioProgress.percent}%`, backgroundColor: frameColorValue }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] opacity-75">
                <span>المسجلة: {toArabicDigits(surahAudioProgress.recitedPagesCount)} صفحة</span>
                <span>المتبقية: {toArabicDigits(surahAudioProgress.totalPages - surahAudioProgress.recitedPagesCount)} صفحة</span>
              </div>
              <p className="text-[11px] opacity-75 leading-relaxed">
                يُكتب السجل من التشغيل الفعلي عند اكتمال صفحة أو سورة،
                ويمكن تحديده يدوياً أيضاً هنا وفي نافذة الحفظ.
              </p>
            </div>

            {/* شبكة صفحات السورة وحالة كل صفحة والانتقال إليها */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold px-1">
                <span>صفحات سورة {currentSurahName}:</span>
                <span className="text-[10px] opacity-75">انقر أي صفحة للانتقال إليها</span>
              </div>
              <div
                className="max-h-44 overflow-y-auto grid grid-cols-5 gap-1.5 p-2 rounded-2xl border"
                style={{ borderColor: frameColorValue }}
              >
                {Array.from({ length: surahAudioProgress.totalPages }).map((_, idx) => {
                  const pNum = surahAudioProgress.startPage + idx;
                  const isRecited = surahAudioProgress.recitedPagesList.includes(pNum);
                  const isCurrent = pNum === currentPage;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => {
                        goToPage(pNum);
                        setIsSideProgressDetailsOpen(false);
                      }}
                      className="p-1.5 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-0.5 border"
                      style={{
                        borderColor: frameColorValue,
                        backgroundColor: isCurrent
                          ? frameBandValue
                          : isRecited
                            ? (isDark ? 'rgba(246,242,233,0.14)' : 'rgba(15,46,38,0.10)')
                            : 'transparent',
                        color: pageInkColor,
                        outline: isCurrent ? `2px solid ${frameColorValue}` : undefined,
                      }}
                      title={`صفحة ${toArabicDigits(pNum)} - ${isRecited ? 'مسجلة مستمعة أو محفوظة' : 'غير مسجلة بعد'}`}
                    >
                      <span>{toArabicDigits(pNum)}</span>
                      {isRecited ? (
                        <Check className="w-3 h-3" style={{ color: frameColorValue }} />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: frameColorValue, opacity: 0.35 }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* تحديد الصفحة الحالية وتصفير بتأكيد */}
            <div className="pt-1 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  if (surahAudioProgress.recitedPagesList.includes(currentPage)) {
                    unmarkPageAsRecited(currentPage);
                  } else {
                    markPageAsRecited(currentPage);
                  }
                }}
                className="flex-1 py-2 px-2.5 rounded-xl font-bold transition flex items-center justify-center gap-1 active:scale-95"
                style={{ backgroundColor: frameColorValue, color: pagePaperColor }}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {surahAudioProgress.recitedPagesList.includes(currentPage)
                    ? 'إلغاء تسجيل الصفحة الحالية'
                    : 'تسجيل الصفحة الحالية'}
                </span>
              </button>
              {isConfirmingProgressReset ? (
                <button
                  type="button"
                  onClick={() => {
                    resetSurahRecitedPages(currentSurahNumber);
                    setIsConfirmingProgressReset(false);
                  }}
                  className="py-2 px-2.5 rounded-xl border font-bold transition flex items-center gap-1 active:scale-95"
                  style={{ borderColor: frameColorValue, color: frameColorValue }}
                  title="تأكيد تصفير سجل هذه السورة"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تأكيد التصفير؟</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingProgressReset(true)}
                  className="py-2 px-2.5 rounded-xl border transition flex items-center gap-1 active:scale-95 opacity-80 hover:opacity-100"
                  style={{ borderColor: frameColorValue, color: pageInkColor }}
                  title="تصفير سجل صفحات هذه السورة"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
