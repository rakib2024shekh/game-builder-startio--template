import { registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';

// These names must match @CapacitorPlugin(name = "...") and the installed App plugin.
window.StartIoAds = registerPlugin('StartIoAds');
window.NativeApp = App;
