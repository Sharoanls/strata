package app.strata.log;

import android.content.Context;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The last thing the page told the phone, plus taps made on notifications and widgets that the page hasn't read yet. */
final class State {
    private State() {}
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("strata", Context.MODE_PRIVATE); }
    static synchronized void save(Context c, String json) { prefs(c).edit().putString("state", json).apply(); }
    static synchronized JSONObject get(Context c) {
        try {
            JSONObject o = new JSONObject(prefs(c).getString("state", "{}"));
            if (!o.optString("day").equals(today())) { o.put("total", 0).put("ate", 0).put("gym", "").put("sip", 0).put("doneAm", false).put("donePm", false).put("todo", new JSONArray()).put("ready", -1).put("sleep", ""); }
            return o;
        } catch (JSONException e) { return new JSONObject(); }
    }
    static synchronized String takePending(Context c) { String s = prefs(c).getString("pending", "[]"); prefs(c).edit().remove("pending").apply(); return s; }
    private static void push(Context c, JSONObject o) throws JSONException {
        JSONArray l = new JSONArray(prefs(c).getString("pending", "[]")); l.put(o); prefs(c).edit().putString("pending", l.toString()).apply();
    }
    /** one tap outside the app: kept for the page, and shown at once */
    static synchronized void tap(Context c, String what) {
        try {
            JSONObject s = get(c); long now = System.currentTimeMillis(); s.put("day", today());
            if (what.equals("drink")) { int ml = s.optInt("cup", 250); push(c, new JSONObject().put("t", now).put("ml", ml)); s.put("total", s.optInt("total") + ml).put("sip", now); }
            else if (what.equals("gym")) { push(c, new JSONObject().put("t", now).put("gym", "yes")); s.put("gym", "yes"); }
            else if (what.equals("skip") || what.equals("more")) { long r = what.equals("skip") ? 0 : Math.max(now, s.optLong("rest")) + 30000; push(c, new JSONObject().put("t", now).put("rest", r)); s.put("rest", r); }
            prefs(c).edit().putString("state", s.toString()).apply();
        } catch (JSONException e) { /* an unreadable state is written afresh by the page */ }
    }
    /** a day runs from 4 am to 4 am, as on the page */
    static String today() { return key(System.currentTimeMillis() - 4 * 3600000L); }
    static String key(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }
    static int mins(String hm, int or) { try { String[] p = hm.split(":"); return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]); } catch (RuntimeException e) { return or; } }
    static int nowMins() { Calendar c = Calendar.getInstance(); int m = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE); return m < 240 ? m + 1440 : m; }
    /** ml behind the day's pace, or 0. The same sum as behind() in remind.js */
    static int behind(JSONObject s) {
        int goal = s.optInt("goal", 2500), total = s.optInt("total"), am = mins(s.optString("am"), 420), end = Math.max(am + 360, mins(s.optString("pm"), 1260) - 60);
        double pace = goal * Math.max(0, Math.min(1, (nowMins() - am) / (double) (end - am))), low = pace - total;
        return pace < goal && low >= s.optInt("cup", 250) * 1.5 && total < goal && System.currentTimeMillis() - s.optLong("sip") > 3600000L ? (int) Math.round(low / 50) * 50 : 0;
    }
    static String litres(int ml) { String t = String.format(Locale.US, "%.2f", ml / 1000.0).replaceAll("0+$", ""); return t.endsWith(".") ? t.substring(0, t.length() - 1) : t; }
}
