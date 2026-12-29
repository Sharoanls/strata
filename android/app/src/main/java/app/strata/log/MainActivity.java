package app.strata.log;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** The one screen: Strata's web pages, served from inside the app under a private https address so camera and location work. */
public class MainActivity extends Activity {
    static final String HOST = "app.strata.internal", HOME = "https://" + HOST + "/index.html";
    static final int CAMERA = 1, PLACE = 2, NOTIFY = 3, HEALTH = 4, VOICE = 5;
    static MainActivity live;
    WebView web;
    private boolean ready, front;
    private static int crashes; private static long crashed;
    private int top, bottom;
    private PermissionRequest camAsk;
    private GeolocationPermissions.Callback placeAsk;
    private String placeOrigin;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        live = this;
        Notify.channels(this);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        web = new WebView(this);
        web.setBackgroundColor(0xFF08080A);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(this), "WLAndroid");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Asks());
        web.setOnApplyWindowInsetsListener((v, in) -> { insets(in); return in; });
        setContentView(web);
        web.loadUrl(HOME);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFY);
    }

    private void insets(WindowInsets in) {
        int keys = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets bars = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            top = bars.top; bottom = bars.bottom;
            keys = in.getInsets(WindowInsets.Type.ime()).bottom;
        } else { top = in.getSystemWindowInsetTop(); bottom = in.getSystemWindowInsetBottom(); if (bottom > 200 * getResources().getDisplayMetrics().density) { keys = bottom; bottom = 0; } }
        View root = (View) web.getParent();
        if (root != null && root.getPaddingBottom() != keys) root.setPadding(0, 0, 0, keys);
        sendInsets(keys > 0);
    }
    private void sendInsets(boolean typing) {
        float d = getResources().getDisplayMetrics().density;
        js("window.wlInset&&wlInset(" + Math.round(top / d) + "," + (typing ? 0 : Math.round(bottom / d)) + ")");
    }

    void js(String code) { runOnUiThread(() -> { if (web != null && ready) web.evaluateJavascript(code, null); }); }
    /** hands an object to one of the page's window.wl… functions */
    void call(String fn, JSONObject o) { js("window." + fn + "&&" + fn + "(" + o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ")"); }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); }
    @Override protected void onResume() { super.onResume(); front = true; web.onResume(); js("window.wlResume&&wlResume()"); }
    @Override protected void onPause() { front = false; web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { if (live == this) live = null; web.destroy(); web = null; super.onDestroy(); }
    /** a button was tapped on a notification while the page is on screen */
    static void nudge() { MainActivity a = live; if (a != null && a.front) a.js("window.wlResume&&wlResume()"); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (!ready) { moveTaskToBack(true); return; }
        web.evaluateJavascript("!!(window.wlBack&&wlBack())", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    /* ---- pages ---- */
    private static final Map<String, String> MIME = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json",
        "woff2", "font/woff2", "ttf", "font/ttf", "png", "image/png", "jpg", "image/jpeg", "webp", "image/webp", "mp4", "video/mp4");
    private final class Pages extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath(), ext = p.substring(p.lastIndexOf('.') + 1), type = MIME.getOrDefault(ext, "text/plain");
            boolean text = type.startsWith("text") || ext.equals("json");
            try {
                InputStream in = getAssets().open("www" + p);
                return new WebResourceResponse(type, text ? "utf-8" : null, 200, "OK", Map.of("Cache-Control", "no-cache"), in);
            } catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Map.of(), new ByteArrayInputStream(new byte[0])); }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            String s = r.getUrl().getScheme();
            if ("https".equals(s) || "http".equals(s) || "mailto".equals(s)) open(new Intent(Intent.ACTION_VIEW, r.getUrl()));
            return true;
        }
        @Override public void onPageFinished(WebView v, String url) { ready = true; web.requestApplyInsets(); sendInsets(false); }
        @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
            ready = false; long now = android.os.SystemClock.elapsedRealtime();
            crashes = now - crashed > 120000 ? 1 : crashes + 1; crashed = now;
            if (crashes <= 3) { recreate(); return true; }
            android.widget.TextView t = new android.widget.TextView(MainActivity.this); t.setTextColor(Color.WHITE); t.setTextSize(18); t.setGravity(android.view.Gravity.CENTER); t.setPadding(80, 80, 80, 80);
            t.setText("Strata’s screen keeps stopping. Your entries are safe. Update “Android System WebView” in the Play Store, then tap here to try again");
            t.setOnClickListener(x -> { crashes = 0; recreate(); }); setContentView(t); return true;
        }
    }
    boolean open(Intent i) { try { startActivity(i); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; } }

    /* ---- permissions the page asks for ---- */
    private boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    private final class Asks extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest r) {
            runOnUiThread(() -> {
                boolean cam = false; for (String x : r.getResources()) cam |= x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
                if (!HOST.equals(r.getOrigin().getHost()) || !cam) { r.deny(); return; }
                if (has(Manifest.permission.CAMERA)) { r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return; }
                camAsk = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA);
            });
        }
        @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if (has(Manifest.permission.ACCESS_FINE_LOCATION) || has(Manifest.permission.ACCESS_COARSE_LOCATION)) { cb.invoke(origin, true, false); return; }
            placeAsk = cb; placeOrigin = origin;
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, PLACE);
        }
    }
    @Override public void onRequestPermissionsResult(int code, String[] names, int[] got) {
        super.onRequestPermissionsResult(code, names, got);
        boolean any = false; for (int g : got) any |= g == PackageManager.PERMISSION_GRANTED;
        if (code == CAMERA && camAsk != null) { if (any) camAsk.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else camAsk.deny(); camAsk = null; }
        if (code == PLACE && placeAsk != null) { placeAsk.invoke(placeOrigin, any, false); placeAsk = null; }
        if (code == HEALTH) call("wlHealthAsked", Health.status(this));
    }

    /* ---- voice: the phone's own voice typing ---- */
    void listen() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3).putExtra(RecognizerIntent.EXTRA_PROMPT, "Bench press 80 kilos 8 reps");
        try { startActivityForResult(i, VOICE); } catch (ActivityNotFoundException e) { heard(null, "none"); }
    }
    @Override protected void onActivityResult(int code, int res, Intent d) {
        super.onActivityResult(code, res, d);
        if (code == VOICE) heard(res == RESULT_OK && d != null ? d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null, null);
    }
    private void heard(List<String> text, String err) {
        try { JSONObject o = new JSONObject(); if (err != null) o.put("error", err); else o.put("text", new JSONArray(text == null ? new ArrayList<String>() : text)); call("wlHeard", o); } catch (org.json.JSONException e) { throw new IllegalStateException(e); }
    }
}
