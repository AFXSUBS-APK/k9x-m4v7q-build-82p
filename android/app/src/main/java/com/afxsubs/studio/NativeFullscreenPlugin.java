package com.afxsubs.studio;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.database.Cursor;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Rational;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import java.io.File;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executors;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "NativeFullscreen",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_MEDIA_VIDEO }, alias = "mediaVideo"),
        @Permission(strings = { Manifest.permission.READ_EXTERNAL_STORAGE }, alias = "storage")
    }
)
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

    private String getVideoPermissionAlias() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ? "mediaVideo" : "storage";
    }

    @PluginMethod
    public void scanVideos(PluginCall call) {
        String alias = getVideoPermissionAlias();
        if (getPermissionState(alias) != PermissionState.GRANTED) {
            requestPermissionForAlias(alias, call, "handleMediaPermission");
            return;
        }
        queryDeviceVideos(call);
    }

    @PermissionCallback
    private void handleMediaPermission(PluginCall call) {
        String alias = getVideoPermissionAlias();
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            queryDeviceVideos(call);
        } else {
            JSObject ret = new JSObject();
            ret.put("permissionDenied", true);
            ret.put("videos", new JSArray());
            call.resolve(ret);
        }
    }

    private void queryDeviceVideos(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        Executors.newSingleThreadExecutor().execute(() -> {
            JSArray videos = new JSArray();
            String[] projection = new String[] {
                MediaStore.Video.Media._ID,
                MediaStore.Video.Media.DISPLAY_NAME,
                MediaStore.Video.Media.DATA,
                MediaStore.Video.Media.SIZE,
                MediaStore.Video.Media.DURATION,
                MediaStore.Video.Media.DATE_MODIFIED,
                MediaStore.Video.Media.BUCKET_ID,
                MediaStore.Video.Media.BUCKET_DISPLAY_NAME,
                MediaStore.Video.Media.WIDTH,
                MediaStore.Video.Media.HEIGHT
            };

            try (Cursor cursor = activity.getContentResolver().query(
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                projection,
                null,
                null,
                MediaStore.Video.Media.DATE_MODIFIED + " DESC"
            )) {
                if (cursor != null) {
                    int idCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media._ID);
                    int nameCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DISPLAY_NAME);
                    int dataCol = cursor.getColumnIndex(MediaStore.Video.Media.DATA);
                    int sizeCol = cursor.getColumnIndex(MediaStore.Video.Media.SIZE);
                    int durCol = cursor.getColumnIndex(MediaStore.Video.Media.DURATION);
                    int dateCol = cursor.getColumnIndex(MediaStore.Video.Media.DATE_MODIFIED);
                    int bucketIdCol = cursor.getColumnIndex(MediaStore.Video.Media.BUCKET_ID);
                    int bucketNameCol = cursor.getColumnIndex(MediaStore.Video.Media.BUCKET_DISPLAY_NAME);
                    int widthCol = cursor.getColumnIndex(MediaStore.Video.Media.WIDTH);
                    int heightCol = cursor.getColumnIndex(MediaStore.Video.Media.HEIGHT);

                    while (cursor.moveToNext()) {
                        long id = cursor.getLong(idCol);
                        String name = cursor.getString(nameCol);
                        String path = dataCol >= 0 ? cursor.getString(dataCol) : null;
                        long size = sizeCol >= 0 ? cursor.getLong(sizeCol) : 0;
                        long durationMs = durCol >= 0 ? cursor.getLong(durCol) : 0;
                        long dateModified = dateCol >= 0 ? cursor.getLong(dateCol) : 0;
                        String bucketId = bucketIdCol >= 0 ? cursor.getString(bucketIdCol) : null;
                        String bucketName = bucketNameCol >= 0 ? cursor.getString(bucketNameCol) : null;
                        int width = widthCol >= 0 ? cursor.getInt(widthCol) : 0;
                        int height = heightCol >= 0 ? cursor.getInt(heightCol) : 0;

                        if ((bucketName == null || bucketName.trim().isEmpty()) && path != null) {
                            File parent = new File(path).getParentFile();
                            bucketName = parent != null ? parent.getName() : "Internal Storage";
                        }
                        if (bucketName == null || bucketName.trim().isEmpty()) {
                            bucketName = "Internal Storage";
                        }
                        if (bucketId == null || bucketId.trim().isEmpty()) {
                            bucketId = bucketName;
                        }

                        Uri contentUri = ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id);

                        JSObject item = new JSObject();
                        item.put("id", String.valueOf(id));
                        item.put("name", name != null ? name : ("video_" + id + ".mp4"));
                        item.put("path", path != null ? path : "");
                        item.put("contentUri", contentUri.toString());
                        item.put("folderId", bucketId);
                        item.put("folderName", bucketName);
                        item.put("size", size);
                        item.put("durationMs", durationMs);
                        item.put("width", width);
                        item.put("height", height);
                        item.put("dateModified", dateModified);
                        videos.put(item);
                    }
                }
                JSObject ret = new JSObject();
                ret.put("permissionDenied", false);
                ret.put("videos", videos);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Failed to scan videos: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void getPendingSharedVideo(PluginCall call) {
        JSObject pending = MainActivity.consumePendingSharedVideo();
        JSObject ret = new JSObject();
        if (pending != null) {
            ret.put("hasVideo", true);
            ret.put("name", pending.optString("name", "shared_video.mp4"));
            ret.put("path", pending.optString("path", ""));
            ret.put("contentUri", pending.optString("contentUri", ""));
        } else {
            ret.put("hasVideo", false);
        }
        call.resolve(ret);
    }
}
