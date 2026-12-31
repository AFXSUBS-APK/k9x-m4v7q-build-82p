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
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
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
}
