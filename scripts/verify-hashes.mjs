#!/usr/bin/env node
// التحقق من بصمات سجل المصادر data/manifest.json كلها، لا
// القرآن والخط فقط: أي ملف موثق تغيّر دون تحديث بصمته في
// السجل يفشل التحقق، حتى لا تنحرف بصمات ملفات الكود والبيانات
// صامتاً كما حدث لبصمتين قبل إصلاح موانع الدمج 2026-12-17.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'data/manifest.json'), 'utf8'));

const entries = [];
for (const section of manifest.sections || []) {
  for (const entry of section.localFiles || []) {
    if (entry?.path && entry?.sha256) entries.push(entry);
  }
}

let failed = 0;
const seen = new Map();
for (const entry of entries) {
  const filePath = join(root, entry.path);
  if (!existsSync(filePath)) {
    console.error(`✗ ${entry.path}: ملف موثق في السجل غير موجود.`);
    failed++;
    continue;
  }
  let actual = seen.get(entry.path);
  if (!actual) {
    actual = createHash('sha256').update(readFileSync(filePath)).digest('hex');
    seen.set(entry.path, actual);
  }
  if (actual !== entry.sha256) {
    console.error(
      `✗ ${entry.path}: البصمة مختلفة عن السجل.\n  المتوقعة: ${entry.sha256}\n  الفعلية:  ${actual}`
    );
    failed++;
  }
}

if (failed === 0) {
  console.log(
    `✓ بصمات سجل المصادر كلها مطابقة: ${entries.length} قيداً (${seen.size} ملفاً فريداً)، منها القرآن والخط.`
  );
} else {
  console.error(`✗ ${failed} بصمة مخالفة من ${entries.length} قيداً في سجل المصادر.`);
}
process.exit(failed === 0 ? 0 : 1);
