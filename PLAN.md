# Little Keys – plan

A simple Simply-Piano-style app for a child learning piano. A digital piano connects to an Android phone/tablet over USB-C (USB MIDI). Parent wants to add custom songs.

## Done
- React app (moved from one `index.html` in Dec 2026, same features), live on GitHub Pages: https://gabriel-abadi.github.io/Little-keys/ (path is case-sensitive).
- Web MIDI input (Chrome on Android works). On-screen keyboard (3+ octaves), wait mode, stars.
- Song editor: notes typed as `C D E F#  G3  Bb5`, `-` lengthens a note, `/n` sets a finger. Custom songs saved in localStorage.
- Auto right-hand fingering (five-finger positions), finger numbers shown on bubbles and target key.
- Scales: 5-finger major/minor, major, natural & harmonic minor, all 12 keys, right or left hand, 1 octave up and down, standard fingerings.
- **Read music** tab (`src/screens/ReadMusic.jsx`): songs drawn on a treble, bass or grand staff from the same song data (rests come from the gaps in note start times `t`), note names under notes (switchable), a note-reading game that adds notes level by level, three players with separate game levels and best stars per song (localStorage `lk-players`).
- **Drums** tab (`src/screens/Drums.jsx`, `src/music/drums.js`, `src/components/DrumStaff.jsx`): e-drum kit (Lekato, USB) connects through the same USB-MIDI code as the piano. Pads map by General MIDI notes; "Set up pads" lets the user remap a pad (saved in `lk-drum-map`). Exercises (rudiments + independence) on a drum staff with R/L sticking, wait-for-the-right-drum mode, stars per player (`drums` field in `lk-players`). Players shared with Read music (`usePlayers`).
- Node project (Vite) + Capacitor Android wrapper; GitHub Actions builds a debug APK and attaches it to the `latest` release.

## Decisions
- Framework: React (chosen over Blazor and Angular: light on the Fire tablet, keeps Vite + Capacitor and the native piano code).
- APK first, then timing.
- Timing view: **falling notes** onto the keyboard (Synthesia/Simply Piano style).
- Rhythm entry: **tap the rhythm** – type the notes, then tap along to record timing.
- Modes: Learn (waits for the key, current behaviour) and Play-along (moves at tempo, scores Perfect/Good/Late/Missed). Tempo slider, metronome, count-in.
- Work happens both in Claude chat (cloud) and in Claude Code on a computer for on-device debugging (adb logcat).

## Known issues
- Fire tablet: Web Audio freezes the WebView, and Android's MIDI service (MidiManager) hangs. So in the Android app, `NativeMidiPlugin.java` reads the piano directly with the USB host API (USB-MIDI 4-byte packets) and plays notes with AudioTrack (`NativeMidi.tone`). `src/piano/native.js` registers it as `NativeMidi`. Browser version still uses Web MIDI + Web Audio.
- v0.5: Fire HD 10 (11th gen) + Alesis Teacher's Choice 61 over USB gave "Error: NO_ANSWER" with no permission popup. Connect now runs in the background and shows each step under the button; plugging in the piano offers to open Little Keys (USB_DEVICE_ATTACHED filter), which also grants USB permission.
- APKs are signed with a fixed debug key (`android/app/debug.keystore`) so updates install over the old app.
- Amazon Fire tablet, Silk browser: tapping "Connect piano" (requestMIDIAccess) freezes and then closes the browser. Not fixable in page code. Options: install the APK (WebView may also crash – untested), or add a native Capacitor plugin using android.media.midi that feeds notes to the page. Microphone mode was considered and cancelled.

## Next
1. Install the APK on phone and Fire tablet; test piano connection.
2. If WebView MIDI fails on Fire: native MIDI plugin.
3. Falling-notes play-along with tap-to-record rhythm.
4. Read music: bar lines and time signature once the song format has them; eighth notes.
5. Drums: metronome/tempo mode in its own area; more rudiments and grooves; test with the Lekato kit on the phone.
6. Later: MIDI file import, progress per song, left-hand / both-hands songs.
