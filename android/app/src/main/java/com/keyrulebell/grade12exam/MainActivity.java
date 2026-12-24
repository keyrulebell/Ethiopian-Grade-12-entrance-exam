package com.keyrulebell.grade12exam;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Registered before the bridge is created, so the plugin is available to
        // the web layer as soon as the app starts.
        registerPlugin(ExportFilePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}