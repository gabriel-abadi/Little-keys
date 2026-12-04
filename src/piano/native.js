// The Android app's own piano link (NativeMidiPlugin.java). On the website this is null.
import { Capacitor, registerPlugin } from '@capacitor/core';

export const inApp = Capacitor.isNativePlatform();
export const NativeMidi = inApp ? registerPlugin('NativeMidi') : null;
