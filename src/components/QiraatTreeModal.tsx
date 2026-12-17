import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp, Check, Layers } from 'lucide-react';
import { IslamicOrnament, IslamicArch } from './IslamicIcons';
import { QIRAAT_TREE } from '../data/recitersData';
import { RiwayahItem } from '../types';

interface QiraatTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRiwayahId: string;
  onSelectRiwayah: (riwayah: RiwayahItem) => void;
}

export const QiraatTreeModal: React.FC<QiraatTreeModalProps> = ({
  isOpen,
  onClose,
  selectedRiwayahId,
  onSelectRiwayah
}) => {
  // Accordion expanded schools state - default Asim, Nafi, Ibn Kathir expanded
  const [expandedSchools, setExpandedSchools] = useState<Record<string, boolean>>({
    asim: true,
    nafi: true,
    ibnkathir: true,
    abuamr: false,
    hamza: false,
    kisai: false
  });

  if (!isOpen) return null;

  const toggleSchool = (schoolId: string) => {
    setExpandedSchools(prev => ({
      ...prev,
      [schoolId]: !prev[schoolId]
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div 
        role="dialog"
        aria-modal="true"
        data-dialog-variant="sheet"
        aria-label="القراءات العشر"
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[var(--theme-hero-bg)]/95 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/30 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-5 shadow-2xl max-h-[90vh] flex flex-col space-y-4 rwr-dialog-panel backdrop-blur-xl"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border)] dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--theme-hero-accent)]/15 border border-[var(--theme-accent)]/30 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[var(--theme-text)] dark:text-[var(--theme-hero-accent)]">
                قائمة القراءات والروايات القرآنية
              </h3>
              <p className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                شجرة الروايات المتواترة عن أئمة القراء العشرة، لكل قارئ راويان
              </p>
            </div>
          </div>
          <button
            data-dialog-close
            aria-label="إغلاق القراءات العشر"
            onClick={onClose}
            className="p-1 rounded-full text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] dark:hover:text-white hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative Subheader */}
        <div className="p-3 rounded-2xl bg-[var(--theme-hero-accent)]/10 border border-[var(--theme-accent)]/25 flex items-center gap-2 text-xs text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] leading-relaxed">
          <IslamicOrnament className="w-4 h-4 text-[var(--theme-accent-strong)] shrink-0" />
          <span>
            اختر الرواية القرآنية لتصفية تلاوات القراء وإظهار المصاحف الصوتية المعتمدة بهذه الرواية.
          </span>
        </div>

        {/* Tree List Container */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {QIRAAT_TREE.map((school) => {
            const isExpanded = expandedSchools[school.id];
            const hasActiveRiwayah = school.riwayahs.some(r => r.id === selectedRiwayahId);

            return (
              <div
                key={school.id}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  hasActiveRiwayah
                    ? 'border-[var(--theme-accent)]/80 bg-[var(--theme-hero-accent)]/5 shadow-sm'
                    : 'border-[var(--theme-border)] dark:border-white/10 bg-white/70 dark:bg-black/30'
                }`}
              >
                {/* School Header (Accordion Trigger) */}
                <button
                  onClick={() => toggleSchool(school.id)}
                  className="w-full p-3.5 flex items-center justify-between text-right hover:bg-black/5 dark:hover:bg-white/5 transition-colors group"
                >
                  <div className="flex items-center gap-2.5">
                    <IslamicArch className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                      hasActiveRiwayah ? 'text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)]' : 'text-[var(--theme-text-muted)]'
                    }`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs sm:text-sm text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">
                          {school.name}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--theme-surface-alt)]/60 dark:bg-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] font-mono">
                          {school.period}
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mt-0.5 line-clamp-1">
                        {school.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[var(--theme-text-muted)]">
                    <span className="text-[11px] font-mono hidden sm:inline">
                      ({school.riwayahs.length} روايات)
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {/* Sub-Branch: Riwayahs */}
                {isExpanded && (
                  <div className="p-2 pt-0 space-y-1.5 border-t border-[var(--theme-border)] dark:border-white/5 bg-[var(--theme-surface-alt)]/50 dark:bg-black/20">
                    {school.riwayahs.map((riwayah) => {
                      const isSelected = selectedRiwayahId === riwayah.id;

                      return (
                        <div
                          key={riwayah.id}
                          className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 group ${
                            isSelected
                              ? 'bg-[var(--theme-primary-soft)] dark:bg-[var(--theme-primary)]/40 border-[var(--theme-primary)] text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-soft)] shadow-sm'
                              : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)]/60 border-[var(--theme-border)] dark:border-white/5 hover:border-[var(--theme-accent)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'
                          }`}
                        >
                          <button
                            type="button"
                            aria-label={`اختيار رواية ${riwayah.name}`}
                            aria-current={isSelected ? 'true' : undefined}
                            onClick={() => { onSelectRiwayah(riwayah); onClose(); }}
                            className="flex items-center gap-2.5 flex-1 min-w-0 min-h-12 text-right cursor-pointer"
                          >
                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              isSelected
                                ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)]'
                                : 'bg-[var(--theme-surface-alt)] dark:bg-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] group-hover:bg-[var(--theme-accent-soft)] dark:group-hover:bg-[var(--theme-hero-accent)]/40 group-hover:text-[var(--theme-accent-strong)]'
                            }`}>
                              {isSelected ? <Check className="w-4 h-4" /> : '۞'}
                            </span>
                            <div className="text-right">
                              <div className="flex items-center gap-2">
                                <h4 className="font-extrabold text-xs">
                                  {riwayah.name}
                                </h4>
                                {isSelected && (
                                  <span className="text-[10px] bg-[var(--theme-primary)] text-[var(--theme-on-primary)] px-1.5 py-0.2 rounded font-bold">
                                    النشطة
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mt-0.5 line-clamp-1">
                                {riwayah.description}
                              </p>
                            </div>
                          </button>

                          <div className="shrink-0 flex items-center">
                            {isSelected ? (
                              <span className="w-6 h-6 rounded-full bg-[var(--theme-primary)] text-[var(--theme-on-primary)] flex items-center justify-center shadow-sm">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <button type="button" aria-label={`اختيار رواية ${riwayah.name}`} onClick={(e) => { e.stopPropagation(); onSelectRiwayah(riwayah); onClose(); }} className="min-h-12 px-3 rounded-lg text-[11px] font-bold bg-[var(--theme-surface-alt)] dark:bg-white/5 group-hover:bg-[var(--theme-hero-accent)] group-hover:text-[var(--theme-hero-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] transition-colors">
                                اختيار
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-[var(--theme-border)] dark:border-white/10 flex items-center justify-between">
          <span className="text-[11px] text-[var(--theme-text-muted)] font-mono">
            القراءات العشر المتواترة · الشاطبية والدرة، والنشر لابن الجزري مرجعاً
          </span>
          <button
            onClick={onClose}
            className="px-5 py-1.5 rounded-xl bg-[var(--theme-surface-alt)] dark:bg-white/10 hover:bg-[var(--theme-surface-alt)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] font-bold text-xs"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
