package com.rawhwarayhan.app;
import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import android.os.Build;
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
import android.view.WindowManager;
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
    // حالة كل نوع منفصلة تماماً (خيار، نشاط، صوت محفوظ، تركيز،
    // قفل إيقاظ) فلا ينهي أحدهما الآخر ولا يستبدل تركيزه. صوت
    // WebView على قناة الوسائط، فالتدخل الأصلي الممكن هو رفع
    // مستوى الوسائط إن كان مكتوماً فقط أثناء التشغيل وإعادته
    // بعده، مع طلب تركيز صوتي. «عدم الإزعاج» الكلي وإيقاف
    // الجهاز لا يتجاوزهما هذا، ويُعلن ذلك في موضع الخيار.
    // الظهور فوق شاشة القفل فقط: لا فكّ لقفل آمن ولا طلب إزالة
    // شاشة القفل أبداً.
    private static class BypassState {
        boolean optionEnabled = false;
        boolean active = false;
        int savedMusicVolume = -1;
        int raisedMusicVolume = -1;
        AudioFocusRequest focusRequest = null;
        PowerManager.WakeLock wakeLock = null;
    }
    private final BypassState adhanState = new BypassState();
    private final BypassState recitationState = new BypassState();

    private BypassState stateFor(String kind) {
        if ("adhan".equals(kind)) return adhanState;
        if ("recitation".equals(kind)) return recitationState;
        return null;
    }
    private BypassState otherState(BypassState st) {
        return st == adhanState ? recitationState : adhanState;
    }
    // setShowWhenLocked/setTurnScreenOn من API 27، وminSdk 26:
    // حارس إصدار مع بديل أعلام النافذة على 26، والتقاط Throwable
    // لأن غياب الطريقة يرمي NoSuchMethodError لا Exception.
    // علم الظهور واحد للنشاط، فيُشتق من خيار/نشاط النوعين معاً:
    // إطفاء أحدهما يلغيه ما لم يبقَ الآخر مفعّلاً أو مشغّلاً.
    private void applyShowWhenLocked() {
        boolean show = adhanState.optionEnabled || adhanState.active
            || recitationState.optionEnabled || recitationState.active;
        try {
            if (Build.VERSION.SDK_INT >= 27) {
                setShowWhenLocked(show);
            } else if (show) {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
            } else {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
            }
        } catch (Throwable ignored) {}
    }
    private void applyTurnScreenOn(boolean on) {
        try {
            if (Build.VERSION.SDK_INT >= 27) {
                setTurnScreenOn(on);
            } else if (on) {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            } else {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            }
        } catch (Throwable ignored) {}
    }
    // WindowInsetsController وWindowInsets.Type من API 30:
    // حارس إصدار مع بديل SYSTEM_UI_FLAG على الأقدم، وThrowable
    // لأن غياب الصنف يرمي NoClassDefFoundError لا Exception.
    private void hideSystemBars() {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                WindowInsetsController c = getWindow().getInsetsController();
                if (c != null) {
                    c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                }
            } else {
                getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
            }
        } catch (Throwable ignored) {}
    }
    private void showSystemBars() {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                WindowInsetsController c = getWindow().getInsetsController();
                if (c != null) c.show(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
            } else {
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
            }
        } catch (Throwable ignored) {}
    }
    private void acquireWakeLock(BypassState st, boolean adhan) {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm == null) return;
            if (st.wakeLock == null) {
                st.wakeLock = pm.newWakeLock(
                    adhan
                        ? PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP
                        : PowerManager.PARTIAL_WAKE_LOCK,
                    adhan ? "rawh:adhan" : "rawh:recitation");
                st.wakeLock.setReferenceCounted(false);
            }
            st.wakeLock.acquire(adhan ? 10 * 60 * 1000L : 4 * 60 * 60 * 1000L);
        } catch (Throwable ignored) {}
    }
    private void releaseWakeLock(BypassState st) {
        try {
            if (st.wakeLock != null && st.wakeLock.isHeld()) st.wakeLock.release();
        } catch (Throwable ignored) {}
    }
    private void beginBypass(String kind) {
        BypassState st = stateFor(kind);
        if (st == null) return;
        boolean adhan = st == adhanState;
        try {
            if (!st.active) {
                st.active = true;
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am != null) {
                    // الرفع إن كان مكتوماً فقط كما يُعلن بجانب الخيار:
                    // مستوى غير صفري يبقى كما اختاره المستخدم، وإن
                    // كان النوع الآخر قد رفع أصلاً فلا رفع ثانٍ ولا
                    // حفظ للمستوى المرفوع على أنه الأصلي.
                    int cur = am.getStreamVolume(AudioManager.STREAM_MUSIC);
                    if (cur == 0 && otherState(st).raisedMusicVolume < 0) {
                        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                        int floor = Math.max(1, (int) Math.round(max * 0.6));
                        st.savedMusicVolume = cur;
                        st.raisedMusicVolume = floor;
                        am.setStreamVolume(AudioManager.STREAM_MUSIC, floor, 0);
                    }
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(adhan ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build();
                    st.focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(attrs)
                        .setWillPauseWhenDucked(false)
                        .build();
                    am.requestAudioFocus(st.focusRequest);
                }
            }
            applyShowWhenLocked();
            if (adhan) applyTurnScreenOn(true);
            acquireWakeLock(st, adhan);
        } catch (Throwable ignored) {
            // فشل جزئي لا يترك صوتاً مرفوعاً أو تركيزاً معلّقاً
            endBypassState(st);
        }
    }
    private void endBypassState(BypassState st) {
        boolean adhan = st == adhanState;
        try {
            st.active = false;
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && st.focusRequest != null) {
                try { am.abandonAudioFocusRequest(st.focusRequest); } catch (Throwable ignored) {}
            }
            st.focusRequest = null;
            if (am != null && st.raisedMusicVolume >= 0) {
                BypassState other = otherState(st);
                if (other.active && other.raisedMusicVolume < 0) {
                    // النوع الآخر ما زال مشغّلاً على المستوى المرفوع:
                    // تنتقل ملكية الإعادة إليه فلا يُكتم صوته، ويعيد
                    // هو المستوى الأصلي عند انتهائه.
                    other.savedMusicVolume = st.savedMusicVolume;
                    other.raisedMusicVolume = st.raisedMusicVolume;
                } else if (!other.active && st.savedMusicVolume >= 0
                        && am.getStreamVolume(AudioManager.STREAM_MUSIC) == st.raisedMusicVolume) {
                    // إعادة فقط إن لم يغيّر المستخدم المستوى بنفسه
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, st.savedMusicVolume, 0);
                }
            }
            st.savedMusicVolume = -1;
            st.raisedMusicVolume = -1;
        } catch (Throwable ignored) {
            st.focusRequest = null;
            st.savedMusicVolume = -1;
            st.raisedMusicVolume = -1;
        } finally {
            releaseWakeLock(st);
            if (adhan) applyTurnScreenOn(false);
            applyShowWhenLocked();
        }
    }
    private void setBypassOption(BypassState st, boolean enabled) {
        st.optionEnabled = enabled;
        if (!enabled) {
            // إطفاء الخيار ينهي تجاوز هذا النوع وحده فوراً (صوت
            // وتركيز وقفل إيقاظ) ويلغي showWhenLocked إن لم يبقَ
            // النوع الآخر مفعّلاً أو مشغّلاً.
            endBypassState(st);
        } else {
            applyShowWhenLocked();
        }
    }
    public class SilentBypassBridge {
        @JavascriptInterface public void setAdhanLockScreen(boolean enabled) {
            runOnUiThread(() -> {
                try { setBypassOption(adhanState, enabled); } catch (Throwable ignored) {}
            });
        }
        @JavascriptInterface public void setRecitationLockScreen(boolean enabled) {
            runOnUiThread(() -> {
                try { setBypassOption(recitationState, enabled); } catch (Throwable ignored) {}
            });
        }
        @JavascriptInterface public void beginSilentBypass(String kind) {
            runOnUiThread(() -> {
                try { beginBypass(kind); } catch (Throwable ignored) {}
            });
        }
        @JavascriptInterface public void endSilentBypass(String kind) {
            runOnUiThread(() -> {
                try {
                    BypassState st = stateFor(kind);
                    if (st != null) endBypassState(st);
                } catch (Throwable ignored) {}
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
                hideSystemBars();
            }
            @Override public void onHideCustomView() {
                if (customView == null) return;
                setContentView(web);
                customView = null;
                showSystemBars();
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
        if (!adhanState.optionEnabled && !adhanState.active
                && !recitationState.optionEnabled && !recitationState.active) web.onPause();
        super.onPause();
    }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() {
        // لا يبقى صوت مرفوع أو تركيز أو قفل إيقاظ بعد موت النشاط
        try { endBypassState(adhanState); } catch (Throwable ignored) {}
        try { endBypassState(recitationState); } catch (Throwable ignored) {}
        super.onDestroy();
    }
}
