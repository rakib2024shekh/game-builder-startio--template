# Game Builder – Start.io Edition (Android APK + AAB)

এই GitHub template Google AI Studio-তে তৈরি HTML/Vite গেমকে Android APK এবং Google Play-এর AAB-তে রূপান্তর করে। Android wrapper-এর মধ্যে **Start.io Android SDK 5.5.2** এবং একটি নিজস্ব Capacitor plugin যুক্ত করা আছে।

> **গুরুত্বপূর্ণ:** এই template-এ আগের AdMob integration নেই। Start.io App ID `startio.json`-এ দিতে হবে। Start.io-এর ad unit ID আলাদা করে লাগে না। SDK-টি Android native wrapper-এ চলে; গেমের JavaScript শুধু `window.GameBridge` ব্যবহার করে।

## প্রথমবার সেটআপ (মোবাইল থেকেও করা যাবে)

1. GitHub-এ সাইন ইন করো।
2. এই repository-তে **Use this template → Create a new repository** চাপো। Repository **Private** রাখো, কারণ প্রথম build-এ signing key তৈরি হবে।
3. নিজের repository-তে `game` ফোল্ডার খোলো।
4. **Add file → Upload files** চাপো এবং Google AI Studio থেকে পাওয়া ZIP ফাইলটি এখানে আপলোড করো। ZIP extract করবে না। `game` ফোল্ডারে একটিমাত্র গেম ZIP রাখবে।
5. Root-এর `app.json` খুলে Edit করো:
   - `appName`: ফোনে দেখা যাবে এমন অ্যাপের নাম।
   - `packageId`: নিজের নিয়ন্ত্রণে থাকা domain/brand namespace দিয়ে lowercase reverse-domain ID তৈরি করো (যেমন `com.mybrand.mygame`—এটি শুধু format example, সরাসরি কপি করবে না)। `example` বা template placeholder ব্যবহার করা যাবে না। Play Store-এ প্রথমবার প্রকাশের পর packageId বদলাবে না।
   - `versionCode`: প্রথম build `1`; প্রতিটি আপডেটে 1 করে বাড়াও।
   - `versionName`: যেমন `1.0.0`।
   - `backgroundColor`: splash background-এর hex color।
   - `privacyUrl`: privacy policy URL।
6. Root-এর `startio.json` খুলে Edit করো:
   - `appId`: Start.io Developer Portal থেকে পাওয়া নিজের Android App ID বসাও।
   - প্রথমে `testAds: true` রেখো। পরীক্ষা করার জন্য sample/demo App ID `205489527` দেওয়া আছে; এটি নিজের production App ID নয়।
   - নিজের অ্যাপের App ID বসিয়ে test integration যাচাই করো। Live monetization চালু করার আগে Start.io-এর নির্দেশনা অনুযায়ী test mode বন্ধ করে `testAds: false` করো।
   - `adsEnabled`, `bannerEnabled`, `interstitialEnabled`, `rewardedEnabled` দিয়ে ad format চালু/বন্ধ করা যায়।
   - `interstitialEvery`, `interstitialMinGapSec`, `firstInterstitialLevel` গেমের bridge frequency settings।
   - `childDirected` এবং `mixedAudience` default false। এগুলো মিথ্যা করে শিশুদের অ্যাপকে adult app হিসেবে দেখাবে না।
7. চাইলে root-এর `icon.png` বদলাও। 1024×1024 square PNG ব্যবহার করো।
8. **Actions → Template CI and Android Build → Run workflow** চাপো।
9. Build সফল হলে workflow run-এর **Summary → Artifacts** থেকে:
   - `app-release-apk` — Android ফোনে পরীক্ষা করার APK
   - `app-release-aab` — Play Store-এ আপলোডের AAB
   - `signing-key-backup` — প্রথম build-এ একবার আসবে; নিরাপদে Google Drive-এ রেখে দাও।
10. Repository Private রাখবে। প্রথম release build-এ signing-key-backup artifact তৈরি হবে। এটি নিরাপদে ডাউনলোড করে রাখতে হবে।
11. পরের release build-এর আগে GitHub repository → Settings → Secrets and variables → Actions → New repository secret-এ চারটি secret যোগ করো:
   - ANDROID_KEYSTORE_BASE64: artifact-এর keystore-base64.txt-এর সম্পূর্ণ লেখা।
   - ANDROID_KEYSTORE_PASSWORD: keystore-password.txt-এর লেখা।
   - ANDROID_KEY_ALIAS: key-alias.txt-এর লেখা।
   - ANDROID_KEY_PASSWORD: প্রথম build-এ keystore password-এর একই লেখা।
   এরপর থেকে একই signing key ব্যবহার হবে। কোনো key বা password repository-র code-এ commit করবে না।

## পরের গেম / Update

1. `game` ফোল্ডার থেকে আগের ZIP delete করো।
2. নতুন AI Studio ZIP আপলোড করো।
3. `app.json`-এ `versionCode` 1 বাড়াও এবং প্রয়োজনে `versionName` বদলাও।
4. Actions → Template CI and Android Build → Run workflow।
5. আগের signing key-সহ একই repository ব্যবহার করো। নতুন repository তৈরি করলে একই app-এর update key mismatch হতে পারে।

## CI ও Release signing

- Push/PR হলে workflow একটি আলাদা sample ZIP দিয়ে bridge test, ZIP-to-Capacitor generation এবং debug APK + signed release APK + AAB smoke build চালায়। এটি আসল game ZIP পরিবর্তন করে না। Smoke-test artifacts temporary test signing key এবং sample game ব্যবহার করে—সেগুলো distribute বা Play Store-এ upload করবে না।
- Actions → Template CI and Android Build → Run workflow হলো আসল game ZIP দিয়ে signed APK/AAB তৈরির release workflow। Release-এর আগে নিজের appName, unique packageId, versionCode, public HTTPS privacy policy URL এবং নিজের Start.io App ID বসানো বাধ্যতামূলক; demo/template placeholder আটকানো হয়।
- প্রথম release build-এ key তৈরি হয় এবং private workflow artifact-এ backup দেওয়া হয়। পরের build-এর আগে উপরের চারটি GitHub Actions secret সেট করো; না হলে নতুন key তৈরি হবে এবং আগের app update করা যাবে না।
- Keystore/password কখনো Git repository-তে commit করা হয় না।

## Start.io integration কীভাবে কাজ করে

- `builder/extract-game-zip.py` ZIP path traversal, symlink ও ZIP bomb সীমা যাচাই করে; `builder/test-extract-game-zip.py` এগুলো regression-test করে।
- `builder/prepare.mjs` AI Studio ZIP extract/build করে `app/www` তৈরি করে।
- `builder/startio-adapter.js` Capacitor native plugin bridge করে।
- `builder/StartIoAdsPlugin.java.template` Android-এর Start.io SDK method implement করে।
- `builder/bridge.js` গেমের `window.GameBridge` API-কে native Start.io plugin-এর সঙ্গে যুক্ত করে। `openPrivacyPolicy()` native browser-এ `app.json`-এর HTTPS privacy URL খুলে দেয়।
- `startio.json` থেকে App ID, test mode এবং ad settings নেয়।
- Start.io SDK dependency Maven Central থেকে Gradle build-এর সময় ডাউনলোড হয়।
- Browser preview-তে আসল বিজ্ঞাপন আসে না; গেমের mock bridge test overlays দেখায়।

## Ad format behaviour

- **Banner:** Home screen-এ গেম `showBanner()` ডাকলে native Start.io Banner view দেখায়; native view-এর height `gamebridge:banner` event দিয়ে গেমকে জানায়।
- **Interstitial:** গেমের নিয়ম অনুযায়ী শুধু level/round-এর মাঝখানে `showInterstitial()` ডাকবে। Ad না এলে গেম আটকে থাকবে না।
- **Rewarded Video:** `showRewarded()` true হবে কেবল Start.io `onVideoCompleted()` callback এলে। শুধু ad load/open হলেই reward দেওয়া হবে না।
- **Privacy Policy:** গেমের Settings/About screen-এ একটি Privacy Policy item রাখবে এবং click করলে `window.GameBridge.openPrivacyPolicy()` ডাকবে। Browser preview mock-এ একই URL নতুন tab-এ খোলার ব্যবস্থা রাখতে হবে।

## Android version / Google Play target API

Capacitor 9 Android template Android API 37 compile/target এবং API 26 minimum ব্যবহার করে। Google Play-এর 31 August 2026 থেকে নতুন app ও update-এর জন্য API 36 বা তার বেশি target প্রয়োজন; API 37 সেই শর্ত পূরণ করে। Android 8.0 (API 26) বা নতুন ডিভাইস support করবে। Release-এর আগে generated `app/android/variables.gradle`-এ এই মানগুলো যাচাই করো।

## Audience / policy সতর্কতা

Start.io-এর অফিসিয়াল নির্দেশনা অনুযায়ী Google Play-তে শিশুদের জন্য প্রধানত তৈরি অ্যাপে Start.io Services ব্যবহার করা যাবে না। এই template child-directed বা mixed-audience app release-এর জন্য age-gating/per-user child-directed handling তৈরি করে না; `childDirected: true` বা `mixedAudience: true` দিলে build থেমে যাবে। শিশুদের জন্য অ্যাপ হলে উপযুক্ত child-directed ad provider বেছে নাও এবং Google Play Families Policy মানো।

Start.io SDK consent/disclosure prompt দেখাতে পারে। Privacy policy ও user disclosure আপডেট করো। Start.io-এর বর্তমান policy ও SDK নির্দেশনা release-এর আগে যাচাই করো।

## Troubleshooting

| Error / Problem | কী পরীক্ষা করবে |
|---|---|
| `No game found` | `game` ফোল্ডারে একটি AI Studio ZIP আছে কি না; ZIP extract করবে না। |
| `Keep only one game ZIP` | পুরোনো ZIP delete করে শুধু নতুন ZIP রাখো। |
| `Invalid packageId` | নিজের namespace-এ lowercase reverse-domain ID দাও; `com.example...` ব্যবহার করবে না। |
| `Start.io App ID is missing` | `startio.json`-এ `appId` পূরণ করো। |
| `Start.io SDK is not initialized` | Gradle build log, SDK initialization ও App ID পরীক্ষা করো। |
| Ads not showing / no fill | ইন্টারনেট, App ID, test mode, consent এবং Start.io portal status পরীক্ষা করো। সব ad request-এ ad পাওয়া নিশ্চিত নয়। |
| Build red at Gradle | GitHub Actions-এর লাল error lines কপি করে সহায়তা নাও। |
| Version code already used | `app.json`-এ `versionCode` বাড়িয়ে rebuild করো। |
| Signed with different key | একই private repository ও প্রথম build-এর signing-key backup ব্যবহার করো। |

## Official references

- Start.io Android SDK Maven integration: https://support.start.io/hc/en-us/articles/360014774799-Integration-via-Maven
- Start.io Android SDK sample: https://github.com/StartApp-SDK/android-sdk-demo
- Start.io advanced usage: https://support.start.io/hc/en-us/articles/360006662474-Advanced-Usage
- Start.io integration testing: https://support.start.io/hc/en-us/articles/4401980822930-Test-Your-Android-Integration
- Capacitor Android plugin guide (Capacitor 9): https://capacitorjs.com/docs/plugins/android
