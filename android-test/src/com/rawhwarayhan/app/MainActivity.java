package com.rawhwarayhan.app;
import android.app.Activity;
import android.content.Intent;
import android.app.KeyguardManager;
import android.content.Context;
import android.os.PowerManager;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    private WebView web;
    private PermissionRequest pending;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private static final String HOST = "appassets.androidplatform.net";
    // تجاوز الوضع الساكن بخيار المستخدم كلاً في موضعه (قراء/أذان):
    // صوت WebView على قناة الوسائط، فالتدخل الأصلي الممكن هو رفع
    // مستوى الوسائط إن كان مكتوماً أثناء التشغيل وإعادته بعده،
    // مع طلب تركيز صوتي. «عدم الإزعاج» الكلي وإيقاف الجهاز لا
    // يتجاوزهما هذا، ويُعلن ذلك في موضع الخيار داخل التطبيق.
    private int savedMusicVolume = -1;
    private AudioFocusRequest focusRequest;
    private boolean adhanLockScreenEnabled = false;
    private boolean recitationLockScreenEnabled = false;
    private PowerManager.WakeLock adhanWakeLock;
    private PowerManager.WakeLock recitationWakeLock;
    // الاستماع للقراء والشاشة مغلقة: قفل إيقاظ جزئي يبقي الصوت
    // يعمل بعد إغلاق الشاشة، والنشاط يظهر فوق شاشة القفل.
    private void applyRecitationLockScreen(boolean playingNow) {
        try {
            if (recitationLockScreenEnabled) setShowWhenLocked(true);
            if (recitationLockScreenEnabled && playingNow) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    if (recitationWakeLock == null) {
                        recitationWakeLock = pm.newWakeLock(
                            PowerManager.PARTIAL_WAKE_LOCK, "rawh:recitation");
                        recitationWakeLock.setReferenceCounted(false);
                    }
                    recitationWakeLock.acquire(4 * 60 * 60 * 1000L);
                }
            }
        } catch (Exception ignored) {}
    }
    private void releaseRecitationWakeLock() {
        try {
            if (recitationWakeLock != null && recitationWakeLock.isHeld()) recitationWakeLock.release();
        } catch (Exception ignored) {}
    }
    // خيار الأذان مفعّلاً: النشاط يظهر فوق شاشة القفل ويوقظ
    // الشاشة عند بدء الأذان، فيُرى الأذان والهاتف مقفل الشاشة.
    private void applyAdhanLockScreen(boolean wakeNow) {
        try {
            setShowWhenLocked(adhanLockScreenEnabled);
            setTurnScreenOn(adhanLockScreenEnabled && wakeNow);
            if (adhanLockScreenEnabled && wakeNow) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    if (adhanWakeLock == null) {
                        adhanWakeLock = pm.newWakeLock(
                            PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP,
                            "rawh:adhan");
                        adhanWakeLock.setReferenceCounted(false);
                    }
                    adhanWakeLock.acquire(10 * 60 * 1000L);
                }
                KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                if (km != null) km.requestDismissKeyguard(this, null);
            }
        } catch (Exception ignored) {}
    }
    private void releaseAdhanWakeLock() {
        try {
            if (adhanWakeLock != null && adhanWakeLock.isHeld()) adhanWakeLock.release();
            setTurnScreenOn(false);
        } catch (Exception ignored) {}
    }
    public class SilentBypassBridge {
        @JavascriptInterface public void setAdhanLockScreen(boolean enabled) {
            runOnUiThread(() -> {
                adhanLockScreenEnabled = enabled;
                applyAdhanLockScreen(false);
                if (!enabled) releaseAdhanWakeLock();
            });
        }
        @JavascriptInterface public void setRecitationLockScreen(boolean enabled) {
            runOnUiThread(() -> {
                recitationLockScreenEnabled = enabled;
                applyRecitationLockScreen(false);
                if (!enabled) releaseRecitationWakeLock();
            });
        }
        @JavascriptInterface public void beginSilentBypass(String kind) {
            runOnUiThread(() -> {
                try {
                    AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                    if (am == null) return;
                    int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                    int cur = am.getStreamVolume(AudioManager.STREAM_MUSIC);
                    if (savedMusicVolume < 0) savedMusicVolume = cur;
                    int floor = Math.max(1, (int) Math.round(max * 0.6));
                    if (cur < floor) am.setStreamVolume(AudioManager.STREAM_MUSIC, floor, 0);
                    int usage = "adhan".equals(kind)
                        ? AudioAttributes.USAGE_ALARM
                        : AudioAttributes.USAGE_MEDIA;
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(usage)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build();
                    focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(attrs)
                        .setWillPauseWhenDucked(false)
                        .build();
                    am.requestAudioFocus(focusRequest);
                    if ("adhan".equals(kind)) {
                        adhanLockScreenEnabled = true;
                        applyAdhanLockScreen(true);
                    } else if ("recitation".equals(kind)) {
                        recitationLockScreenEnabled = true;
                        applyRecitationLockScreen(true);
                    }
                } catch (Exception ignored) {}
            });
        }
        @JavascriptInterface public void endSilentBypass(String kind) {
            runOnUiThread(() -> {
                try {
                    AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                    if (am == null) return;
                    if (focusRequest != null) { am.abandonAudioFocusRequest(focusRequest); focusRequest = null; }
                    if (savedMusicVolume >= 0) {
                        am.setStreamVolume(AudioManager.STREAM_MUSIC, savedMusicVolume, 0);
                        savedMusicVolume = -1;
                    }
                    if ("adhan".equals(kind)) releaseAdhanWakeLock();
                    if ("recitation".equals(kind)) releaseRecitationWakeLock();
                } catch (Exception ignored) {}
            });
        }
    }
    private static final Map<String,String> MIME = new HashMap<>();
    static {
        MIME.put("html","text/html"); MIME.put("js","text/javascript"); MIME.put("mjs","text/javascript");
        MIME.put("css","text/css"); MIME.put("json","application/json"); MIME.put("webmanifest","application/manifest+json");
        MIME.put("png","image/png"); MIME.put("jpg","image/jpeg"); MIME.put("jpeg","image/jpeg");
        MIME.put("webp","image/webp"); MIME.put("svg","image/svg+xml"); MIME.put("ico","image/x-icon");
        MIME.put("ttf","font/ttf"); MIME.put("woff","font/woff"); MIME.put("woff2","font/woff2");
        MIME.put("mp3","audio/mpeg"); MIME.put("txt","text/plain"); MIME.put("xml","text/xml");
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(-1,-1));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        CookieManager.getInstance().setAcceptCookie(true);
        web.addJavascriptInterface(new SilentBypassBridge(), "RawhAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                if (path == null || path.equals("/")) path = "/index.html";
                String asset = "www" + path;
                try {
                    InputStream in = getAssets().open(asset);
                    String ext = path.contains(".") ? path.substring(path.lastIndexOf('.')+1).toLowerCase() : "";
                    String mime = MIME.getOrDefault(ext, "application/octet-stream");
                    Map<String,String> h = new HashMap<>();
                    h.put("Access-Control-Allow-Origin","*");
                    h.put("Cache-Control","no-cache");
                    return new WebResourceResponse(mime, "utf-8", 200, "OK", h, in);
                } catch (IOException e) {
                    // SPA fallback for extensionless routes
                    if (!path.substring(path.lastIndexOf('/')+1).contains(".")) {
                        try { return new WebResourceResponse("text/html","utf-8",200,"OK",new HashMap<>(),getAssets().open("www/index.html")); }
                        catch (IOException ignored) {}
                    }
                    return new WebResourceResponse("text/plain","utf-8",404,"Not Found",new HashMap<>(),new ByteArrayInputStream(new byte[0]));
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    cb.invoke(origin, true, false);
                } else {
                    requestPermissions(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
                    cb.invoke(origin, true, false);
                }
            }
            // ملء شاشة حقيقي من صفحة الويب: عرض مخصص غامر يخفي
            // شريطي النظام، والرجوع يخرج منه أولاً قبل أي تنقل.
            @Override public void onShowCustomView(View view, CustomViewCallback cb) {
                if (customView != null) { cb.onCustomViewHidden(); return; }
                customView = view;
                customViewCallback = cb;
                setContentView(customView);
                WindowInsetsController c = getWindow().getInsetsController();
                if (c != null) {
                    c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                }
            }
            @Override public void onHideCustomView() {
                if (customView == null) return;
                setContentView(web);
                customView = null;
                WindowInsetsController c = getWindow().getInsetsController();
                if (c != null) c.show(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                if (customViewCallback != null) customViewCallback.onCustomViewHidden();
                customViewCallback = null;
            }
            @Override public void onPermissionRequest(PermissionRequest req) {
                boolean audio = false;
                for (String res : req.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) audio = true;
                if (audio && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    pending = req;
                    requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 2);
                } else req.grant(req.getResources());
            }
        });
        if (b != null) web.restoreState(b); else web.loadUrl("https://" + HOST + "/");
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
        if (code == 2 && pending != null) {
            if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) pending.grant(pending.getResources());
            else pending.deny();
            pending = null;
        }
    }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override public void onBackPressed() {
        // مكدس رجوع واحد في الويب: كل ضغطة خطوة سابقة واحدة
        // (قائمة، تأكيد، طي، نافذة، انسدال، تظليل، صفحة فقط،
        // شاشة سابقة)، والخروج فقط من الرئيسية بلا شيء مفتوح.
        // لا يخرج من ملء الشاشة قبل إغلاق الانسدال المفتوح داخلها.
        web.evaluateJavascript(
            "window.__rwrHandleBack?window.__rwrHandleBack():false",
            value -> {
                if ("true".equals(value)) return;
                if (customView != null) {
                    web.evaluateJavascript("if(document.fullscreenElement)document.exitFullscreen();", null);
                } else if (web.canGoBack()) {
                    web.goBack();
                } else {
                    super.onBackPressed();
                }
            });
    }
    @Override protected void onPause() {
        // الاستماع والأذان بخيار المستخدم يستمران والشاشة مغلقة:
        // لا نوقف WebView عند التصغير/القفل ما دام الخيار مفعّلاً.
        if (!adhanLockScreenEnabled && !recitationLockScreenEnabled) web.onPause();
        super.onPause();
    }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
}
