package com.afxsubs.studio;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackParameters;
import androidx.media3.common.Player;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.common.VideoSize;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.concurrent.Executors;

public class MainActivity extends BridgeActivity {

    public static final String ACTION_PIP_CONTROL = "com.afxsubs.studio.PIP_CONTROL";
    public static final String EXTRA_PIP_COMMAND = "command";
    private boolean isImmersiveFullscreen = false;
    private boolean isPipMode = false;
    private BroadcastReceiver pipControlReceiver;
    private static JSObject pendingSharedVideo = null;
    private ExoPlayer exoPlayer = null;
    private PlayerView exoPlayerView = null;
    private final Handler exoHandler = new Handler(Looper.getMainLooper());
    private Runnable exoTicker = null;
    private boolean isExoActive = false;

    public static synchronized JSObject consumePendingSharedVideo() {
        JSObject out = pendingSharedVideo;
        pendingSharedVideo = null;
        return out;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeFullscreenPlugin.class);
        super.onCreate(savedInstanceState);

        int darkBg = Color.parseColor("#070a10");
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(darkBg),
            SystemBarStyle.dark(darkBg)
        );
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(darkBg);

        if (getBridge() != null && getBridge().getWebView() != null) {
            View webView = getBridge().getWebView();
            // Clear stale WebView asset cache when APK versionCode changes (preserves localStorage/IndexedDB)
            try {
                PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
                long currentVer = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? pInfo.getLongVersionCode() : pInfo.versionCode;
                SharedPreferences prefs = getSharedPreferences("afx_apk_meta", MODE_PRIVATE);
                long lastVer = prefs.getLong("last_version_code", -1L);
                if (lastVer != currentVer) {
                    getBridge().getWebView().clearCache(true);
                    prefs.edit().putLong("last_version_code", currentVer).apply();
                }
            } catch (Exception ignored) {}
            ViewCompat.setOnApplyWindowInsetsListener(webView, (v, windowInsets) -> {
                ViewGroup.LayoutParams rawParams = v.getLayoutParams();
                if (rawParams instanceof ViewGroup.MarginLayoutParams) {
                    ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) rawParams;
                    int targetLeft = 0;
                    int targetTop = 0;
                    int targetRight = 0;
                    int targetBottom = 0;
                    if (!isImmersiveFullscreen && !isPipMode) {
                        Insets bars = windowInsets.getInsets(
                            WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                        );
                        targetLeft = bars.left;
                        targetTop = bars.top;
                        targetRight = bars.right;
                        targetBottom = bars.bottom;
                    }
                    if (lp.leftMargin != targetLeft || lp.topMargin != targetTop || lp.rightMargin != targetRight || lp.bottomMargin != targetBottom) {
                        lp.setMargins(targetLeft, targetTop, targetRight, targetBottom);
                        v.setLayoutParams(lp);
                    }
                }
                return windowInsets;
            });
        }

        WindowInsetsControllerCompat controller =
            new WindowInsetsControllerCompat(getWindow(), decorView);
        controller.setAppearanceLightStatusBars(false);
        controller.setAppearanceLightNavigationBars(false);

        pipControlReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || !ACTION_PIP_CONTROL.equals(intent.getAction())) return;
                String cmd = intent.getStringExtra(EXTRA_PIP_COMMAND);
                if (cmd != null && getBridge() != null) {
                    getBridge().triggerWindowJSEvent(
                        "nativePipAction",
                        "{\"action\":\"" + cmd + "\"}"
                    );
                }
            }
        };
        IntentFilter filter = new IntentFilter(ACTION_PIP_CONTROL);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(pipControlReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(pipControlReceiver, filter);
        }

        handleIncomingVideoIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingVideoIntent(intent);
    }

    @Override
    public void onPause() {
        if (!isPipMode && getBridge() != null) {
            getBridge().triggerWindowJSEvent("nativeAppPause", "{}");
        }
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null) {
            if (getBridge().getWebView() != null) {
                getBridge().getWebView().onResume();
                getBridge().getWebView().resumeTimers();
            }
            if (!isPipMode) {
                getBridge().triggerWindowJSEvent("nativeAppResume", "{}");
            }
        }
    }

    private void handleIncomingVideoIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(action)) {
            uri = intent.getData();
        } else if (Intent.ACTION_SEND.equals(action)) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                uri = intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
            } else {
                @SuppressWarnings("deprecation")
                Uri legacyUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                uri = legacyUri;
            }
        }
        if (uri == null) return;

        final Uri targetUri = uri;
        String scheme = targetUri.getScheme() != null ? targetUri.getScheme().toLowerCase() : "";
        if ("http".equals(scheme) || "https".equals(scheme)) {
            JSObject payload = new JSObject();
            payload.put("name", resolveDisplayName(targetUri));
            payload.put("path", "");
            payload.put("contentUri", targetUri.toString());
            payload.put("isRemoteUrl", true);
            synchronized (MainActivity.class) {
                pendingSharedVideo = payload;
            }
            runOnUiThread(() -> {
                if (getBridge() != null) {
                    getBridge().triggerWindowJSEvent("nativeSharedVideo", payload.toString());
                }
            });
            return;
        }

        Executors.newSingleThreadExecutor().execute(() -> {
            try {
                String name = resolveDisplayName(targetUri);
                String path = resolveReadableFilePath(targetUri);
                if (path == null || path.isEmpty()) {
                    path = copyUriToCache(targetUri, name);
                }

                JSObject payload = new JSObject();
                payload.put("name", name);
                payload.put("path", path != null ? path : "");
                payload.put("contentUri", targetUri.toString());

                synchronized (MainActivity.class) {
                    pendingSharedVideo = payload;
                }

                runOnUiThread(() -> {
                    if (getBridge() != null) {
                        getBridge().triggerWindowJSEvent("nativeSharedVideo", payload.toString());
                    }
                });
            } catch (Exception ignored) {}
        });
    }

    private String resolveDisplayName(Uri uri) {
        String name = null;
        if ("content".equalsIgnoreCase(uri.getScheme())) {
            try (Cursor cursor = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) {
                    int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (idx >= 0) name = cursor.getString(idx);
                }
            } catch (Exception ignored) {}
        }
        if (name == null || name.trim().isEmpty()) {
            String last = uri.getLastPathSegment();
            name = (last != null && !last.trim().isEmpty()) ? new File(last).getName() : "shared_video.mp4";
        }
        return name;
    }

    private String resolveReadableFilePath(Uri uri) {
        if ("file".equalsIgnoreCase(uri.getScheme())) {
            String p = uri.getPath();
            if (p != null && new File(p).canRead()) return p;
        }
        if ("content".equalsIgnoreCase(uri.getScheme())) {
            try (Cursor cursor = getContentResolver().query(uri, new String[]{MediaStore.MediaColumns.DATA}, null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) {
                    int idx = cursor.getColumnIndex(MediaStore.MediaColumns.DATA);
                    if (idx >= 0) {
                        String p = cursor.getString(idx);
                        if (p != null && new File(p).canRead()) return p;
                    }
                }
            } catch (Exception ignored) {}
        }
        return null;
    }

    private String copyUriToCache(Uri uri, String fileName) {
        try {
            File dir = new File(getCacheDir(), "shared_videos");
            if (!dir.exists()) dir.mkdirs();
            String safeName = fileName.replaceAll("[\\\\/:*?\"<>|]", "_");
            File outFile = new File(dir, System.currentTimeMillis() + "_" + safeName);
            try (InputStream in = getContentResolver().openInputStream(uri);
                 FileOutputStream out = new FileOutputStream(outFile)) {
                if (in == null) return null;
                byte[] buf = new byte[64 * 1024];
                int len;
                while ((len = in.read(buf)) != -1) {
                    out.write(buf, 0, len);
                }
            }
            return outFile.getAbsolutePath();
        } catch (Exception e) {
            return null;
        }
    }

    @Override
    public void onDestroy() {
        exoStopInternal();
        if (pipControlReceiver != null) {
            try {
                unregisterReceiver(pipControlReceiver);
            } catch (Exception ignored) {}
            pipControlReceiver = null;
        }
        super.onDestroy();
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        isPipMode = isInPictureInPictureMode;

        if (getBridge() != null) {
            if (getBridge().getWebView() != null) {
                ViewCompat.requestApplyInsets(getBridge().getWebView());
            }
            getBridge().triggerWindowJSEvent(
                "nativePipChange",
                "{\"isInPip\":" + isInPictureInPictureMode + "}"
            );
        }
    }

    public void setImmersiveFullscreen(boolean enabled) {
        isImmersiveFullscreen = enabled;
        View decorView = getWindow().getDecorView();
        WindowInsetsControllerCompat controller =
            new WindowInsetsControllerCompat(getWindow(), decorView);

        if (enabled) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars());
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            ViewCompat.requestApplyInsets(getBridge().getWebView());
        }
    }

    private void ensureExoPlayer() {
        if (exoPlayer != null && exoPlayerView != null) return;
        if (getBridge() == null || getBridge().getWebView() == null) return;

        View webView = getBridge().getWebView();
        ViewGroup parent = (ViewGroup) webView.getParent();
        if (parent == null) return;

        exoPlayer = new ExoPlayer.Builder(this).build();
        exoPlayerView = new PlayerView(this);
        exoPlayerView.setUseController(false);
        exoPlayerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        exoPlayerView.setShutterBackgroundColor(Color.BLACK);
        exoPlayerView.setPlayer(exoPlayer);
        exoPlayerView.setVisibility(View.GONE);

        // Place PlayerView underneath WebView so JASSUB & controls stay on top
        parent.addView(exoPlayerView, 0, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        exoPlayer.addListener(new Player.Listener() {
            @Override
            public void onVideoSizeChanged(VideoSize videoSize) {
                emitExoState();
            }

            @Override
            public void onIsPlayingChanged(boolean isPlaying) {
                emitExoState();
            }

            @Override
            public void onPlaybackStateChanged(int playbackState) {
                emitExoState();
            }

            @Override
            public void onTracksChanged(Tracks tracks) {
                emitExoAudioTracks();
            }
        });
    }

    private String formatAudioLangName(String code) {
        if (code == null || code.trim().isEmpty() || "und".equalsIgnoreCase(code)) return "Track";
        String c = code.trim().toLowerCase();
        if (c.startsWith("ja") || c.equals("jpn")) return "Japanese";
        if (c.startsWith("hi") || c.equals("hin")) return "Hindi";
        if (c.startsWith("en") || c.equals("eng")) return "English";
        if (c.startsWith("ko") || c.equals("kor")) return "Korean";
        if (c.startsWith("ta") || c.equals("tam")) return "Tamil";
        if (c.startsWith("te") || c.equals("tel")) return "Telugu";
        return code.toUpperCase();
    }

    public JSArray getExoAudioTracksJson() {
        JSArray arr = new JSArray();
        if (exoPlayer == null) return arr;
        Tracks tracks = exoPlayer.getCurrentTracks();
        int audioGroupOrdinal = 0;
        for (Tracks.Group group : tracks.getGroups()) {
            if (group.getType() != C.TRACK_TYPE_AUDIO) continue;
            for (int i = 0; i < group.length; i++) {
                Format fmt = group.getTrackFormat(i);
                String lang = fmt.language != null ? fmt.language : "und";
                String label = fmt.label != null && !fmt.label.trim().isEmpty()
                    ? fmt.label.trim()
                    : formatAudioLangName(lang);
                String mime = fmt.sampleMimeType != null ? fmt.sampleMimeType : "";
                String codec = mime.contains("/") ? mime.substring(mime.indexOf('/') + 1).toUpperCase() : "";
                if ("MP4A-LATM".equals(codec)) codec = "AAC";

                JSObject item = new JSObject();
                item.put("groupIndex", audioGroupOrdinal);
                item.put("trackIndex", i);
                item.put("language", lang);
                item.put("shortCode", formatAudioLangName(lang).substring(0, Math.min(2, formatAudioLangName(lang).length())).toUpperCase());
                item.put("label", label);
                item.put("codec", codec);
                item.put("channels", fmt.channelCount > 0 ? fmt.channelCount : 2);
                item.put("selected", group.isTrackSelected(i));
                arr.put(item);
            }
            audioGroupOrdinal++;
        }
        return arr;
    }

    private void emitExoAudioTracks() {
        if (!isExoActive || exoPlayer == null || getBridge() == null) return;
        JSObject payload = new JSObject();
        payload.put("tracks", getExoAudioTracksJson());
        getBridge().triggerWindowJSEvent("nativeExoAudioTracks", payload.toString());
    }

    public void exoSelectAudioTrack(int targetGroupOrdinal, int targetTrackIndex) {
        runOnUiThread(() -> {
            if (exoPlayer == null) return;
            Tracks tracks = exoPlayer.getCurrentTracks();
            int audioGroupOrdinal = 0;
            for (Tracks.Group group : tracks.getGroups()) {
                if (group.getType() != C.TRACK_TYPE_AUDIO) continue;
                if (audioGroupOrdinal == targetGroupOrdinal && targetTrackIndex >= 0 && targetTrackIndex < group.length) {
                    exoPlayer.setTrackSelectionParameters(
                        exoPlayer.getTrackSelectionParameters()
                            .buildUpon()
                            .clearOverridesOfType(C.TRACK_TYPE_AUDIO)
                            .addOverride(new TrackSelectionOverride(group.getMediaTrackGroup(), targetTrackIndex))
                            .build()
                    );
                    emitExoAudioTracks();
                    return;
                }
                audioGroupOrdinal++;
            }
        });
    }

    private void emitExoState() {
        if (!isExoActive || exoPlayer == null || getBridge() == null) return;
        long posMs = Math.max(0L, exoPlayer.getCurrentPosition());
        long durMs = exoPlayer.getDuration() > 0 ? exoPlayer.getDuration() : 0L;
        int bufPct = exoPlayer.getBufferedPercentage();
        boolean playing = exoPlayer.isPlaying();
        VideoSize vs = exoPlayer.getVideoSize();

        JSObject obj = new JSObject();
        obj.put("currentTime", posMs / 1000.0);
        obj.put("duration", durMs / 1000.0);
        obj.put("isPlaying", playing);
        obj.put("bufferedPercent", bufPct);
        obj.put("videoWidth", vs != null ? vs.width : 0);
        obj.put("videoHeight", vs != null ? vs.height : 0);
        getBridge().triggerWindowJSEvent("nativeExoState", obj.toString());
    }

    private void startExoTicker() {
        stopExoTicker();
        exoTicker = new Runnable() {
            @Override
            public void run() {
                if (!isExoActive || exoPlayer == null) return;
                emitExoState();
                exoHandler.postDelayed(this, 45);
            }
        };
        exoHandler.post(exoTicker);
    }

    private void stopExoTicker() {
        if (exoTicker != null) {
            exoHandler.removeCallbacks(exoTicker);
            exoTicker = null;
        }
    }

    public void exoLoad(String url, float xDp, float yDp, float wDp, float hDp, boolean autoplay, double startTimeSec) {
        runOnUiThread(() -> {
            ensureExoPlayer();
            if (exoPlayer == null || exoPlayerView == null) return;
            isExoActive = true;
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setBackgroundColor(Color.TRANSPARENT);
            }
            exoSetBoundsInternal(xDp, yDp, wDp, hDp);
            exoPlayerView.setVisibility(View.VISIBLE);

            exoPlayer.setMediaItem(MediaItem.fromUri(Uri.parse(url)));
            exoPlayer.prepare();
            if (startTimeSec > 0) {
                exoPlayer.seekTo((long) (startTimeSec * 1000.0));
            }
            exoPlayer.setPlayWhenReady(autoplay);
            startExoTicker();
        });
    }

    public void exoSetBoundsInternal(float xDp, float yDp, float wDp, float hDp) {
        if (exoPlayerView == null || getBridge() == null || getBridge().getWebView() == null) return;
        float density = getResources().getDisplayMetrics().density;
        View webView = getBridge().getWebView();
        int[] webLoc = new int[2];
        webView.getLocationInWindow(webLoc);

        ViewGroup parent = (ViewGroup) exoPlayerView.getParent();
        int[] parentLoc = new int[2];
        if (parent != null) parent.getLocationInWindow(parentLoc);

        int leftPx = Math.round(xDp * density) + (webLoc[0] - parentLoc[0]);
        int topPx = Math.round(yDp * density) + (webLoc[1] - parentLoc[1]);
        int wPx = Math.max(2, Math.round(wDp * density));
        int hPx = Math.max(2, Math.round(hDp * density));

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(wPx, hPx);
        lp.leftMargin = leftPx;
        lp.topMargin = topPx;
        exoPlayerView.setLayoutParams(lp);
    }

    public void exoPlay() {
        runOnUiThread(() -> {
            if (exoPlayer != null) exoPlayer.play();
        });
    }

    public void exoPause() {
        runOnUiThread(() -> {
            if (exoPlayer != null) exoPlayer.pause();
        });
    }

    public void exoSeek(double timeSec) {
        runOnUiThread(() -> {
            if (exoPlayer != null) {
                exoPlayer.seekTo(Math.max(0L, (long) (timeSec * 1000.0)));
                emitExoState();
            }
        });
    }

    public void exoSetSpeed(float speed) {
        runOnUiThread(() -> {
            if (exoPlayer != null) {
                exoPlayer.setPlaybackParameters(new PlaybackParameters(Math.max(0.25f, speed)));
            }
        });
    }

    public void exoSetMuted(boolean muted) {
        runOnUiThread(() -> {
            if (exoPlayer != null) {
                exoPlayer.setVolume(muted ? 0f : 1f);
            }
        });
    }

    public void exoSetFit(String fit) {
        runOnUiThread(() -> {
            if (exoPlayerView == null) return;
            if ("cover".equals(fit)) {
                exoPlayerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_ZOOM);
            } else if ("stretch".equals(fit)) {
                exoPlayerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FILL);
            } else {
                exoPlayerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
            }
        });
    }

    public void exoStopInternal() {
        isExoActive = false;
        stopExoTicker();
        runOnUiThread(() -> {
            if (exoPlayer != null) {
                exoPlayer.stop();
                exoPlayer.clearMediaItems();
            }
            if (exoPlayerView != null) {
                exoPlayerView.setVisibility(View.GONE);
            }
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setBackgroundColor(Color.parseColor("#070a10"));
            }
        });
    }
}
