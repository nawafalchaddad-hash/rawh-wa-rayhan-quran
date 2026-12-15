import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import {
  LicensedHadithBookId,
  LicensedHadithPack,
  loadLicensedHadithPack,
} from '../services/licensedHadithService';
import { normalizeArabicForSearch } from '../services/roohHadithService';

const PAGE_SIZE = 10;

/**
 * قارئ حزمة متون مرخصة منزّلة على الجهاز: يقرأ من الكاش فيعمل دون
 * إنترنت. يعرض نسبة المصدر وترخيصه وبيان التغييرات، ويعلن أن الحزمة
 * بترقيم مصدرها بلا أبواب ولا درجات، وأن الدرجات والأبواب بانتظار
 * إذن أصحابها وتضاف طبقة مستقلة لاحقاً دون إعادة بناء.
 */
export const LicensedHadithReader: React.FC<{ bookId: LicensedHadithBookId }> = ({ bookId }) => {
  const [pack, setPack] = useState<LicensedHadithPack | null>(null);
  const [fromDevice, setFromDevice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    setPack(null);
    setError(null);
    setQuery('');
    setPage(1);
    loadLicensedHadithPack(bookId, controller.signal)
      .then(({ pack: loaded, fromDeviceCache }) => {
        if (controller.signal.aborted) return;
        setPack(loaded);
        setFromDevice(fromDeviceCache);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? `تعذّر فتح الحزمة: ${err.message}`
            : 'تعذّر فتح الحزمة على هذا الجهاز'
        );
      });
    return () => controller.abort();
  }, [bookId]);

  const filtered = useMemo(() => {
    if (!pack) return [];
    const q = normalizeArabicForSearch(query);
    if (!q) return pack.records;
    if (/^\d+$/.test(q)) return pack.records.filter((r) => String(r.n).startsWith(q));
    const tokens = q.split(' ').filter(Boolean);
    return pack.records.filter((r) => {
      const hay = normalizeArabicForSearch(`${r.text} ${r.n}`);
      return tokens.every((t) => hay.includes(t));
    });
  }, [pack, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (error) return <p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{error}</p>;
  if (!pack) {
    return (
      <p className="text-xs flex items-center gap-2 text-[#4A5D52] dark:text-[#B8B3A6]">
        <Loader2 className="w-4 h-4 animate-spin" /> جارٍ فتح الحزمة من جهازك…
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      <p className="text-[11px] leading-relaxed text-[#4A5D52] dark:text-[#B8B3A6]">
        {pack.book.titleAr}: {pack.book.recordCount.toLocaleString('ar-EG')} حديثاً
        {fromDevice ? '، مقروءة من جهازك وتعمل دون إنترنت' : ''}. {pack.source.attribution}.
        {' '}الترخيص: {pack.source.license}
        {pack.source.doi ? `، DOI: ${pack.source.doi}` : ''}، الإصدار: {pack.source.version}.
        {' '}بيان التغييرات: {pack.source.changes}
        {' '}الحزمة بترقيم مصدرها بلا أبواب ولا درجات؛ الدرجات والأبواب بانتظار إذن أصحابها
        أو مصدر مرخّص وتضاف لاحقاً دون إعادة بناء، وكتب التطبيق الحالية باقية كما هي دون حذف.
      </p>
      <div className="relative">
        <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#4A5D52] dark:text-[#B8B3A6]" />
        <input
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          placeholder="ابحث في متون هذه الحزمة أو برقم المصدر…"
          className="w-full min-h-[40px] rounded-xl border pr-9 pl-9 py-2 text-xs bg-white dark:bg-[#0F2E26] border-[#D8D1C0] dark:border-[#243B34] text-[#0F2E26] dark:text-[#F6F2E9]"
        />
        {query && (
          <button type="button" aria-label="مسح البحث" onClick={() => { setQuery(''); setPage(1); }}
            className="w-7 h-7 rounded-lg flex items-center justify-center absolute left-1 top-1/2 -translate-y-1/2">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <p className="text-[11px] font-bold text-[#047857] dark:text-[#D4AF47]">
        {filtered.length.toLocaleString('ar-EG')} نتيجة · صفحة {safePage.toLocaleString('ar-EG')} من {totalPages.toLocaleString('ar-EG')}
      </p>
      <div className="space-y-2 max-h-[50vh] overflow-y-auto pl-1">
        {visible.map((rec, i) => (
          <article key={`${rec.n}-${i}`} className="p-3 rounded-xl bg-white/80 dark:bg-[#0F2E26]/80 border border-[#D8D1C0] dark:border-[#243B34]">
            <div className="text-[11px] font-bold text-[#047857] dark:text-[#D4AF47] mb-1">
              {pack.book.titleAr} · رقم المصدر {rec.n.toLocaleString('ar-EG')}
              {rec.chapter ? ` · ${rec.chapter}` : ''}
              {rec.grade ? ` · الحكم: ${rec.grade}` : ''}
            </div>
            <p className="text-sm leading-loose text-[#1C1B18] dark:text-[#F6F2E9]">{rec.text}</p>
          </article>
        ))}
        {visible.length === 0 && (
          <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6]">لا نتائج مطابقة في هذه الحزمة.</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}
          className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 disabled:opacity-50 text-xs font-bold">السابق</button>
        <button type="button" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}
          className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 disabled:opacity-50 text-xs font-bold">التالي</button>
      </div>
    </div>
  );
};
