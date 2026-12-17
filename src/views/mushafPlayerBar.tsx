import React, { Dispatch, SetStateAction } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  unifiedAudioEngine,
  SleepTimerState,
  formatAudioTimestamp,
} from '../utils/unifiedAudioEngine';
import { toArabicDigits } from '../utils/arabicNumbers';

/**
 * شريط مشغل المصحف العائم (الخطوة 24 المرحلة السادسة،
 * تفكيك الإطار الخطوة الأولى، 2026-12-15): نقل حرفي من
 * mushafPageFrame دون تغيير شكل أو سلوك أو أسماء خصائص.
 * الحالة ونداءات محرك الصوت الموحد تبقى في الأب
 * MushafView وتمرر عبر الإطار خصائص ونداءات بنفس
 * أسمائها، والمحرك مفرد على مستوى الوحدة يستورد من
 * موضعه فلا يتكرر. زر «إيقاف الاستماع» بنصه أول الشريط
 * (2026-12-17، لم يجده نواف على الهاتف فلم يكن موجوداً
 * أصلاً): يوقف التلاوة فعلاً ويعود «تشغيل الاستماع»
 * فيستأنف من الموضع نفسه.
 */

export const MushafPlayerBar: React.FC<{
  hasAudioTrack: boolean;
  isDark: boolean;
  audioCurrentTime: number;
  setAudioCurrentTime: Dispatch<SetStateAction<number>>;
  audioDuration: number;
  playbackSpeed: number;
  setPlaybackSpeed: Dispatch<SetStateAction<number>>;
  repeatTrack: boolean;
  setRepeatTrack: Dispatch<SetStateAction<boolean>>;
  isSleepMenuOpen: boolean;
  setIsSleepMenuOpen: Dispatch<SetStateAction<boolean>>;
  sleepTimer: SleepTimerState;
  setSleepTimer: Dispatch<SetStateAction<SleepTimerState>>;
  customSleepMinutes: string;
  setCustomSleepMinutes: Dispatch<SetStateAction<string>>;
  currentSurahNumber: number;
  currentSurahName: string;
  isPlaying?: boolean;
  onToggleListening?: () => void;
}> = ({
  hasAudioTrack,
  isDark,
  audioCurrentTime,
  setAudioCurrentTime,
  audioDuration,
  playbackSpeed,
  setPlaybackSpeed,
  repeatTrack,
  setRepeatTrack,
  isSleepMenuOpen,
  setIsSleepMenuOpen,
  sleepTimer,
  setSleepTimer,
  customSleepMinutes,
  setCustomSleepMinutes,
  currentSurahNumber,
  currentSurahName,
  isPlaying = false,
  onToggleListening,
}) => {
  return (
    <>
      {/* مشغل المصحف الموحد: تمرير زمني وسرعة ومؤقت نوم (منقول من شريط الصوت القديم) */}
      {hasAudioTrack && (
        <div dir="rtl" data-no-page-tap="true" className="relative z-20 w-full shrink-0 px-3 py-1 transition-all duration-300 ease-out motion-reduce:transition-none">
          <div className={`max-w-lg mx-auto rounded-2xl border shadow-2xl px-3 py-2.5 space-y-2 transition-all duration-300 motion-reduce:transition-none bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text)]`}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="mushaf-stop-listening-btn"
                onClick={onToggleListening}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}
                title={isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}
                className="min-h-[48px] shrink-0 flex items-center gap-1.5 rounded-full px-4 text-[13px] font-bold cursor-pointer bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-lg transition-all duration-300 active:scale-95 motion-reduce:transition-none"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                )}
                <span>{isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}</span>
              </button>
              <div className="flex flex-1 items-center gap-2 text-[11px] font-mono min-w-0">
                <span>{formatAudioTimestamp(audioCurrentTime)}</span>
                <input
                  type="range" min={0} max={Math.max(0, audioDuration)} step={0.1}
                  value={Math.min(audioCurrentTime, audioDuration || audioCurrentTime)}
                  disabled={!audioDuration}
                  onChange={(e) => { const v = Number(e.target.value); setAudioCurrentTime(v); unifiedAudioEngine.seekTo(v); }}
                  aria-label="التمرير الزمني للتلاوة" className="flex-1 min-w-0 accent-[var(--theme-primary)] cursor-pointer"
                />
                <span>{formatAudioTimestamp(audioDuration)}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button type="button" className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                onClick={() => { const speeds = [1, 1.25, 1.5]; const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length]; setPlaybackSpeed(unifiedAudioEngine.setPlaybackRate(next)); }}
                aria-label="سرعة التشغيل">{playbackSpeed}×</button>
              <button type="button" className={`px-2 py-1 rounded-lg font-bold cursor-pointer ${repeatTrack ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)]' : 'bg-black/5 dark:bg-white/10'}`}
                onClick={() => setRepeatTrack(unifiedAudioEngine.setRepeatTrack(!repeatTrack))} aria-label="تكرار المقطع">تكرار</button>
              <button type="button" className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                onClick={() => setIsSleepMenuOpen((v) => !v)} aria-label="مؤقت النوم">
                {sleepTimer.mode === 'minutes' ? `نوم ${formatAudioTimestamp(sleepTimer.remainingSeconds || 0)}` : sleepTimer.mode === 'end_of_surah' ? 'نوم: نهاية السورة' : 'مؤقت النوم'}
              </button>
            </div>
            {isSleepMenuOpen && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[10, 15, 30, 45, 60].map((m) => (
                  <button key={m} type="button" className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                    onClick={() => { setSleepTimer(unifiedAudioEngine.startSleepTimerMinutes(m)); setIsSleepMenuOpen(false); }}>{toArabicDigits(m)} دقيقة</button>
                ))}
                <input value={customSleepMinutes} onChange={(e) => setCustomSleepMinutes(e.target.value.replace(/[^0-9]/g, ''))}
                  inputMode="numeric" placeholder="دقائق" aria-label="دقائق مؤقت النوم المخصصة"
                  className="w-16 px-2 py-1.5 rounded-lg bg-transparent border border-current/20" />
                <button type="button" className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                  onClick={() => { const m = Math.min(180, Number(customSleepMinutes)); if (m > 0) { setSleepTimer(unifiedAudioEngine.startSleepTimerMinutes(m)); setIsSleepMenuOpen(false); } }}>تطبيق</button>
                <button type="button" className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                  onClick={() => { setSleepTimer(unifiedAudioEngine.startSleepTimerEndOfSurah(currentSurahNumber, currentSurahName)); setIsSleepMenuOpen(false); }}>عند انتهاء السورة</button>
                {sleepTimer.mode && (
                  <button type="button" className="px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-600 font-bold cursor-pointer"
                    onClick={() => { setSleepTimer(unifiedAudioEngine.cancelSleepTimer()); setIsSleepMenuOpen(false); }}>إلغاء المؤقت</button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
