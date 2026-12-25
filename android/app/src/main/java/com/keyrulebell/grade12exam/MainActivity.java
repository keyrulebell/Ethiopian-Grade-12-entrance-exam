package com.keyrulebell.grade12exam;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Registered before the bridge is created, so the plugin is available to
        // the web layer as soon as the app starts.
        registerPlugin(ExportFilePlugin.class);
        try {
            super.onCreate(savedInstanceState);
        } catch (RuntimeException e) {
            android.util.Log.e("Grade12Exam", "Bridge startup failed", e);
            throw e;
        }
        EdgeToEdge.enable(this);
        registerBackHandling();
    }

    /**
     * The system back gesture used to finish the activity straight away: from
     * Android 13 on the key never reaches the WebView, so a back press in the
     * middle of an exam closed the app. The web layer is asked first, and the
     * activity only finishes when the web layer says the press was not consumed.
     */
    private void registerBackHandling() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            BackInvoker.install(this, this::handleBack);
        }
    }

    private void handleBack() {
        askWebLayer(this::finish);
    }

    private void askWebLayer(Runnable defaultAction) {
        if (bridge == null || bridge.getWebView() == null) {
            defaultAction.run();
            return;
        }
        bridge.getWebView().evaluateJavascript(
            "(function(){try{return window.__onAndroidBack ? !!window.__onAndroidBack() : false;}catch(e){return false;}})()",
            value -> {
                if (!"true".equals(value)) {
                    defaultAction.run();
                }
            });
    }

    @Override
    public void onBackPressed() {
        // Android 12 and earlier: the WebView takes the key press when it has
        // history of its own, so this is only reached when it does not.
        askWebLayer(() -> super.onBackPressed());
    }

    /**
     * The Android 13 back dispatcher lives in its own class so that devices
     * without it never load it.
     */
    private static final class BackInvoker {

        static void install(Activity activity, Runnable onBack) {
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new android.window.OnBackInvokedCallback() {
                    @Override
                    public void onBackInvoked() {
                        onBack.run();
                    }
                });
        }
    }
}