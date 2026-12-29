package app.strata.log;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.InsertRecordsResponse;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.RecordIdFilter;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.*;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.units.*;
import android.os.Build;
import android.os.OutcomeReceiver;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Health Connect, which Android 14 and newer have built in. Google Fit, Google Health and watches put their data there. */
final class Health {
    private Health() {}
    static final String FIT = "com.google.android.apps.fitness", GOOGLE_HEALTH = "com.fitbit.FitbitMobile", P = "android.permission.health.";
    private static final String[] NAMES = {"READ_STEPS", "READ_DISTANCE", "READ_EXERCISE", "READ_SLEEP", "READ_HEART_RATE", "READ_RESTING_HEART_RATE", "READ_HEART_RATE_VARIABILITY", "READ_TOTAL_CALORIES_BURNED", "READ_ACTIVE_CALORIES_BURNED", "READ_WEIGHT", "READ_BODY_FAT", "READ_BLOOD_PRESSURE", "READ_OXYGEN_SATURATION", "READ_VO2_MAX", "READ_HYDRATION", "WRITE_HYDRATION", "WRITE_EXERCISE", "WRITE_WEIGHT"};
    static final String[] ALL = new String[NAMES.length]; static { for (int i = 0; i < NAMES.length; i++) ALL[i] = P + NAMES[i]; }
    private static final ExecutorService ONE = Executors.newSingleThreadExecutor(), BACK = Executors.newCachedThreadPool();

    static boolean ok() { return Build.VERSION.SDK_INT >= 34; }
    private static boolean may(Context c, String n) { return c.checkSelfPermission(P + n) == PackageManager.PERMISSION_GRANTED; }
    private static boolean installed(Context c, String p) { return c.getPackageManager().getLaunchIntentForPackage(p) != null; }
    static JSONObject status(Context c) {
        JSONObject o = new JSONObject(); JSONArray g = new JSONArray(); if (ok()) for (String n : NAMES) if (may(c, n)) g.put(n);
        // bg: the widget's steps come from the last time Strata was open, and the page says so
        try { return o.put("ok", ok()).put("granted", g).put("bg", false).put("fit", installed(c, FIT)).put("health", installed(c, GOOGLE_HEALTH)); } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    static void sync(MainActivity a, String json, int days) {
        if (!ok()) return; Context c = a.getApplicationContext();
        ONE.execute(() -> {
            JSONObject out = null;
            try { send(c, new JSONObject(json)); } catch (Exception e) { android.util.Log.w("Strata", "sending", e); }
            if (days <= 0) return;
            try { out = read(c, days); } catch (Exception e) { android.util.Log.w("Strata", "reading", e); }
            if (out == null) try { out = new JSONObject().put("error", true); } catch (JSONException e) { return; }
            Widget.all(c); MainActivity m = MainActivity.live; if (m != null) m.call("wlHealth", out);
        });
    }

    /* ---- waiting for one answer ---- */
    private interface Ask<T> { void go(OutcomeReceiver<T, HealthConnectException> r); }
    @TargetApi(34) private static <T> T get(Ask<T> q) throws Exception {
        CompletableFuture<T> f = new CompletableFuture<>();
        q.go(new OutcomeReceiver<>() { @Override public void onResult(T t) { f.complete(t); } @Override public void onError(HealthConnectException e) { f.completeExceptionally(e); } });
        return f.get(25, TimeUnit.SECONDS);
    }

    /* ---- Strata's own entries, going out ---- */
    @TargetApi(34) private static void send(Context c, JSONObject o) throws Exception {
        HealthConnectManager h = c.getSystemService(HealthConnectManager.class); JSONObject sent = new JSONObject(State.prefs(c).getString("sent", "{}")), next = new JSONObject(); long from = o.optLong("from"), ver = System.currentTimeMillis();
        String[][] kinds = {{"water", "WRITE_HYDRATION"}, {"work", "WRITE_EXERCISE"}, {"weight", "WRITE_WEIGHT"}}; List<Record> add = new ArrayList<>(); ZoneId z = ZoneId.systemDefault();
        for (String[] k : kinds) {
            boolean may = may(c, k[1]); JSONArray l = o.optJSONArray(k[0]); Set<String> now = new HashSet<>();
            for (int i = 0; l != null && i < l.length(); i++) {
                JSONObject x = l.getJSONObject(i); String id = x.getString("id"), sig = Integer.toHexString(x.toString().hashCode()); now.add(id);
                JSONObject was = sent.optJSONObject(id); if (!may) { if (was != null) next.put(id, was); continue; }
                next.put(id, new JSONObject().put("s", sig).put("t", x.getLong("t")).put("k", k[0])); if (was != null && sig.equals(was.optString("s"))) continue;
                Metadata m = new Metadata.Builder().setClientRecordId(id).setClientRecordVersion(ver).setRecordingMethod(Metadata.RECORDING_METHOD_MANUAL_ENTRY).build(); Instant t = Instant.ofEpochMilli(x.getLong("t"));
                if (k[0].equals("water")) add.add(new HydrationRecord.Builder(m, t, t.plusSeconds(1), Volume.fromLiters(x.getDouble("ml") / 1000)).build());
                else if (k[0].equals("weight")) add.add(new WeightRecord.Builder(m, t, Mass.fromGrams(x.getDouble("kg") * 1000)).build());
                else add.add(new ExerciseSessionRecord.Builder(m, t, Instant.ofEpochMilli(x.getLong("e")), x.optInt("ty", 45)).setTitle(x.optString("n", "Workout")).setNotes(x.optString("note")).build());
            }
            // what was sent before and has since been deleted or undone comes back out
            Class<? extends Record> type = k[0].equals("water") ? HydrationRecord.class : k[0].equals("work") ? ExerciseSessionRecord.class : WeightRecord.class; List<RecordIdFilter> gone = new ArrayList<>(); JSONObject keep = new JSONObject();
            for (Iterator<String> it = sent.keys(); it.hasNext(); ) { String id = it.next(); JSONObject was = sent.getJSONObject(id); if (!was.optString("k").equals(k[0]) || now.contains(id) || was.optLong("t") < from) continue; if (may) gone.add(RecordIdFilter.fromClientRecordId(type, id)); keep.put(id, was); }
            if (!gone.isEmpty()) try { Health.<Void>get(r -> h.deleteRecords(gone, BACK, r)); } catch (Exception e) { android.util.Log.w("Strata", "deleting", e); copy(keep, next); } else copy(keep, next);
        }
        for (int i = 0; i < add.size(); i += 200) { List<Record> part = add.subList(i, Math.min(add.size(), i + 200)); Health.<InsertRecordsResponse>get(r -> h.insertRecords(part, BACK, r)); }
        State.prefs(c).edit().putString("sent", next.toString()).apply();
    }
    private static void copy(JSONObject a, JSONObject b) throws JSONException { for (Iterator<String> it = a.keys(); it.hasNext(); ) { String k = it.next(); b.put(k, a.get(k)); } }

    /* ---- everyone else's entries, coming in ---- */
    private static final long H4 = 4 * 3600000L;
    private static double round(double v, int n) { double p = Math.pow(10, n); return Math.round(v * p) / p; }
    @TargetApi(34) private static <T extends Record> List<T> list(HealthConnectManager h, Class<T> type, Instant from, Instant to) {
        List<T> out = new ArrayList<>(); long page = -1;
        try {
            do {
                ReadRecordsRequestUsingFilters.Builder<T> b = new ReadRecordsRequestUsingFilters.Builder<>(type).setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(from).setEndTime(to).build()).setPageSize(1000);
                if (page != -1) b.setPageToken(page); else b.setAscending(true);
                ReadRecordsResponse<T> r = Health.get(x -> h.readRecords(b.build(), BACK, x)); out.addAll(r.getRecords()); page = r.getNextPageToken();
            } while (page != -1 && out.size() < 20000);
        } catch (Exception e) { android.util.Log.w("Strata", type.getSimpleName(), e); }
        return out;
    }
    @TargetApi(34) private static <T> T sum(HealthConnectManager h, AggregationType<T> t, Instant from, Instant to, Set<String> src) {
        try {
            AggregateRecordsResponse<T> r = Health.get(x -> h.aggregate(new AggregateRecordsRequest.Builder<T>(new TimeInstantRangeFilter.Builder().setStartTime(from).setEndTime(to).build()).addAggregationType(t).build(), BACK, x));
            T v = r.get(t); if (v != null && src != null) for (DataOrigin d : r.getDataOrigins(t)) src.add(d.getPackageName()); return v;
        } catch (Exception e) { android.util.Log.w("Strata", "sum", e); return null; }
    }
    @TargetApi(34) private static JSONObject read(Context c, int days) throws Exception {
        HealthConnectManager h = c.getSystemService(HealthConnectManager.class); ZoneId z = ZoneId.systemDefault(); LocalDate to = LocalDate.parse(State.today()), from = to.minusDays(days - 1L); Instant now = Instant.now(); long begin = System.nanoTime();
        JSONObject D = new JSONObject(); Set<String> src = new TreeSet<>(); String me = c.getPackageName();
        boolean steps = may(c, "READ_STEPS"), km = may(c, "READ_DISTANCE"), all = may(c, "READ_TOTAL_CALORIES_BURNED"), act = may(c, "READ_ACTIVE_CALORIES_BURNED"), hr = may(c, "READ_HEART_RATE"), rest = may(c, "READ_RESTING_HEART_RATE");
        for (LocalDate k = from; !k.isAfter(LocalDate.now(z)); k = k.plusDays(1)) {
            Instant a = k.atStartOfDay(z).toInstant(), b = k.plusDays(1).atStartOfDay(z).toInstant(); if (b.isAfter(now)) b = now; if (!a.isBefore(b)) break; JSONObject d = new JSONObject();
            if (steps) { Long v = sum(h, StepsRecord.STEPS_COUNT_TOTAL, a, b, src); if (v != null) { d.put("steps", v); if (k.equals(LocalDate.now(z))) State.prefs(c).edit().putInt("steps", v.intValue()).putString("stepsDay", k.toString()).apply(); } }
            if (km) { Length v = sum(h, DistanceRecord.DISTANCE_TOTAL, a, b, null); if (v != null && v.getInMeters() >= 50) d.put("km", round(v.getInMeters() / 1000, 1)); }
            if (all) { Energy v = sum(h, TotalCaloriesBurnedRecord.ENERGY_TOTAL, a, b, null); if (v != null && v.getInCalories() > 0) d.put("out", Math.round(v.getInCalories() / 1000)); }
            if (act) { Energy v = sum(h, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL, a, b, null); if (v != null && v.getInCalories() > 0) d.put("burn", Math.round(v.getInCalories() / 1000)); }
            if (hr) { Long v = sum(h, HeartRateRecord.BPM_AVG, a, b, null); if (v != null) { d.put("hr", v); d.put("hrLo", sum(h, HeartRateRecord.BPM_MIN, a, b, null)); d.put("hrHi", sum(h, HeartRateRecord.BPM_MAX, a, b, null)); } }
            if (rest) { Long v = sum(h, RestingHeartRateRecord.BPM_AVG, a, b, null); if (v != null) d.put("rhr", v); }
            if (d.length() > 0) D.put(k.toString(), d);
            if (System.nanoTime() - begin > 70e9) break; // the page gives up at 90 s
        }
        Instant start = from.atTime(4, 0).atZone(z).toInstant();
        if (may(c, "READ_SLEEP")) sleep(D, list(h, SleepSessionRecord.class, start.minusSeconds(12 * 3600), now), z, from);
        if (may(c, "READ_HEART_RATE_VARIABILITY")) { JSONObject n = new JSONObject(); for (HeartRateVariabilityRmssdRecord r : list(h, HeartRateVariabilityRmssdRecord.class, start, now)) { String k = key(r.getTime()); JSONObject s = n.optJSONObject(k); if (s == null) n.put(k, s = new JSONObject()); s.put("t", s.optDouble("t", 0) + r.getHeartRateVariabilityMillis()).put("n", s.optInt("n") + 1); } for (Iterator<String> it = n.keys(); it.hasNext(); ) { String k = it.next(); day(D, k).put("hrv", Math.round(n.getJSONObject(k).getDouble("t") / n.getJSONObject(k).getInt("n"))); } }
        if (may(c, "READ_WEIGHT")) for (WeightRecord r : list(h, WeightRecord.class, start, now)) if (other(r, me)) day(D, key(r.getTime())).put("weight", round(r.getWeight().getInGrams() / 1000, 1));
        if (may(c, "READ_BODY_FAT")) for (BodyFatRecord r : list(h, BodyFatRecord.class, start, now)) day(D, key(r.getTime())).put("bf", round(r.getPercentage().getValue(), 1));
        if (may(c, "READ_BLOOD_PRESSURE")) for (BloodPressureRecord r : list(h, BloodPressureRecord.class, start, now)) day(D, key(r.getTime())).put("sys", Math.round(r.getSystolic().getInMillimetersOfMercury())).put("dia", Math.round(r.getDiastolic().getInMillimetersOfMercury()));
        if (may(c, "READ_OXYGEN_SATURATION")) for (OxygenSaturationRecord r : list(h, OxygenSaturationRecord.class, start, now)) day(D, key(r.getTime())).put("spo2", Math.round(r.getPercentage().getValue()));
        if (may(c, "READ_VO2_MAX")) for (Vo2MaxRecord r : list(h, Vo2MaxRecord.class, start, now)) day(D, key(r.getTime())).put("vo2", round(r.getVo2MillilitersPerMinuteKilogram(), 1));
        JSONArray acts = new JSONArray(), water = new JSONArray();
        if (may(c, "READ_EXERCISE")) for (ExerciseSessionRecord r : list(h, ExerciseSessionRecord.class, start, now)) if (other(r, me)) acts.put(new JSONObject().put("id", r.getMetadata().getId()).put("date", key(r.getStartTime())).put("t", r.getStartTime().toEpochMilli()).put("e", r.getEndTime().toEpochMilli()).put("ty", r.getExerciseType()).put("n", r.getTitle() == null ? "" : r.getTitle().toString()).put("src", app(c, r.getMetadata().getDataOrigin().getPackageName())));
        if (may(c, "READ_HYDRATION")) for (HydrationRecord r : list(h, HydrationRecord.class, start, now)) if (other(r, me)) { String s = app(c, r.getMetadata().getDataOrigin().getPackageName()); water.put(new JSONObject().put("id", "hc" + r.getMetadata().getId()).put("date", key(r.getStartTime())).put("t", r.getStartTime().toEpochMilli()).put("ml", Math.round(r.getVolume().getInLiters() * 1000)).put("src", s)); }
        JSONArray names = new JSONArray(); Set<String> seen = new HashSet<>(); src.remove(me); for (String p : src) if (seen.add(app(c, p))) names.put(app(c, p));
        return new JSONObject().put("from", from.toString()).put("to", LocalDate.now(z).isAfter(to) ? LocalDate.now(z).toString() : to.toString()).put("at", System.currentTimeMillis()).put("days", D).put("acts", acts).put("water", water).put("src", names);
    }
    private static JSONObject day(JSONObject D, String k) throws JSONException { JSONObject d = D.optJSONObject(k); if (d == null) D.put(k, d = new JSONObject()); return d; }
    private static String key(Instant t) { return State.key(t.toEpochMilli() - H4); }
    @TargetApi(34) private static boolean other(Record r, String me) { return !me.equals(r.getMetadata().getDataOrigin().getPackageName()); }
    private static String app(Context c, String p) {
        if (p.equals(FIT)) return "Google Fit"; if (p.equals(GOOGLE_HEALTH)) return "Google Health"; if (p.equals("android") || p.startsWith("com.android.healthconnect") || p.startsWith("com.google.android.healthconnect")) return "your phone";
        try { return c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(p, 0)).toString(); } catch (PackageManager.NameNotFoundException e) { return "another app"; }
    }
    /** the longest sleep that ended on a day is that night; naps are left out */
    @TargetApi(34) private static void sleep(JSONObject D, List<SleepSessionRecord> L, ZoneId z, LocalDate from) throws JSONException {
        JSONObject best = new JSONObject();
        for (SleepSessionRecord r : L) {
            LocalDate k = r.getEndTime().atZone(z).toLocalDate(); if (k.isBefore(from)) continue; long len = r.getEndTime().toEpochMilli() - r.getStartTime().toEpochMilli(); if (len < 3600000 || len <= best.optLong(k.toString())) continue; best.put(k.toString(), len);
            double deep = 0, rem = 0, light = 0, awake = 0; int woke = 0;
            for (SleepSessionRecord.Stage s : r.getStages()) { double m = (s.getEndTime().toEpochMilli() - s.getStartTime().toEpochMilli()) / 60000.0; switch (s.getType()) {
                case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP -> deep += m; case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM -> rem += m;
                case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_LIGHT, SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING -> light += m;
                case SleepSessionRecord.StageType.STAGE_TYPE_AWAKE, SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED, SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED -> { awake += m; if (m >= 5) woke++; } default -> { } } }
            JSONObject d = day(D, k.toString()); for (String f : new String[]{"deep", "rem", "light", "awk"}) d.remove(f);
            d.put("sleep", round(len / 3600000.0 - awake / 60, 2)).put("bed", hm(r.getStartTime(), z)).put("wake", hm(r.getEndTime(), z));
            if (deep > 0 && rem > 0) d.put("deep", Math.round(deep)).put("rem", Math.round(rem)).put("light", Math.round(light)); if (!r.getStages().isEmpty()) d.put("awk", woke);
        }
    }
    private static String hm(Instant t, ZoneId z) { return t.atZone(z).toLocalTime().toString().substring(0, 5); }
}
