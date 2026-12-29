package app.strata.log;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Taps on notifications and widgets, and the two alarms: the end of a rest, and whatever comes next in the day. */
public class Tick extends BroadcastReceiver {
    private record Due(long at, String kind, String text) {}

    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction(); Notify.channels(c);
        switch (a) {
            case "drink", "gym", "skip", "more" -> {
                State.tap(c, a); int from = i.getIntExtra("from", 0); if (from == Notify.CHECK || from == Notify.WATER) Notify.cancel(c, from);
                Notify.live(c); plan(c); Widget.all(c); MainActivity.nudge();
            }
            case "restover" -> { Notify.restOver(c); plan(c); }
            case "due" -> {
                long from = State.prefs(c).getLong("dueFrom", System.currentTimeMillis() - 60000), now = System.currentTimeMillis(), late = now - 30 * 60000L; // anything missed by more than half an hour stays quiet
                for (Due d : dues(c, Math.max(from, late))) if (d.at <= now) switch (d.kind) {
                    case "check" -> Notify.checkIn(c, false);
                    case "am", "pm" -> Notify.ask(c, d.kind.equals("am"));
                    case "thirst" -> Notify.thirst(c);
                    case "gym" -> Notify.gym(c, d.text);
                    default -> Notify.plan(c, d.text);
                }
                plan(c); Widget.all(c);
            }
            default -> { }
        }
    }

    /** everything worth waking up for between a moment and two days on */
    private static List<Due> dues(Context c, long from) {
        JSONObject s = State.get(c); List<Due> out = new ArrayList<>(); if (!s.has("am")) return out;
        int am = State.mins(s.optString("am"), 420), pm = State.mins(s.optString("pm"), 1260), every = s.optInt("every") * 60; String T = State.today();
        for (int d = -1; d <= 1; d++) {
            Calendar k = Calendar.getInstance(); k.setTimeInMillis(System.currentTimeMillis() - 4 * 3600000L); k.add(Calendar.DATE, d); k.set(Calendar.HOUR_OF_DAY, 0); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
            boolean now = State.key(k.getTimeInMillis()).equals(T);
            if (!(now && s.optBoolean("doneAm"))) add(out, from, at(k, am), "am", "");
            if (!(now && s.optBoolean("donePm"))) add(out, from, at(k, pm < 240 ? pm + 1440 : pm), "pm", "");
            if (every > 0) for (int t = am + every; t < am + 1440 - 45; t += every) { int m = t % 1440; if (Math.abs(m - pm) < 45 || !s.optBoolean("nights") && (m < am || m > 1350)) continue; add(out, from, at(k, t), "check", ""); }
            if (s.optBoolean("thirst")) for (int t = am + 120; t < pm; t += 60) add(out, from, at(k, t + 10), "thirst", "");
        }
        JSONArray g = s.optJSONArray("gyms"), p = s.optJSONArray("plan");
        for (int i = 0; g != null && i < g.length(); i++) add(out, from, g.optJSONObject(i).optLong("at") - 30 * 60000L, "gym", g.optJSONObject(i).optString("n"));
        for (int i = 0; p != null && i < p.length(); i++) add(out, from, p.optJSONObject(i).optLong("at"), "plan", p.optJSONObject(i).optString("n"));
        return out;
    }
    private static long at(Calendar day, int mins) { Calendar k = (Calendar) day.clone(); k.add(Calendar.DATE, mins / 1440); k.set(Calendar.HOUR_OF_DAY, mins % 1440 / 60); k.set(Calendar.MINUTE, mins % 60); return k.getTimeInMillis(); }
    private static void add(List<Due> l, long from, long at, String kind, String text) { if (at > from) l.add(new Due(at, kind, text)); }

    static void plan(Context c) {
        long now = System.currentTimeMillis(), next = Long.MAX_VALUE; for (Due d : dues(c, now)) next = Math.min(next, d.at);
        State.prefs(c).edit().putLong("dueFrom", now).apply();
        set(c, "due", next == Long.MAX_VALUE ? 0 : next);
        set(c, "restover", Math.max(State.get(c).optLong("rest"), State.prefs(c).getLong("testRest", 0)));
    }
    private static void set(Context c, String what, long at) {
        AlarmManager m = c.getSystemService(AlarmManager.class); PendingIntent p = PendingIntent.getBroadcast(c, what.hashCode(), new Intent(c, Tick.class).setAction(what), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        if (at <= System.currentTimeMillis()) { m.cancel(p); return; }
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }
}
