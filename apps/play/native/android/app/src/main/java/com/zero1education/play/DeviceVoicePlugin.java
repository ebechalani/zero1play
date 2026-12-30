package com.zero1education.play;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Lends the voices of the tablet to the page, because the web view of Android cannot read aloud.
 * The other half is packages/runtime/src/platform/android-speech.ts.
 */
@CapacitorPlugin(name = "DeviceVoice")
public class DeviceVoicePlugin extends Plugin {

    private TextToSpeech engine;
    private volatile boolean isReady = false;

    /** What the page was told last, by name. The best voices come first. */
    private Map<String, Voice> known = new LinkedHashMap<>();

    @Override
    public void load() {
        engine = new TextToSpeech(getContext().getApplicationContext(), (status) -> {
            isReady = status == TextToSpeech.SUCCESS;
            notifyListeners("voices", new JSObject());
        });
        engine.setOnUtteranceProgressListener(
            new UtteranceProgressListener() {
                @Override
                public void onStart(String id) {
                    tell(id, "start");
                }

                @Override
                public void onDone(String id) {
                    tell(id, "end");
                }

                @Override
                public void onStop(String id, boolean isInterrupted) {
                    tell(id, "end");
                }

                @Override
                public void onError(String id) {
                    tell(id, "error");
                }
            }
        );
    }

    private void tell(String id, String what) {
        JSObject event = new JSObject();
        event.put("id", id);
        event.put("what", what);
        notifyListeners("speech", event);
    }

    /** The voices that can speak right now. None while the engine is still waking up. */
    @PluginMethod
    public void voices(PluginCall call) {
        known = findVoices();
        Voice usual = known.isEmpty() ? null : usualVoice();
        JSArray voices = new JSArray();
        for (Voice voice : known.values()) {
            JSObject entry = new JSObject();
            entry.put("name", voice.getName());
            entry.put("voiceURI", voice.getName());
            entry.put("lang", voice.getLocale().toLanguageTag());
            entry.put("localService", !voice.isNetworkConnectionRequired());
            entry.put("default", voice.equals(usual));
            voices.put(entry);
        }
        JSObject answer = new JSObject();
        answer.put("voices", voices);
        call.resolve(answer);
    }

    /** Says one text and forgets what was said before. The event "speech" tells how it goes on. */
    @PluginMethod
    public void speak(PluginCall call) {
        Voice voice = known.get(call.getString("voice", ""));
        Bundle how = new Bundle();
        how.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, call.getFloat("volume", 1f));
        boolean isAccepted =
            isReady &&
            voice != null &&
            engine.setVoice(voice) == TextToSpeech.SUCCESS &&
            engine.setSpeechRate(call.getFloat("rate", 1f)) == TextToSpeech.SUCCESS &&
            engine.speak(call.getString("text", ""), TextToSpeech.QUEUE_FLUSH, how, call.getString("id")) == TextToSpeech.SUCCESS;
        if (isAccepted) call.resolve();
        else call.reject("This voice does not speak.");
    }

    @PluginMethod
    public void stop(PluginCall call) {
        engine.stop();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        engine.stop();
        engine.shutdown();
    }

    private Map<String, Voice> findVoices() {
        List<Voice> found = new ArrayList<>();
        try {
            Set<Voice> all = isReady ? engine.getVoices() : null;
            if (all != null) {
                for (Voice voice : all) if (isInstalled(voice)) found.add(voice);
            }
        } catch (RuntimeException error) {
            // Some engines break down here instead of saying that they have none. The page then writes its words.
            Logger.error(getLogTag(), "The voices could not be listed.", error);
        }
        Collections.sort(found, (a, b) -> a.getQuality() == b.getQuality() ? a.getName().compareTo(b.getName()) : b.getQuality() - a.getQuality());
        Map<String, Voice> voices = new LinkedHashMap<>();
        for (Voice voice : found) voices.put(voice.getName(), voice);
        return voices;
    }

    /**
     * A voice that still has to be downloaded calls itself one of this tablet. Until it is there,
     * the engine may read over the internet, and the name of a child must not go there.
     */
    private static boolean isInstalled(Voice voice) {
        Set<String> features = voice.getFeatures();
        return features == null || !features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
    }

    private Voice usualVoice() {
        try {
            return engine.getDefaultVoice();
        } catch (RuntimeException error) {
            return null;
        }
    }
}
