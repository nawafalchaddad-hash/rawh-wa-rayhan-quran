/**
 * تحويل الأرقام الإنجليزية إلى الأرقام المشرقية المستخدمة في المصاحف الشريفة
 */
export function toArabicDigits(num: number | string): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/[0-9]/g, (w) => digits[+w]);
}

/**
 * تحويل الأرقام العربية المشرقية والفارسية إلى أرقام غربية قياسية للبحث والانتقال المباشر للصفحات
 */
export function toWesternDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}
