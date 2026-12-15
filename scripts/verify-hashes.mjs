#!/usr/bin/env node
// التحقق من بصمتَي القرآن والخط مقابل سجل المصادر data/manifest.json.
// أي اختلاف يعني أن ملفاً مصدّقاً تغيّر دون تحديث بصمته، فيفشل التحقق.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'data/manifest.json'), 'utf8'));

const targets = [
  { section: 'quran', path: 'public/data/quran.json', label: 'نص القرآن' },
  { section: 'font', path: 'public/fonts/UthmanicHafs1Ver18.woff2', label: 'خط المصحف' },
];

let failed = 0;
for (const t of targets) {
  const section = manifest.sections.find((s) => s.id === t.section);
  const entry = section?.localFiles?.find((f) => f.path === t.path);
  if (!entry?.sha256) {
    console.error(`✗ ${t.label}: لا بصمة موثقة لـ ${t.path} في السجل.`);
    failed++;
    continue;
  }
  const actual = createHash('sha256').update(readFileSync(join(root, t.path))).digest('hex');
  if (actual === entry.sha256) {
    console.log(`✓ ${t.label} (${t.path}): البصمة مطابقة للسجل.`);
  } else {
    console.error(`✗ ${t.label} (${t.path}): البصمة مختلفة عن السجل.\n  المتوقعة: ${entry.sha256}\n  الفعلية:  ${actual}`);
    failed++;
  }
}
process.exit(failed === 0 ? 0 : 1);
