package app.strata.log;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;
import java.io.File;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Water, steps, gym and readiness on the home screen, in three sizes. */
public abstract class Widget extends AppWidgetProvider {
    public static class Small extends Widget {}
    public static class Wide extends Widget {}
    public static class Large extends Widget {}

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { all(c); }
    static void all(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c); if (m == null) return;
        Class<?>[] k = {Small.class, Wide.class, Large.class};
        for (int i = 0; i < 3; i++) { ComponentName n = new ComponentName(c, k[i]); if (m.getAppWidgetIds(n).length > 0) m.updateAppWidget(n, draw(c, i)); }
    }
    private static RemoteViews draw(Context c, int size) {
        JSONObject s = State.get(c); RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        int total = s.optInt("total"), goal = Math.max(1, s.optInt("goal", 2500)), ready = s.optInt("ready", -1), glass = s.optInt("glass", 1); String gym = s.optString("gym");
        JSONArray th = s.optJSONArray("theme"); int metal = 0xFF000000 | (th == null ? 0xD4AF37 : th.optInt(1, 0xD4AF37));
        v.setInt(R.id.root, "setBackgroundResource", glass == 0 ? R.drawable.glass0 : glass == 2 ? R.drawable.glass2 : R.drawable.glass1);
        v.setTextViewText(R.id.water, State.litres(total) + " L" + (size == 0 ? "" : " of " + State.litres(goal) + " L"));
        v.setProgressBar(R.id.bar, 100, Math.min(100, total * 100 / goal), false);
        String saved = State.prefs(c).getString("stepsDay", ""); int steps = saved.equals(State.key(System.currentTimeMillis())) ? State.prefs(c).getInt("steps", -1) : -1;
        StringBuilder l = new StringBuilder(); if (steps >= 0) l.append(String.format(Locale.US, "%,d steps", steps)); if (ready >= 0) l.append(l.length() > 0 ? ", " : "").append("ready ").append(ready); if (l.length() == 0) l.append(s.optInt("week")).append(" of ").append(s.optInt("gymDays", 4)).append(" gym days");
        v.setTextViewText(R.id.line, l);
        if (size == 2) {
            StringBuilder t = new StringBuilder(); if (steps >= 0 || ready >= 0) t.append(s.optInt("week")).append(" of ").append(s.optInt("gymDays", 4)).append(" gym days"); if (!s.optString("sleep").isEmpty()) t.append(t.length() > 0 ? "\n" : "").append("Slept ").append(s.optString("sleep"));
            JSONArray todo = s.optJSONArray("todo"); int n = 0; for (int i = 0; todo != null && i < todo.length() && n < 4; i++) { JSONObject o = todo.optJSONObject(i); if (o.optBoolean("ok")) continue; t.append(t.length() > 0 ? "\n" : "").append(o.optString("n")); n++; }
            v.setTextViewText(R.id.more, t); v.setViewVisibility(R.id.more, t.length() > 0 ? View.VISIBLE : View.GONE);
        }
        File f = new File(c.getFilesDir(), "figure.png"); Bitmap b = size > 0 && f.exists() ? small(f) : null;
        if (b != null) { v.setImageViewBitmap(R.id.fig, b); v.setViewVisibility(R.id.fig, View.VISIBLE); v.setOnClickPendingIntent(R.id.fig, Notify.open(c)); }
        if (Build.VERSION.SDK_INT >= 31) { v.setColorStateList(R.id.drink, "setBackgroundTintList", ColorStateList.valueOf(metal)); v.setColorStateList(R.id.bar, "setProgressTintList", ColorStateList.valueOf(metal)); }
        v.setTextViewText(R.id.drink, "+" + s.optInt("cup", 250) + " ml"); v.setTextViewText(R.id.gym, gym.equals("yes") ? "Gym done" : "Gym");
        v.setOnClickPendingIntent(R.id.drink, Notify.tap(c, "drink", 50)); v.setOnClickPendingIntent(R.id.gym, gym.equals("yes") ? Notify.open(c) : Notify.tap(c, "gym", 50)); v.setOnClickPendingIntent(R.id.water, Notify.open(c)); v.setOnClickPendingIntent(R.id.line, Notify.open(c));
        return v;
    }
    private static Bitmap small(File f) {
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), o); int n = 1; while (o.outHeight / n > 900) n *= 2;
        o = new BitmapFactory.Options(); o.inSampleSize = n; return BitmapFactory.decodeFile(f.getPath(), o);
    }
}
