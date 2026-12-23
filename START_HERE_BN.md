# Start.io Game Builder – মোবাইল থেকে শুরু করার নির্দেশনা

## ১. নিজের private repository তৈরি করো
1. এই Template খুলে **Use this template → Create a new repository** চাপো।
2. নতুন repository-র নাম দাও, যেমন `my-game-startio`।
3. **Private** নির্বাচন করে repository তৈরি করো। Public repository-তে release signing key রাখা যাবে না।

## ২. AI Studio ZIP আপলোড
1. নতুন repository-তে `game` ফোল্ডার খোলো।
2. **Add file → Upload files** চাপো।
3. Google AI Studio থেকে পাওয়া ZIP ফাইলটি `game/`-এ আপলোড করো; extract করবে না।
4. একবারে শুধু একটি game ZIP রাখবে।

ZIP-এর ভিতরে `index.html` অথবা `package.json` থাকতে হবে। Vite project হলে `package.json`-এ Vite dependency এবং build script থাকা ভালো। ZIP-এর ভিতরে ফাইলগুলো আলাদা একটি folder-এর ভিতরে থাকলেও builder খুঁজে নিতে পারবে।

## ৩. App settings
Root-এর `app.json` edit করো:
- `appName`: Android-এ দেখা যাবে এমন নাম।
- `packageId`: নিজের domain/brand namespace দিয়ে lowercase reverse-domain ID তৈরি করো (যেমন `com.mybrand.mygame` শুধু format example; সরাসরি কপি করবে না)। `example` বা template placeholder ব্যবহার করবে না।
- `versionCode`: প্রথমবার 1; প্রতিটি Play Store update-এ বাড়াতে হবে।
- `versionName`: যেমন `1.0.0`।
- `backgroundColor`: splash/background-এর hex color।
- `privacyUrl`: নিজের privacy policy URL।

## ৪. Start.io settings
Root-এর `startio.json` edit করো:
- `appId`: Start.io portal থেকে এই গেমের জন্য তৈরি Android App ID।
- প্রথম পরীক্ষা পর্যন্ত `testAds: true` রাখবে।
- Demo ID `205489527` শুধু test-এর জন্য; production-এ নিজের ID ব্যবহার করবে।
- নিজের ID দিয়ে test সফল হওয়ার পরই `testAds: false` করো।
- Banner, Interstitial, Rewarded আলাদাভাবে চালু/বন্ধ করা যায়।
- এই Template child-directed বা mixed-audience Google Play app-এর জন্য প্রস্তুত নয়।

## ৫. প্রথমে Template smoke test
প্রতিটি push/PR-এ workflow প্রথমে ZIP নিরাপত্তা test করে (path traversal, symlink ও অস্বাভাবিক বড় archive আটকায়), তারপর একটি temporary sample ZIP দিয়ে:
- JavaScript GameBridge test চালায়।
- ZIP extract করে Capacitor Android project বানায়।
- Native Start.io plugin compile করে এবং temporary test key দিয়ে debug APK, signed release APK ও AAB build করে।

এই smoke test তোমার `game/`-এর ZIP পরিবর্তন করে না। Smoke-test artifact-এর APK/AAB sample game ও temporary test key দিয়ে তৈরি—এগুলো Play Store বা APKPure-এ upload করবে না। আসল গেমের release build আলাদা করে চালাতে হবে।

Release-এর আগে `app.json`-এ নিজের appName, unique packageId, versionCode এবং public HTTPS privacyUrl বসাতে হবে। AI Studio গেমের Settings/About screen-এ Privacy Policy button রাখবে; button click করলে `window.GameBridge.openPrivacyPolicy()` ডাকবে। Template placeholder package ID, demo Start.io App ID বা privacy URL ছাড়া release build বন্ধ করবে। Google Play প্রতিটি অ্যাপের জন্য Privacy Policy link এবং সঠিক Data Safety disclosure চায়।

## ৬. Android version ও Google Play
Capacitor 9 Android template API 37 compile/target এবং API 26 minimum ব্যবহার করে। Google Play-এর 31 August 2026 থেকে নতুন app ও update-এর target API 36 বা বেশি হতে হবে; API 37 এই শর্ত পূরণ করে। Android 8.0 (API 26) বা নতুন ডিভাইস চলবে।

## ৭. আসল APK + AAB তৈরি
1. GitHub repository → **Actions**।
2. **Template CI and Android Build** workflow নির্বাচন করো।
3. **Run workflow** চাপো।
4. সবুজ হলে run-এর **Summary → Artifacts** থেকে `app-release-apk` ও `app-release-aab` নামাও।

## ৮. Signing key খুব গুরুত্বপূর্ণ
- প্রথম release build-এ workflow একটি signing key তৈরি করে এবং `signing-key-backup` artifact দেয়।
- Artifact-এ `keystore-base64.txt`, `keystore-password.txt`, `key-alias.txt` থাকবে। নিরাপদে ডাউনলোড করে backup রাখবে।
- পরের release build-এর আগে **Settings → Secrets and variables → Actions**-এ চারটি Repository secret যোগ করবে:
  - `ANDROID_KEYSTORE_BASE64` = `keystore-base64.txt`-এর সম্পূর্ণ লেখা
  - `ANDROID_KEYSTORE_PASSWORD` = `keystore-password.txt`-এর লেখা
  - `ANDROID_KEY_ALIAS` = `key-alias.txt`-এর লেখা
  - `ANDROID_KEY_PASSWORD` = প্রথম build-এ keystore password-এর একই লেখা
- Secret যোগ না করলে পরের build-এ নতুন key তৈরি হবে; সেই APK/AAB দিয়ে আগের app update করা যাবে না।
- Signing key বা password কখনো repository code-এ commit করবে না। Repository private রাখবে।

## ৯. পরের গেম বা update
- একই app update: আগের repository, একই packageId, একই signing key; `versionCode` বাড়াও।
- সম্পূর্ণ নতুন app: template থেকে নতুন private repository, নতুন packageId এবং Start.io portal-এ নতুন App ID নাও।
- `game/`-এ আগের ZIP delete করে নতুন ZIP দাও; একটির বেশি ZIP রাখবে না।

## Official documentation
- Start.io Android SDK: https://support.start.io/hc/en-us/articles/360014774799-Integration-via-Maven
- Start.io Android SDK demo: https://github.com/StartApp-SDK/android-sdk-demo
- Start.io testing: https://support.start.io/hc/en-us/articles/4401980822930-Test-Your-Android-Integration
- Capacitor Android plugins: https://capacitorjs.com/docs/plugins/android
- GitHub Actions secrets: https://docs.github.com/en/actions/concepts/security/secrets
