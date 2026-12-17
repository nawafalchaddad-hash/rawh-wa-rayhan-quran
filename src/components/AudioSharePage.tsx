/**
 * صفحة بطاقة المشاركة الصوتية الفورية (/listen) — الخطوة 23.
 *
 * تفتح البطاقة مباشرة عند فتح الرابط: شعار التطبيق واسمه، واسم
 * القارئ وروايته، وبطاقة نص مرئية بالآية أو السورة أو الصفحة
 * بحسب نطاق المقطع، بنصها من quran.json المصدّق بخط المصحف
 * مع إبراز الآية الجارية، في الصفحة والمشغل المضمّن وصورة
 * المعاينة المنزّلة،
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Share2, Download, Home, AlertTriangle } from 'lucide-react';
import {
  AUDIO_SHARE_APP_NAME,
  AUDIO_SHARE_LOGO_SRC,
  AudioShareDisplayKind,
  AudioShareSegment,
  audioShareDisplayLabel,
  audioShareRangeLabel,
  buildAudioShareUrl,
  determineAudioShareDisplayKind,
  formatAudioShareText,
  parseAudioShareParams,
  resolveAudioShareSegment,
} from '../utils/audioShareCard';
import { getUnifiedQuranData } from '../utils/quranDataProvider';
import { toArabicDigits } from '../utils/arabicNumbers';

interface AyahText {
  number: number;
  text: string;
  /** صفحة الآية في المصحف من quran.json المصدّق */
  page: number;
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


/**
 * بطاقة نص المقطع المرئية: الآية أو السورة أو الصفحة بحسب نطاق
 * المقطع، بنصها من quran.json المصدّق بخط المصحف، مع شعار
 * التطبيق واسمه واسم القارئ وروايته، وإبراز الآية الجارية أثناء
 * التشغيل وتمريرها إلى مرمى النظر. تظهر في صفحة البطاقة والمشغل
 * المضمّن؛ وصورة المعاينة المنزّلة تحمل النص نفسه مرسوماً.
 * في وضع السورة كاملة لا بيانات توقيت حدود آيات، فلا تُبرز آية
 * جارية ادعاءً؛ الإبراز في وضع ملفات الآيات حيث الحد معلوم.
 */
function SegmentTextCard({
  segment,
  ayahTexts,
  displayKind,
  textError,
  onRetry,
  currentAyahNumber,
  playerState,
  compact = false,
}: {
  segment: AudioShareSegment;
  ayahTexts: AyahText[] | null;
  displayKind: AudioShareDisplayKind | null;
  textError: boolean;
  onRetry: () => void;
  currentAyahNumber: number;
  playerState: PlayerState;
  compact?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pages = ayahTexts ? ayahTexts.map((a) => a.page) : [];
  const isCurrent = (a: AyahText) =>
    segment.mode === 'ayahs' &&
    (playerState === 'playing' || playerState === 'paused') &&
    a.number === currentAyahNumber;

  // تمرير الآية الجارية إلى مرمى النظر داخل بطاقة النص
  useEffect(() => {
    if (segment.mode !== 'ayahs' || playerState !== 'playing') return;
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-share-ayah="${currentAyahNumber}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentAyahNumber, playerState, segment.mode]);

  // تجميع الآيات بفواصل صفحات المصحف عند امتداد النطاق عبر صفحات
  const groups: { page: number; ayahs: AyahText[] }[] = [];
  for (const a of ayahTexts ?? []) {
    const last = groups[groups.length - 1];
    if (last && last.page === a.page) last.ayahs.push(a);
    else groups.push({ page: a.page, ayahs: [a] });
  }
  const showPageSeparators = groups.length > 1;

  return (
    <section
      aria-label={displayKind ? audioShareDisplayLabel(displayKind, segment, pages) : 'نص المقطع'}
      className="rounded-2xl border border-[var(--theme-accent)]/60 bg-[var(--theme-surface)] overflow-hidden text-right"
    >
      <div className="flex items-center gap-2.5 px-4 py-2.5 bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)]">
        <img src={AUDIO_SHARE_LOGO_SRC} alt="" className="w-8 h-8 rounded-full object-cover border border-[var(--theme-accent)] shrink-0" />
        <div className="min-w-0">
          <div className="text-[13px] font-extrabold leading-5 truncate">
            {displayKind ? audioShareDisplayLabel(displayKind, segment, pages) : audioShareRangeLabel(segment)}
          </div>
          <div className="text-[11px] leading-4 text-[var(--theme-hero-text)] truncate">
            {AUDIO_SHARE_APP_NAME} — بصوت {segment.reciter.name} — {segment.riwayahName}
          </div>
        </div>
      </div>
      {displayKind === 'surah' && (
        <div className="mx-4 mt-3 rounded-xl border border-[var(--theme-accent)]/70 bg-[var(--theme-surface)] py-2 text-center">
          <span className="font-quran text-xl text-[var(--theme-text-muted)]">﴿ سورة {segment.surahName} ﴾</span>
        </div>
      )}
      <div ref={scrollRef} className={`px-4 py-3 overflow-y-auto ${compact ? 'max-h-44' : 'max-h-80'}`}>
        {textError ? (
          <div className="text-center space-y-3">
            <p className="leading-8">تعذّر تحميل بيانات المصحف حالياً. اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة</p>
            <button type="button" onClick={onRetry} className="px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-on-primary)] font-bold cursor-pointer">
              إعادة المحاولة
            </button>
          </div>
        ) : ayahTexts ? (
          groups.map((group) => (
            <div key={group.page}>
              {showPageSeparators && (
                <div className="flex items-center gap-2 my-2 text-[11px] font-bold text-[var(--theme-text-muted)]">
                  <span className="flex-1 border-t border-[var(--theme-accent)]/50" />
                  صفحة {toArabicDigits(group.page)} من المصحف
                  <span className="flex-1 border-t border-[var(--theme-accent)]/50" />
                </div>
              )}
              <p className={`font-quran text-center ${compact ? 'text-[19px] leading-[2.1]' : 'text-[23px] leading-[2.25]'}`}>
                {group.ayahs.map((a) => (
                  <span
                    key={a.number}
                    data-share-ayah={a.number}
                    className={isCurrent(a) ? 'bg-[var(--theme-surface-alt)]/35 rounded-md px-0.5 text-[var(--theme-text-muted)]' : undefined}
                  >
                    {a.text} <span className="text-[var(--theme-text-muted)]">﴿{toArabicDigits(a.number)}﴾</span>{' '}
                  </span>
                ))}
              </p>
            </div>
          ))
        ) : (
          <p className="text-center text-[var(--theme-text-muted)]">جارٍ تحميل نص المقطع من المصحف المصدّق…</p>
        )}
      </div>
    </section>
  );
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
  const [displayKind, setDisplayKind] = useState<AudioShareDisplayKind | null>(null);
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
          .map((a) => ({ number: a.number, text: a.text, page: a.page }));
        if (texts.length === 0) throw new Error('ayahs missing');
        setAyahTexts(texts);
        // نوع بطاقة النص: آية أو سورة أو صفحة كاملة إن طابق النطاق
        // آيات صفحة واحدة كلها في بيانات المصحف المصدّقة
        const segmentPages = texts.map((t) => t.page);
        const uniquePages = [...new Set(segmentPages)];
        let pageAyahs = null;
        if (uniquePages.length === 1) {
          pageAyahs = surahs.flatMap((s) =>
            s.ayahs
              .filter((a) => a.page === uniquePages[0])
              .map((a) => ({ surahNumber: s.number, ayahNumber: a.number }))
          );
        }
        setDisplayKind(determineAudioShareDisplayKind(segment, segmentPages, pageAyahs));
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
        { src: `${window.location.origin}${AUDIO_SHARE_LOGO_SRC}`, sizes: '1191x1191', type: 'image/png' },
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

  /**
   * صورة معاينة خاصة بالمقطع تحمل بطاقة النص نفسها: الشعار واسم
   * التطبيق والقارئ وروايته، ونص الآية أو السورة أو الصفحة من
   * quran.json المصدّق مرسوماً بخط المصحف UthmanicHafs بعد
   * انتظار جاهزيته. النص الطويل يُصغَّر حتى يسع، فإن فاض عن
   * سقف الصورة ظهر ما يسع مع تنبيه صريح أن النص الكامل في
   * بطاقة الرابط، فلا يُقدَّم جزء على أنه الكل.
   */
  const handleDownloadPreviewImage = async () => {
    if (!segment) return;
    if (!ayahTexts || !displayKind) {
      setNotice('نص المقطع لم يكتمل تحميله بعد؛ انتظر ظهوره في البطاقة ثم نزّل الصورة.');
      return;
    }
    try {
      const fontReady = await document.fonts.load('44px UthmanicHafs').then(
        (faces) => faces.length > 0,
        () => false
      );
      if (!fontReady) throw new Error('mushaf font unavailable');

      const width = 1200;
      const textWidth = width - 160;
      const pages = ayahTexts.map((a) => a.page);
      const fullText = ayahTexts
        .map((a) => `${a.text} ﴿${toArabicDigits(a.number)}﴾`)
        .join(' ');

      // لفّ النص على أسطر بعرض البطاقة عند حجم خط معيّن
      const measure = document.createElement('canvas').getContext('2d');
      if (!measure) throw new Error('no canvas');
      const wrap = (fontSize: number): string[] => {
        measure.font = `${fontSize}px UthmanicHafs, serif`;
        const lines: string[] = [];
        let line = '';
        for (const word of fullText.split(' ')) {
          const candidate = line ? `${line} ${word}` : word;
          if (measure.measureText(candidate).width <= textWidth || !line) line = candidate;
          else {
            lines.push(line);
            line = word;
          }
        }
        if (line) lines.push(line);
        return lines;
      };

      const headerHeight = 470;
      const footerHeight = 170;
      const maxHeight = 2400;
      let fontSize = 46;
      let lines = wrap(fontSize);
      while (fontSize > 30 && headerHeight + lines.length * fontSize * 1.9 + footerHeight > maxHeight) {
        fontSize -= 2;
        lines = wrap(fontSize);
      }
      const lineHeight = fontSize * 1.9;
      const maxLines = Math.max(
        1,
        Math.floor((maxHeight - headerHeight - footerHeight) / lineHeight)
      );
      const truncated = lines.length > maxLines;
      const shownLines = truncated ? lines.slice(0, maxLines) : lines;
      const height = Math.ceil(headerHeight + shownLines.length * lineHeight + footerHeight);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      const themeVar = (name: string, fallback: string) =>
        getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
      const heroBg = themeVar('--theme-hero-bg', '#0f2e26');
      const heroAccent = themeVar('--theme-hero-accent', '#c9a45c');
      const heroText = themeVar('--theme-hero-text', '#fffaf0');
      const heroMuted = themeVar('--theme-hero-muted', '#f5f0df');
      ctx.fillStyle = heroBg;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = heroAccent;
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, width - 48, height - 48);

      const logo = new Image();
      logo.src = AUDIO_SHARE_LOGO_SRC;
      await logo.decode();
      // الشعار دائرته في رسمه وما حولها شفاف، فيُرسم كما هو بلا قص دائري مكرر
      ctx.drawImage(logo, 528, 58, 144, 144);

      ctx.fillStyle = heroMuted;
      ctx.textAlign = 'center';
      ctx.font = 'bold 50px Cairo, sans-serif';
      ctx.fillText(AUDIO_SHARE_APP_NAME, 600, 262);
      ctx.font = 'bold 40px Cairo, sans-serif';
      ctx.fillText(audioShareDisplayLabel(displayKind, segment, pages), 600, 330);
      ctx.font = '36px Cairo, sans-serif';
      ctx.fillText(`بصوت ${segment.reciter.name} — ${segment.riwayahName}`, 600, 392);
      ctx.strokeStyle = heroAccent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(120, 428);
      ctx.lineTo(width - 120, 428);
      ctx.stroke();

      // نص الآية أو السورة أو الصفحة بخط المصحف
      ctx.fillStyle = heroText;
      ctx.font = `${fontSize}px UthmanicHafs, serif`;
      shownLines.forEach((line, i) => {
        ctx.fillText(line, 600, headerHeight + (i + 1) * lineHeight - fontSize * 0.55);
      });

      const footerY = height - footerHeight + 56;
      ctx.fillStyle = heroAccent;
      ctx.font = '30px Cairo, sans-serif';
      ctx.fillText(
        truncated
          ? 'النص الكامل يظهر في بطاقة الرابط — استمع إلى المقطع فوراً عند فتحه'
          : 'استمع إلى المقطع فوراً عند فتح الرابط — صدقة جارية',
        600,
        footerY
      );
      ctx.font = '25px monospace';
      ctx.fillText(pageUrl, 600, footerY + 48);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('no blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ruh-wa-rayhan-listen-${segment.params.surahNumber}-${segment.params.fromAyah}-${segment.params.toAyah}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('نُزّلت صورة معاينة المقطع ببطاقة نصه وشعار التطبيق.');
    } catch {
      setNotice('تعذّر توليد صورة المعاينة حالياً؛ تحقق من تحميل خط المصحف ثم أعد المحاولة.');
    }
  };

  if (!segment) {
    return (
      <div dir="rtl" className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--theme-hero-bg)' }}>
        <div className="w-full max-w-md rounded-3xl bg-[var(--theme-surface)] text-[var(--theme-text)] p-6 text-center space-y-4 shadow-2xl">
          <img src={AUDIO_SHARE_LOGO_SRC} alt={`شعار ${AUDIO_SHARE_APP_NAME}`} className="w-20 h-20 mx-auto object-contain" />
          <h1 className="text-xl font-extrabold">{AUDIO_SHARE_APP_NAME}</h1>
          <p className="flex items-start gap-2 text-right text-[15px] leading-7">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-1 text-[var(--theme-accent-strong)]" />
            <span>{resolution.ok ? '' : resolution.reason}</span>
          </p>
          <button type="button" onClick={onOpenApp} className="w-full py-3 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-on-primary)] font-bold cursor-pointer">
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
      <div dir="rtl" className="min-h-screen flex items-center justify-center p-3" style={{ backgroundColor: 'var(--theme-hero-bg)' }}>
        <audio ref={audioRef} preload="auto" autoPlay playsInline onEnded={handleEnded} onError={() => setPlayerState('error')} />
        <div className="w-full max-w-md rounded-3xl bg-[var(--theme-surface)] text-[var(--theme-text)] p-5 shadow-2xl text-center space-y-3">
          <img src={AUDIO_SHARE_LOGO_SRC} alt={`شعار ${AUDIO_SHARE_APP_NAME}`} className="w-16 h-16 mx-auto object-contain" />
          <div className="font-extrabold">{AUDIO_SHARE_APP_NAME}</div>
          <h1 className="text-lg font-extrabold">{audioShareRangeLabel(segment)}</h1>
          <p className="text-sm font-bold text-[var(--theme-primary-text)]">بصوت {segment.reciter.name} — {segment.riwayahName}</p>
          <SegmentTextCard
            segment={segment}
            ayahTexts={ayahTexts}
            displayKind={displayKind}
            textError={textError}
            onRetry={loadTexts}
            currentAyahNumber={currentAyahNumber}
            playerState={playerState}
            compact
          />
          <button
            type="button"
            onClick={handleToggle}
            aria-label={playerState === 'playing' ? 'إيقاف مؤقت' : 'تشغيل المقطع'}
            className="w-20 h-20 rounded-full bg-[var(--theme-primary)] hover:bg-[var(--theme-hero-bg)] active:scale-95 text-[var(--theme-on-primary)] flex items-center justify-center shadow-xl cursor-pointer transition-all mx-auto"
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
          <a href={pageUrl} target="_blank" rel="noreferrer" className="block text-xs font-bold text-[var(--theme-primary-text)] underline">
            فتح البطاقة كاملة في {AUDIO_SHARE_APP_NAME}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen flex items-start sm:items-center justify-center p-4 py-8" style={{ backgroundColor: 'var(--theme-hero-bg)' }}>
      <audio ref={audioRef} preload="auto" autoPlay playsInline onEnded={handleEnded} onError={() => setPlayerState('error')} />
      <div className="w-full max-w-lg rounded-3xl bg-[var(--theme-surface)] text-[var(--theme-text)] p-6 shadow-2xl space-y-5">
        <div className="text-center space-y-2">
          <img src={AUDIO_SHARE_LOGO_SRC} alt={`شعار ${AUDIO_SHARE_APP_NAME}`} className="w-24 h-24 mx-auto object-contain" />
          <div className="text-lg font-extrabold">{AUDIO_SHARE_APP_NAME}</div>
          <div className="text-xs text-[var(--theme-text-muted)]">وقف لوجه الله تعالى — صدقة جارية</div>
        </div>

        <div className="text-center space-y-1">
          <h1 className="text-2xl font-extrabold">{audioShareRangeLabel(segment)}</h1>
          <p className="text-[16px] font-bold text-[var(--theme-primary-text)]">بصوت {segment.reciter.name}</p>
          <p className="text-sm text-[var(--theme-text-muted)]">{segment.riwayahName}</p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={playerState === 'playing' ? 'إيقاف مؤقت' : 'تشغيل المقطع'}
            className="w-24 h-24 rounded-full bg-[var(--theme-primary)] hover:bg-[var(--theme-hero-bg)] active:scale-95 text-[var(--theme-on-primary)] flex items-center justify-center shadow-xl cursor-pointer transition-all"
          >
            {playerState === 'playing' ? <Pause className="w-11 h-11" /> : <Play className="w-11 h-11 -mr-1" />}
          </button>
          <div className="text-sm font-bold text-[var(--theme-text)]" aria-live="polite">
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

        <SegmentTextCard
          segment={segment}
          ayahTexts={ayahTexts}
          displayKind={displayKind}
          textError={textError}
          onRetry={loadTexts}
          currentAyahNumber={currentAyahNumber}
          playerState={playerState}
        />

        <p className="text-center text-xs leading-6 text-[var(--theme-text-muted)]">
          يُبثّ المقطع من مصدره الأصلي{' '}
          <a href={segment.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-[var(--theme-primary-text)] underline">
            {segment.sourceName}
          </a>{' '}
          على حدود آيات كاملة، دون نسخ أو اقتطاع ملف.
        </p>

        {notice && <p className="text-center text-sm font-bold text-[var(--theme-primary-text)]" aria-live="polite">{notice}</p>}

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={handleShare} className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-on-primary)] font-bold cursor-pointer">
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
            className="py-2.5 rounded-xl bg-[var(--theme-surface)] text-[var(--theme-text-muted)]"
          >
            واتساب
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(formatAudioShareText(segment, pageUrl))}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-[var(--theme-surface)] text-[var(--theme-text-muted)]"
          >
            تيليغرام
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-[var(--theme-surface)] text-[var(--theme-text-muted)]"
          >
            فيسبوك
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(formatAudioShareText(segment, pageUrl))}`}
            target="_blank" rel="noreferrer"
            className="py-2.5 rounded-xl bg-black/5 text-[var(--theme-text)]"
          >
            X
          </a>
        </div>
        <button type="button" onClick={onOpenApp} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[var(--theme-border)] font-bold cursor-pointer">
          <Home className="w-5 h-5" /> فتح تطبيق {AUDIO_SHARE_APP_NAME}
        </button>
      </div>
    </div>
  );
}
