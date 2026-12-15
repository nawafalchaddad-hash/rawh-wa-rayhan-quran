import React, { Dispatch, SetStateAction } from 'react';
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
 * موضعه فلا يتكرر.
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
}) => {
  return (
    <>
      {/* مشغل المصحف الموحد: تمرير زمني وسرعة ومؤقت نوم (منقول من شريط الصوت القديم) */}
      {hasAudioTrack && (
        <div dir="rtl" className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+76px)] inset-x-0 z-[65] px-3 pointer-events-none">
          <div className={`max-w-lg mx-auto pointer-events-auto rounded-2xl border shadow-2xl px-3 py-2.5 space-y-2 ${isDark ? 'bg-[#1b1916]/95 border-amber-500/25 text-white' : 'bg-[#fffdf9]/95 border-[#d5c49e] text-[#2b2317]'}`}>
            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span>{formatAudioTimestamp(audioCurrentTime)}</span>
              <input
                type="range" min={0} max={Math.max(0, audioDuration)} step={0.1}
                value={Math.min(audioCurrentTime, audioDuration || audioCurrentTime)}
                disabled={!audioDuration}
                onChange={(e) => { const v = Number(e.target.value); setAudioCurrentTime(v); unifiedAudioEngine.seekTo(v); }}
                aria-label="التمرير الزمني للتلاوة" className="flex-1 accent-[#1b8a4e] cursor-pointer"
              />
              <span>{formatAudioTimestamp(audioDuration)}</span>
              <button type="button" className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 font-bold cursor-pointer"
                onClick={() => { const speeds = [1, 1.25, 1.5]; const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length]; setPlaybackSpeed(unifiedAudioEngine.setPlaybackRate(next)); }}
                aria-label="سرعة التشغيل">{playbackSpeed}×</button>
              <button type="button" className={`px-2 py-1 rounded-lg font-bold cursor-pointer ${repeatTrack ? 'bg-[#1b8a4e] text-white' : 'bg-black/5 dark:bg-white/10'}`}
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
