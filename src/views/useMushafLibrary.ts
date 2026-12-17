import { useState, useEffect, useCallback } from 'react';
import {
  LinguisticOption,
  ClassicalTafsirType,
  fetchClassicalTafsirResult,
  ClassicalTafsirResult,
  fetchWordMeanings,
  getCachedTafsirSync,
  getCachedWordMeaningsSync,
  preloadPageTafsir,
  getAsbabAlNuzul,
  getAyahIrab,
  QURTUBI_OPENITI_NOTICE
} from '../data/quranLinguistics';
import { getTafsirCenterText } from '../services/tafsirCenterService';
import { PageAyah } from './mushafData';
import {
  MushafDisplayPrefs,
  readMushafDisplayPrefs,
  defaultTafsirOption,
} from './mushafLogic';

// الخطوة 24 المرحلة السابعة آخرها: خطاف تحميل مكتبة الآية
// وتفسير الصفحة كاملة مستخرج حرفياً من MushafView دون تغيير
// سلوك أو أسماء خصائص أو مفاتيح تخزين أو أحداث. نسبة
// التفسير لمالكه الفعلي ونسخه باسم مصدره كما كانا: البديل
// الاحتياطي ينسب للتفسير الميسر باسمه لا للتفسير المطلوب.
// تأثير تشغيل التحميل عند فتح المكتبة يبقى في الأب في موضعه
// الأصلي، فيبقى ترتيب التأثيرات كما كان قبل الاستخراج.
export interface UseMushafLibraryOptions {
  isLibraryOpen: boolean;
  currentPage: number;
  mushafPrefs: MushafDisplayPrefs;
}

export function useMushafLibrary({
  isLibraryOpen,
  currentPage,
  mushafPrefs,
}: UseMushafLibraryOptions) {
  // Library (المكتبة: التفسير ومعاني الكلمات) State
  const [activeLibraryTab, setActiveLibraryTab] = useState<LinguisticOption>(() =>
    defaultTafsirOption(readMushafDisplayPrefs().defaultTafsirId)
  );
  // التفسير الافتراضي يطبق عند فتح المكتبة ما لم تكن مفتوحة أصلاً
  useEffect(() => {
    if (!isLibraryOpen) setActiveLibraryTab(defaultTafsirOption(mushafPrefs.defaultTafsirId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mushafPrefs.defaultTafsirId]);
  const [libraryContent, setLibraryContent] = useState<string>('');
  // إسناد التفسير المعروض فعلاً؛ قد يكون بديل الميسر عند تعذر جلب المطلوب
  const [libraryTafsirResult, setLibraryTafsirResult] =
    useState<ClassicalTafsirResult | null>(null);
  const [libraryIrabData, setLibraryIrabData] = useState<{
    summary: string;
    wordsAnalysis: string;
    sentencesGrammar: string;
  } | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(20);
  // وضع «تفسير الصفحة كاملة» في المكتبة نفسها: آيات الصفحة الحالية كلها
  // بالميسر المستخرج من قاعدة مركز تفسير المرخّصة CC BY 4.0، ونسبته
  // ظاهرة في ترويسة الوضع وفي النسخ
  const [libraryMode, setLibraryMode] = useState<'ayah' | 'page'>('ayah');
  const [pageTafsirItems, setPageTafsirItems] = useState<
    Array<{
      surahNumber: number;
      surahName: string;
      ayahNumber: number;
      ayahText: string;
      tafsir: string;
    }>
  >([]);
  const [isLoadingPageTafsir, setIsLoadingPageTafsir] = useState<boolean>(false);
  const [pageTafsirError, setPageTafsirError] = useState<string | null>(null);
  const [pageTafsirRetryNonce, setPageTafsirRetryNonce] = useState<number>(0);
  const [copiedPageAyahKey, setCopiedPageAyahKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isLibraryOpen || libraryMode !== 'page') return;
    let isMounted = true;
    setIsLoadingPageTafsir(true);
    setPageTafsirError(null);
    // جلب جديد عند كل فتح أو إعادة محاولة؛ لا وعد فاشل محفوظ يمنع النجاح
    fetch('/data/tafsir-by-page.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch tafsir');
        return res.json();
      })
      .then((allPages) => {
        if (!isMounted) return;
        const items = allPages?.[String(currentPage)];
        if (!Array.isArray(items) || items.length === 0) {
          throw new Error('Page tafsir missing');
        }
        setPageTafsirItems(items);
        setIsLoadingPageTafsir(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setPageTafsirItems([]);
        setIsLoadingPageTafsir(false);
        setPageTafsirError(
          'تعذّر تحميل تفسير هذه الصفحة حالياً، فلا نص معروضاً بلا مصدر. تحقق من الاتصال ثم أعد المحاولة.'
        );
      });
    return () => {
      isMounted = false;
    };
  }, [isLibraryOpen, libraryMode, currentPage, pageTafsirRetryNonce]);

  // ============================================================================
  // 3. INSTANT LIBRARY & TAFSIR LOADER (0ms Synchronous Cache Hit + On-Demand Fetch)
  // ============================================================================
  const loadLibraryData = useCallback(
    async (ayah: PageAyah, option: LinguisticOption) => {
      setLibraryTafsirResult(null);
      // 1. Check Synchronous Local Cache First (0ms — no spinner if already cached!)
      if (option.id === 'asbab') {
        // الخطوة 15: أسباب النزول من مركز تفسير أولاً (CC BY 4.0، 201 آية)،
        // فإن لم تغطِّ الآية فالنص المحلي مع مصدره ودرجته ظاهرين،
        // وإن لم يوجد شيء قيل صراحة إنه لا سبب خاص ثابت.
        setIsLoadingLibrary(true);
        setLibraryIrabData(null);
        try {
          const centerAsbab = await getTafsirCenterText(
            'asbab',
            ayah.surah.number,
            ayah.numberInSurah
          );
          if (centerAsbab) {
            setLibraryContent(
              `${centerAsbab}\n\n【المصدر: مركز تفسير للدراسات القرآنية (tafsir.net) بترخيص CC BY 4.0】`
            );
            setIsLoadingLibrary(false);
            return;
          }
        } catch {
          // ينتقل للنص المحلي الموثق بمصدره ودرجته
        }
        const asbabText = getAsbabAlNuzul(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.surah.name
        );
        setLibraryContent(asbabText);
        setIsLoadingLibrary(false);
        return;
      }

      if (option.id === 'irab') {
        // الخطوة 15: إعراب مركز تفسير أولاً، والمحلي احتياطي معلن
        setIsLoadingLibrary(true);
        try {
          const centerIrab = await getTafsirCenterText(
            'irab',
            ayah.surah.number,
            ayah.numberInSurah
          );
          if (centerIrab) {
            setLibraryIrabData(null);
            setLibraryContent(
              `${centerIrab}\n\n【المصدر: مركز تفسير للدراسات القرآنية (tafsir.net) بترخيص CC BY 4.0】`
            );
            setIsLoadingLibrary(false);
            return;
          }
        } catch {
          // ينتقل للإعراب المحلي
        }
        const irabObj = getAyahIrab(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.text,
          ayah.surah.name
        );
        setLibraryContent('');
        setLibraryIrabData(irabObj);
        setIsLoadingLibrary(false);
        return;
      }

      if (option.id === 'maani') {
        const syncMaani = getCachedWordMeaningsSync(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.text,
          ayah.surah.name
        );
        if (syncMaani) {
          setLibraryIrabData(null);
          setLibraryContent(syncMaani);
          setIsLoadingLibrary(false);
          return;
        }
        setIsLoadingLibrary(true);
        setLibraryIrabData(null);
        const text = await fetchWordMeanings(
          ayah.surah.number,
          ayah.numberInSurah,
          ayah.number,
          ayah.text,
          ayah.surah.name,
          currentPage
        );
        setLibraryContent(text);
        setIsLoadingLibrary(false);
        return;
      }

      const tafsirType = option.id as ClassicalTafsirType;
      const syncTafsir = getCachedTafsirSync(
        tafsirType,
        ayah.surah.number,
        ayah.numberInSurah
      );
      if (syncTafsir) {
        setLibraryIrabData(null);
        setLibraryContent(syncTafsir);
        setLibraryTafsirResult({
          text: syncTafsir,
          requestedSource: tafsirType,
          actualSource: tafsirType,
          isFallback: false,
          // مقطع OpenITI المخزن يظهر بتنبيهه كما الطازج
          ...(tafsirType === 'qurtubi-openiti'
            ? { notice: QURTUBI_OPENITI_NOTICE }
            : {}),
        });
        setIsLoadingLibrary(false);
        // Ensure rest of currentPage is preloaded in background for this Tafsir
        void preloadPageTafsir(tafsirType, currentPage);
        return;
      }

      // 2. Not in local cache yet -> fetch on-demand & cache page batch
      setIsLoadingLibrary(true);
      setLibraryIrabData(null);
      const tafsirResult = await fetchClassicalTafsirResult(
        tafsirType,
        ayah.surah.number,
        ayah.numberInSurah,
        ayah.number,
        currentPage,
        { surahName: ayah.surah.name, ayahText: ayah.text }
      );
      setLibraryContent(tafsirResult.text);
      setLibraryTafsirResult(tafsirResult);
      setIsLoadingLibrary(false);
    },
    [currentPage]
  );

  return {
    activeLibraryTab,
    setActiveLibraryTab,
    libraryContent,
    libraryTafsirResult,
    libraryIrabData,
    isLoadingLibrary,
    readerFontSize,
    setReaderFontSize,
    libraryMode,
    setLibraryMode,
    pageTafsirItems,
    isLoadingPageTafsir,
    pageTafsirError,
    setPageTafsirRetryNonce,
    copiedPageAyahKey,
    setCopiedPageAyahKey,
    loadLibraryData,
  };
}
