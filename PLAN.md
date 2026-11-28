# Little Keys – plan

A simple Simply-Piano-style app for a child learning piano. A digital piano connects to an Android phone/tablet over USB-C (USB MIDI). Parent wants to add custom songs.

## Done
- Single-page web app (`index.html`), live on GitHub Pages: https://gabriel-abadi.github.io/Little-keys/ (path is case-sensitive).
- Web MIDI input (Chrome on Android works). On-screen keyboard (3+ octaves), wait mode, stars.
- Song editor: notes typed as `C D E F#  G3  Bb5`, `-` lengthens a note, `/n` sets a finger. Custom songs saved in localStorage.
- Auto right-hand fingering (five-finger positions), finger numbers shown on bubbles and target key.
- Scales: 5-finger major/minor, major, natural & harmonic minor, all 12 keys, right or left hand, 1 octave up and down, standard fingerings.
- Node project (Vite) + Capacitor Android wrapper; GitHub Actions builds a debug APK and attaches it to the `latest` release.

## Decisions
- APK first, then timing.
- Timing view: **falling notes** onto the keyboard (Synthesia/Simply Piano style).
- Rhythm entry: **tap the rhythm** – type the notes, then tap along to record timing.
- Modes: Learn (waits for the key, current behaviour) and Play-along (moves at tempo, scores Perfect/Good/Late/Missed). Tempo slider, metronome, count-in.
- Work happens both in Claude chat (cloud) and in Claude Code on a computer for on-device debugging (adb logcat).

## Known issues
- Fire tablet: the APK's WebView also froze on requestMIDIAccess, so the app now uses a native plugin (`NativeMidiPlugin.java`, android.media.midi) whenever it runs as the Android app; `native.js` exposes it as `window.NativeMidi`. Untested on the Fire yet.
- APKs are signed with a fixed debug key (`android/app/debug.keystore`) so updates install over the old app.
- Amazon Fire tablet, Silk browser: tapping "Connect piano" (requestMIDIAccess) freezes and then closes the browser. Not fixable in page code. Options: install the APK (WebView may also crash – untested), or add a native Capacitor plugin using android.media.midi that feeds notes to the page. Microphone mode was considered and cancelled.

## Next
1. Install the APK on phone and Fire tablet; test piano connection.
2. If WebView MIDI fails on Fire: native MIDI plugin.
3. Falling-notes play-along with tap-to-record rhythm.
4. Later: MIDI file import, progress per song, left-hand / both-hands songs.
