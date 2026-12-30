package com.zero1education.play;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// tools/package.ts copies this file over the one that Capacitor generates.
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DeviceVoicePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
