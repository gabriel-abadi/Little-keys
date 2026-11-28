# Little Keys

Read PLAN.md first: it has the decisions so far and what's next.

- The whole app is currently `index.html` (HTML, CSS and JS in one file). GitHub Pages serves it from the repo root without a build, so keep `index.html` at the root working on its own.
- `npm run dev` runs it locally; `npm run android` builds to `dist/` and syncs into `android/`.
- Android: Capacitor 8, JDK 21. `cd android && ./gradlew assembleDebug`. Pushing to main builds an APK in GitHub Actions and attaches it to the `latest` release.
- The user is a parent, not a developer, mostly on a phone. Keep instructions short and step by step. The child is a complete beginner.
- Debugging on a device: `adb logcat | grep -i -E "chromium|console|midi"`, and chrome://inspect for the WebView.
