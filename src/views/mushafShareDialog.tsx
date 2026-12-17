import React, { Dispatch, SetStateAction } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Reciter } from '../types';
import { toArabicDigits } from '../utils/arabicNumbers';
import { PageAyah } from './mushafData';

/**
 * نافذة مشاركة الآية (الخطوة 24 المرحلة الخامسة تاليها،
 * 2026-12-15): نقل حرفي من MushafView دون تغيير شكل أو
 * سلوك أو أسماء خصائص. الحالة كلها تبقى في الأب MushafView
 * وتمرر خصائص ونداءات كما هي: نطاق الآيات من/إلى، وخيارات
 * مشاركة صورة أو نص بالتشكيل أو بدونه أو بطاقة مقطع صوتي
 * فورية، وإضافة نسبة التطبيق، وزر المشاركة.
 */

export const MushafShareDialog: React.FC<{
  isShareDialogOpen: boolean;
  selectedAyah: PageAyah | null;
  setIsShareDialogOpen: Dispatch<SetStateAction<boolean>>;
  shareFromAyahNum: number;
  setShareFromAyahNum: Dispatch<SetStateAction<number>>;
  shareToAyahNum: number;
  setShareToAyahNum: Dispatch<SetStateAction<number>>;
  currentSurahAyahsOnPage: PageAyah[];
  shareFormat: 'image' | 'text_tashkeel' | 'text_plain' | 'audio';
  setShareFormat: Dispatch<SetStateAction<'image' | 'text_tashkeel' | 'text_plain' | 'audio'>>;
  selectedReciter: Reciter;
  shareIncludeAppAttribution: boolean;
  setShareIncludeAppAttribution: Dispatch<SetStateAction<boolean>>;
  handleExecuteShare: () => Promise<void>;
}> = ({
  isShareDialogOpen,
  selectedAyah,
  setIsShareDialogOpen,
  shareFromAyahNum,
  setShareFromAyahNum,
  shareToAyahNum,
  setShareToAyahNum,
  currentSurahAyahsOnPage,
  shareFormat,
  setShareFormat,
  selectedReciter,
  shareIncludeAppAttribution,
  setShareIncludeAppAttribution,
  handleExecuteShare,
}) => {
  if (!isShareDialogOpen || !selectedAyah) return null;

  return (
    <>
      {/* =====================================================================
          SHARE DIALOG (نافذة المشاركة كما في الفيديو 00:09 - 00:14 بالضبط)
         ===================================================================== */}
  <div
    onClick={() => setIsShareDialogOpen(false)}
    className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4 animate-fade-in"
  >
    <div
      onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        data-dialog-variant="modal"
            aria-label="مشاركة الآية"
      className="rwr-dialog-panel w-full max-w-[350px] bg-[var(--theme-surface)] text-[var(--theme-text)] rounded-[24px] p-5 shadow-2xl space-y-4"
    >
      <div className="relative">
        <h3 className="text-center text-[18px] font-bold text-[var(--theme-text)]">مشاركة</h3>
        <button type="button" data-dialog-close aria-label="إغلاق مشاركة الآية" title="إغلاق مشاركة الآية" onClick={() => setIsShareDialogOpen(false)} className="absolute left-0 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"><X className="w-5 h-5" aria-hidden="true" /></button>
      </div>

      {/* Range Selector: من / إلى */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="text-center space-y-1">
          <label className="block text-xs text-[var(--theme-text-muted)] font-medium">من</label>
          <div className="relative">
            <select
              value={shareFromAyahNum}
              onChange={(e) => {
                const val = Number(e.target.value);
                setShareFromAyahNum(val);
                if (shareToAyahNum < val) setShareToAyahNum(val);
              }}
              className="w-full appearance-none bg-transparent border-b border-[var(--theme-border)] py-1.5 pr-2 pl-6 text-center text-[15px] font-bold text-[var(--theme-text)] focus:outline-none cursor-pointer"
            >
              {currentSurahAyahsOnPage.map((a) => (
                <option key={a.number} value={a.numberInSurah}>
                  {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--theme-text-muted)] absolute left-1.5 top-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="text-center space-y-1">
          <label className="block text-xs text-[var(--theme-text-muted)] font-medium">إلى</label>
          <div className="relative">
            <select
              value={shareToAyahNum}
              onChange={(e) => {
                const val = Number(e.target.value);
                setShareToAyahNum(val);
                if (val < shareFromAyahNum) setShareFromAyahNum(val);
              }}
              className="w-full appearance-none bg-transparent border-b border-[var(--theme-border)] py-1.5 pr-2 pl-6 text-center text-[15px] font-bold text-[var(--theme-text)] focus:outline-none cursor-pointer"
            >
              {currentSurahAyahsOnPage.map((a) => (
                <option key={a.number} value={a.numberInSurah}>
                  {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--theme-text-muted)] absolute left-1.5 top-2.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Radio Options: مشاركة صورة / مشاركة نص / نص بدون تشكيل */}
      <div className="border-t border-b border-[var(--theme-border)] py-2 space-y-1">
        {[
          { id: 'image' as const, label: 'مشاركة صورة' },
          { id: 'text_tashkeel' as const, label: 'مشاركة نص' },
          { id: 'text_plain' as const, label: 'نص بدون تشكيل' },
          { id: 'audio' as const, label: 'بطاقة مقطع صوتي فورية' }
        ].map((opt) => {
          const isSelected = shareFormat === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setShareFormat(opt.id)}
              className="w-full py-2 px-1 flex items-center gap-3 text-right cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  isSelected ? 'border-[var(--theme-primary)]' : 'border-[var(--theme-border)]'
                }`}
              >
                {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[var(--theme-primary)]" />}
              </span>
              <span className="text-[15px] font-medium text-[var(--theme-text)]">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {shareFormat === 'audio' && (
        <p className="text-[12px] leading-6 text-[var(--theme-text-muted)]">
          بصوت {selectedReciter.name} ({selectedReciter.riwayahName || 'حفص عن عاصم'}).
          تظهر بطاقة معاينة بشعار التطبيق عند مشاركة الرابط في السوشال،
          ويفتح الرابط البطاقة ويشغّل المقطع فوراً من مصدره على حدود آيات كاملة.
        </p>
      )}

      {/* App Attribution Toggle Row */}
      <div className="flex items-center justify-between gap-3 py-1">
        <div className="text-right">
          <div className="text-[13.5px] font-medium text-[var(--theme-text)]">
            إضافة &quot;بواسطة تطبيق روح وريحان&quot;
          </div>
          <div className="text-[11.5px] text-[var(--theme-text-muted)]">ساعدنا في نشر التطبيق.</div>
        </div>

        <button
          type="button"
          onClick={() => setShareIncludeAppAttribution((v) => !v)}
          className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer shrink-0 ${
            shareIncludeAppAttribution ? 'bg-[var(--theme-primary)]' : 'bg-[var(--theme-surface)]'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-[var(--theme-surface)] shadow transition-all ${
              shareIncludeAppAttribution ? 'left-0.5' : 'right-0.5'
            }`}
          />
        </button>
      </div>

      {/* Primary Share Action Button */}
      <button
        type="button"
        onClick={handleExecuteShare}
        className="w-full py-3 rounded-xl bg-[var(--theme-surface)] hover:bg-[var(--theme-surface)] active:scale-[0.99] text-[var(--theme-primary-text)] font-bold text-[16px] shadow-sm border border-[var(--theme-border)] transition-all cursor-pointer"
      >
        مشاركة
      </button>
    </div>
  </div>
    </>
  );
};
