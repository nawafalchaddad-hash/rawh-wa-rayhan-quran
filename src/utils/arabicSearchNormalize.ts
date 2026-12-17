/** تطبيع عربي للبحث وتنظيف نص العرض، مشترك بين خدمات الحديث. */

export function normalizeArabicForSearch(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200E\u200F]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function cleanHadithDisplayText(text?: string): string {
  if (!text) return '';
  return text.replace(/[\u200E\u200F]/g, '').replace(/\s+/g, ' ').trim();
}
