import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  Share2,
  Download,
  Copy,
  Check,
  BookOpen,
  Scroll,
  Heart,
  Sun,
  ArrowRight,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { RuhCardEmblem } from './RuhCardEmblem';
import { getUnifiedQuranData } from '../utils/quranDataProvider';
import {
  APP_CARD_FOOTER_NAME,
  APP_CARD_FOOTER_TAGLINE,
  APP_CARD_LOGO_SRC,
  AYAH_CARD_REFERENCES,
  ShareCardCategory,
  ShareCardItem,
  buildAyahCardItem,
  buildDedicationCardItem,
  buildHadithCardItems,
  buildZikrCardItems,
  formatShareCardText,
  shareCardFooterLink,
} from '../utils/shareStudioCards';

export type { ShareCardCategory };
export type ShareCardTheme = 'emerald' | 'ivory' | 'night';
export type ShareCardAspect = 'square' | 'story';

interface ShareStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: ShareCardCategory;
  /** فتح سياقي: حديث محدد من مختارات المكتبة */
  initialHadithId?: string | null;
  /** فتح سياقي: ذكر محدد من عرض الأذكار */
  initialZikrId?: string | null;
}

const CATEGORIES: { id: ShareCardCategory; label: string; icon: typeof BookOpen }[] = [
  { id: 'ayah', label: 'آية قرآنية', icon: BookOpen },
  { id: 'hadith', label: 'حديث نبوي', icon: Scroll },
  { id: 'zikr', label: 'ذكر ودعاء', icon: Sun },
  { id: 'dedication', label: 'بطاقة الإهداء', icon: Heart },
];

const THEMES: { id: ShareCardTheme; label: string }[] = [
  { id: 'emerald', label: 'زمردي ملكي' },
  { id: 'ivory', label: 'رقّ عاجي' },
  { id: 'night', label: 'ليلي مذهّب' },
];

/** انتظار جاهزية الخطوط قبل الرسم؛ خط المصحف للآية حصراً */
async function ensureCardFontsReady(item: ShareCardItem): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const loads: Promise<unknown>[] = [
    document.fonts.load('700 34px Cairo'),
    document.fonts.load('700 46px Amiri'),
  ];
  if (item.bodyFont === 'uthmani') {
    loads.push(document.fonts.load('54px UthmanicHafs', item.body));
  }
  await Promise.all(loads);
  await document.fonts.ready;
  if (
    item.bodyFont === 'uthmani' &&
    !document.fonts.check('54px UthmanicHafs', item.body)
  ) {
    throw new Error('خط المصحف العثماني غير جاهز بعد');
  }
}

/** تحميل شعار التطبيق مرة واحدة لرسمه في تذييل البطاقة */
let appLogoPromise: Promise<HTMLImageElement> | null = null;
function loadAppLogo(): Promise<HTMLImageElement> {
  if (!appLogoPromise) {
    appLogoPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        appLogoPromise = null;
        reject(new Error('تعذّر تحميل شعار التطبيق'));
      };
      img.src = APP_CARD_LOGO_SRC;
    });
  }
  return appLogoPromise;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export const ShareStudioModal: React.FC<ShareStudioModalProps> = ({
  isOpen,
  onClose,
  initialCategory = 'ayah',
  initialHadithId,
  initialZikrId,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<ShareCardCategory>(initialCategory);
  const [selectedTheme, setSelectedTheme] = useState<ShareCardTheme>('emerald');
  const [selectedAspect, setSelectedAspect] = useState<ShareCardAspect>('square');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [selectorSearch, setSelectorSearch] = useState<string>('');
  const [ayahItems, setAyahItems] = useState<ShareCardItem[] | null>(null);
  const [ayahLoadError, setAyahLoadError] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const hadithItems = useMemo(() => buildHadithCardItems(), []);
  const zikrItems = useMemo(() => buildZikrCardItems(), []);
  const dedicationItems = useMemo(() => [buildDedicationCardItem()], []);

  const itemsForCategory = useCallback(
    (category: ShareCardCategory): ShareCardItem[] => {
      if (category === 'ayah') return ayahItems ?? [];
      if (category === 'hadith') return hadithItems;
      if (category === 'zikr') return zikrItems;
      return dedicationItems;
    },
    [ayahItems, hadithItems, zikrItems, dedicationItems]
  );

  // فتح الاستوديو: القسم والمحتوى السياقي، وتصفير الحالة والتنبيهات
  useEffect(() => {
    if (!isOpen) return;
    setSelectedCategory(initialCategory);
    setSelectorSearch('');
    setStatusNotice(null);
    setCopiedText(false);
    if (initialCategory === 'hadith' && initialHadithId) {
      setSelectedItemId(`hadith-${initialHadithId}`);
    } else if (initialCategory === 'zikr' && initialZikrId) {
      setSelectedItemId(`zikr-${initialZikrId}`);
    } else {
      setSelectedItemId('');
    }
  }, [isOpen, initialCategory, initialHadithId, initialZikrId]);

  // نصوص الآيات من quran.json المصدّق حصراً؛ عند الفشل تنبيه صريح
  // ولا نص بديل مكتوب يدوياً
  useEffect(() => {
    if (!isOpen || ayahItems !== null) return;
    let cancelled = false;
    getUnifiedQuranData()
      .then((quran) => {
        if (cancelled) return;
        const items = AYAH_CARD_REFERENCES.map((ref) =>
          buildAyahCardItem(quran, ref)
        ).filter((item): item is ShareCardItem => item !== null);
        if (items.length === 0) {
          setAyahLoadError('تعذّر تحميل بيانات المصحف حالياً. اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة');
        }
        setAyahItems(items);
      })
      .catch(() => {
        if (!cancelled) {
          setAyahItems([]);
          setAyahLoadError('تعذّر تحميل بيانات المصحف حالياً. اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, ayahItems]);

  const categoryItems = itemsForCategory(selectedCategory);
  const filteredItems = useMemo(() => {
    const q = selectorSearch.trim();
    if (!q) return categoryItems;
    return categoryItems.filter(
      (item) =>
        item.selectorLabel.includes(q) ||
        item.body.includes(q) ||
        item.sourceLines.some((line) => line.includes(q))
    );
  }, [categoryItems, selectorSearch]);

  const activeItem: ShareCardItem | null =
    categoryItems.find((item) => item.id === selectedItemId) ||
    filteredItems[0] ||
    categoryItems[0] ||
    null;

  // رسم البطاقة: انتظار الخطوط، وتصغير النص تلقائياً حتى يسع المقاس
  useEffect(() => {
    if (!isOpen || !canvasRef.current || !activeItem) return;
    let cancelled = false;
    setIsRendering(true);

    (async () => {
      let appLogo: HTMLImageElement;
      try {
        [, appLogo] = await Promise.all([
          ensureCardFontsReady(activeItem),
          loadAppLogo(),
        ]);
      } catch {
        if (!cancelled) {
          setIsRendering(false);
          setStatusNotice({
            kind: 'error',
            text: 'تعذّر تجهيز خط البطاقة أو شعار التطبيق حالياً، أعد المحاولة بعد لحظات',
          });
        }
        return;
      }
      if (cancelled || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsRendering(false);
        setStatusNotice({ kind: 'error', text: 'تعذّر رسم البطاقة في هذا المتصفح' });
        return;
      }

      const width = 1080;
      const height = selectedAspect === 'story' ? 1920 : 1080;
      canvas.width = width;
      canvas.height = height;

      const palette =
        selectedTheme === 'ivory'
          ? {
              bgStart: '#F6F2E9',
              bgEnd: '#EDE6D0',
              border: '#059669',
              accent: '#059669',
              textMain: '#0F2E26',
              textSub: '#41574B',
            }
          : selectedTheme === 'night'
            ? {
                bgStart: '#0A261C',
                bgEnd: '#061510',
                border: '#C59B27',
                accent: '#C59B27',
                textMain: '#F6F2E9',
                textSub: '#D8D1C0',
              }
            : {
                bgStart: '#0F2E26',
                bgEnd: '#0A261C',
                border: '#C59B27',
                accent: '#C59B27',
                textMain: '#F6F2E9',
                textSub: '#D8D1C0',
              };

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, palette.bgStart);
      grad.addColorStop(1, palette.bgEnd);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(48, 48, width - 96, height - 96);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(66, 66, width - 132, height - 132);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      const headerY = selectedAspect === 'story' ? 240 : 175;
      ctx.fillStyle = palette.accent;
      ctx.font = 'bold 34px Cairo, sans-serif';
      ctx.fillText(activeItem.header, width / 2, headerY);

      ctx.beginPath();
      ctx.moveTo(width / 2 - 160, headerY + 40);
      ctx.lineTo(width / 2 + 160, headerY + 40);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      // منطقة المتن والمصدر المتاحة بين الترويسة وتذييل الهوية:
      // التذييل محجوز كاملاً (شعار واسم ورابط) فلا يفيض النص عليه
      // في المقاسين، والسمات الثلاث ألوان فقط بهندسة واحدة
      const footerTop = height - (selectedAspect === 'story' ? 170 : 150);
      const bodyBottomLimit = footerTop - 28;
      const bodyTop = headerY + 90;
      const maxLineWidth = width - 220;
      const bodyFontFamily =
        activeItem.bodyFont === 'uthmani'
          ? '"UthmanicHafs", serif'
          : '"Amiri", serif';

      // تصغير تلقائي: أكبر حجم يسع فيه المتن والمصدر معاً
      let bodyFontSize = activeItem.bodyFont === 'uthmani' ? 56 : 50;
      let bodyLines: string[] = [];
      let sourceFontSize = 30;
      let sourceLines: string[] = [];
      for (; bodyFontSize >= 22; bodyFontSize -= 2) {
        ctx.font = `bold ${bodyFontSize}px ${bodyFontFamily}`;
        bodyLines = wrapLines(ctx, activeItem.body, maxLineWidth);
        sourceFontSize = Math.max(18, Math.min(30, bodyFontSize - 16));
        ctx.font = `bold ${sourceFontSize}px Cairo, sans-serif`;
        sourceLines = activeItem.sourceLines.flatMap((line) =>
          wrapLines(ctx, line, maxLineWidth)
        );
        if (activeItem.note) {
          sourceLines = [
            ...sourceLines,
            ...wrapLines(ctx, activeItem.note, maxLineWidth),
          ];
        }
        const needed =
          bodyLines.length * bodyFontSize * 1.85 +
          50 +
          sourceLines.length * sourceFontSize * 1.55;
        if (bodyTop + needed <= bodyBottomLimit) break;
      }

      const bodyLineHeight = bodyFontSize * 1.85;
      const sourceLineHeight = sourceFontSize * 1.55;
      const totalHeight =
        bodyLines.length * bodyLineHeight + 50 + sourceLines.length * sourceLineHeight;
      let y = bodyTop + Math.max(0, (bodyBottomLimit - bodyTop - totalHeight) / 2) + bodyFontSize;

      ctx.fillStyle = palette.textMain;
      ctx.font = `bold ${bodyFontSize}px ${bodyFontFamily}`;
      for (const line of bodyLines) {
        ctx.fillText(line, width / 2, y);
        y += bodyLineHeight;
      }

      y += 50 - bodyLineHeight + sourceFontSize;
      ctx.fillStyle = palette.accent;
      ctx.font = `bold ${sourceFontSize}px Cairo, sans-serif`;
      for (const line of sourceLines) {
        ctx.fillText(line, width / 2, y);
        y += sourceLineHeight;
      }

      // تذييل الهوية على الصورة نفسها: شعار التطبيق واسمه ورابطه،
      // فتنتشر البطاقة وحدها بمصدرها. بطاقة الإهداء تبقى بصيغتها
      // المعتمدة، واسم التطبيق هنا في التذييل فقط
      ctx.beginPath();
      ctx.moveTo(width / 2 - 220, footerTop);
      ctx.lineTo(width / 2 + 220, footerTop);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      const footerLink = shareCardFooterLink(
        activeItem,
        typeof window !== 'undefined' ? window.location.origin : ''
      );
      const footerName = `${APP_CARD_FOOTER_NAME} | ${APP_CARD_FOOTER_TAGLINE}`;
      const logoSize = selectedAspect === 'story' ? 70 : 62;
      const logoY = footerTop + (selectedAspect === 'story' ? 16 : 12);

      // قياس نص التذييل وتصغير خط الرابط حتى يسع مهما طال النطاق
      ctx.font = 'bold 30px Cairo, sans-serif';
      const nameWidth = ctx.measureText(footerName).width;
      let linkFontSize = 24;
      ctx.font = `${linkFontSize}px Cairo, sans-serif`;
      while (
        footerLink &&
        ctx.measureText(footerLink).width > maxLineWidth - logoSize - 40 &&
        linkFontSize > 14
      ) {
        linkFontSize -= 2;
        ctx.font = `${linkFontSize}px Cairo, sans-serif`;
      }
      const linkWidth = footerLink ? ctx.measureText(footerLink).width : 0;
      const footerTextWidth = Math.max(nameWidth, linkWidth);
      const footerGroupWidth = logoSize + 18 + footerTextWidth;
      const footerGroupX = (width - footerGroupWidth) / 2;
      const footerTextCenterX = footerGroupX + footerTextWidth / 2;
      const logoX = footerGroupX + footerTextWidth + 18;

      // الشعار دائرته في رسمه وما حولها شفاف، فيُرسم كما هو بلا قص أو إطار دائري مكرر
      ctx.drawImage(appLogo, logoX, logoY, logoSize, logoSize);

      ctx.direction = 'rtl';
      ctx.fillStyle = palette.textMain;
      ctx.font = 'bold 30px Cairo, sans-serif';
      ctx.fillText(footerName, footerTextCenterX, footerTop + 40);
      if (footerLink) {
        ctx.direction = 'ltr';
        ctx.fillStyle = palette.textSub;
        ctx.font = `${linkFontSize}px Cairo, sans-serif`;
        ctx.fillText(footerLink, footerTextCenterX, footerTop + 74);
        ctx.direction = 'rtl';
      }

      if (!cancelled) setIsRendering(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeItem, selectedTheme, selectedAspect]);

  if (!isOpen) return null;

  const getShareText = () =>
    activeItem
      ? formatShareCardText(
          activeItem,
          typeof window !== 'undefined' ? window.location.origin : ''
        )
      : '';

  const handleCopyText = async () => {
    if (!activeItem) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(getShareText());
      setCopiedText(true);
      setStatusNotice({ kind: 'success', text: 'تم نسخ النص الموثق إلى الحافظة بنجاح' });
      setTimeout(() => setCopiedText(false), 2500);
    } catch {
      setStatusNotice({
        kind: 'error',
        text: 'تعذّر النسخ في هذا المتصفح، انسخ النص من معاينة المصدر أسفل البطاقة',
      });
    }
  };

  const canvasBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      if (!canvasRef.current) return resolve(null);
      canvasRef.current.toBlob(resolve, 'image/png');
    });

  const handleDownloadCard = async () => {
    if (!activeItem) return;
    try {
      const blob = await canvasBlob();
      if (!blob) throw new Error('canvas blob unavailable');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `ruh-wa-rayhan-${activeItem.id}-${selectedAspect}.png`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusNotice({
        kind: 'success',
        text: `تم تنزيل بطاقة النشر (${selectedAspect === 'story' ? '9:16' : '1:1'}) بصيغة PNG بنجاح`,
      });
    } catch {
      setStatusNotice({ kind: 'error', text: 'تعذّر تنزيل البطاقة، أعد المحاولة' });
    }
  };

  const handleShareCard = async () => {
    if (!activeItem) return;
    const shareText = getShareText();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const blob = await canvasBlob();
        if (blob) {
          const file = new File([blob], `ruh-wa-rayhan-${activeItem.id}.png`, {
            type: 'image/png',
          });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ title: activeItem.header, text: shareText, files: [file] });
            setStatusNotice({ kind: 'success', text: 'تمت مشاركة البطاقة المصورة بنجاح' });
            return;
          }
        }
        await navigator.share({ title: activeItem.header, text: shareText });
        setStatusNotice({ kind: 'success', text: 'تمت مشاركة نص البطاقة بنجاح' });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          setStatusNotice({ kind: 'error', text: 'أُلغيت المشاركة، لم يُرسل شيء' });
          return;
        }
        setStatusNotice({
          kind: 'error',
          text: 'تعذّرت المشاركة المباشرة، جرّب تنزيل الصورة أو نسخ النص',
        });
        return;
      }
    }
    setStatusNotice({
      kind: 'error',
      text: 'المشاركة المباشرة غير متاحة في هذا المتصفح، نُسخ النص بدلاً منها',
    });
    await handleCopyText();
  };

  const actionsDisabled = !activeItem || isRendering;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)] text-[var(--theme-text)] dark:text-[var(--theme-hero-text)] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-labelledby="share-studio-title"
    >
      <header className="sticky top-0 z-30 px-3 sm:px-6 py-3 bg-[var(--theme-hero-bg)]/95 dark:bg-[var(--theme-hero-bg)]/95 backdrop-blur-md border-b border-[var(--theme-border)] shadow-md text-[var(--theme-hero-text)]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 border border-[var(--theme-border)]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[var(--theme-text-muted)]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="share-studio" size="sm" />

            <div className="min-w-0 flex-1">
              <h2 id="share-studio-title" className="text-sm sm:text-base font-bold truncate">
                استوديو النشر والمشاركة الدعوية
              </h2>
              <p className="text-[11px] text-[var(--theme-text-muted)] truncate">
                بطاقات الآيات والأحاديث والأذكار والإهداء من مصادر التطبيق الموثقة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-[var(--theme-text-muted)] hover:text-red-300 bg-white/10 hover:bg-[#A82A2A]/25 flex items-center justify-center transition shrink-0 rwr-focus"
            data-dialog-close
            aria-label="إغلاق استوديو النشر"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {statusNotice && (
          <div
            role={statusNotice.kind === 'error' ? 'alert' : 'status'}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
              statusNotice.kind === 'error'
                ? 'bg-[#A82A2A] text-white'
                : 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)]'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {statusNotice.kind === 'error' && <AlertTriangle className="w-4 h-4 shrink-0" />}
              {statusNotice.text}
            </span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="underline shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* اختيار نوع المحتوى */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedItemId('');
                  setSelectorSearch('');
                  setStatusNotice(null);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                  isSelected
                    ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-[var(--theme-border)] shadow-sm'
                    : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* منتقي محتوى حقيقي داخل القسم */}
        <div className="space-y-2">
          <label htmlFor="share-studio-selector" className="text-xs font-bold block">
            اختر المحتوى من مصدره الموثق
          </label>
          {selectedCategory !== 'dedication' && (
            <div className="relative">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                type="search"
                value={selectorSearch}
                onChange={(e) => setSelectorSearch(e.target.value)}
                placeholder="ابحث في محتوى هذا القسم…"
                aria-label="البحث في محتوى قسم البطاقة"
                className="w-full min-h-[44px] pr-9 pl-3 rounded-xl border bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)] border-[var(--theme-border)] dark:border-[var(--theme-border)] text-sm rwr-focus"
              />
            </div>
          )}
          <select
            id="share-studio-selector"
            data-testid="share-studio-selector"
            value={activeItem?.id ?? ''}
            onChange={(e) => {
              setSelectedItemId(e.target.value);
              setStatusNotice(null);
            }}
            disabled={categoryItems.length === 0}
            className="w-full min-h-[44px] px-3 rounded-xl border bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)] border-[var(--theme-border)] dark:border-[var(--theme-border)] text-sm rwr-focus disabled:opacity-50"
          >
            {filteredItems.length === 0 && (
              <option value="">
                {selectedCategory === 'ayah' && ayahItems === null
                  ? 'جارٍ تحميل بيانات المصحف…'
                  : 'لا محتوى مطابقاً'}
              </option>
            )}
            {filteredItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.selectorLabel}
              </option>
            ))}
          </select>
          {selectedCategory === 'ayah' && ayahLoadError && (
            <p role="alert" className="text-xs font-bold text-[#A82A2A] dark:text-red-300">
              {ayahLoadError}
            </p>
          )}
        </div>

        {/* خيارات المظهر والأبعاد */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--theme-surface)]/80 dark:bg-[var(--theme-hero-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-border)]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold">لون البطاقة:</span>
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTheme(t.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  selectedTheme === t.id
                    ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-text-muted)] border-[var(--theme-border)]'
                    : 'bg-white/70 dark:bg-[var(--theme-hero-bg)]/50 border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold">المقاس:</span>
            <button
              type="button"
              onClick={() => setSelectedAspect('square')}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                selectedAspect === 'square'
                  ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-[var(--theme-border)]'
                  : 'bg-white/70 dark:bg-[var(--theme-hero-bg)]/50 border-transparent'
              }`}
            >
              مربع (1:1)
            </button>
            <button
              type="button"
              onClick={() => setSelectedAspect('story')}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                selectedAspect === 'story'
                  ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-[var(--theme-border)]'
                  : 'bg-white/70 dark:bg-[var(--theme-hero-bg)]/50 border-transparent'
              }`}
            >
              قصة / حالة (9:16)
            </button>
          </div>
        </div>

        {/* معاينة حية للبطاقة */}
        <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-black/10 dark:bg-black/30 border border-[var(--theme-border)]">
          {activeItem ? (
            <canvas
              ref={canvasRef}
              data-testid="share-studio-canvas"
              className={`rounded-2xl shadow-xl border border-[var(--theme-border)]/55 ${
                selectedAspect === 'story' ? 'max-h-[340px] w-auto' : 'max-h-[290px] w-auto'
              }`}
            />
          ) : (
            <p className="text-sm font-bold py-10">
              {selectedCategory === 'ayah' && ayahItems === null
                ? 'جارٍ تحميل بيانات المصحف…'
                : 'لا بطاقة متاحة في هذا القسم حالياً'}
            </p>
          )}
          {isRendering && activeItem && (
            <p className="text-[11px] mt-2 opacity-70">جارٍ تجهيز خط البطاقة ورسمها…</p>
          )}
        </div>

        {/* عزو البطاقة وتنبيهها ظاهراً قبل النشر */}
        {activeItem && (
          <div className="p-3.5 rounded-2xl bg-[var(--theme-surface)]/80 dark:bg-[var(--theme-hero-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-xs leading-relaxed space-y-1">
            <p className="font-bold">مصدر هذه البطاقة:</p>
            {activeItem.sourceLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {activeItem.note && (
              <p role="note" className="font-bold text-[#A82A2A] dark:text-red-300">
                {activeItem.note}
              </p>
            )}
          </div>
        )}

        {/* أزرار الإجراءات الصريحة */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleShareCard}
            disabled={actionsDisabled}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-95 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 text-[var(--theme-text-muted)]" />
            <span>مشاركة البطاقة الآن</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCard}
            disabled={actionsDisabled}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border border-[var(--theme-border)]/55 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[var(--theme-text-muted)]" />
            <span>تنزيل كصورة (PNG)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            disabled={actionsDisabled}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)] text-[var(--theme-text)] dark:text-[var(--theme-hero-text)] border border-[var(--theme-border)] dark:border-[var(--theme-border)]/40 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50"
          >
            {copiedText ? (
              <>
                <Check className="w-4 h-4 text-[var(--theme-text-muted)]" />
                <span>تم نسخ النص</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>نسخ النص الموثق</span>
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
};
