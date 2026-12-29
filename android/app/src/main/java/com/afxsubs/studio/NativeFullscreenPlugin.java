package com.afxsubs.studio;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.util.Rational;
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
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).setImmersiveFullscreen(false);
            }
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
                PictureInPictureParams params = new PictureInPictureParams.Builder()
                    .setAspectRatio(aspectRatio)
                    .build();
                activity.enterPictureInPictureMode(params);
                call.resolve();
            } catch (Exception e) {
                call.reject("Failed to enter PiP: " + e.getMessage());
            }
        });
    }
}
