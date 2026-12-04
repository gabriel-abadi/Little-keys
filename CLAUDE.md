# Little Keys

Read PLAN.md first: it has the decisions so far and what's next.

- The app is React 19 + Vite, in `src/`. Layout:
  - `src/music/` plain JS (no React): note parsing, scales, built-in songs.
  - `src/piano/`: `usePiano` (USB/Web MIDI connect), `keys.js` (`pressKey` / `useNoteInput`: the open screen listens for key presses), `sound.js` (`tone`, native in the app), `native.js` (Capacitor `NativeMidi` plugin).
  - `src/components/` shared UI (Keyboard, Staff, Toast, Done, Seg); `src/screens/` one file per screen; `src/hooks/` small reusable hooks.
  - Saved data keys must stay the same: `lk-songs`, `lk-players`, `lk-player`.
- Keep code simple and commented: the user is learning React from this code.
- The website is built by `.github/workflows/pages.yml` and published to GitHub Pages (Pages source: GitHub Actions).
- `npm run dev` runs it locally; `npm run android` builds to `dist/` and syncs into `android/`.
- Android: Capacitor 8, JDK 21. `cd android && ./gradlew assembleDebug`. Pushing to main builds an APK in GitHub Actions and attaches it to the `latest` release.
- The user is a parent, not a developer, mostly on a phone. Keep instructions short and step by step. The child is a complete beginner.
- Debugging on a device: `adb logcat | grep -i -E "chromium|console|midi"`, and chrome://inspect for the WebView.
