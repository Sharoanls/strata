package app.strata.log;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.os.Build;
import org.json.JSONObject;

final class Notify {
    private Notify() {}
    static final int LIVE = 1, CHECK = 2, WATER = 3, GYM = 4, REST = 5, PLAN = 100;
    private static final int GOLD = 0xFFD4AF37;

    static void channels(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel live = new NotificationChannel("live", "Live workout", NotificationManager.IMPORTANCE_DEFAULT); live.setSound(null, null); live.enableVibration(false); live.setDescription("Your exercise, set count and rest timer");
        NotificationChannel rest = new NotificationChannel("rest", "Rest is over", NotificationManager.IMPORTANCE_HIGH); rest.enableVibration(true); rest.setVibrationPattern(new long[]{0, 250, 120, 250});
        m.createNotificationChannel(live); m.createNotificationChannel(rest);
        m.createNotificationChannel(new NotificationChannel("check", "Check-ins", NotificationManager.IMPORTANCE_DEFAULT));
        m.createNotificationChannel(new NotificationChannel("water", "Water reminders", NotificationManager.IMPORTANCE_DEFAULT));
        m.createNotificationChannel(new NotificationChannel("gym", "Gym time", NotificationManager.IMPORTANCE_DEFAULT));
        m.createNotificationChannel(new NotificationChannel("plan", "Schedule", NotificationManager.IMPORTANCE_DEFAULT));
    }
    static PendingIntent open(Context c) { return PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE); }
    static PendingIntent tap(Context c, String what, int from) { return PendingIntent.getBroadcast(c, what.hashCode() * 31 + from, new Intent(c, Tick.class).setAction(what).putExtra("from", from), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    private static Notification.Action act(Context c, String what, String label, int from) { return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), label, tap(c, what, from)).build(); }
    private static Notification.Builder base(Context c, String ch, String title, String text) {
        return new Notification.Builder(c, ch).setSmallIcon(R.drawable.ic_stat).setColor(GOLD).setContentTitle(title).setContentText(text).setContentIntent(open(c)).setAutoCancel(true);
    }
    private static void post(Context c, int id, Notification.Builder b) { c.getSystemService(NotificationManager.class).notify(id, b.build()); }
    static void cancel(Context c, int id) { c.getSystemService(NotificationManager.class).cancel(id); }
    static boolean canPromote(Context c) { return Build.VERSION.SDK_INT < 36 || c.getSystemService(NotificationManager.class).canPostPromotedNotifications(); }

    /** The running workout as an Android 16 Live Update. Phones put these in their island or status bar; older ones show an ongoing notification. */
    static void live(Context c) {
        JSONObject s = State.get(c), w = s.optJSONObject("work"); long now = System.currentTimeMillis(), test = State.prefs(c).getLong("testRest", 0), rest = Math.max(s.optLong("rest"), test);
        boolean resting = rest > now, demo = w == null && test > now;
        if (w == null && !demo) { cancel(c, LIVE); return; }
        String ex = demo ? "Bench press" : w.optString("ex"), set = demo ? "Set 2 of 4" : w.has("set") ? "Set " + w.optInt("set") + " of " + w.optInt("of") : "All sets done", aim = demo ? "80 kg × 8" : w.optString("aim");
        int done = demo ? 5 : w.optInt("sets"), total = Math.max(1, demo ? 12 : w.optInt("total"));
        String title = ex.isEmpty() ? (demo ? "Workout" : w.optString("name", "Workout")) : ex, text = set + (aim.isEmpty() ? "" : ", " + aim) + (resting ? ", resting" : "");
        Notification.Builder b = base(c, "live", title, text).setAutoCancel(false).setOngoing(true).setOnlyAlertOnce(true).setCategory(resting ? Notification.CATEGORY_STOPWATCH : Notification.CATEGORY_WORKOUT).setVisibility(Notification.VISIBILITY_PUBLIC)
            .setSubText(done + " of " + total + " sets").setShowWhen(true).setUsesChronometer(true).setWhen(resting ? rest : demo ? now : w.optLong("start", now)).setChronometerCountDown(resting);
        if (resting && !demo) b.addAction(act(c, "more", "Add 30 s", LIVE)).addAction(act(c, "skip", "Skip rest", LIVE));
        b.getExtras().putBoolean("android.requestPromotedOngoing", true);
        if (Build.VERSION.SDK_INT >= 36) {
            b.setStyle(new Notification.ProgressStyle().setProgress(Math.min(done, total)).addProgressSegment(new Notification.ProgressStyle.Segment(total).setColor(GOLD)));
            if (!resting && (demo || w.has("set"))) b.setShortCriticalText(demo ? "2/4" : w.optInt("set") + "/" + w.optInt("of")); // while resting the island shows the countdown instead
        } else b.setProgress(total, Math.min(done, total), false);
        post(c, LIVE, b);
    }
    static void restOver(Context c) {
        JSONObject w = State.get(c).optJSONObject("work"); State.prefs(c).edit().remove("testRest").apply(); live(c);
        String next = w == null || w.optString("ex").isEmpty() ? "Time for the next set" : w.optString("ex") + ", set " + w.optInt("set") + (w.optString("aim").isEmpty() ? "" : ", " + w.optString("aim"));
        post(c, REST, base(c, "rest", "Rest is over", next).setTimeoutAfter(20000).setCategory(Notification.CATEGORY_ALARM));
    }
    static void checkIn(Context c, boolean asked) {
        JSONObject s = State.get(c); if (!asked && s.optJSONObject("work") != null) return;
        int total = s.optInt("total"), goal = s.optInt("goal", 2500), left = Math.max(0, goal - total); String gym = s.optString("gym");
        StringBuilder t = new StringBuilder(left > 0 ? State.litres(left) + " L of water to go" : "Water goal reached");
        t.append("\n").append(gym.equals("yes") ? "Gym done" : gym.equals("rest") ? "Rest day" : "Gym not logged yet, " + s.optInt("week") + " of " + s.optInt("gymDays", 4) + " days this week");
        t.append("\n").append(s.optInt("ate") > 0 ? s.optInt("ate") + " kcal eaten" : "No food logged yet");
        String next = next(s); if (next != null) t.append("\nNext: ").append(next);
        Notification.Builder b = base(c, "check", "How’s today going?", t.substring(0, t.indexOf("\n"))).setStyle(new Notification.BigTextStyle().bigText(t)).addAction(act(c, "drink", "Drank " + s.optInt("cup", 250) + " ml", CHECK));
        if (!gym.equals("yes")) b.addAction(act(c, "gym", "Gym done", CHECK));
        post(c, CHECK, b);
    }
    static String next(JSONObject s) {
        org.json.JSONArray p = s.optJSONArray("plan"); long best = Long.MAX_VALUE, now = System.currentTimeMillis(); String n = null;
        for (int i = 0; p != null && i < p.length(); i++) { JSONObject o = p.optJSONObject(i); long at = o.optLong("at"); if (at > now && at < best) { best = at; n = o.optString("n"); } } return n;
    }
    static void ask(Context c, boolean morning) { post(c, CHECK, base(c, "check", morning ? "Good morning" : "How did today go?", morning ? "Two quick questions for today" : "Close the day with a few quick answers")); }
    static void thirst(Context c) {
        JSONObject s = State.get(c); int low = State.behind(s); if (low <= 0) return;
        post(c, WATER, base(c, "water", "Time for some water", "You’re " + State.litres(low) + " L behind today’s pace").addAction(act(c, "drink", "Drank " + s.optInt("cup", 250) + " ml", WATER)));
    }
    static void gym(Context c, String note) { String g = State.get(c).optString("gym"); if (!g.equals("yes") && !g.equals("rest") && State.get(c).optJSONObject("work") == null) post(c, GYM, base(c, "gym", "Gym in half an hour", note)); }
    static void plan(Context c, String what) { post(c, PLAN + Math.abs(what.hashCode() % 1000), base(c, "plan", what, "On your schedule now")); }
}
