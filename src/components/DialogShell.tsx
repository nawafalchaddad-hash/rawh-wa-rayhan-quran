import React from 'react';
import { X } from 'lucide-react';

/**
 * غلاف النوافذ المصنف (الخطوة 3، 2026-12-16).
 * ثلاثة أنماط صريحة فقط: نافذة نمطية، ورقة سفلية، ملء شاشة.
 * العقد الموحد: حركة انسدال واحدة، إغلاق بالخلفية وEscape
 * (عبر مدير التكديس) وزر إغلاق واحد مسمى عربياً بمساحة
 * لمس 48، وحبس تركيز وإعادته عبر مدير التكديس في
 * src/utils/accessibility.ts. ورقة الآية استثناء موثق:
 * غير محبوسة ليبقى المصحف قابلاً للمس فوقها، ولها زر
 * إغلاق صريح وسحب من مقبضها فقط.
 */
export type DialogVariant = 'modal' | 'sheet' | 'fullscreen';

export const DialogCloseButton: React.FC<{
  onClose: () => void;
  label: string;
  className?: string;
}> = ({ onClose, label, className = '' }) => (
  <button
    type="button"
    data-dialog-close
    aria-label={label}
    title={label}
    onClick={onClose}
    className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full cursor-pointer ${className}`}
  >
    <X className="h-5 w-5" aria-hidden="true" />
  </button>
);

export const DialogShell: React.FC<{
  variant: DialogVariant;
  label: string;
  onClose?: () => void;
  closeLabel?: string;
  children: React.ReactNode;
  panelClassName?: string;
  testId?: string;
}> = ({ variant, label, onClose, closeLabel, children, panelClassName = '', testId }) => (
  <div
    dir="rtl"
    role="dialog"
    aria-modal="true"
    aria-label={label}
    data-dialog-variant={variant}
    data-testid={testId}
    onClick={onClose}
    className={`fixed inset-0 flex bg-black/45 backdrop-blur-xs animate-fade-in ${
      variant === 'sheet'
        ? 'items-end justify-center'
        : variant === 'fullscreen'
          ? 'items-stretch justify-center'
          : 'items-center justify-center p-4'
    }`}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className={`rwr-dialog-panel ${panelClassName}`}
    >
      {onClose && closeLabel ? (
        <div className="flex justify-end">
          <DialogCloseButton onClose={onClose} label={closeLabel} />
        </div>
      ) : null}
      {children}
    </div>
  </div>
);
