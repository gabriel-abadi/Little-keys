package com.gabrielabadi.littlekeys;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.HashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Talks to a USB piano directly with Android's USB host API (USB-MIDI class packets),
 * skipping Android's MIDI service, which hangs on some devices (Amazon Fire tablets).
 * Also plays simple note sounds with AudioTrack, because Web Audio freezes those devices.
 */
@CapacitorPlugin(name = "NativeMidi")
public class NativeMidiPlugin extends Plugin {
    private static final String ACTION_PERMISSION = "com.gabrielabadi.littlekeys.USB_PERMISSION";

    private UsbManager usb;
    private UsbDeviceConnection conn;
    private UsbInterface claimed;
    private UsbDevice current;
    private Thread reader;
    private volatile boolean reading = false;
    private volatile boolean waitingForPermission = false;
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private final android.os.Handler main = new android.os.Handler(android.os.Looper.getMainLooper());
    private boolean receiverRegistered = false;

    private final ExecutorService audio = Executors.newSingleThreadExecutor();
    private final HashMap<String, short[]> toneCache = new HashMap<>();

    private final BroadcastReceiver usbReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();
            UsbDevice dev = intent.getParcelableExtra(UsbManager.EXTRA_DEVICE);
            if (ACTION_PERMISSION.equals(action)) {
                if (!waitingForPermission) return;
                waitingForPermission = false;
                if (dev != null && usb.hasPermission(dev)) {
                    status("Permission given. Opening the piano…");
                    work.execute(() -> finish(openAndReport(dev)));
                } else {
                    status("Permission to use the piano was refused. Tap Connect piano and choose OK.");
                    finish(report(null));
                }
            } else if (UsbManager.ACTION_USB_DEVICE_DETACHED.equals(action)) {
                if (dev != null && current != null && dev.getDeviceId() == current.getDeviceId()) {
                    close();
                    notifyListeners("devices", report(null));
                }
            }
        }
    };

    @Override
    public void load() {
        usb = (UsbManager) getContext().getSystemService(Context.USB_SERVICE);
    }

    private void ensureReceiver() {
        if (receiverRegistered) return;
        IntentFilter f = new IntentFilter();
        f.addAction(ACTION_PERMISSION);
        f.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);
        ContextCompat.registerReceiver(getContext(), usbReceiver, f, ContextCompat.RECEIVER_EXPORTED);
        receiverRegistered = true;
    }

    /** Sends a progress line to the page, so we can see which step a problem happens at. */
    private void status(String text) {
        JSObject o = new JSObject();
        o.put("text", text);
        notifyListeners("status", o);
    }

    /** Sends the final result of a connect attempt to the page. */
    private void finish(JSObject r) {
        r.put("done", true);
        notifyListeners("devices", r);
    }

    /**
     * Starts connecting and returns at once. Progress arrives as "status" events
     * and the result as a "devices" event, so a slow step can never block the page.
     */
    @PluginMethod
    public void connect(PluginCall call) {
        if (usb == null) { call.reject("USB is not available on this device", "NO_USB"); return; }
        ensureReceiver();
        call.resolve();
        work.execute(this::connectSteps);
    }

    private void connectSteps() {
        try {
            status("Looking for the piano…");
            HashMap<String, UsbDevice> all = usb.getDeviceList();
            UsbDevice dev = findPiano();
            if (dev == null) {
                StringBuilder seen = new StringBuilder();
                for (UsbDevice d : all.values()) {
                    if (seen.length() > 0) seen.append(", ");
                    seen.append(nameOf(d));
                }
                status(all.isEmpty()
                    ? "The tablet sees no USB device. Check the cable and adapter, and that the piano is on."
                    : "USB devices seen, but none is a piano: " + seen);
                finish(report(null));
                return;
            }
            if (usb.hasPermission(dev)) {
                status("Found " + nameOf(dev) + ". Opening it…");
                finish(openAndReport(dev));
                return;
            }
            status("Found " + nameOf(dev) + ". Asking permission – a popup should appear…");
            waitingForPermission = true;
            Intent i = new Intent(ACTION_PERMISSION);
            i.setPackage(getContext().getPackageName());
            int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0;
            usb.requestPermission(dev, PendingIntent.getBroadcast(getContext(), 0, i, flags));
            main.postDelayed(() -> {
                if (!waitingForPermission) return;
                waitingForPermission = false;
                status("No permission popup came. Unplug the piano cable, plug it back in, tap OK on the popup, then tap Connect piano.");
                finish(report(null));
            }, 15000);
        } catch (Exception e) {
            status("Problem: " + e);
            finish(report(null));
        }
    }

    private String nameOf(UsbDevice d) {
        String n = d.getProductName();
        return n == null || n.isEmpty() ? "USB device " + d.getVendorId() + ":" + d.getProductId() : n;
    }

    /** First USB device with a MIDI-streaming interface (audio class, subclass 3) that has an IN endpoint. */
    private UsbDevice findPiano() {
        for (UsbDevice d : usb.getDeviceList().values()) if (midiInterface(d) != null) return d;
        return null;
    }

    private UsbInterface midiInterface(UsbDevice d) {
        UsbInterface fallback = null;
        for (int i = 0; i < d.getInterfaceCount(); i++) {
            UsbInterface intf = d.getInterface(i);
            if (inEndpoint(intf) == null) continue;
            if (intf.getInterfaceClass() == UsbConstants.USB_CLASS_AUDIO && intf.getInterfaceSubclass() == 3) return intf;
            if (intf.getInterfaceClass() == UsbConstants.USB_CLASS_VENDOR_SPEC && fallback == null) fallback = intf;
        }
        return fallback;
    }

    private UsbEndpoint inEndpoint(UsbInterface intf) {
        for (int e = 0; e < intf.getEndpointCount(); e++) {
            UsbEndpoint ep = intf.getEndpoint(e);
            if (ep.getDirection() == UsbConstants.USB_DIR_IN &&
                (ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK || ep.getType() == UsbConstants.USB_ENDPOINT_XFER_INT)) return ep;
        }
        return null;
    }

    private JSObject openAndReport(UsbDevice dev) {
        close();
        UsbInterface intf = midiInterface(dev);
        if (intf == null) { status("This device has no MIDI connection."); return report(null); }
        UsbDeviceConnection c = usb.openDevice(dev);
        if (c == null) { status("The tablet would not open the piano (openDevice failed)."); return report(null); }
        status("Opened. Taking over the piano's MIDI connection…");
        if (!c.claimInterface(intf, true)) {
            c.close();
            status("Could not take over the piano's MIDI connection (claimInterface failed).");
            return report(null);
        }
        status("Connected to " + nameOf(dev) + ".");
        conn = c; claimed = intf; current = dev;
        final UsbEndpoint ep = inEndpoint(intf);
        reading = true;
        reader = new Thread(() -> {
            byte[] buf = new byte[Math.max(64, ep.getMaxPacketSize())];
            while (reading) {
                int n = conn == null ? -1 : conn.bulkTransfer(ep, buf, buf.length, 500);
                if (n <= 0) continue;
                JSArray data = new JSArray();
                // USB-MIDI packets are 4 bytes: cable/code index, then up to 3 MIDI bytes.
                for (int i = 0; i + 3 < n + 1 && i + 4 <= n; i += 4) {
                    int cin = buf[i] & 0x0F;
                    int len = (cin == 0xC || cin == 0xD) ? 2 : (cin >= 0x8 && cin <= 0xE) ? 3 : 0;
                    for (int k = 1; k <= len; k++) data.put(buf[i + k] & 0xFF);
                }
                if (data.length() > 0) {
                    JSObject ev = new JSObject();
                    ev.put("data", data);
                    notifyListeners("midi", ev);
                }
            }
        }, "little-keys-usb-midi");
        reader.start();
        return report(dev);
    }

    private JSObject report(UsbDevice dev) {
        JSArray names = new JSArray();
        if (dev != null) {
            String n = dev.getProductName();
            names.put(n == null || n.isEmpty() ? "Piano" : n);
        }
        JSObject r = new JSObject();
        r.put("names", names);
        r.put("count", names.length());
        return r;
    }

    private void close() {
        reading = false;
        if (reader != null) { try { reader.join(800); } catch (InterruptedException ignored) {} reader = null; }
        if (conn != null) {
            if (claimed != null) conn.releaseInterface(claimed);
            conn.close();
        }
        conn = null; claimed = null; current = null;
    }

    /** Plays one note: { midi, dur } (dur in seconds). */
    @PluginMethod
    public void tone(PluginCall call) {
        final int midi = call.getInt("midi", 60);
        final double dur = Math.round(call.getDouble("dur", 0.5) * 20) / 20.0;
        call.resolve();
        audio.execute(() -> {
            try {
                String key = midi + "_" + dur;
                short[] pcm = toneCache.get(key);
                if (pcm == null) { pcm = makeTone(midi, dur); toneCache.put(key, pcm); }
                AudioTrack t = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                    .setAudioFormat(new AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(22050)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                    .setBufferSizeInBytes(pcm.length * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build();
                t.write(pcm, 0, pcm.length);
                t.play();
                final AudioTrack done = t;
                final long ms = (long) (pcm.length * 1000L / 22050) + 100;
                new Thread(() -> {
                    try { Thread.sleep(ms); } catch (InterruptedException ignored) {}
                    done.release();
                }).start();
            } catch (Exception ignored) {}
        });
    }

    private static short[] makeTone(int midi, double dur) {
        int sr = 22050, n = (int) (sr * (dur + 0.4));
        double f = 440 * Math.pow(2, (midi - 69) / 12.0), k = Math.log(1000) / n;
        short[] out = new short[n];
        for (int i = 0; i < n; i++) {
            double t = (double) i / sr, ph = (f * t) % 1.0;
            double tri = 4 * Math.abs(ph - 0.5) - 1;
            double env = Math.min(1.0, i / 220.0) * Math.exp(-k * i);
            out[i] = (short) Math.round((tri * 0.85 + 0.15 * Math.sin(4 * Math.PI * f * t)) * env * 0.6 * 32767);
        }
        return out;
    }

    @Override
    protected void handleOnDestroy() {
        close();
        if (receiverRegistered) { try { getContext().unregisterReceiver(usbReceiver); } catch (Exception ignored) {} }
        audio.shutdown();
        work.shutdown();
    }
}
