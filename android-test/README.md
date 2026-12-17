# روح وريحان — APK

غلاف WebView يحمل بناء الويب (`dist`) داخل `assets/www` لتثبيت التطبيق
على هاتف حقيقي. المشروع نفسه PWA بلا Capacitor أو Android أصلي.

- الحزمة: `com.rawhwarayhan.app` — الاسم الظاهر: «روح وريحان»
- Android 8 (minSdk 26) فأحدث، targetSdk 34
- التوقيع Debug محلي يولّد عند البناء؛ **ليس للنشر في المتجر**
- ملف APK الثنائي لا يُحفظ في git؛ يُبنى محلياً بالوصفة أدناه ويُسلّم ملفاً،
  باسم `rawh-wa-rayhan.apk`، وبصمته وتقرير فحصه محفوظان هنا
- ملء الشاشة غامر حقيقي، وزر الرجوع يسأل مكدس الويب أولاً: كل ضغطة خطوة سابقة واحدة والخروج من الرئيسية فقط

## البناء

```bash
bash android-test/build-test-apk.sh [versionCode] [versionName]
```

المتطلبات: JDK 17+، Android SDK build-tools وplatform android-34
(`ANDROID_HOME` أو `BUILD_TOOLS` و`ANDROID_JAR`)، Python 3 مع Pillow،
وbun أو npm لبناء الويب. الناتج في `android-test/out/` مع بصمته،
والمجلد `out/` لا يُدفع للمستودع.

## الحدود

- التلاوة الخارجية تحتاج إنترنت.
- إشعارات الأذان بالخلفية غير مضمونة في غلاف WebView.
- عند تحديث نسخة سابقة ارفع `versionCode`، واحذف القديمة إن بقي
  كاش أيقونة اللانشر.
