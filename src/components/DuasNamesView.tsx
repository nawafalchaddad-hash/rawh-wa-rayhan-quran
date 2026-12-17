import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpenCheck, Search } from 'lucide-react';
import { DESTINATIONS } from './destinationRegistry';
import duasData from '../../data/duas.json';
import asmaData from '../../data/asma-allah.json';

interface DuasNamesViewProps {
  initialTab: 'duas' | 'names';
  onBack: () => void;
}

interface Dua {
  category: string;
  title?: string;
  text: string;
  count: number;
  source: string;
  takhrij?: string;
  grade?: string;
  virtue: string;
  note?: string;
}

interface NameEvidence {
  type: string;
  text: string;
  source: string;
}

interface AllahName {
  order: number;
  name: string;
  meaning: string;
  evidence: NameEvidence[];
  established: boolean;
}

const categories = duasData.categories as { id: string; label: string }[];
const duas = duasData.duas as Dua[];
const names = asmaData.names as AllahName[];

/**
 * الخطوة 13: ربط الأدعية المأثورة وأسماء الله الحسنى بالواجهة.
 * البيانات من data/duas.json وdata/asma-allah.json كما هي دون حذف:
 * كل دعاء يعرض بمصدره المذكور، وكل اسم بمعناه وشاهده، مع التنبيه
 * الصريح على ما لم يثبت اسماً مستقلاً في نص صحيح.
 */
export const DuasNamesView: React.FC<DuasNamesViewProps> = ({ initialTab, onBack }) => {
  const [tab, setTab] = useState<'duas' | 'names'>(initialTab);
  // مزامنة التبويب عند التبديل من المزيد أو الرئيسية دون تصفير
  // بحث المستخدم أو بابه المختار (الخطوة الثانية، الدفعة الثانية).
  useEffect(() => { setTab(initialTab); }, [initialTab]);
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [openName, setOpenName] = useState<number | null>(null);

  const visibleDuas = useMemo(
    () =>
      duas.filter(
        (d) =>
          (category === 'all' || d.category === category) &&
          (query.trim() === '' ||
            [d.title, d.text, d.source, d.takhrij, d.grade, d.virtue, d.note]
              .filter(Boolean)
              .some((value) => value!.includes(query.trim())))
      ),
    [category, query]
  );

  const visibleNames = useMemo(
    () =>
      names.filter(
        (n) =>
          query.trim() === '' || n.name.includes(query.trim()) || n.meaning.includes(query.trim())
      ),
    [query]
  );

  const cardStyle: React.CSSProperties = {
    backgroundColor: 'var(--theme-surface)',
    borderColor: 'var(--theme-border)',
  };

  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 py-6" dir="rtl">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[42px] px-3 rounded-xl border flex items-center gap-2 text-sm font-semibold transition-colors active:scale-95 cursor-pointer rwr-focus"
        style={{ ...cardStyle, color: 'var(--theme-text)' }}
        aria-label="العودة إلى الرئيسية"
      >
        <ArrowRight className="w-4 h-4" />
        <span>عودة</span>
      </button>

      <div className="mt-6 flex items-center gap-3">
        {tab === 'duas' ? (
          <DESTINATIONS.duas.Icon className="w-7 h-7 shrink-0" />
        ) : (
          <DESTINATIONS.names.Icon className="w-7 h-7 shrink-0" />
        )}
        <h2 className="text-2xl font-bold" style={{ color: 'var(--theme-text)' }}>
          {tab === 'duas' ? 'الأدعية المأثورة' : 'أسماء الله الحسنى'}
        </h2>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2" role="tablist" aria-label="الأدعية والأسماء">
        {(
          [
            { id: 'duas', label: `الأدعية (${duas.length})` },
            { id: 'names', label: `الأسماء الحسنى (${names.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className="min-h-[44px] rounded-xl border text-sm font-bold cursor-pointer rwr-focus"
            style={{
              ...cardStyle,
              backgroundColor: tab === t.id ? 'var(--theme-primary-soft)' : 'var(--theme-surface)',
              color: tab === t.id ? 'var(--theme-primary-text)' : 'var(--theme-text)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <label
        className="mt-4 flex items-center gap-2 rounded-xl border px-3 min-h-[44px]"
        style={cardStyle}
      >
        <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-text-muted)' }} aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tab === 'duas' ? 'ابحث في الأدعية أو مصادرها' : 'ابحث في الأسماء أو معانيها'}
          className="flex-1 bg-transparent outline-none text-sm"
          style={{ color: 'var(--theme-text)' }}
          aria-label="بحث"
        />
      </label>

      {tab === 'duas' ? (
        <>
          <p className="mt-3 text-sm leading-7" style={{ color: 'var(--theme-text-muted)' }}>
            {duasData.note} مصدر كل دعاء مذكور تحته كما في البيانات، وحصن المسلم مرجع جامع
            لأبوابها.
          </p>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="أبواب الأدعية">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className="min-h-[38px] px-3 rounded-full border text-xs font-bold cursor-pointer rwr-focus"
              style={{
                ...cardStyle,
                backgroundColor: category === 'all' ? 'var(--theme-primary-soft)' : 'var(--theme-surface)',
                color: category === 'all' ? 'var(--theme-primary-text)' : 'var(--theme-text)',
              }}
            >
              الكل ({duas.length})
            </button>
            {categories.map((c) => {
              const count = duas.filter((d) => d.category === c.id).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className="min-h-[38px] px-3 rounded-full border text-xs font-bold cursor-pointer rwr-focus"
                  style={{
                    ...cardStyle,
                    backgroundColor: category === c.id ? 'var(--theme-primary-soft)' : 'var(--theme-surface)',
                    color: category === c.id ? 'var(--theme-primary-text)' : 'var(--theme-text)',
                  }}
                >
                  {c.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-4">
            {visibleDuas.length === 0 && (
              <p className="text-sm" style={{ color: 'var(--theme-text-muted)' }}>
                لا أدعية في هذا الباب حالياً، والباب باقٍ كما هو في البيانات.
              </p>
            )}
            {visibleDuas.map((dua, i) => (
              <article key={`${dua.category}-${i}`} className="rounded-2xl border p-4" style={cardStyle}>
                {dua.title && (
                  <h3 className="mb-2 text-sm font-bold" style={{ color: 'var(--theme-primary-text)' }}>
                    {dua.title}
                  </h3>
                )}
                <p
                  className="text-lg leading-loose font-medium whitespace-pre-line"
                  style={{ color: 'var(--theme-text)' }}
                >
                  {dua.text}
                </p>
                {dua.count > 1 && (
                  <span
                    className="inline-block mt-2 text-xs font-bold px-2.5 py-1 rounded-full border"
                    style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-primary-text)' }}
                  >
                    يكرر {dua.count} مرات
                  </span>
                )}
                {dua.virtue && (
                  <p className="mt-3 text-sm leading-7" style={{ color: 'var(--theme-text-muted)' }}>
                    {dua.virtue}
                  </p>
                )}
                <p
                  className="mt-3 text-xs leading-6 flex items-start gap-1.5"
                  style={{ color: 'var(--theme-accent-strong, var(--theme-primary))' }}
                >
                  <BookOpenCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>المصدر: {dua.source}</span>
                </p>
                {dua.takhrij && (
                  <p className="mt-1 text-xs leading-6" style={{ color: 'var(--theme-text-muted)' }}>
                    التخريج: {dua.takhrij}
                  </p>
                )}
                {dua.grade && (
                  <p className="mt-1 text-xs leading-6" style={{ color: 'var(--theme-text-muted)' }}>
                    الدرجة: {dua.grade}
                  </p>
                )}
                {(!dua.takhrij || !dua.grade) && (
                  <p
                    className="mt-2 rounded-lg border px-2.5 py-1.5 text-xs leading-6"
                    style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
                    role="note"
                  >
                    تنبيه توثيق: {!dua.takhrij && !dua.grade
                      ? 'التخريج التفصيلي والدرجة لم يوثقا بعد'
                      : !dua.takhrij
                        ? 'التخريج التفصيلي لم يوثق بعد'
                        : 'الدرجة لم توثق بعد'}{' '}
                    لهذا الدعاء في البيانات؛ يُكتفى بالمصدر أعلاه كما ورد، ولا يُنسب إليه رقم
                    أو حكم غير موثّق.
                  </p>
                )}
                {dua.note && (
                  <p
                    className="mt-2 rounded-lg border px-2.5 py-1.5 text-xs leading-6"
                    style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
                    role="note"
                  >
                    {dua.note}
                  </p>
                )}
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm leading-7" style={{ color: 'var(--theme-text-muted)' }}>
            {asmaData.note}
          </p>
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {visibleNames.map((n) => (
              <button
                key={n.order}
                type="button"
                onClick={() => setOpenName(openName === n.order ? null : n.order)}
                aria-expanded={openName === n.order}
                className="rounded-2xl border p-4 text-center cursor-pointer rwr-focus"
                style={{
                  ...cardStyle,
                  backgroundColor:
                    openName === n.order ? 'var(--theme-primary-soft)' : 'var(--theme-surface)',
                }}
              >
                <span className="block text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  {n.order}
                </span>
                <span
                  className="block mt-1 text-xl font-bold"
                  style={{ color: 'var(--theme-text-heading, var(--theme-text))' }}
                >
                  {n.name}
                </span>
                {!n.established && (
                  <span className="block mt-1 text-[11px] font-semibold" style={{ color: 'var(--theme-accent-strong, var(--theme-primary))' }}>
                    لم يثبت اسماً مستقلاً
                  </span>
                )}
              </button>
            ))}
          </div>

          {openName !== null &&
            (() => {
              const n = names.find((x) => x.order === openName);
              if (!n) return null;
              return (
                <article className="mt-5 rounded-2xl border p-4" style={cardStyle}>
                  <h3 className="text-xl font-bold" style={{ color: 'var(--theme-text)' }}>
                    {n.order}. {n.name}
                  </h3>
                  <p className="mt-2 text-sm leading-8" style={{ color: 'var(--theme-text)' }}>
                    {n.meaning}
                  </p>
                  {!n.established && (
                    <p className="mt-2 text-sm leading-7 font-semibold" style={{ color: 'var(--theme-accent-strong, var(--theme-primary))' }}>
                      تنبيه: هذا اللفظ في قائمة الترمذي، ولم يثبت اسماً مستقلاً لله بهذه الصيغة
                      في نص صحيح، فلا يدعى به على أنه اسم ثابت.
                    </p>
                  )}
                  <div className="mt-3 flex flex-col gap-2">
                    {n.evidence.map((e, i) => (
                      <p key={i} className="text-sm leading-7" style={{ color: 'var(--theme-text-muted)' }}>
                        {e.text}
                        {e.source ? ` — ${e.source}` : ''}
                      </p>
                    ))}
                  </div>
                </article>
              );
            })()}
        </>
      )}
    </div>
  );
};
