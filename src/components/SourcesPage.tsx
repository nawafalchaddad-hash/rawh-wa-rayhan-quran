import React from 'react';
import { ArrowRight, BookOpenCheck, ShieldCheck } from 'lucide-react';
import manifest from '../../data/manifest.json';
import {
  TANZIL_COPYRIGHT_NOTICE,
  TANZIL_SOURCE_URL,
} from '../data/tanzilNotice';

interface SourcesPageProps {
  onBack: () => void;
}

interface ManifestSection {
  id: string;
  name: string;
  currentSource: string;
  plannedApprovedSource: string;
  version: string | null;
  url: string | null;
  license: string;
  status: string;
  approvedAt: string | null;
  notes: string;
}

const sections = (manifest as { sections: ManifestSection[] }).sections;

/**
 * صفحة «المصادر والتراخيص»: تعرض سجل المصادر data/manifest.json كما هو.
 * كل قسم يبقى «غير مصدّق بعد» حتى تتم مقابلته بمصدره المعتمد في خطوته
 * من الخطة الإصلاحية، فتُحدّث حالته وتاريخ اعتماده في السجل.
 */
export const SourcesPage: React.FC<SourcesPageProps> = ({ onBack }) => {
  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 py-6" dir="rtl">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[42px] px-3 rounded-xl border flex items-center gap-2 text-sm font-semibold transition-colors active:scale-95 cursor-pointer rwr-focus"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-text)',
        }}
        aria-label="العودة إلى الرئيسية"
      >
        <ArrowRight className="w-4 h-4" />
        <span>عودة</span>
      </button>

      <div className="mt-6 flex items-center gap-3">
        <BookOpenCheck
          className="w-7 h-7 shrink-0"
          style={{ color: 'var(--theme-primary-text)' }}
          aria-hidden="true"
        />
        <h2
          className="text-2xl font-bold"
          style={{ color: 'var(--theme-text)' }}
        >
          المصادر والتراخيص
        </h2>
      </div>

      <p
        className="mt-3 text-sm leading-7"
        style={{ color: 'var(--theme-muted, var(--theme-text))' }}
      >
        كل قسم في التطبيق موثّق هنا بمصدره الحالي والمصدر المعتمد الذي سيُصدَّق
        عليه وترخيصه. الحالة «غير مصدّق بعد» تعني أن المقابلة مع المصدر
        المعتمد لم تتم بعد، وهي جارية خطوة خطوة دون إلغاء أي ميزة.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        {sections.map((section) => (
          <article
            key={section.id}
            className="rounded-2xl border p-4"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3
                className="text-base font-bold"
                style={{ color: 'var(--theme-text)' }}
              >
                {section.name}
              </h3>
              <span
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border"
                style={{
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong, var(--theme-primary))',
                }}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {section.status}
                {section.approvedAt ? ` — ${section.approvedAt}` : ''}
              </span>
            </div>

            <dl
              className="mt-3 text-sm leading-7"
              style={{ color: 'var(--theme-text)' }}
            >
              <div>
                <dt className="font-semibold inline">المصدر الحالي: </dt>
                <dd className="inline">{section.currentSource}</dd>
              </div>
              <div>
                <dt className="font-semibold inline">المصدر المعتمد: </dt>
                <dd className="inline">
                  {section.url ? (
                    <a
                      href={section.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                      style={{ color: 'var(--theme-primary-text)' }}
                    >
                      {section.plannedApprovedSource}
                    </a>
                  ) : (
                    section.plannedApprovedSource
                  )}
                </dd>
              </div>
              {section.version && (
                <div>
                  <dt className="font-semibold inline">الإصدار: </dt>
                  <dd className="inline">{section.version}</dd>
                </div>
              )}
              <div>
                <dt className="font-semibold inline">الترخيص: </dt>
                <dd className="inline">{section.license}</dd>
              </div>
              {section.notes && (
                <div>
                  <dt className="font-semibold inline">ملاحظة: </dt>
                  <dd className="inline">{section.notes}</dd>
                </div>
              )}
            </dl>

            {section.id === 'quran' && (
              <div className="mt-4">
                <h4
                  className="text-sm font-bold"
                  style={{ color: 'var(--theme-text)' }}
                >
                  إشعار حقوق Tanzil الكامل
                </h4>
                <p
                  className="mt-1 text-sm leading-7"
                  style={{ color: 'var(--theme-muted, var(--theme-text))' }}
                >
                  نص القرآن من مشروع Tanzil، ويُعرض إشعار حقوقه كاملاً
                  كما تشترط شروط استعماله، مع رابط مصدره الرسمي:{' '}
                  <a
                    href={TANZIL_SOURCE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                    style={{ color: 'var(--theme-primary-text)' }}
                  >
                    tanzil.net
                  </a>
                </p>
                <pre
                  dir="ltr"
                  className="mt-2 overflow-x-auto rounded-xl border p-3 text-left text-[11px] leading-5 whitespace-pre"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-text)',
                  }}
                >
                  {TANZIL_COPYRIGHT_NOTICE}
                </pre>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
