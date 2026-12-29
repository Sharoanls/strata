package app.strata.log;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** What the page can ask of the phone. Every name here is called from the .js files. */
public class Bridge {
    private final MainActivity a;
    Bridge(MainActivity a) { this.a = a; }

    @JavascriptInterface public void sync(String json) { State.save(a, json); Notify.live(a); Tick.plan(a); Widget.all(a); }
    @JavascriptInterface public String takePending() { return State.takePending(a); }

    /* Health Connect */
    @JavascriptInterface public String health() { return Health.status(a).toString(); }
    @JavascriptInterface public void healthAsk() { a.runOnUiThread(() -> { if (Health.ok()) a.requestPermissions(Health.ALL, MainActivity.HEALTH); }); }
    @JavascriptInterface public void healthManage() {
        a.runOnUiThread(() -> { if (!a.open(new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, a.getPackageName())) && !a.open(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"))) openSettings(); });
    }
    @JavascriptInterface public void healthSync(String json, int days) { Health.sync(a, json, days); }
    @JavascriptInterface public void openFit() {
        a.runOnUiThread(() -> {
            for (String p : new String[]{Health.FIT, Health.GOOGLE_HEALTH}) { Intent i = a.getPackageManager().getLaunchIntentForPackage(p); if (i != null && a.open(i)) return; }
            if (!a.open(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + Health.GOOGLE_HEALTH)))) a.open(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + Health.GOOGLE_HEALTH)));
        });
    }

    /* widget */
    @JavascriptInterface public boolean addWidget(int kind) {
        AppWidgetManager m = a.getSystemService(AppWidgetManager.class);
        Class<?> c = kind == 0 ? Widget.Small.class : kind == 1 ? Widget.Wide.class : Widget.Large.class;
        return m != null && m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(a, c), null, null);
    }
    @JavascriptInterface public boolean figure(String png) {
        try (FileOutputStream o = new FileOutputStream(new File(a.getFilesDir(), "figure.png"))) { o.write(Base64.decode(png, Base64.DEFAULT)); } catch (Exception e) { return false; }
        Widget.all(a); return true;
    }

    /* voice */
    @JavascriptInterface public boolean canListen() { return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).resolveActivity(a.getPackageManager()) != null; }
    @JavascriptInterface public void listen() { a.runOnUiThread(a::listen); }

    /* files */
    @JavascriptInterface public boolean save(String name, String text) {
        return store(MediaStore.Downloads.EXTERNAL_CONTENT_URI, Environment.DIRECTORY_DOWNLOADS, name, name.endsWith(".json") ? "application/json" : "text/plain", text.getBytes(StandardCharsets.UTF_8));
    }
    @JavascriptInterface public boolean picture(String name, String b64, boolean share) {
        byte[] img; try { img = Base64.decode(b64, Base64.DEFAULT); } catch (IllegalArgumentException e) { return false; }
        if (!share) return store(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, Environment.DIRECTORY_PICTURES + "/Strata", name, "image/jpeg", img);
        try (FileOutputStream o = new FileOutputStream(new File(a.getCacheDir(), "share.jpg"))) { o.write(img); } catch (Exception e) { return false; }
        Uri u = Uri.parse("content://app.strata.log.pics/share.jpg");
        Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(android.content.ClipData.newRawUri("", u));
        a.runOnUiThread(() -> a.open(Intent.createChooser(i, "Share the recap")));
        return true;
    }
    private boolean store(Uri where, String dir, String name, String type, byte[] data) {
        ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[/\\\\]", "-")); v.put(MediaStore.MediaColumns.MIME_TYPE, type); v.put(MediaStore.MediaColumns.RELATIVE_PATH, dir); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = null;
        try {
            u = a.getContentResolver().insert(where, v); if (u == null) return false;
            try (OutputStream o = a.getContentResolver().openOutputStream(u)) { o.write(data); }
            v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); a.getContentResolver().update(u, v, null, null); return true;
        } catch (Exception e) { if (u != null) a.getContentResolver().delete(u, null, null); return false; }
    }
    @JavascriptInterface public void share(String text) { a.runOnUiThread(() -> a.open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))); }

    /* notifications */
    @JavascriptInterface public void checkNow() { Notify.checkIn(a, true); }
    /** half a minute of a pretend rest, to see where the phone shows it */
    @JavascriptInterface public void test() { State.prefs(a).edit().putLong("testRest", System.currentTimeMillis() + 30000).apply(); Notify.live(a); Tick.plan(a); }
    @JavascriptInterface public void openSettings() {
        a.runOnUiThread(() -> { Uri me = Uri.parse("package:" + a.getPackageName());
            if (Build.VERSION.SDK_INT >= 36 && !Notify.canPromote(a) && a.open(new Intent("android.settings.MANAGE_APP_PROMOTED_NOTIFICATIONS").putExtra(Settings.EXTRA_APP_PACKAGE, a.getPackageName()))) return;
            a.open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me)); });
    }
}
