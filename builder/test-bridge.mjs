import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('./bridge.js', import.meta.url), 'utf8');
const calls = [];
const listeners = {};
const style = { setProperty: (name, value) => calls.push(['style', name, value]) };
const win = {
  Capacitor: { isNativePlatform: () => true },
  __GB_CFG: {
    appId: '205489527', privacyUrl: 'https://example.com/privacy', testAds: true, adsEnabled: true,
    bannerEnabled: true, interstitialEnabled: true, rewardedEnabled: true,
    interstitialEvery: 3, interstitialMinGapSec: 90, firstInterstitialLevel: 3
  },
  StartIoAds: {
    initialize: async (options) => { calls.push(['initialize', options]); },
    showBanner: async () => { calls.push(['showBanner']); },
    hideBanner: async () => { calls.push(['hideBanner']); },
    openPrivacyPolicy: async (options) => { calls.push(['openPrivacyPolicy', options]); },
    showInterstitial: async () => { calls.push(['showInterstitial']); return { shown: true }; },
    showRewarded: async () => ({ earned: true })
  },
  NativeApp: { addListener: () => Promise.resolve() },
  addEventListener: (type, callback) => { (listeners[type] ||= []).push(callback); },
  dispatchEvent: (event) => {
    calls.push(['event', event.type]);
    (listeners[event.type] || []).forEach((callback) => callback(event));
  }
};
const context = {
  window: win,
  document: { documentElement: { style } },
  CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options?.detail; } },
  console,
  Promise,
  Number,
  Math,
  Date,
  fetch: async () => { throw new Error('Unexpected remote config fetch'); }
};
vm.runInNewContext(source, context, { filename: 'bridge.js' });

assert.ok(win.GameBridge, 'native GameBridge should be installed');
await win.GameBridge.showBanner();
  (listeners['gamebridge:banner'] || []).forEach((callback) => callback({ detail: { height: 56 } }));
  assert.ok(calls.some((c) => c[0] === 'style' && c[1] === '--ad-h' && c[2] === '56px'),
    'native banner height must update the game CSS reservation');
  await win.GameBridge.showInterstitial();
assert.equal(await win.GameBridge.showRewarded(), true, 'rewarded returns true only when earned');
assert.ok(calls.some((c) => c[0] === 'initialize' && c[1].appId === '205489527'));
assert.ok(calls.some((c) => c[0] === 'showBanner'));
assert.ok(calls.some((c) => c[0] === 'showInterstitial'));
win.StartIoAds.showInterstitial = async () => ({ shown: false });
assert.equal(await win.GameBridge.showInterstitial(), false, 'interstitial fallback must report not shown');
assert.equal(await win.GameBridge.openPrivacyPolicy(), true);
assert.ok(calls.some((c) => c[0] === 'openPrivacyPolicy' && c[1].url === 'https://example.com/privacy'));

win.StartIoAds.showRewarded = async () => ({ earned: false });
assert.equal(await win.GameBridge.showRewarded(), false, 'incomplete rewarded ad must not grant reward');

await win.GameBridge.hideBanner();
assert.ok(calls.some((c) => c[0] === 'hideBanner'));
assert.ok(calls.some((c) => c[0] === 'style' && c[1] === '--ad-h' && c[2] === '0px'),
  'hiding the banner must clear the CSS reservation');
console.log('PASS: Start.io bridge initialization, banner, interstitial, rewarded completion and no-reward paths.');
