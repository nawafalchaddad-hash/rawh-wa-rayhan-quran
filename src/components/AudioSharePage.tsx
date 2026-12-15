/**
 * صفحة بطاقة المشاركة الصوتية الفورية (/listen) — الخطوة 23.
 *
 * تفتح البطاقة مباشرة عند فتح الرابط: شعار التطبيق واسمه، واسم
 * القارئ وروايته، والسورة والآيات ونصها من quran.json المصدّق،
 * ومحاولة تشغيل فوري للمقطع من مصدره الأصلي على حدود آيات كاملة،
 * وزر تشغيل كبير ظاهر إن منع المتصفح التشغيل التلقائي بصوت.
 * يقف المشغل عند نهاية المقطع بدقة ولا يتجاوز آخر آية مختارة.
 *
 * حدود المنصات بصدق: زواحف السوشال لا تشغّل جافاسكربت، فترى وسوم
 * المعاينة الثابتة في listen/index.html (شعار التطبيق وعنوان ووصف
 * عامان)؛ العنوان والوصف وصورة المعاينة الخاصة بكل مقطع تُحدَّث
 * هنا عند الفتح وتُولَّد صورة معاينة قابلة للتنزيل والمشاركة،
 * وتخصيصها لكل رابط عند الزاحف يلزم وسوماً خادمية. لا منصة تشغّل
 * الصوت داخلها من رابط عادي؛ التشغيل الفوري عند فتح البطاقة.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Share2, Download, Home, AlertTriangle } from 'lucide-react';
import {
  AUDIO_SHARE_APP_NAME,
  AUDIO_SHARE_LOGO_SRC,
  AudioShareSegment,
  audioShareRangeLabel,
  buildAudioShareUrl,
  formatAudioShareText,
  parseAudioShareParams,
  resolveAudioShareSegment,
} from '../utils/audioShareCard';
import { getUnifiedQuranData } from '../utils/quranDataProvider';
import { toArabicDigits } from '../utils/arabicNumbers';

interface AyahText {
  number: number;
  text: string;
}

type PlayerState = 'idle' | 'playing' | 'paused' | 'finished' | 'error';

function setMetaTag(selector: string, attr: string, key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** تحديث وسوم المعاينة عند الفتح ببيانات المقطع نفسه */
function applyPreviewMeta(segment: AudioShareSegment, pageUrl: string) {
  const title = `${audioShareRangeLabel(segment)} — بصوت ${segment.reciter.name} | ${AUDIO_SHARE_APP_NAME}`;
  const description =
    `استمع فوراً إلى ${audioShareRangeLabel(segment)} بصوت ${segment.reciter.name} ` +
    `(${segment.riwayahName}) من بطاقة ${AUDIO_SHARE_APP_NAME}، صدقة جارية.`;
  document.title = title;
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'music.song');
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', pageUrl);
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', `${window.location.origin}${AUDIO_SHARE_LOGO_SRC}`);
  setMetaTag('meta[property="og:audio"]', 'property', 'og:audio', segment.streamUrls[0]);
  setMetaTag('meta[property="og:audio:type"]', 'property', 'og:audio:type', 'audio/mpeg');
  setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'player');
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', `${window.location.origin}${AUDIO_SHARE_LOGO_SRC}`);
  setMetaTag('meta[name="twitter:player"]', 'name', 'twitter:player', `${pageUrl}&embed=1`);
  setMetaTag('meta[name="twitter:player:width"]', 'name', 'twitter:player:width', '480');
  setMetaTag('meta[name="twitter:player:height"]', 'name', 'twitter:player:height', '480');
  setMetaTag('meta[name="twitter:player:stream"]', 'name', 'twitter:player:stream', segment.streamUrls[0]);
  setMetaTag('meta[name="twitter:player:stream:content_type"]', 'name', 'twitter:player:stream:content_type', 'audio/mpeg');
}

export function AudioSharePage({ onOpenApp }: { onOpenApp: () => void }) {
  const params = useMemo(
    () => (typeof window !== 'undefined' ? parseAudioShareParams(window.location.search) : null),
    []
  );
  const resolution = useMemo(
    () =>
      params
        ? resolveAudioShareSegment(params)
        : { ok: false as const, reason: 'رابط المقطع ناقص أو غير صحيح.' },
    [params]
  );
  const segment = resolution.ok ? resolution.segment : null;

  const [ayahTexts, setAyahTexts] = useState<AyahText[] | null>(null);
  const [textError, setTextError] = useState(false);
  const [playerState, setPlayerState] = useState<PlayerState>('idle');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const indexRef = useRef(0);
  const autoplayTriedRef = useRef(false);

  const isEmbed = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1',
    []
  );

  const pageUrl = useMemo(
    () =>
      segment && typeof window !== 'undefined'
        ? buildAudioShareUrl(window.location.origin, segment.params)
        : '',
    [segment]
  );

  const loadTexts = useCallback(() => {
    if (!segment) return;
    setTextError(false);
    getUnifiedQuranData()
      .then((surahs) => {
        const surah = surahs.find((s) => s.number === segment.params.surahNumber);
        if (!surah) throw new Error('surah missing');
        const texts = surah.ayahs
          .filter((a) => a.number >= segment.params.fromAyah && a.number <= segment.params.toAyah)
          .map((a) => ({ number: a.number, text: a.text }));
        if (texts.length === 0) throw new Error('ayahs missing');
        setAyahTexts(texts);
      })
      .catch(() => setTextError(true));
  }, [segment]);

  useEffect(() => {
    loadTexts();
  }, [loadTexts]);

  useEffect(() => {
    if (segment && pageUrl) applyPreviewMeta(segment, pageUrl);
  }, [segment, pageUrl]);

  const playFrom = useCallback(
    (index: number) => {
      const audio = audioRef.current;
      if (!audio || !segment) return;
      indexRef.current = index;
      setCurrentIndex(index);
      audio.src = segment.streamUrls[index];
      audio
        .play()
        .then(() => {
          setPlayerState('playing');
          setAutoplayBlocked(false);
        })
        .catch(() => {
          setPlayerState('idle');
          setAutoplayBlocked(true);
        });
    },
    [segment]
  );

  // محاولة تشغيل فوري عند فتح البطاقة دون أي إجراء؛ إن منع
  // المتصفح التشغيل التلقائي بصوت (وهو المنع الشائع حماية
  // للمستخدم) يبقى زر التشغيل الكبير ظاهراً، ويبدأ المقطع عند
  // أول تفاعل مع الصفحة أياً كان. لا منصة تسمح بتشغيل صوت
  // تلقائياً داخل المنشور نفسه دون فتح الرابط أو نقر المشغل.
  useEffect(() => {
    if (!segment || autoplayTriedRef.current) return;
    autoplayTriedRef.current = true;
    playFrom(0);
  }, [segment, playFrom]);

  useEffect(() => {
    if (!autoplayBlocked || !segment) return;
    const startOnFirstInteraction = () => playFrom(indexRef.current);
    window.addEventListener('pointerdown', startOnFirstInteraction, { once: true });
    window.addEventListener('keydown', startOnFirstInteraction, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startOnFirstInteraction);
      window.removeEventListener('keydown', startOnFirstInteraction);
    };
  }, [autoplayBlocked, segment, playFrom]);

  // Media Session: الشعار واسم القارئ والسورة في مشغل النظام
  useEffect(() => {
    if (!segment || !('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: audioShareRangeLabel(segment),
      artist: segment.reciter.name,
      album: AUDIO_SHARE_APP_NAME,
      artwork: [
        { src: `${window.location.origin}${AUDIO_SHARE_LOGO_SRC}`, sizes: '512x512', type: 'image/png' },
      ],
    });
    navigator.mediaSession.setActionHandler('play', () => {
      void audioRef.current?.play().then(() => setPlayerState('playing')).catch(() => setAutoplayBlocked(true));
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      audioRef.current?.pause();
      setPlayerState('paused');
    });
    navigator.mediaSession.setActionHandler('stop', () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      setPlayerState('idle');
    });
    return () => {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('stop', null);
    };
  }, [segment]);

  const handleEnded = () => {
    if (!segment) return;
    const next = indexRef.current + 1;
    if (next < segment.streamUrls.length) {
      playFrom(next);
    } else {
      // نهاية المقطع بدقة: لا تجاوز لآخر آية مختارة
      setPlayerState('finished');
    }
  };

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio || !segment) return;
    if (playerState === 'playing') {
      audio.pause();
      setPlayerState('paused');
      return;
    }
    if (playerState === 'paused' && audio.src) {
      void audio.play().then(() => setPlayerState('playing')).catch(() => setAutoplayBlocked(true));
      return;
    }
    playFrom(0);
  };

  const handleShare = async () => {
    if (!segment) return;
    const text = formatAudioShareText(segment, pageUrl);
    try {
      if (navigator.share) {
        await navigator.share({ title: audioShareRangeLabel(segment), text, url: pageUrl });
        return;
      }
      throw new Error('no share');
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setNotice('نُسخ نص المشاركة ورابط البطاقة.');
      } catch {
        setNotice('تعذّرت المشاركة والنسخ؛ انسخ الرابط من شريط العنوان.');
      }
    }
  };

  /** صورة معاينة خاصة بالمقطع: الشعار والقارئ والسورة والآيات */
  const handleDownloadPreviewImage = async () => {
    if (!segment) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      ctx.fillStyle = '#0f2e26';
      ctx.fillRect(0, 0, 1200, 630);
      ctx.strokeStyle = '#c9a45c';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, 1152, 582);

      const logo = new Image();
      logo.src = AUDIO_SHARE_LOGO_SRC;
      await logo.decode();
      ctx.save();
      ctx.beginPath();
      ctx.arc(600, 150, 84, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logo, 516, 66, 168, 168);
      ctx.restore();

      ctx.fillStyle = '#f5f0df';
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px Cairo, sans-serif';
      ctx.fillText(AUDIO_SHARE_APP_NAME, 600, 300);
      ctx.font = 'bold 46px Cairo, sans-serif';
      ctx.fillText(audioShareRangeLabel(segment), 600, 382);
      ctx.font = '40px Cairo, sans-serif';
      ctx.fillText(`بصوت ${segment.reciter.name} — ${segment.riwayahName}`, 600, 452);
      ctx.font = '30px Cairo, sans-serif';
      ctx.fillStyle = '#c9a45c';
      ctx.fillText('استمع إلى المقطع فوراً عند فتح الرابط — صدقة جارية', 600, 530);
      ctx.font = '26px monospace';
      ctx.fillText(pageUrl, 600, 578);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('no blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ruh-wa-rayhan-listen-${segment.params.surahNumber}-${segment.params.fromAyah}-${segment.params.toAyah}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('نُزّلت صورة معاينة المقطع بشعار التطبيق.');
    } catch {
      setNotice('تعذّر توليد صورة المعاينة حالياً.');
    }
  };

  if (!segment) {
    return (
      <div dir="rtl" className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#0f2e26' }}>
        <div className="w-full max-w-md rounded-3xl bg-[#fffdf9] text-[#1f2421] p-6 text-center space-y-4 shadow-2xl">
          <img src={AUDIO_SHARE_LOGO_SRC} alt={`شعار ${AUDIO_SHARE_APP_NAME}`} className="w-20 h-20 rounded-full mx-auto object-cover border-2 border-[#c9a45c]" />
          <h1 className="text-xl font-extrabold">{AUDIO_SHARE_APP_NAME}</h1>
          <p className="flex items-start gap-2 text-right text-[15px] leading-7">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-1 text-amber-600" />
            <span>{resolution.ok ? '' : resolution.reason}</span>
          </p>
          <button type="button" onClick={onOpenApp} className="w-full py-3 rounded-xl bg-[#1b8a4e] text-white font-bold cursor-pointer">
            فتح تطبيق {AUDIO_SHARE_APP_NAME}
          </button>
        </div>
      </div>
    );
  }

  const currentAyahNumber = segment.params.fromAyah + currentIndex;

  // وضع المشغل المضمّن (?embed=1): بطاقة مدمجة قابلة للتضمين
  // في بطاقة مشغل المنصات التي تقبلها (X/Twitter باعتماد نطاق)،
  // بالشعار والقارئ والسورة وزر تشغيل كبير ومحاولة تشغيل فوري.
  if (isEmbed) {
    return (
      <div dir="rtl" className="min-h-screen flex items-center justify-center p-3" style={{ backgroundColor: '#0f2e26' }}>
        <audio ref={audioRef} preload="auto" autoPlay playsInline onEnded={handleEnded} onError={() => setPlayerState('error')} />
        <div className="w-full max-w-md rounded-3xl bg-[#fffdf9] text-[#1f2421] p-5 shadow-2xl text-center space-y-3">
          <img src={AUDIO_SHARE_LOGO_SRC} alt={`شعار ${AUDIO_SHARE_APP_NAME}`} className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#c9a45c]" />
          <div className="font-extrabold">{AUDIO_SHARE_APP_NAME}</div>
          <h1 className="text-lg font-extrabold">{audioShareRangeLabel(segment)}</h1>
          <p className="text-sm font-bold text-[#1b8a4e]">بصوت {segment.reciter.name} — {segment.riwayahName}</p>
          <button
            type="button"
            onClick={handleToggle}
            aria-label={playerState === 'playing' ? 'إيقاف مؤقت' : 'تشغيل المقطع'}
            className="w-20 h-20 rounded-full bg-[#1b8a4e] hover:bg-[#177a42] active:scale-95 text-white flex items-center justify-center shadow-xl cursor-pointer transition-all mx-auto"
          >
            {playerState === 'playing' ? <Pause className="w-9 h-9" /> : <Play className="w-9 h-9 -mr-1" />}
          </button>
          <div className="text-xs font-bold" aria-live="polite">
            {playerState === 'playing' && 'يُبثّ الآن من مصدره الأصلي'}
            {playerState === 'paused' && 'متوقف مؤقتاً'}
            {playerState === 'finished' && 'انتهى المقطع عند آخر آية مختارة'}
            {playerState === 'error' && 'تعذّر بث المقطع حالياً'}
            {playerState === 'idle' && (autoplayBlocked ? 'اضغط للتشغيل الفوري' : 'جارٍ التجهيز…')}
          </div>
          <a href={pageUrl} target="_blank" rel="noreferrer" className="block text-xs font-bold text-[#1b8a4e] underline">
            فتح البطاقة كاملة في {AUDIO_SHARE_APP_NAME}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen flex items-start sm:items-center justify-center p-4 py-8" style={{ backgroundColor: '#0f2e26' }}>
      <audio ref={audioRef} preload="auto" autoPlay playsInline onEnded={handleEnded} onError={() => setPlayerState('error')} />
      <div className="w-full max-w-lg rounded-3xl bg-[#fffdf9] text-[#1f2421] p-6 shadow-2xl space-y-5">
        <div className="text-center space-y-2">
          <img src={AUDIO_SHARE_LOGO_SRC} alt={`شعار ${AUDIO_SHARE_APP_NAME}`} className="w-24 h-24 rounded-full mx-auto object-cover border-2 border-[#c9a45c]" />
          <div className="text-lg font-extrabold">{AUDIO_SHARE_APP_NAME}</div>
          <div className="text-xs text-[#6e716c]">وقف لوجه الله تعالى — صدقة جارية</div>
        </div>

        <div className="text-center space-y-1">
          <h1 className="text-2xl font-extrabold">{audioShareRangeLabel(segment)}</h1>
          <p className="text-[16px] font-bold text-[#1b8a4e]">بصوت {segment.reciter.name}</p>
          <p className="text-sm text-[#6e716c]">{segment.riwayahName}</p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={playerState === 'playing' ? 'إيقاف مؤقت' : 'تشغيل المقطع'}
            className="w-24 h-24 rounded-full bg-[#1b8a4e] hover:bg-[#177a42] active:scale-95 text-white flex items-center justify-center shadow-xl cursor-pointer transition-all"
          >
            {playerState === 'playing' ? <Pause className="w-11 h-11" /> : <Play className="w-11 h-11 -mr-1" />}
          </button>
          <div className="text-sm font-bold text-[#1f2421]" aria-live="polite">
            {playerState === 'playing' &&
              (segment.mode === 'ayahs'
                ? `يُبثّ الآن: الآية ${toArabicDigits(currentAyahNumber)} من ${toArabicDigits(segment.params.toAyah)}`
                : 'يُبثّ الآن من مصدره الأصلي')}
            {playerState === 'paused' && 'متوقف مؤقتاً — اضغط للمتابعة'}
            {playerState === 'finished' && 'انتهى المقطع عند آخر آية مختارة'}
            {playerState === 'error' && 'تعذّر بث المقطع حالياً؛ تحقق من الاتصال ثم أعد المحاولة'}
            {playerState === 'idle' &&
              (autoplayBlocked
                ? 'اضغط زر التشغيل ليبدأ المقطع فوراً'
                : 'جارٍ تجهيز المقطع من مصدره…')}
          </div>
          {(playerState === 'finished' || playerState === 'error') && (
            <button type="button" onClick={() => playFrom(0)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/5 font-bold cursor-pointer">
              <RotateCcw className="w-4 h-4" /> إعادة الاستماع
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-[#f4f3ee] border border-[#e2e0d8] p-4 max-h-72 overflow-y-auto">
          {textError ? (
            <div className="text-center space-y-3">
              <p className="leading-8">تعذّر تحميل بيانات المصحف حالياً. اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة</p>
              <button type="button" onClick={loadTexts} className="px-4 py-2 rounded-xl bg-[#1b8a4e] text-white font-bold cursor-pointer">
                إعادة المحاولة
              </button>
            </div>
          ) : ayahTexts ? (
            <p className="font-quran text-[22px] leading-[2.2] text-center">
              {ayahTexts.map((a) => (
                <span key={a.number} className={segment.mode === 'ayahs' && playerState === 'playing' && a.number === currentAyahNumber ? 'text-[#1b8a4e]' : undefined}>
                  {a.text} <span className="text-[#8b734b]">﴿{toArabicDigits(a.number)}﴾</span>{' '}
                </span>
              ))}
            </p>
          ) : (
            <p className="text-center text-[#6e716c]">جارٍ تحميل نص الآيات من المصحف المصدّق…</p>
          )}
        </div>

        <p className="text-center text-xs leading-6 text-[#6e716c]">
          يُبثّ المقطع من مصدره الأصلي{' '}
          <a href={segment.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-[#1b8a4e] underline">
            {segment.sourceName}
          </a>{' '}
          على حدود آيات كاملة، دون نسخ أو اقتطاع ملف.
        </p>

        {notice && <p className="text-center text-sm font-bold text-[#1b8a4e]" aria-live="polite">{notice}</p>}

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={handleShare} className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1b8a4e] text-white font-bold cursor-pointer">
            <Share2 className="w-5 h-5" /> مشاركة البطاقة
          </button>
          <button type="button" onClick={handleDownloadPreviewImage} className="flex items-center justify-center gap-2 py-3 rounded-xl bg-black/5 font-bold cursor-pointer">
            <Download className="w-5 h-5" /> صورة المعاينة
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center text-[13px] font-bold">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(formatAudioShareText(segment, pageUrl))}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-[#e7f6ec] text-[#177a42]"
          >
            واتساب
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(formatAudioShareText(segment, pageUrl))}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-[#e8f2fb] text-[#1d6fb8]"
          >
            تيليغرام
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-[#e9eefb] text-[#2b4c9b]"
          >
            فيسبوك
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(formatAudioShareText(segment, pageUrl))}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-black/5 text-[#1f2421]"
          >
            X
          </a>
        </div>
        <button type="button" onClick={onOpenApp} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[#d5d3cb] font-bold cursor-pointer">
          <Home className="w-5 h-5" /> فتح تطبيق {AUDIO_SHARE_APP_NAME}
        </button>
      </div>
    </div>
  );
}
