package app.strata.log;

import static org.junit.Assert.*;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {30, 34, 36})
public class PhoneTest {
    Context c; NotificationManager n;
    @Before public void up() { c = RuntimeEnvironment.getApplication(); n = c.getSystemService(NotificationManager.class); Notify.channels(c); }
    Notification at(int id) { return Shadows.shadowOf(n).getNotification(id); }
    JSONObject state() throws Exception { return new JSONObject().put("day", State.today()).put("am", "07:00").put("pm", "21:00").put("every", 4).put("cup", 250).put("goal", 2500).put("total", 500).put("rest", 0).put("sip", 0).put("thirst", true).put("gymDays", 4); }
    JSONObject work() throws Exception { return new JSONObject().put("name", "Push").put("start", System.currentTimeMillis()).put("sets", 1).put("total", 7).put("ex", "Bench press").put("set", 2).put("of", 4).put("aim", "80 kg × 8"); }

    @Test public void workoutShowsExerciseSetAndRest() throws Exception {
        long rest = System.currentTimeMillis() + 90000; State.save(c, state().put("work", work()).put("rest", rest).toString()); Notify.live(c);
        Notification x = at(Notify.LIVE); assertEquals("Bench press", x.extras.getString("android.title")); assertTrue(x.extras.getCharSequence("android.text").toString().startsWith("Set 2 of 4, 80 kg × 8"));
        assertEquals(rest, x.when); assertTrue(x.extras.getBoolean("android.chronometerCountDown")); assertTrue(x.extras.getBoolean("android.requestPromotedOngoing")); assertEquals(2, x.actions.length); assertTrue((x.flags & Notification.FLAG_ONGOING_EVENT) != 0);
        State.save(c, state().toString()); Notify.live(c); assertNull(at(Notify.LIVE));
    }
    @Test public void skipAndMoreReachThePage() throws Exception {
        State.save(c, state().put("work", work()).put("rest", System.currentTimeMillis() + 90000).toString());
        new Tick().onReceive(c, new Intent("more")); assertTrue(State.get(c).getLong("rest") > System.currentTimeMillis() + 110000);
        new Tick().onReceive(c, new Intent("skip")); assertEquals(0, State.get(c).getLong("rest")); assertNull(at(Notify.LIVE).actions);
        JSONArray p = new JSONArray(State.takePending(c)); assertEquals(2, p.length()); assertEquals(0, p.getJSONObject(1).getLong("rest")); assertEquals("[]", State.takePending(c));
    }
    @Test public void drinkIsCountedAtOnce() throws Exception {
        State.save(c, state().toString()); new Tick().onReceive(c, new Intent("drink")); assertEquals(750, State.get(c).getInt("total")); assertEquals(250, new JSONArray(State.takePending(c)).getJSONObject(0).getInt("ml")); assertEquals(0, State.behind(State.get(c)));
    }
    @Test public void alarmsAreSetAndRestEnds() throws Exception {
        State.save(c, state().put("work", work()).put("rest", System.currentTimeMillis() + 90000).toString()); Tick.plan(c); assertEquals(2, Shadows.shadowOf(c.getSystemService(AlarmManager.class)).getScheduledAlarms().size());
        Notify.restOver(c); assertEquals("Rest is over", at(Notify.REST).extras.getString("android.title"));
    }
    @Test public void gymReminderComesHalfAnHourBefore() throws Exception {
        long gym = System.currentTimeMillis() + 30 * 60000L - 5000; State.save(c, state().put("gyms", new JSONArray().put(new JSONObject().put("at", gym).put("n", "2 of 4 days this week"))).toString()); State.prefs(c).edit().putLong("dueFrom", System.currentTimeMillis() - 60000).apply();
        new Tick().onReceive(c, new Intent("due")); assertEquals("2 of 4 days this week", at(Notify.GYM).extras.getCharSequence("android.text").toString());
    }
    @Test public void yesterdayDoesNotLeakIntoToday() throws Exception { State.save(c, state().put("day", "2020-01-01").put("gym", "yes").toString()); assertEquals(0, State.get(c).getInt("total")); assertEquals("", State.get(c).getString("gym")); }
    @Test public void litres() { assertEquals("0.5", State.litres(500)); assertEquals("2", State.litres(2000)); assertEquals("0", State.litres(0)); assertEquals("10", State.litres(10000)); }
    @Test public void widgetsAndCheckInDraw() throws Exception { State.save(c, state().toString()); Widget.all(c); Notify.checkIn(c, true); assertNotNull(at(Notify.CHECK)); Notify.ask(c, true); new Boot().onReceive(c, new Intent(Intent.ACTION_BOOT_COMPLETED)); }
}
