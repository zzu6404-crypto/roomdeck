package de.roomdeck.bridge;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/**
 * Starts the bridge again after the phone rebooted or the app was updated.
 * The foreground service then reconnects to the TV and to the chat on its own.
 * Android may refuse a start from the background on some devices; the next app
 * open starts the service too, so nothing is lost.
 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            Intent si = new Intent(context, BridgeService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(si);
            else context.startService(si);
        } catch (Exception ignored) {
            // Not allowed from the background right now; the service starts when the app is opened.
        }
    }
}
