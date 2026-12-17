import React, { useState, useEffect } from 'react';
import {
  Bell,
  BellRing,
  Sun,
  Moon,
  Clock,
  Volume2,
  VolumeX,
  X,
  Check,
  AlertCircle,
  Send,
  ShieldCheck
} from 'lucide-react';
import {
  AzkarNotificationSettings,
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission,
  getNotificationPermission,
  isNotificationSupported,
  sendTestNotification,
  playSpiritualChime
} from '../utils/notificationService';
import { toArabicDigits } from '../utils/arabicNumbers';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [settings, setSettings] = useState<AzkarNotificationSettings>(getNotificationSettings());
  const [permission, setPermission] = useState<NotificationPermission>(getNotificationPermission());
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testSuccess, setTestSuccess] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSettings(getNotificationSettings());
      setPermission(getNotificationPermission());
      setTestSuccess(false);
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const supported = isNotificationSupported();

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setPermission(getNotificationPermission());
    if (granted) {
      const updated = saveNotificationSettings({ enabled: true });
      setSettings(updated);
    }
  };

  const handleToggleMaster = async (enabled: boolean) => {
    if (enabled && permission !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermission(getNotificationPermission());
      if (!granted) return;
    }
    const updated = saveNotificationSettings({ enabled });
    setSettings(updated);
    showSavedFeedback();
  };

  const handleUpdate = (partial: Partial<AzkarNotificationSettings>) => {
    const updated = saveNotificationSettings(partial);
    setSettings(updated);
    showSavedFeedback();
  };

  const showSavedFeedback = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleTestNotification = async () => {
    setIsTesting(true);
    setTestSuccess(false);
    const success = await sendTestNotification();
    setIsTesting(false);
    if (success) {
      setTestSuccess(true);
      setTimeout(() => setTestSuccess(false), 4000);
    }
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--theme-hero-bg)]/45 dark:bg-black/70 backdrop-blur-sm animate-fade-in select-none">
      <div
        className="rwr-dialog-panel relative w-full max-w-lg max-h-[92vh] bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[var(--theme-text)] dark:text-[var(--theme-text)]"
        role="dialog"
        aria-modal="true"
        data-dialog-variant="modal"
        aria-label="إعدادات التنبيهات"
        onClick={(e) => e.stopPropagation()}
      >
        {/* رأس النافذة */}
        <div className="px-4 py-3 bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-b border-[var(--theme-border)] dark:border-[var(--theme-border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[var(--theme-primary)]/12 dark:bg-[var(--theme-primary)]/20 border border-[var(--theme-border)] dark:border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)] font-bold shadow-xs">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-surah-title text-base">
                تنبيهات أذكار الصباح والمساء
              </h3>
              <p className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                تذكيرا أذكار الصباح والمساء في الوقتين اللذين تختارهما
              </p>
            </div>
          </div>

          <button
            data-dialog-close
            aria-label="إغلاق إعدادات التنبيهات"
            onClick={onClose}
            className="p-1.5 text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-text-heading)] dark:hover:text-[var(--theme-text)] rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-surface-alt)] hover:bg-[var(--theme-surface)] dark:hover:bg-[var(--theme-hero-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* محتوى الإعدادات */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="p-3.5 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-hero-accent)]/60 dark:border-[var(--theme-accent)]/50 text-[11px] leading-relaxed text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] shrink-0" />
            <span>
              تعمل هذه التذكيرات أثناء فتح التطبيق فقط، ولا تُضمن عند إغلاقه أو إيقاف المتصفح.
              وهي منفصلة في تفعيلها وأوقاتها عن إشعارات الأذان ومواقيت الصلاة؛ إذن الإشعارات نفسه يمنحه المتصفح للتطبيق كله.
            </span>
          </div>
          
          {/* 1. حالة الإذن العام للإشعارات */}
          {!supported ? (
            <div className="p-3 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-hero-accent)]/50 dark:border-[var(--theme-accent)]/40 text-xs text-[var(--theme-text)] dark:text-[var(--theme-text)] flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] shrink-0" />
              <span>متصفحك الحالي لا يدعم إشعارات الويب أو تعمل في بيئة مقيدة.</span>
            </div>
          ) : permission !== 'granted' ? (
            <div className="p-3.5 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-hero-accent)]/60 dark:border-[var(--theme-accent)]/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                  <Bell className="w-4 h-4 text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)]" />
                  <span>تفعيل إذن الإشعارات مطلوب</span>
                </div>
                <span className="text-[10px] bg-[var(--theme-hero-accent)]/15 text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] px-2 py-0.5 rounded-full border border-[var(--theme-hero-accent)]/40 font-semibold">
                  غير مفعّل
                </span>
              </div>
              <p className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] leading-relaxed">
                لكي يعرض التطبيق تذكيراً بأذكار الصباح والمساء أثناء فتحه، يرجى الضغط على زر التفعيل والسماح بالإشعارات.
              </p>
              <button
                onClick={handleRequestPermission}
                className="w-full py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>السماح بالإشعارات الآن</span>
              </button>
            </div>
          ) : (
            /* الإذن ممنوح ومفعل */
            <div className="p-3 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-primary)]/40 dark:border-[var(--theme-primary)]/50 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--theme-primary)] animate-pulse" />
                <span className="font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                  إذن الإشعارات مفعّل في المتصفح بنجاح
                </span>
              </div>

              {/* زر التبديل الرئيسي */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) => handleToggleMaster(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[var(--theme-surface-alt)] dark:bg-[var(--theme-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[var(--theme-border)] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--theme-primary)]"></div>
              </label>
            </div>
          )}

          {/* 2. قسم أذكار الصباح */}
          <div className="p-3.5 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)] dark:border-[var(--theme-border)]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[var(--theme-hero-accent)]/12 dark:bg-[var(--theme-hero-accent)]/15 text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] flex items-center justify-center border border-[var(--theme-hero-accent)]/35">
                  <Sun className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] text-xs sm:text-sm font-surah-title">
                    تنبيه أذكار الصباح
                  </h4>
                  <p className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                    يبدأ بعد الفجر وحتى شروق الشمس
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.morningEnabled}
                  onChange={(e) => handleUpdate({ morningEnabled: e.target.checked })}
                  disabled={!settings.enabled}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--theme-surface-alt)] dark:bg-[var(--theme-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[var(--theme-border)] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--theme-primary)] disabled:opacity-40"></div>
              </label>
            </div>

            {/* تحديد وقت أذكار الصباح */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)]" />
                <span>وقت التنبيه:</span>
              </span>

              <input
                type="time"
                value={settings.morningTime}
                onChange={(e) => handleUpdate({ morningTime: e.target.value })}
                disabled={!settings.morningEnabled || !settings.enabled}
                className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-xl px-2.5 py-1 text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-mono font-bold focus:outline-hidden focus:border-[var(--theme-primary)] disabled:opacity-40"
              />
            </div>

            {/* أوقات سريعة مقترحة */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar pt-1">
              <span className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] shrink-0">أوقات مقترحة:</span>
              {['05:30', '06:00', '06:30', '07:00'].map((t) => (
                <button
                  key={t}
                  onClick={() => handleUpdate({ morningTime: t })}
                  disabled={!settings.morningEnabled || !settings.enabled}
                  className={`px-2 py-0.5 rounded-lg border text-xs font-mono transition ${
                    settings.morningTime === t
                      ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] font-bold border-[var(--theme-primary)]'
                      : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] text-[var(--theme-text)] dark:text-[var(--theme-text)] border-[var(--theme-border)] dark:border-[var(--theme-border)] hover:border-[var(--theme-hero-accent)]'
                  }`}
                >
                  {toArabicDigits(t)}
                </button>
              ))}
            </div>

            {/* معاينة نص إشعار الصباح */}
            <div className="p-2.5 rounded-xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] leading-relaxed font-surah-title">
              <span className="text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] font-bold">نموذج الإشعار: </span>
              "أصبَحْنا وأصبَحَ المُلْكُ للهِ، والحمدُ للهِ.. حان وقت أذكار الصباح لتحفظك يومك المبارك."
            </div>
          </div>

          {/* 3. قسم أذكار المساء */}
          <div className="p-3.5 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)] dark:border-[var(--theme-border)]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[var(--theme-primary)]/12 dark:bg-[var(--theme-primary)]/15 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)] flex items-center justify-center border border-[var(--theme-primary)]/30">
                  <Moon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] text-xs sm:text-sm font-surah-title">
                    تنبيه أذكار المساء
                  </h4>
                  <p className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                    يبدأ بعد العصر وحتى غروب الشمس
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.eveningEnabled}
                  onChange={(e) => handleUpdate({ eveningEnabled: e.target.checked })}
                  disabled={!settings.enabled}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--theme-surface-alt)] dark:bg-[var(--theme-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[var(--theme-border)] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--theme-primary)] disabled:opacity-40"></div>
              </label>
            </div>

            {/* تحديد وقت أذكار المساء */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)]" />
                <span>وقت التنبيه:</span>
              </span>

              <input
                type="time"
                value={settings.eveningTime}
                onChange={(e) => handleUpdate({ eveningTime: e.target.value })}
                disabled={!settings.eveningEnabled || !settings.enabled}
                className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-xl px-2.5 py-1 text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-mono font-bold focus:outline-hidden focus:border-[var(--theme-primary)] disabled:opacity-40"
              />
            </div>

            {/* أوقات سريعة مقترحة للمساء */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar pt-1">
              <span className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] shrink-0">أوقات مقترحة:</span>
              {['16:30', '17:00', '17:30', '18:00'].map((t) => (
                <button
                  key={t}
                  onClick={() => handleUpdate({ eveningTime: t })}
                  disabled={!settings.eveningEnabled || !settings.enabled}
                  className={`px-2 py-0.5 rounded-lg border text-xs font-mono transition ${
                    settings.eveningTime === t
                      ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] font-bold border-[var(--theme-primary)]'
                      : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] text-[var(--theme-text)] dark:text-[var(--theme-text)] border-[var(--theme-border)] dark:border-[var(--theme-border)] hover:border-[var(--theme-hero-accent)]'
                  }`}
                >
                  {toArabicDigits(t)}
                </button>
              ))}
            </div>

            {/* معاينة نص إشعار المساء */}
            <div className="p-2.5 rounded-xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] leading-relaxed font-surah-title">
              <span className="text-[var(--theme-accent-strong)] dark:text-[var(--theme-accent)] font-bold">نموذج الإشعار: </span>
              "أمْسَيْنا وأمْسَى المُلْكُ للهِ، والحمدُ للهِ.. حان وقت أذكار المساء لتحصين نفسك وأهلك."
            </div>
          </div>

          {/* 4. خيار صوت التنبيه */}
          <div className="p-3 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]" />
              )}
              <div>
                <div className="font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">نغمة التنبيه الروحانية</div>
                <div className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">عزف نغمات هادئة عند صدور الإشعار</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={playSpiritualChime}
                className="px-2.5 py-1 rounded-lg bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] hover:bg-[var(--theme-bg)] dark:hover:bg-[var(--theme-hero-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[10px] text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)] font-semibold transition"
                title="سماع نغمة التنبيه"
              >
                تجربة الصوت
              </button>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => handleUpdate({ soundEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--theme-surface-alt)] dark:bg-[var(--theme-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[var(--theme-border)] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--theme-primary)]"></div>
              </label>
            </div>
          </div>

          {/* 5. زر تجربة إشعار فوري أثناء فتح التطبيق */}
          <div className="pt-1">
            <button
              onClick={handleTestNotification}
              disabled={isTesting}
              className="w-full py-2.5 rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] hover:bg-[var(--theme-bg)] dark:hover:bg-[var(--theme-hero-bg)] border border-[var(--theme-hero-accent)]/55 dark:border-[var(--theme-accent)]/45 text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)] font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95 shadow-xs disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)]" />
              <span>{isTesting ? 'جاري إرسال الإشعار التجريبي...' : 'إرسال إشعار تجريبي الآن للتأكد'}</span>
            </button>
          </div>

          {testSuccess && (
            <div className="p-2.5 rounded-xl bg-[var(--theme-primary)]/10 dark:bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)]/40 text-xs text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)] shrink-0" />
              <span>تم إرسال الإشعار التجريبي بنجاح! راجع شريط إشعارات جهازك.</span>
            </div>
          )}

          {savedSuccess && (
            <div className="p-2 rounded-xl bg-[var(--theme-hero-accent)]/12 dark:bg-[var(--theme-hero-accent)]/15 border border-[var(--theme-hero-accent)]/40 text-[11px] text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)] text-center animate-fade-in font-semibold">
              تم حفظ إعدادات التنبيهات تلقائياً ✓
            </div>
          )}

        </div>

        {/* شريط الإغلاق والحفظ */}
        <div className="p-3 bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-t border-[var(--theme-border)] dark:border-[var(--theme-border)] flex items-center justify-between">
          <span className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] flex items-center gap-1 font-semibold">
            <Clock className="w-3.5 h-3.5 text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)]" />
            <span>التطبيق يحفظ أوقاتك المحددة تلقائياً</span>
          </span>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] font-bold text-xs active:scale-95 transition shadow-xs"
          >
            إتمام وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
