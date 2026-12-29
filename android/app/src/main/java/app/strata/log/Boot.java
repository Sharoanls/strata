package app.strata.log;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarms are lost when the phone restarts or its clock changes, so they are set again. */
public class Boot extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Notify.channels(c); Notify.live(c); Tick.plan(c); Widget.all(c); }
}
