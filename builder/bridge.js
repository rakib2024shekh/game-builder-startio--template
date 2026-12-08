/* GameBridge for Android (Capacitor + Start.io). Browser preview uses the game's own mock bridge. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;

  var Ads = window.StartIoAds;
  var App = window.NativeApp;
  var CFG = window.__GB_CFG || {};
  if (!Ads) { console.error('[GameBridge] StartIoAds native plugin is missing'); return; }

  var config = {
    adsEnabled: CFG.adsEnabled !== false,
    bannerEnabled: CFG.bannerEnabled !== false,
    interstitialEnabled: CFG.interstitialEnabled !== false,
    rewardedEnabled: CFG.rewardedEnabled !== false,
    interstitialEvery: Number(CFG.interstitialEvery) || 3,
    interstitialMinGapSec: Number(CFG.interstitialMinGapSec) || 90,
    firstInterstitialLevel: Number(CFG.firstInterstitialLevel) || 3
  };
  var bannerRequested = false;

  function setAdH(h) {
    h = Math.max(0, Number(h) || 0);
    document.documentElement.style.setProperty('--ad-h', h + 'px');
    window.dispatchEvent(new CustomEvent('gamebridge:banner', { detail: { height: h } }));
  }

  var init = Ads.initialize({
    appId: CFG.appId,
    testAds: CFG.testAds !== false
  }).then(function () {
    console.log('[GameBridge] Start.io SDK initialized');
    return true;
  }).catch(function (e) {
    console.error('[GameBridge] Start.io initialization failed', e);
    return false;
  });

  // Optional remote frequency/master switch. No URL means fully local settings.
  if (CFG.configUrl) {
    fetch(CFG.configUrl + (CFG.configUrl.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('Config HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        ['adsEnabled','bannerEnabled','interstitialEnabled','rewardedEnabled',
         'interstitialEvery','interstitialMinGapSec','firstInterstitialLevel'].forEach(function (k) {
          if (j[k] !== undefined) config[k] = j[k];
        });
        if (!config.adsEnabled || !config.bannerEnabled) window.GameBridge.hideBanner();
      }).catch(function () {});
  }

  window.GameBridge = {
    isNative: true,
    config: config,
    showBanner: function () {
      if (!config.adsEnabled || !config.bannerEnabled || bannerRequested) return;
      bannerRequested = true;
      init.then(function (ok) {
        if (!ok) return;
        Ads.showBanner().catch(function (e) {
          bannerRequested = false;
          setAdH(0);
          console.warn('[GameBridge] Banner unavailable', e);
        });
      });
    },
    hideBanner: function () {
      bannerRequested = false;
      Ads.hideBanner().catch(function () {});
      setAdH(0);
    },
    showInterstitial: function () {
      if (!config.adsEnabled || !config.interstitialEnabled) return Promise.resolve();
      return init.then(function (ok) {
        if (!ok) return;
        return Ads.showInterstitial().catch(function () {});
      });
    },
    showRewarded: function () {
      if (!config.adsEnabled || !config.rewardedEnabled) return Promise.resolve(false);
      return init.then(function (ok) {
        if (!ok) return false;
        return Ads.showRewarded().then(function (r) {
          return !!(r && r.earned === true);
        }).catch(function () { return false; });
      });
    },
    exitApp: function () {
      if (App && App.exitApp) App.exitApp();
      else try { window.history.back(); } catch (e) {}
    }
  };

  if (App && App.addListener) {
    App.addListener('backButton', function () {
      window.dispatchEvent(new CustomEvent('gamebridge:back'));
    });
    App.addListener('pause', function () {
      window.dispatchEvent(new CustomEvent('gamebridge:pause'));
    });
    App.addListener('resume', function () {
      window.dispatchEvent(new CustomEvent('gamebridge:resume'));
    });
  }
})();
 
