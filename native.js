// Only does anything inside the Android app. On the website the import fails harmlessly.
import { Capacitor, registerPlugin } from '@capacitor/core';
if (Capacitor.isNativePlatform()) window.NativeMidi = registerPlugin('NativeMidi');
