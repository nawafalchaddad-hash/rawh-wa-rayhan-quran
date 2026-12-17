import React, { useEffect, useState } from 'react';
import { useBackHandler } from '../hooks/useBackHandler';
import { BACK_PRIORITY } from '../utils/accessibility';
import {
  X,
  BookOpen,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import {
  Khatmah,
  getKhatmahs,
  createKhatmah,
  updateKhatmahProgress,
  deleteKhatmah,
  getActiveKhatmahId,
  setActiveKhatmahId
} from '../utils/khatmahTracker';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';

interface KhatmahModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMushafPage: number;
  onNavigateToPage: (page: number) => void;
}

export const KhatmahModal: React.FC<KhatmahModalProps> = ({
  isOpen,
  onClose,
  currentMushafPage,
  onNavigateToPage
}) => {
  const [khatmahs, setKhatmahs] = useState<Khatmah[]>(() => getKhatmahs());
  const [activeId, setActiveId] = useState<string>(() => getActiveKhatmahId());
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDays, setNewDays] = useState(30);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // عند كل فتح تُقرأ الختمات والتقدم والختمة النشطة من التخزين من جديد
  // وتُصفّر حالة الجلسة، فلا يظهر تقدم قديم إن بقيت النافذة مركبة مغلقة.
  useEffect(() => {
    if (!isOpen) return;
    setKhatmahs(getKhatmahs());
    setActiveId(getActiveKhatmahId());
    setShowNewForm(false);
    setNewTitle('');
    setNewDays(30);
    setPendingDeleteId(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeKhatmah = khatmahs.find((k) => k.id === activeId) || khatmahs[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = createKhatmah(newTitle.trim(), newDays);
    const updated = getKhatmahs();
    setKhatmahs(updated);
    setActiveId(created.id);
    setNewTitle('');
    setShowNewForm(false);
  };

  const handleSelectActive = (id: string) => {
    setActiveId(id);
    setActiveKhatmahId(id);
  };

  useBackHandler(pendingDeleteId !== null, BACK_PRIORITY.confirm, () => {
    setPendingDeleteId(null);
    return true;
  });
  const handleConfirmDelete = (id: string) => {
    const updated = deleteKhatmah(id);
    setKhatmahs(updated);
    setActiveId(getActiveKhatmahId());
    setPendingDeleteId(null);
  };

  const handleSyncWithMushaf = (id: string) => {
    const updated = updateKhatmahProgress(id, currentMushafPage);
    setKhatmahs(updated);
  };

  const handleStepPage = (id: string, delta: number) => {
    const k = khatmahs.find((x) => x.id === id);
    if (!k) return;
    const updated = updateKhatmahProgress(id, k.currentPage + delta);
    setKhatmahs(updated);
  };

  const progressPercent = activeKhatmah
    ? Math.min(100, Math.round((activeKhatmah.currentPage / 604) * 100))
    : 0;
  const remainingPages = activeKhatmah ? 604 - activeKhatmah.currentPage : 0;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-labelledby="khatmah-page-title"
      className="fixed inset-0 z-50 bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text)] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
    >
      {/* شريط الترويسة العلوي الثابت */}
      <header className="sticky top-0 z-30 bg-[var(--theme-hero-bg)]/95 dark:bg-[var(--theme-surface)]/95 backdrop-blur-md border-b border-[var(--theme-border)] px-3 sm:px-6 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 border border-[var(--theme-hero-accent)]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[var(--theme-hero-accent)]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="khatmah-seal" size="sm" />

            <div className="min-w-0 flex-1">
              <h2
                id="khatmah-page-title"
                className="font-bold text-sm sm:text-base text-[var(--theme-hero-text)] font-surah-title truncate"
              >
                إدارة الختمات والورد القرآني
              </h2>
              <p className="text-[11px] text-[var(--theme-hero-muted)] truncate">
                متابعة خطة التلاوة، الورد اليومي، ونسبة الإنجاز حتى إتمام المصحف الشريف
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#A82A2A]/25 text-[var(--theme-hero-muted)] hover:text-red-300 flex items-center justify-center transition shrink-0 rwr-focus"
            title="إغلاق"
            data-dialog-close
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* الختمة الحالية النشطة */}
        {activeKhatmah && (
          <section className="rounded-3xl border-2 border-[var(--theme-hero-accent)]/65 bg-gradient-to-br from-[var(--theme-hero-bg)] via-[var(--theme-hero-bg)] to-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] p-5 sm:p-6 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block text-[11px] font-bold text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] bg-[var(--theme-hero-accent)]/15 border border-[var(--theme-border)] px-3 py-0.5 rounded-full">
                  الختمة الحالية النشطة
                </span>
                <h3 className="text-xl sm:text-2xl font-bold font-surah-title text-[var(--theme-hero-text)] mt-1">
                  {activeKhatmah.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  onNavigateToPage(activeKhatmah.currentPage);
                  onClose();
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--theme-hero-accent)] hover:bg-[var(--theme-surface-alt)] text-[var(--theme-text-heading)] font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>متابعة التلاوة (صفحة {toArabicDigits(activeKhatmah.currentPage)})</span>
              </button>
            </div>

            {/* شريط الإنجاز */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[var(--theme-hero-muted)] font-bold">
                <span>تم إنجاز: {toArabicDigits(activeKhatmah.currentPage)} من ٦٠٤ صفحات</span>
                <span className="text-[var(--theme-hero-accent)] font-mono text-sm">
                  {toArabicDigits(progressPercent)}٪
                </span>
              </div>
              <div className="w-full h-3 bg-[var(--theme-hero-bg)] rounded-full overflow-hidden border border-[var(--theme-border)] p-0.5">
                <div
                  className="h-full bg-gradient-to-l from-[var(--theme-primary)] to-[var(--theme-hero-accent)] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* شبكة المؤشرات التقنية */}
            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <div className="bg-[var(--theme-hero-bg)]/85 border border-[var(--theme-border)] rounded-2xl p-3">
                <span className="block text-[var(--theme-hero-muted)] text-[10px]">المتبقي للختم</span>
                <span className="font-bold text-base text-[var(--theme-hero-accent)]">
                  {toArabicDigits(remainingPages)} <span className="text-[10px]">صفحة</span>
                </span>
              </div>
              <div className="bg-[var(--theme-hero-bg)]/85 border border-[var(--theme-border)] rounded-2xl p-3">
                <span className="block text-[var(--theme-hero-muted)] text-[10px]">الورد اليومي</span>
                <span className="font-bold text-base text-[var(--theme-hero-text)]">
                  {toArabicDigits(activeKhatmah.dailyTargetPages)}{' '}
                  <span className="text-[10px]">صفحة/يوم</span>
                </span>
              </div>
              <div className="bg-[var(--theme-hero-bg)]/85 border border-[var(--theme-border)] rounded-2xl p-3">
                <span className="block text-[var(--theme-hero-muted)] text-[10px]">الهدف الزمني</span>
                <span className="font-bold text-base text-[var(--theme-hero-accent)]">
                  {toArabicDigits(activeKhatmah.targetDays)} <span className="text-[10px]">يوماً</span>
                </span>
              </div>
            </div>

            {/* أدوات التعديل والمزامنة */}
            <div className="pt-3 border-t border-[var(--theme-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[var(--theme-hero-muted)] font-bold">تعديل سريع:</span>
                <button
                  type="button"
                  onClick={() => handleStepPage(activeKhatmah.id, -1)}
                  disabled={activeKhatmah.currentPage <= 1}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-[var(--theme-hero-text)] font-bold transition"
                >
                  -١ صفحة
                </button>
                <button
                  type="button"
                  onClick={() => handleStepPage(activeKhatmah.id, 1)}
                  disabled={activeKhatmah.currentPage >= 604}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-[var(--theme-hero-text)] font-bold transition"
                >
                  +١ صفحة
                </button>
                <button
                  type="button"
                  onClick={() => handleStepPage(activeKhatmah.id, 10)}
                  disabled={activeKhatmah.currentPage >= 604}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-[var(--theme-hero-text)] font-bold transition"
                >
                  +١٠ صفحات
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleSyncWithMushaf(activeKhatmah.id)}
                className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] border border-[var(--theme-border)] font-bold text-xs flex items-center gap-1.5 transition"
                title="مزامنة مع الصفحة المفتوحة حالياً في المصحف"
              >
                <TrendingUp className="w-3.5 h-3.5 text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)]" />
                <span>مزامنة مع صفحة المصحف الحالية ({toArabicDigits(currentMushafPage)})</span>
              </button>
            </div>
          </section>
        )}

        {/* نموذج إنشاء ختمة جديدة */}
        {showNewForm ? (
          <form
            onSubmit={handleCreate}
            className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)]/85 border-2 border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm sm:text-base text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)]" />
                <span>إنشاء ختمة قرآنية جديدة</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="text-xs font-bold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] hover:underline"
              >
                إلغاء
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] mb-1.5">
                اسم الختمة (مثلاً: ختمة رمضان المبارك، ختمة التدبر، ختمة الوالدين):
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="اكتب عنواناً مميزاً لختمتك..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] text-xs sm:text-sm focus:outline-none focus:border-[var(--theme-primary)] dark:focus:border-[var(--theme-hero-accent)]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] mb-1.5">
                المدة المستهدفة للختم بالكامل:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { days: 15, label: '١٥ يوماً (٤٠ صفحة/يوم)' },
                  { days: 30, label: '٣٠ يوماً (جزء/يوم)' },
                  { days: 60, label: '٦٠ يوماً (١٠ صفحات/يوم)' },
                  { days: 90, label: '٩٠ يوماً (٧ صفحات/يوم)' }
                ].map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => setNewDays(item.days)}
                    className={`p-2.5 rounded-xl text-center text-xs border-2 font-bold transition ${
                      newDays === item.days
                        ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] border-[var(--theme-hero-accent)]'
                        : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="submit"
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold text-xs shadow-sm active:scale-95 transition"
              >
                حفظ وبدء الختمة
              </button>
            </div>
          </form>
        ) : (
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-sm sm:text-base text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-surah-title">
              جميع الختمات المسجلة ({toArabicDigits(khatmahs.length)})
            </h4>
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] border border-[var(--theme-hero-accent)]/55 text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
            >
              <Plus className="w-4 h-4 text-[var(--theme-hero-accent)]" />
              <span>إضافة ختمة جديدة</span>
            </button>
          </div>
        )}

        {/* قائمة الختمات */}
        <div className="space-y-3">
          {khatmahs.map((k) => {
            const isSelected = k.id === activeId;
            const pct = Math.min(100, Math.round((k.currentPage / 604) * 100));
            const isConfirmingDelete = pendingDeleteId === k.id;

            return (
              <div
                key={k.id}
                className={`p-4 rounded-2xl border-2 transition flex flex-wrap items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-[var(--theme-primary)] dark:border-[var(--theme-accent)] shadow-sm'
                    : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)]/60 border-[var(--theme-border)] dark:border-[var(--theme-border)] hover:border-[var(--theme-primary)]/45'
                }`}
              >
                <button
                  type="button"
                  aria-label={`اختيار ختمة ${k.title}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectActive(k.id)}
                  className="space-y-1 min-w-0 flex-1 min-h-12 text-right cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm sm:text-base text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] truncate">
                      {k.title}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] bg-[var(--theme-primary)] text-[var(--theme-hero-text)] px-2 py-0.5 rounded-md font-bold">
                        النشطة
                      </span>
                    )}
                    {k.isCompleted && (
                      <span className="text-[10px] bg-[var(--theme-primary)]/20 text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        تمت الختمة
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                    <span>
                      الصفحة:{' '}
                      <strong className="text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                        {toArabicDigits(k.currentPage)}
                      </strong>{' '}
                      من ٦٠٤
                    </span>
                    <span>•</span>
                    <span>الهدف: {toArabicDigits(k.targetDays)} يوماً</span>
                    <span>•</span>
                    <span className="text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] font-mono font-bold">
                      {toArabicDigits(pct)}٪
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToPage(k.currentPage);
                      onClose();
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold transition"
                  >
                    فتح المصحف
                  </button>

                  {khatmahs.length > 1 && (
                    <>
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(k.id)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[#A82A2A] text-white text-xs font-bold"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="min-h-[36px] px-2 py-1 rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-xs font-bold"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(k.id)}
                          className="p-2 rounded-xl text-[#A82A2A] dark:text-rose-300 hover:bg-[#A82A2A]/15 transition"
                          title="حذف الختمة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto border-t border-[var(--theme-border)] dark:border-[var(--theme-border)] bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
          <span>دعاء ختم القرآن الكريم متاح في قائمة الإجراءات عند بلوغ صفحة ٦٠٤</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold transition"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
