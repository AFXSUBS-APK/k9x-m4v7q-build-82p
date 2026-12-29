package com.afxsubs.studio;

import android.app.Activity;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Rational;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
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

    @PluginMethod
    public void getDeviceControls(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject());
            return;
        }
        activity.runOnUiThread(() -> {
            JSObject ret = new JSObject();
            try {
                WindowManager.LayoutParams lp = activity.getWindow().getAttributes();
                int brightnessPct;
                if (lp.screenBrightness >= 0f) {
                    brightnessPct = Math.round(lp.screenBrightness * 100f);
                } else {
                    int sys = Settings.System.getInt(activity.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, 128);
                    brightnessPct = Math.round((sys / 255f) * 100f);
                }
                ret.put("brightness", Math.max(0, Math.min(100, brightnessPct)));

                AudioManager am = (AudioManager) activity.getSystemService(Context.AUDIO_SERVICE);
                if (am != null) {
                    int curVol = am.getStreamVolume(AudioManager.STREAM_MUSIC);
                    int maxVol = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                    ret.put("volume", curVol);
                    ret.put("maxVolume", maxVol > 0 ? maxVol : 15);
                }
            } catch (Exception ignored) {}
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void setScreenBrightness(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        int value = call.getInt("value", 50);
        final float normalized = Math.max(0.01f, Math.min(1.0f, value / 100.0f));
        activity.runOnUiThread(() -> {
            try {
                WindowManager.LayoutParams lp = activity.getWindow().getAttributes();
                lp.screenBrightness = normalized;
                activity.getWindow().setAttributes(lp);
            } catch (Exception ignored) {}
            call.resolve();
        });
    }

    @PluginMethod
    public void setMediaVolume(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        int value = call.getInt("value", 5);
        try {
            AudioManager am = (AudioManager) activity.getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                int maxVol = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                int clamped = Math.max(0, Math.min(maxVol, value));
                am.setStreamVolume(AudioManager.STREAM_MUSIC, clamped, 0);
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    private String pendingSaveContent = null;

    @PluginMethod
    public void saveFile(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        String fileName = call.getString("fileName", "subtitle.ass");
        String content = call.getString("content", "");
        pendingSaveContent = content != null ? content : "";

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        intent.putExtra(Intent.EXTRA_TITLE, fileName);
        startActivityForResult(call, intent, "handleSaveFileResult");
    }

    @ActivityCallback
    private void handleSaveFileResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String contentToWrite = pendingSaveContent != null ? pendingSaveContent : "";
        pendingSaveContent = null;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Uri uri = result.getData().getData();
        if (uri == null) {
            call.reject("No destination URI returned");
            return;
        }

        try {
            Activity activity = getActivity();
            if (activity == null) {
                call.reject("Activity unavailable");
                return;
            }
            try (OutputStream os = activity.getContentResolver().openOutputStream(uri, "wt")) {
                if (os == null) {
                    call.reject("Could not open output stream");
                    return;
                }
                os.write(contentToWrite.getBytes(StandardCharsets.UTF_8));
                os.flush();
            }
            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("uri", uri.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to save file: " + e.getMessage());
        }
    }
}
