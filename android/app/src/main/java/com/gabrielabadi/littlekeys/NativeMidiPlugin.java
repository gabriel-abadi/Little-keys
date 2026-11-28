package com.gabrielabadi.littlekeys;

import android.content.Context;
import android.content.pm.PackageManager;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Reads key presses from USB/Bluetooth MIDI pianos with Android's own MIDI service
 *  and sends the raw bytes to the page as "midi" events. */
@CapacitorPlugin(name = "NativeMidi")
public class NativeMidiPlugin extends Plugin {
    private MidiManager manager;
    // MIDI work runs on its own thread so a slow MIDI service can't freeze the screen.
    private Handler handler;
    @Override
    public void load() {
        HandlerThread t = new HandlerThread("little-keys-midi");
        t.start();
        handler = new Handler(t.getLooper());
    }
    private final List<MidiDevice> devices = new ArrayList<>();
    private final List<MidiOutputPort> ports = new ArrayList<>();
    private final Set<Integer> opened = new HashSet<>();
    private boolean callbackRegistered = false;

    private final MidiReceiver receiver = new MidiReceiver() {
        @Override
        public void onSend(byte[] msg, int offset, int count, long timestamp) {
            JSArray data = new JSArray();
            for (int i = 0; i < count; i++) data.put(msg[offset + i] & 0xFF);
            JSObject ev = new JSObject();
            ev.put("data", data);
            notifyListeners("midi", ev);
        }
    };

    @PluginMethod
    public void connect(PluginCall call) {
        Context ctx = getContext();
        if (!ctx.getPackageManager().hasSystemFeature(PackageManager.FEATURE_MIDI)) {
            call.reject("This device has no MIDI support", "NO_MIDI");
            return;
        }
        manager = (MidiManager) ctx.getSystemService(Context.MIDI_SERVICE);
        if (manager == null) {
            call.reject("MIDI service unavailable", "NO_MIDI");
            return;
        }
        if (!callbackRegistered) {
            manager.registerDeviceCallback(new MidiManager.DeviceCallback() {
                @Override
                public void onDeviceAdded(MidiDeviceInfo info) {
                    open(info);
                    notifyListeners("devices", list());
                }
                @Override
                public void onDeviceRemoved(MidiDeviceInfo info) {
                    opened.remove(info.getId());
                    notifyListeners("devices", list());
                }
            }, handler);
            callbackRegistered = true;
        }
        handler.post(() -> {
            for (MidiDeviceInfo info : manager.getDevices()) open(info);
        });
        // Opening is asynchronous; report what is attached after a short pause.
        handler.postDelayed(() -> call.resolve(list()), 800);
    }

    private JSObject list() {
        JSArray names = new JSArray();
        if (manager != null) {
            for (MidiDeviceInfo info : manager.getDevices()) {
                if (info.getOutputPortCount() == 0) continue;
                Bundle p = info.getProperties();
                String n = p.getString(MidiDeviceInfo.PROPERTY_NAME);
                if (n == null) n = p.getString(MidiDeviceInfo.PROPERTY_PRODUCT);
                names.put(n == null ? "Piano" : n);
            }
        }
        JSObject r = new JSObject();
        r.put("names", names);
        r.put("count", names.length());
        return r;
    }

    private void open(MidiDeviceInfo info) {
        // A device's "output" ports are the ones that send us notes.
        if (info.getOutputPortCount() == 0 || opened.contains(info.getId())) return;
        opened.add(info.getId());
        manager.openDevice(info, device -> {
            if (device == null) { opened.remove(info.getId()); return; }
            devices.add(device);
            for (int i = 0; i < info.getOutputPortCount(); i++) {
                MidiOutputPort port = device.openOutputPort(i);
                if (port != null) { port.connect(receiver); ports.add(port); }
            }
        }, handler);
    }

    @Override
    protected void handleOnDestroy() {
        for (MidiOutputPort p : ports) try { p.close(); } catch (IOException ignored) {}
        for (MidiDevice d : devices) try { d.close(); } catch (IOException ignored) {}
    }
}
