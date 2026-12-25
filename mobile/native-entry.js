// Native plugins, bundled into public/native.js (npm run build:native).
// Purchases go straight to Google Play Billing (and the App Store on iPhone), without a third-party service.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativePurchases } from '@capgo/native-purchases';

window.EclatNative = Capacitor.isNativePlatform()
  ? { platform: Capacitor.getPlatform(), App, Browser, LocalNotifications, NativePurchases }
  : null;
