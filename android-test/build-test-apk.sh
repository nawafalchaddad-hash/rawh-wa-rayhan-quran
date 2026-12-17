#!/usr/bin/env bash
# روح وريحان — بناء APK (غلاف WebView) للتثبيت على الهاتف.
# ليس للنشر في المتجر، والتوقيع Debug محلي يولّد عند البناء ولا يُحفظ في المستودع.
#
# المتطلبات:
#   - JDK 17+ (javac, keytool) في PATH أو JAVA_HOME
#   - Android SDK: build-tools (aapt2, d8, zipalign, apksigner) و platform android-34
#     عيّن ANDROID_HOME أو مرّر BUILD_TOOLS و ANDROID_JAR صراحة.
#   - Python 3 مع Pillow لتوليد الأيقونات من public/brand/logo.png
#   - bun أو npm لبناء الويب (dist)
#
# الاستعمال:  bash android-test/build-test-apk.sh [versionCode] [versionName]
# الناتج:    android-test/out/rawh-wa-rayhan.apk + بصمته .sha256
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/android-test"
OUT="$APP/out"
BUILD="$OUT/build"
VERSION_CODE="${1:-13}"
VERSION_NAME="${2:-0.1.12}"

BUILD_TOOLS="${BUILD_TOOLS:-$(ls -d "${ANDROID_HOME:-$HOME/Android/Sdk}"/build-tools/* 2>/dev/null | sort -V | tail -1)}"
ANDROID_JAR="${ANDROID_JAR:-${ANDROID_HOME:-$HOME/Android/Sdk}/platforms/android-34/android.jar}"
[ -x "$BUILD_TOOLS/aapt2" ] || { echo "aapt2 غير موجود: عيّن BUILD_TOOLS"; exit 1; }
[ -f "$ANDROID_JAR" ] || { echo "android.jar غير موجود: عيّن ANDROID_JAR"; exit 1; }
command -v javac >/dev/null || { echo "javac غير موجود: ثبّت JDK 17+"; exit 1; }

# 1) بناء الويب ونسخه إلى assets/www
cd "$ROOT"
if command -v bun >/dev/null; then bun run build; else npm run build; fi
rm -rf "$BUILD" && mkdir -p "$BUILD/assets/www" "$BUILD/classes" "$BUILD/dex"
cp -R dist/. "$BUILD/assets/www/"

# 2) توليد الأيقونات من الشعار الرسمي داخل منطقة الأمان على خلفية كريمية
python3 - "$ROOT/public/brand/logo.png" "$BUILD/res" <<'PY'
import sys, os
from PIL import Image
logo = Image.open(sys.argv[1]).convert("RGBA")
res = sys.argv[2]
bg = (245, 238, 219, 255)  # #F5EEDB
densities = {"mdpi": (48, 108), "hdpi": (72, 162), "xhdpi": (96, 216),
             "xxhdpi": (144, 324), "xxxhdpi": (192, 432)}
for name, (icon, fg) in densities.items():
    d = os.path.join(res, f"mipmap-{name}")
    os.makedirs(d, exist_ok=True)
    # أيقونة عادية ودائرية: الشعار على خلفية كريمية
    canvas = Image.new("RGBA", (icon, icon), bg)
    inner = logo.resize((int(icon * 0.82), int(icon * 0.82)), Image.LANCZOS)
    canvas.alpha_composite(inner, ((icon - inner.width) // 2, (icon - inner.height) // 2))
    canvas.save(os.path.join(d, "ic_launcher.png"))
    canvas.save(os.path.join(d, "ic_launcher_round.png"))
    # مقدمة تكيفية: الشعار داخل منطقة الأمان المركزية
    fore = Image.new("RGBA", (fg, fg), (0, 0, 0, 0))
    inner = logo.resize((int(fg * 0.62), int(fg * 0.62)), Image.LANCZOS)
    fore.alpha_composite(inner, ((fg - inner.width) // 2, (fg - inner.height) // 2))
    fore.save(os.path.join(d, "ic_launcher_foreground.png"))
PY
cp -R "$APP/res/." "$BUILD/res/"

# 3) تجميع الموارد والمانيفست
sed -e "s/android:versionCode=\"[0-9]*\"/android:versionCode=\"$VERSION_CODE\"/" \
    -e "s/android:versionName=\"[^\"]*\"/android:versionName=\"$VERSION_NAME\"/" \
    "$APP/AndroidManifest.xml" > "$BUILD/AndroidManifest.xml"
"$BUILD_TOOLS/aapt2" compile --dir "$BUILD/res" -o "$BUILD/res.zip"
"$BUILD_TOOLS/aapt2" link -o "$BUILD/unsigned.apk" -I "$ANDROID_JAR" \
  --manifest "$BUILD/AndroidManifest.xml" -A "$BUILD/assets" "$BUILD/res.zip"

# 4) تجميع جافا وتحويلها DEX
javac -encoding UTF-8 -source 8 -target 8 -cp "$ANDROID_JAR" -d "$BUILD/classes" \
  "$APP/src/com/rawhwarayhan/app/MainActivity.java"
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$BUILD/dex" \
  $(find "$BUILD/classes" -name '*.class')
(cd "$BUILD/dex" && zip -q ../unsigned.apk classes.dex)

# 5) محاذاة وتوقيع Debug محلي (يولّد عند الحاجة، لا يُدفع للمستودع)
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
KEYSTORE="$OUT/debug.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US"
fi
mkdir -p "$OUT"
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android \
  --key-pass pass:android --out "$OUT/rawh-wa-rayhan.apk" "$BUILD/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT/rawh-wa-rayhan.apk"
(cd "$OUT" && sha256sum rawh-wa-rayhan.apk > rawh-wa-rayhan.apk.sha256)
echo "تم: $OUT/rawh-wa-rayhan.apk"
cat "$OUT/rawh-wa-rayhan.apk.sha256"
