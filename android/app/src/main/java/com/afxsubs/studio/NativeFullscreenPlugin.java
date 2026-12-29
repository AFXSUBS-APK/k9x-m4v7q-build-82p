package com.afxsubs.studio;

import android.app.Activity;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.util.Rational;
import java.util.ArrayList;
import java.util.List;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativeFullscreen")
public class NativeFullscreenPlugin extends Plugin {

    @PluginMethod
    public void enter(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).setImmersiveFullscreen(true);
            }
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            call.resolve();
        });
    }

    @PluginMethod
    public void exit(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).setImmersiveFullscreen(false);
            }
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            call.resolve();
        });
    }

    @PluginMethod
    public void enterPip(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            call.reject("Picture-in-Picture is not supported on this device");
            return;
        }

        int rawW = call.getInt("width", 16);
        int rawH = call.getInt("height", 9);
        if (rawW <= 0) rawW = 16;
        if (rawH <= 0) rawH = 9;

        // Android requires PiP aspect ratio between 1:2.39 and 2.39:1
        double ratio = (double) rawW / (double) rawH;
        if (ratio < 0.45) {
            rawW = 9;
            rawH = 19;
        } else if (ratio > 2.35) {
            rawW = 21;
            rawH = 9;
        }

        final Rational aspectRatio = new Rational(rawW, rawH);
        activity.runOnUiThread(() -> {
            try {
                List<RemoteAction> actions = new ArrayList<>();
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

                Intent rewIntent = new Intent(MainActivity.ACTION_PIP_CONTROL)
                    .setPackage(activity.getPackageName())
                    .putExtra(MainActivity.EXTRA_PIP_COMMAND, "rewind10");
                actions.add(new RemoteAction(
                    Icon.createWithResource(activity, android.R.drawable.ic_media_rew),
                    "Rewind 10s",
                    "Rewind 10 seconds",
                    PendingIntent.getBroadcast(activity, 1, rewIntent, flags)
                ));

                Intent playIntent = new Intent(MainActivity.ACTION_PIP_CONTROL)
                    .setPackage(activity.getPackageName())
                    .putExtra(MainActivity.EXTRA_PIP_COMMAND, "togglePlay");
                actions.add(new RemoteAction(
                    Icon.createWithResource(activity, android.R.drawable.ic_media_play),
                    "Play/Pause",
                    "Play or Pause",
                    PendingIntent.getBroadcast(activity, 2, playIntent, flags)
                ));

                Intent ffIntent = new Intent(MainActivity.ACTION_PIP_CONTROL)
                    .setPackage(activity.getPackageName())
                    .putExtra(MainActivity.EXTRA_PIP_COMMAND, "forward10");
                actions.add(new RemoteAction(
                    Icon.createWithResource(activity, android.R.drawable.ic_media_ff),
                    "Forward 10s",
                    "Forward 10 seconds",
                    PendingIntent.getBroadcast(activity, 3, ffIntent, flags)
                ));

                PictureInPictureParams params = new PictureInPictureParams.Builder()
                    .setAspectRatio(aspectRatio)
                    .setActions(actions)
                    .build();
                activity.enterPictureInPictureMode(params);
                call.resolve();
            } catch (Exception e) {
                call.reject("Failed to enter PiP: " + e.getMessage());
            }
        });
    }
}
