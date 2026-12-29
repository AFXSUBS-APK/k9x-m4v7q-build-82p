package com.afxsubs.studio;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private boolean isImmersiveFullscreen = false;
    private boolean isPipMode = false;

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

        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(darkBg);

        if (getBridge() != null && getBridge().getWebView() != null) {
            View webView = getBridge().getWebView();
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
