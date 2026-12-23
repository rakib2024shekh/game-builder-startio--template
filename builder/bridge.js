/* Native Android GameBridge backed by Capacitor + Start.io. */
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
    interstitialEvery: Math.max(1, Number(CFG.interstitialEvery) || 3),
    interstitialMinGapSec: Math.max(0, Number(CFG.interstitialMinGapSec) || 90),
    firstInterstitialLevel: Math.max(1, Number(CFG.firstInterstitialLevel) || 3)
  };
  var bannerRequested = false;

  // Native Android emits this event when the banner view is measured.
  // Keep the game layout's CSS reservation in sync with the real banner height.
  window.addEventListener('gamebridge:banner', function (event) {
    var detail = event && event.detail ? event.detail : {};
    var height = Math.max(0, Number(detail.height) || 0);
    document.documentElement.style.setProperty('--ad-h', height + 'px');
  });

  function setAdH(height) {
    var h = Math.max(0, Number(height) || 0);
    document.documentElement.style.setProperty('--ad-h', h + 'px');
    window.dispatchEvent(new CustomEvent('gamebridge:banner', { detail: { height: h } }));
  }

  var init = Ads.initialize({ appId: CFG.appId, testAds: CFG.testAds !== false })
    .then(function () { console.log('[GameBridge] Start.io SDK initialized'); return true; })
    .catch(function (error) {
      console.error('[GameBridge] Start.io initialization failed', error);
      return false;
    });

  if (CFG.configUrl) {
    fetch(CFG.configUrl + (CFG.configUrl.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('Config HTTP ' + response.status);
        return response.json();
      })
      .then(function (remote) {
        ['adsEnabled','bannerEnabled','interstitialEnabled','rewardedEnabled'].forEach(function (key) {
          if (typeof remote[key] === 'boolean') config[key] = remote[key];
        });
        var numericLimits = { interstitialEvery: [1, 50], interstitialMinGapSec: [0, 86400], firstInterstitialLevel: [1, 100000] };
        Object.keys(numericLimits).forEach(function (key) {
          var value = Number(remote[key]);
          var limits = numericLimits[key];
          if (remote[key] !== undefined && remote[key] !== null && remote[key] !== '' && Number.isFinite(value) && value >= limits[0] && value <= limits[1]) config[key] = value;
        });
        if (!config.adsEnabled || !config.bannerEnabled) window.GameBridge.hideBanner();
      })
      .catch(function (error) { console.warn('[GameBridge] Remote config unavailable; using local config.', error); });
  }

  window.GameBridge = {
    isNative: true,
    config: config,
    showBanner: function () {
      if (!config.adsEnabled || !config.bannerEnabled || bannerRequested) return Promise.resolve(false);
      bannerRequested = true;
      return init.then(function (ok) {
        if (!ok) { bannerRequested = false; setAdH(0); return false; }
        return Ads.showBanner().then(function () { return true; }).catch(function (error) {
          bannerRequested = false;
          setAdH(0);
          console.warn('[GameBridge] Banner unavailable', error);
          return false;
        });
      });
    },
    hideBanner: function () {
      bannerRequested = false;
      return Ads.hideBanner().then(function () { setAdH(0); }).catch(function () { setAdH(0); });
    },
    showInterstitial: function () {
      if (!config.adsEnabled || !config.interstitialEnabled) return Promise.resolve(false);
      return init.then(function (ok) {
        if (!ok) return false;
        return Ads.showInterstitial().then(function (result) {
          return !!(result && result.shown === true);
        }).catch(function () { return false; });
      });
    },
    showRewarded: function () {
      if (!config.adsEnabled || !config.rewardedEnabled) return Promise.resolve(false);
      return init.then(function (ok) {
        if (!ok) return false;
        return Ads.showRewarded().then(function (result) {
          return !!(result && result.earned === true);
        }).catch(function () { return false; });
      });
    },
    openPrivacyPolicy: function () {
      if (!CFG.privacyUrl) return Promise.resolve(false);
      return Ads.openPrivacyPolicy({ url: CFG.privacyUrl })
        .then(function () { return true; })
        .catch(function (error) {
          console.warn('[GameBridge] Could not open privacy policy', error);
          return false;
        });
    },
    exitApp: function () {
      if (App && App.exitApp) App.exitApp();
      else { try { window.history.back(); } catch (error) { /* no-op */ } }
    }
  };

  if (App && App.addListener) {
    App.addListener('backButton', function () { window.dispatchEvent(new CustomEvent('gamebridge:back')); });
    App.addListener('pause', function () { window.dispatchEvent(new CustomEvent('gamebridge:pause')); });
    App.addListener('resume', function () { window.dispatchEvent(new CustomEvent('gamebridge:resume')); });
  }
})();
