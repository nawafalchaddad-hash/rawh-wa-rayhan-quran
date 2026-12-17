import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/**
 * قائمة التخزين المسبق لقشرة التطبيق (الخطوة 4 من إصلاح موانع
 * الدمج، 2026-12-15): تُولَّد من مخرجات البناء نفسها فتشمل ملفات
 * JS وCSS المبصمة بأسمائها الفعلية في هذا البناء، ولا تعتمد على
 * قائمة يدوية تنسى ملفاً عند تغيير البصمة. يقرأها عامل الخدمة
 * عند التثبيت من /precache-manifest.json ويخزن كل ما فيها ذرياً،
 * فإن غابت (بيئة تطوير) رجع إلى قائمته الثابتة.
 */
const SHELL_STATIC_ASSETS = [
  '/',
  '/index.html',
  '/dedication/',
  '/dedication/index.html',
  '/listen/',
  '/listen/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/brand/logo-256.png',
  '/assets/emblems/ruh-emblems-sprite.svg',
  '/data/surahs.json',
  '/data/quran.json',
  '/fonts/UthmanicHafs_V22.ttf',
];

function precacheManifestPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'rooh-precache-manifest',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      // من القرص بعد اكتمال البناء: أسماء المداخل في حزمة
      // التجميع قد لا تُكتب ملفات فعلية، والمخزَّن مسبقاً يجب
      // أن يكون موجوداً فعلاً وإلا فشل تثبيت عامل الخدمة
      const assetsDir = path.join(outDir, 'assets');
      const bundleAssets: string[] = [];
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else if (/\.(?:js|css)$/.test(entry.name)) {
            bundleAssets.push(
              `/${path.relative(outDir, full).split(path.sep).join('/')}`
            );
          }
        }
      };
      if (fs.existsSync(assetsDir)) walk(assetsDir);
      const assets = Array.from(
        new Set([...SHELL_STATIC_ASSETS, ...bundleAssets])
      ).sort();
      fs.writeFileSync(
        path.join(outDir, 'precache-manifest.json'),
        JSON.stringify({version: 1, assets}, null, 2)
      );
    },
  };
}

/**
 * فصل المعلّق عن التوزيع (2026-12-17): ملفات الأذان الأربعة
 * عشر الأصلية باقية في المستودع بلا حذف، لكنها لا تدخل حزمة
 * الإنتاج dist ما دامت حقوق توزيعها غير مثبتة؛ المعروض
 * والموزَّع صوتا CC0 بثاً من مصدرهما. تُحذف النسخ التي نسخها
 * Vite من public بعد اكتمال البناء، فيبقى المصدر كما هو
 * وتعود الملفات للحزمة برفع الحجز عند ثبوت الإذن.
 */
function excludePendingAdhanPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'rooh-exclude-pending-adhan',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const adhanDir = path.join(outDir, 'audio', 'adhan');
      if (!fs.existsSync(adhanDir)) return;
      for (const entry of fs.readdirSync(adhanDir)) {
        if (/\.mp3$/i.test(entry)) {
          fs.rmSync(path.join(adhanDir, entry), {force: true});
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), precacheManifestPlugin(), excludePendingAdhanPlugin()],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          dedication: path.resolve(__dirname, 'dedication/index.html'),
          listen: path.resolve(__dirname, 'listen/index.html'),
        },
      },
    },
  };
});
