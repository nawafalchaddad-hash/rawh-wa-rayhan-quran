import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Headphones, Play, X } from 'lucide-react';
import { RECITERS_LIST } from '../data/recitersData';
import { getUnifiedBookmarks, MUSHAF_BOOKMARKS_EVENT, UnifiedBookmark } from '../utils/mushafBookmarks';
import {
  AUDIO_RESUME_CHANGED_EVENT,
  AudioResumeState,
  formatAudioTimestamp,
  getLastAudioResumeState,
} from '../utils/unifiedAudioEngine';
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

interface Props {
  currentPage: number;
  isPlaying: boolean;
  onNavigateToPage: (page: number, ayahNumber?: number, surahNumber?: number) => void;
  onResumeAudio: (state: AudioResumeState) => void;
}

/**
 * شريط الاستئناف الموحد: آخر موضع صوتي بالثانية من المحرك الموحد،
 * وعلامة من مصدر علامات المصحف الموحد نفسه (لا bookmarkStorage القديم).
 * لا يظهر الاستئناف إلا لقارئ موجود في كتالوج 245 وتتوفر عنده السورة،
 * حتى لا تُستعمل معرفات القائمة القديمة ولا يُشغَّل صوت قارئ آخر بصمت.
 */
export const AudioResumeBanner: React.FC<Props> = ({
  currentPage,
  isPlaying,
  onNavigateToPage,
  onResumeAudio,
}) => {
  const [resume, setResume] = useState<AudioResumeState | null>(() => getLastAudioResumeState());
  const [bookmark, setBookmark] = useState<UnifiedBookmark | null>(null);
  const [audioDismissed, setAudioDismissed] = useState(false);
  const [bookmarkDismissed, setBookmarkDismissed] = useState(false);

  useEffect(() => {
    const sync = () => {
      setResume(getLastAudioResumeState());
      setBookmark(
        getUnifiedBookmarks().find(
          (b) => b.source !== 'colored' && b.pageNumber !== currentPage
        ) || null
      );
    };
    sync();
    window.addEventListener(AUDIO_RESUME_CHANGED_EVENT, sync);
    window.addEventListener(MUSHAF_BOOKMARKS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(AUDIO_RESUME_CHANGED_EVENT, sync);
      window.removeEventListener(MUSHAF_BOOKMARKS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [currentPage]);

  const reciter = resume ? RECITERS_LIST.find((r) => r.id === resume.reciterId) : undefined;
  const surahAvailable =
    !!reciter && (!reciter.surahNumbers || reciter.surahNumbers.includes(resume!.surahNumber));
  const showAudio = Boolean(resume && reciter && surahAvailable && !isPlaying && !audioDismissed);
  const showBookmark = Boolean(bookmark && !bookmarkDismissed);
  if (!showAudio && !showBookmark) return null;

  return (
    <div dir="rtl" className="relative z-[45] w-full shrink-0 px-3 py-1.5" onTouchStart={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <div className="max-w-lg mx-auto space-y-1.5">
        {showAudio && resume && reciter && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--theme-hero-bg)]/95 border border-[var(--theme-hero-accent)]/55 text-[var(--theme-hero-text)] px-3 py-2 shadow-lg">
            <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm">
              <Headphones className="w-4 h-4 text-[var(--theme-accent-strong)] shrink-0" />
              <span className="truncate">
                <b className="text-[var(--theme-accent-strong)]">استئناف التلاوة:</b> {reciter.name} · سورة{' '}
                {resume.surahName} · ص {toArabicDigits(resume.pageNumber)}{' '}
                <span className="font-mono text-[11px]">{formatAudioTimestamp(resume.currentTime)}</span>
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => { onResumeAudio(resume); setAudioDismissed(true); }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--theme-hero-accent)] text-[var(--theme-text-heading)] font-bold text-xs cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" /> متابعة
              </button>
              <button type="button" aria-label="إخفاء شريط استئناف التلاوة" onClick={() => setAudioDismissed(true)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {showBookmark && bookmark && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--theme-surface)]/95 dark:bg-[var(--theme-hero-bg)]/95 border border-[var(--theme-hero-accent)]/55 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] px-3 py-2 shadow-lg">
            <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm">
              <Bookmark className="w-4 h-4 text-[var(--theme-primary-text)] shrink-0" style={bookmark.colorHex ? { color: bookmark.colorHex } : undefined} />
              <span className="truncate">
                <b>علامة التوقف:</b> {bookmark.title || `سورة ${bookmark.surahName}`} · صفحة{' '}
                {toArabicDigits(bookmark.pageNumber)}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onNavigateToPage(bookmark.pageNumber, bookmark.ayahNumberInSurah, bookmark.surahNumber);
                  setBookmarkDismissed(true);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-on-primary)] font-bold text-xs cursor-pointer"
              >
                انتقال <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button type="button" aria-label="إخفاء علامة التوقف" onClick={() => setBookmarkDismissed(true)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
