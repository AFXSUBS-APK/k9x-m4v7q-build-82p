package com.afxsubs.studio;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.database.Cursor;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Rational;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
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

    private static final AtomicBoolean activeUrlDownloadCancelled = new AtomicBoolean(false);
    private static volatile String activeUrlCacheId = null;
    private static volatile int localServerPort = -1;
    private static final ConcurrentHashMap<String, LocalCacheSession> cacheSessions = new ConcurrentHashMap<>();

    private static class LocalCacheSession {
        final String cacheId;
        final String urlStr;
        final File outFile;
        final long totalBytes;
        final long chunkSize;
        final int totalChunks;
        final Set<Integer> completedChunks;
        final String mimeType;
        final AtomicLong downloadedAtomic;
        final File metaFile;
        final Object metaLock = new Object();

        LocalCacheSession(String cacheId, String urlStr, File outFile, File metaFile, long totalBytes, long chunkSize, int totalChunks, Set<Integer> completedChunks, String mimeType, AtomicLong downloadedAtomic) {
            this.cacheId = cacheId;
            this.urlStr = urlStr;
            this.outFile = outFile;
            this.metaFile = metaFile;
            this.totalBytes = totalBytes;
            this.chunkSize = chunkSize;
            this.totalChunks = totalChunks;
            this.completedChunks = completedChunks;
            this.mimeType = mimeType;
            this.downloadedAtomic = downloadedAtomic;
        }
    }

    private static synchronized int ensureLocalCacheServer() throws Exception {
        if (localServerPort > 0) return localServerPort;
        ServerSocket server = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
        localServerPort = server.getLocalPort();
        ExecutorService clientPool = Executors.newCachedThreadPool();
        Thread acceptThread = new Thread(() -> {
            while (!server.isClosed()) {
                try {
                    Socket sock = server.accept();
                    clientPool.execute(() -> handleLocalProxyClient(sock));
                } catch (Exception ignored) {}
            }
        }, "afx-local-cache-http");
        acceptThread.setDaemon(true);
        acceptThread.start();
        return localServerPort;
    }

    private static void handleLocalProxyClient(Socket sock) {
        try (Socket s = sock;
             InputStream rawIn = s.getInputStream();
             OutputStream out = s.getOutputStream()) {
            BufferedReader reader = new BufferedReader(new java.io.InputStreamReader(rawIn, StandardCharsets.US_ASCII));
            String reqLine = reader.readLine();
            if (reqLine == null || reqLine.isEmpty()) return;
            String[] parts = reqLine.split(" ");
            if (parts.length < 2) return;
            String reqPath = parts[1];
            String rangeHeader = null;
            String h;
            while ((h = reader.readLine()) != null && !h.isEmpty()) {
                if (h.toLowerCase().startsWith("range:")) {
                    rangeHeader = h.substring(6).trim();
                }
            }

            if (!reqPath.startsWith("/video/")) {
                out.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n".getBytes(StandardCharsets.US_ASCII));
                return;
            }
            String cacheId = reqPath.substring("/video/".length()).split("\\?")[0];
            LocalCacheSession session = cacheSessions.get(cacheId);
            if (session == null || !session.outFile.exists() || session.totalBytes <= 0) {
                out.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n".getBytes(StandardCharsets.US_ASCII));
                return;
            }

            long total = session.totalBytes;
            long start = 0;
            long end = total - 1;
            boolean hasRange = false;
            if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                hasRange = true;
                String spec = rangeHeader.substring(6).split(",")[0].trim();
                String[] bounds = spec.split("-", -1);
                if (!bounds[0].isEmpty()) start = Long.parseLong(bounds[0]);
                if (bounds.length > 1 && !bounds[1].isEmpty()) end = Long.parseLong(bounds[1]);
                if (start < 0) start = 0;
                if (end >= total) end = total - 1;
                if (start > end) {
                    out.write(("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + total + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                    return;
                }
            }

            long contentLen = end - start + 1;
            StringBuilder headers = new StringBuilder();
            headers.append(hasRange ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            headers.append("Content-Type: ").append(session.mimeType).append("\r\n");
            headers.append("Accept-Ranges: bytes\r\n");
            headers.append("Access-Control-Allow-Origin: *\r\n");
            if (hasRange) {
                headers.append("Content-Range: bytes ").append(start).append("-").append(end).append("/").append(total).append("\r\n");
            }
            headers.append("Content-Length: ").append(contentLen).append("\r\n");
            headers.append("Connection: close\r\n\r\n");
            out.write(headers.toString().getBytes(StandardCharsets.US_ASCII));

            try (RandomAccessFile raf = new RandomAccessFile(session.outFile, "r")) {
                byte[] buf = new byte[64 * 1024];
                long pos = start;
                long remaining = contentLen;
                while (remaining > 0) {
                    int neededChunk = (int) (pos / session.chunkSize);
                    // Wait for neededChunk to finish downloading (up to 20s)
                    int waited = 0;
                    while (!session.completedChunks.contains(neededChunk) && waited < 400) {
                        if (activeUrlDownloadCancelled.get() && !session.completedChunks.contains(neededChunk)) {
                            break;
                        }
                        Thread.sleep(50);
                        waited++;
                    }
                    if (!session.completedChunks.contains(neededChunk)) break;

                    long chunkEnd = Math.min(total - 1, (neededChunk + 1) * session.chunkSize - 1);
                    long toRead = Math.min(remaining, Math.min(buf.length, chunkEnd - pos + 1));
                    raf.seek(pos);
                    int n = raf.read(buf, 0, (int) toRead);
                    if (n <= 0) break;
                    out.write(buf, 0, n);
                    pos += n;
                    remaining -= n;
                }
                out.flush();
            }
        } catch (Exception ignored) {}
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
            ret.put("isRemoteUrl", pending.optBoolean("isRemoteUrl", false));
        } else {
            ret.put("hasVideo", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void startUrlVideoCache(PluginCall call) {
        String urlStr = call.getString("url", "").trim();
        String fileName = call.getString("fileName", "video.mp4").trim();
        String cacheId = call.getString("cacheId", String.valueOf(System.currentTimeMillis()));
        if (urlStr.isEmpty()) {
            call.reject("Missing url");
            return;
        }

        // Cancel any previous download task
        activeUrlDownloadCancelled.set(true);
        activeUrlCacheId = cacheId;

        Executors.newSingleThreadExecutor().execute(() -> {
            activeUrlDownloadCancelled.set(false);
            try {
                File cacheDir = new File(getContext().getCacheDir(), "url_video_cache");
                if (!cacheDir.exists()) cacheDir.mkdirs();
                String safeName = fileName.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (safeName.isEmpty()) safeName = "cached_video.mp4";
                File outFile = new File(cacheDir, cacheId + "_" + safeName);
                File metaFile = new File(cacheDir, cacheId + "_" + safeName + ".chunks");

                // Probe file size and Range support
                long totalBytes = -1;
                boolean supportsRanges = false;
                HttpURLConnection headConn = (HttpURLConnection) new URL(urlStr).openConnection();
                headConn.setRequestMethod("GET");
                headConn.setRequestProperty("Range", "bytes=0-0");
                headConn.setConnectTimeout(10000);
                headConn.setReadTimeout(10000);
                headConn.setInstanceFollowRedirects(true);
                int headCode = headConn.getResponseCode();
                if (headCode == 206) {
                    supportsRanges = true;
                    String contentRange = headConn.getHeaderField("Content-Range");
                    if (contentRange != null && contentRange.contains("/")) {
                        String totalStr = contentRange.substring(contentRange.lastIndexOf('/') + 1).trim();
                        try { totalBytes = Long.parseLong(totalStr); } catch (Exception ignored) {}
                    }
                } else if (headCode >= 200 && headCode < 300) {
                    totalBytes = headConn.getContentLengthLong();
                }
                headConn.disconnect();

                // Check if already 100% downloaded
                int port = ensureLocalCacheServer();
                String proxyUrl = "http://127.0.0.1:" + port + "/video/" + cacheId;
                String mimeType = safeName.toLowerCase().endsWith(".mkv") ? "video/x-matroska" : "video/mp4";

                if (totalBytes > 0 && outFile.exists() && outFile.length() == totalBytes && !metaFile.exists()) {
                    final long chunkSize = 2L * 1024L * 1024L;
                    final int totalChunks = (int) ((totalBytes + chunkSize - 1) / chunkSize);
                    Set<Integer> allChunks = Collections.synchronizedSet(new HashSet<>());
                    for (int i = 0; i < totalChunks; i++) allChunks.add(i);
                    cacheSessions.put(cacheId, new LocalCacheSession(
                        cacheId, urlStr, outFile, metaFile, totalBytes, chunkSize, totalChunks, allChunks, mimeType, new AtomicLong(totalBytes)
                    ));
                    JSObject done = new JSObject();
                    done.put("cacheId", cacheId);
                    done.put("status", "completed");
                    done.put("percent", 100);
                    done.put("downloadedBytes", totalBytes);
                    done.put("totalBytes", totalBytes);
                    done.put("path", outFile.getAbsolutePath());
                    done.put("proxyUrl", proxyUrl);
                    notifyListeners("urlVideoProgress", done);
                    call.resolve(done);
                    return;
                }

                // Multi-threaded 4-worker parallel Range download
                if (supportsRanges && totalBytes > 0) {
                    final long chunkSize = 2L * 1024L * 1024L; // 2 MB per chunk
                    final int totalChunks = (int) ((totalBytes + chunkSize - 1) / chunkSize);

                    Set<Integer> completedChunks = Collections.synchronizedSet(new HashSet<>());
                    if (metaFile.exists() && outFile.exists()) {
                        try (BufferedReader br = new BufferedReader(new FileReader(metaFile))) {
                            String line;
                            while ((line = br.readLine()) != null) {
                                line = line.trim();
                                if (!line.isEmpty()) completedChunks.add(Integer.parseInt(line));
                            }
                        } catch (Exception ignored) {}
                    } else {
                        try (RandomAccessFile raf = new RandomAccessFile(outFile, "rw")) {
                            raf.setLength(totalBytes);
                        }
                    }

                    AtomicLong downloadedAtomic = new AtomicLong(0);
                    for (int idx : completedChunks) {
                        long s = idx * chunkSize;
                        long e = Math.min(totalBytes - 1, s + chunkSize - 1);
                        downloadedAtomic.addAndGet(e - s + 1);
                    }

                    LocalCacheSession session = new LocalCacheSession(
                        cacheId, urlStr, outFile, metaFile, totalBytes, chunkSize, totalChunks, completedChunks, mimeType, downloadedAtomic
                    );
                    cacheSessions.put(cacheId, session);

                    // Return initial call immediately with proxyUrl and stream progress via notifyListeners
                    JSObject started = new JSObject();
                    started.put("cacheId", cacheId);
                    started.put("status", "downloading");
                    started.put("percent", (int) Math.min(99, (downloadedAtomic.get() * 100) / totalBytes));
                    started.put("downloadedBytes", downloadedAtomic.get());
                    started.put("totalBytes", totalBytes);
                    started.put("path", outFile.getAbsolutePath());
                    started.put("proxyUrl", proxyUrl);
                    call.resolve(started);

                    List<Integer> pendingChunks = new ArrayList<>();
                    for (int i = 0; i < totalChunks; i++) {
                        if (!completedChunks.contains(i)) pendingChunks.add(i);
                    }

                    ExecutorService pool = Executors.newFixedThreadPool(4);
                    List<Future<?>> futures = new ArrayList<>();
                    final long finalTotal = totalBytes;
                    final AtomicLong lastEmitMs = new AtomicLong(0);
                    final Object metaLock = new Object();

                    for (final int chunkIdx : pendingChunks) {
                        futures.add(pool.submit(() -> {
                            if (activeUrlDownloadCancelled.get() || !cacheId.equals(activeUrlCacheId)) return;
                            long start = chunkIdx * chunkSize;
                            long end = Math.min(finalTotal - 1, start + chunkSize - 1);
                            int retries = 2;
                            while (retries >= 0) {
                                if (activeUrlDownloadCancelled.get() || !cacheId.equals(activeUrlCacheId)) return;
                                try {
                                    HttpURLConnection c = (HttpURLConnection) new URL(urlStr).openConnection();
                                    c.setRequestProperty("Range", "bytes=" + start + "-" + end);
                                    c.setConnectTimeout(12000);
                                    c.setReadTimeout(15000);
                                    c.setInstanceFollowRedirects(true);
                                    int code = c.getResponseCode();
                                    if (code == 206 || code == 200) {
                                        try (InputStream in = c.getInputStream();
                                             RandomAccessFile raf = new RandomAccessFile(outFile, "rw")) {
                                            raf.seek(start);
                                            byte[] buf = new byte[64 * 1024];
                                            int n;
                                            long written = 0;
                                            while ((n = in.read(buf)) != -1) {
                                                if (activeUrlDownloadCancelled.get() || !cacheId.equals(activeUrlCacheId)) {
                                                    c.disconnect();
                                                    return;
                                                }
                                                raf.write(buf, 0, n);
                                                written += n;
                                                long curTotal = downloadedAtomic.addAndGet(n);
                                                long now = System.currentTimeMillis();
                                                if (now - lastEmitMs.get() >= 350) {
                                                    lastEmitMs.set(now);
                                                    JSObject prog = new JSObject();
                                                    prog.put("cacheId", cacheId);
                                                    prog.put("status", "downloading");
                                                    prog.put("percent", (int) Math.min(99, (curTotal * 100) / finalTotal));
                                                    prog.put("downloadedBytes", curTotal);
                                                    prog.put("totalBytes", finalTotal);
                                                    prog.put("path", outFile.getAbsolutePath());
                                                    notifyListeners("urlVideoProgress", prog);
                                                }
                                            }
                                            if (written >= (end - start + 1)) {
                                                completedChunks.add(chunkIdx);
                                                synchronized (metaLock) {
                                                    try (FileWriter fw = new FileWriter(metaFile, true)) {
                                                        fw.write(chunkIdx + "\n");
                                                    }
                                                }
                                            }
                                        }
                                        c.disconnect();
                                        break;
                                    }
                                    c.disconnect();
                                } catch (Exception ignored) {}
                                retries--;
                            }
                        }));
                    }

                    for (Future<?> f : futures) {
                        try { f.get(); } catch (Exception ignored) {}
                    }
                    pool.shutdown();

                    if (!activeUrlDownloadCancelled.get() && cacheId.equals(activeUrlCacheId) && completedChunks.size() >= totalChunks) {
                        if (metaFile.exists()) metaFile.delete();
                        JSObject done = new JSObject();
                        done.put("cacheId", cacheId);
                        done.put("status", "completed");
                        done.put("percent", 100);
                        done.put("downloadedBytes", totalBytes);
                        done.put("totalBytes", totalBytes);
                        done.put("path", outFile.getAbsolutePath());
                        notifyListeners("urlVideoProgress", done);
                    }
                } else {
                    // Single-stream fallback
                    JSObject started = new JSObject();
                    started.put("cacheId", cacheId);
                    started.put("status", "downloading");
                    started.put("percent", 0);
                    started.put("downloadedBytes", 0);
                    started.put("totalBytes", Math.max(0, totalBytes));
                    started.put("path", outFile.getAbsolutePath());
                    call.resolve(started);

                    HttpURLConnection c = (HttpURLConnection) new URL(urlStr).openConnection();
                    c.setConnectTimeout(12000);
                    c.setReadTimeout(20000);
                    c.setInstanceFollowRedirects(true);
                    long len = c.getContentLengthLong();
                    try (InputStream in = c.getInputStream();
                         FileOutputStream fos = new FileOutputStream(outFile)) {
                        byte[] buf = new byte[64 * 1024];
                        int n;
                        long cur = 0;
                        long lastEmit = 0;
                        while ((n = in.read(buf)) != -1) {
                            if (activeUrlDownloadCancelled.get() || !cacheId.equals(activeUrlCacheId)) {
                                c.disconnect();
                                return;
                            }
                            fos.write(buf, 0, n);
                            cur += n;
                            long now = System.currentTimeMillis();
                            if (now - lastEmit >= 350 && len > 0) {
                                lastEmit = now;
                                JSObject prog = new JSObject();
                                prog.put("cacheId", cacheId);
                                prog.put("status", "downloading");
                                prog.put("percent", (int) Math.min(99, (cur * 100) / len));
                                prog.put("downloadedBytes", cur);
                                prog.put("totalBytes", len);
                                prog.put("path", outFile.getAbsolutePath());
                                notifyListeners("urlVideoProgress", prog);
                            }
                        }
                    }
                    c.disconnect();
                    JSObject done = new JSObject();
                    done.put("cacheId", cacheId);
                    done.put("status", "completed");
                    done.put("percent", 100);
                    done.put("downloadedBytes", outFile.length());
                    done.put("totalBytes", outFile.length());
                    done.put("path", outFile.getAbsolutePath());
                    notifyListeners("urlVideoProgress", done);
                }
            } catch (Exception e) {
                JSObject err = new JSObject();
                err.put("cacheId", cacheId);
                err.put("status", "error");
                err.put("error", e.getMessage());
                notifyListeners("urlVideoProgress", err);
            }
        });
    }

    private static volatile String pendingCachedVideoPath = null;

    @PluginMethod
    public void saveCachedVideoToDownloads(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        String path = call.getString("path", "").trim();
        String fileName = call.getString("fileName", "video.mp4").trim();
        if (path.isEmpty() || !new File(path).exists()) {
            call.reject("Cached video file not found");
            return;
        }
        pendingCachedVideoPath = path;

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(fileName.toLowerCase().endsWith(".mkv") ? "video/x-matroska" : "video/mp4");
        intent.putExtra(Intent.EXTRA_TITLE, fileName);
        startActivityForResult(call, intent, "handleSaveCachedVideoResult");
    }

    @ActivityCallback
    private void handleSaveCachedVideoResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String srcPath = pendingCachedVideoPath;
        pendingCachedVideoPath = null;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Uri destUri = result.getData().getData();
        if (destUri == null || srcPath == null || !new File(srcPath).exists()) {
            call.reject("Destination or cached file unavailable");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        Executors.newSingleThreadExecutor().execute(() -> {
            try {
                File src = new File(srcPath);
                try (InputStream in = new FileInputStream(src);
                     OutputStream out = activity.getContentResolver().openOutputStream(destUri)) {
                    if (out == null) throw new Exception("Could not open destination stream");
                    byte[] buf = new byte[128 * 1024];
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        out.write(buf, 0, n);
                    }
                    out.flush();
                }
                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("uri", destUri.toString());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Save failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void deleteCachedUrlVideo(PluginCall call) {
        String path = call.getString("path", "").trim();
        if (!path.isEmpty()) {
            try {
                File f = new File(path);
                if (f.exists()) f.delete();
                File m = new File(path + ".chunks");
                if (m.exists()) m.delete();
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void exoLoad(PluginCall call) {
        Activity activity = getActivity();
        if (!(activity instanceof MainActivity)) {
            call.reject("MainActivity unavailable");
            return;
        }
        String url = call.getString("url", "");
        float x = call.getFloat("x", 0f);
        float y = call.getFloat("y", 0f);
        float w = call.getFloat("w", 320f);
        float h = call.getFloat("h", 180f);
        boolean autoplay = call.getBoolean("autoplay", true);
        double startTime = call.getDouble("startTime", 0.0);
        ((MainActivity) activity).exoLoad(url, x, y, w, h, autoplay, startTime);
        call.resolve();
    }

    @PluginMethod
    public void exoPlay(PluginCall call) {
        Activity activity = getActivity();
        if (activity instanceof MainActivity) ((MainActivity) activity).exoPlay();
        call.resolve();
    }

    @PluginMethod
    public void exoPause(PluginCall call) {
        Activity activity = getActivity();
        if (activity instanceof MainActivity) ((MainActivity) activity).exoPause();
        call.resolve();
    }

    @PluginMethod
    public void exoSeek(PluginCall call) {
        Activity activity = getActivity();
        double time = call.getDouble("time", 0.0);
        if (activity instanceof MainActivity) ((MainActivity) activity).exoSeek(time);
        call.resolve();
    }

    @PluginMethod
    public void exoSetSpeed(PluginCall call) {
        Activity activity = getActivity();
        float speed = call.getFloat("speed", 1f);
        if (activity instanceof MainActivity) ((MainActivity) activity).exoSetSpeed(speed);
        call.resolve();
    }

    @PluginMethod
    public void exoSetMuted(PluginCall call) {
        Activity activity = getActivity();
        boolean muted = call.getBoolean("muted", false);
        if (activity instanceof MainActivity) ((MainActivity) activity).exoSetMuted(muted);
        call.resolve();
    }

    @PluginMethod
    public void exoSetBounds(PluginCall call) {
        Activity activity = getActivity();
        float x = call.getFloat("x", 0f);
        float y = call.getFloat("y", 0f);
        float w = call.getFloat("w", 320f);
        float h = call.getFloat("h", 180f);
        if (activity instanceof MainActivity) {
            activity.runOnUiThread(() -> ((MainActivity) activity).exoSetBoundsInternal(x, y, w, h));
        }
        call.resolve();
    }

    @PluginMethod
    public void exoSetFit(PluginCall call) {
        Activity activity = getActivity();
        String fit = call.getString("fit", "contain");
        if (activity instanceof MainActivity) ((MainActivity) activity).exoSetFit(fit);
        call.resolve();
    }

    @PluginMethod
    public void exoStop(PluginCall call) {
        Activity activity = getActivity();
        if (activity instanceof MainActivity) ((MainActivity) activity).exoStopInternal();
        call.resolve();
    }

    @PluginMethod
    public void exoGetAudioTracks(PluginCall call) {
        Activity activity = getActivity();
        if (!(activity instanceof MainActivity)) {
            JSObject ret = new JSObject();
            ret.put("tracks", new com.getcapacitor.JSArray());
            call.resolve(ret);
            return;
        }
        activity.runOnUiThread(() -> {
            JSObject ret = new JSObject();
            ret.put("tracks", ((MainActivity) activity).getExoAudioTracksJson());
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void exoSelectAudioTrack(PluginCall call) {
        int groupIndex = call.getInt("groupIndex", 0);
        int trackIndex = call.getInt("trackIndex", 0);
        Activity activity = getActivity();
        if (activity instanceof MainActivity) {
            ((MainActivity) activity).exoSelectAudioTrack(groupIndex, trackIndex);
        }
        call.resolve();
    }

    @PluginMethod
    public void getAppVersionInfo(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            String pkg = getContext().getPackageName();
            android.content.pm.PackageManager pm = getContext().getPackageManager();
            int flags = android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P
                ? android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES
                : android.content.pm.PackageManager.GET_SIGNATURES;
            android.content.pm.PackageInfo pInfo = pm.getPackageInfo(pkg, flags);
            long vCode = android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P
                ? pInfo.getLongVersionCode()
                : pInfo.versionCode;
            ret.put("versionCode", (int) vCode);
            ret.put("versionName", pInfo.versionName != null ? pInfo.versionName : "1.0.0");
            ret.put("packageName", pkg);

            String sigHex = "";
            try {
                android.content.pm.Signature[] sigs = null;
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P && pInfo.signingInfo != null) {
                    sigs = pInfo.signingInfo.hasMultipleSigners()
                        ? pInfo.signingInfo.getApkContentsSigners()
                        : pInfo.signingInfo.getSigningCertificateHistory();
                } else {
                    sigs = pInfo.signatures;
                }
                if (sigs != null && sigs.length > 0 && sigs[0] != null) {
                    java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
                    byte[] digest = md.digest(sigs[0].toByteArray());
                    StringBuilder sb = new StringBuilder();
                    for (byte b : digest) {
                        sb.append(String.format("%02x", b));
                    }
                    sigHex = sb.toString();
                }
            } catch (Exception ignored) {}
            ret.put("signatureSha256", sigHex);
        } catch (Exception e) {
            ret.put("versionCode", 0);
            ret.put("versionName", "0.0.0");
            ret.put("packageName", "");
            ret.put("signatureSha256", "");
        }
        call.resolve(ret);
    }
}
