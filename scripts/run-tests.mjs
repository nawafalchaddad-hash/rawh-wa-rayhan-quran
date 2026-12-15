#!/usr/bin/env node
// اختبار موحد: يشغّل مجموعات الاختبار الست كلها ويبلّغ بحالتها بصدق.
// يخرج برمز غير صفري إن فشلت أي مجموعة، فلا يُدّعى نجاح غير واقع.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const suites = [
  'batch1Verification.test.ts',
  'batch2Verification.test.ts',
  'batch3AVerification.test.ts',
  'batch3BVerification.test.ts',
  'batch4AServiceWorker.test.ts',
  'batch4BDedicationAndStability.test.ts',
];
const tsx = join(root, 'node_modules', '.bin', 'tsx');
if (!existsSync(tsx)) {
  console.error('tsx غير مثبت؛ ثبّت الاعتماديات أولاً (bun install أو npm install).');
  process.exit(2);
}

const results = [];
for (const suite of suites) {
  console.log(`\n===== ${suite} =====`);
  const run = spawnSync(tsx, [join('tests', suite)], { cwd: root, stdio: 'inherit' });
  results.push({ suite, ok: run.status === 0, status: run.status });
}

const passed = results.filter((r) => r.ok).length;
console.log('\n===== ملخص الاختبارات الموحد =====');
for (const r of results) console.log(`${r.ok ? '✓ ناجحة' : '✗ فاشلة'}  ${r.suite}`);
console.log(`النتيجة: ${passed}/${results.length} مجموعة ناجحة.`);
process.exit(passed === results.length ? 0 : 1);
