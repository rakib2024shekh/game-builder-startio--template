# Start.io Game Builder – শুরু করার বাংলা নির্দেশনা

## ১) নিজের Template Repository বানাও
1. GitHub-এ লগইন করো।
2. এই ZIP extract করে এর ভেতরের সব ফাইল একটি নতুন GitHub repository-তে upload করো, অথবা GitHub-এ আগে repository তৈরি করে এই ZIP-এর contents upload করো।
3. Repository **Private** রাখবে।
4. Root-এ `app.json`, `startio.json`, `builder`, `game`, `.github` দেখতে পাবে।

## ২) গেম আপলোড
1. `game` ফোল্ডার খোলো।
2. Add file → Upload files।
3. AI Studio-এর `game.zip` আপলোড করো; extract করবে না।
4. Commit changes।

## ৩) অ্যাপের তথ্য
Root-এর `app.json` edit করে `appName`, `packageId`, `versionCode`, `versionName`, `backgroundColor`, `privacyUrl` বসাও।
প্রথম versionCode = 1। Play Store update-এ প্রতিবার বাড়াতে হবে।

## ৪) Start.io App ID
1. https://portal.start.io/ এ গিয়ে নিজের app register করো।
2. Start.io App ID কপি করো।
3. Root-এর `startio.json` edit করে `appId`-তে বসাও।
4. প্রথমে `testAds: true` রেখো। নিজের App ID বসিয়ে test করো।
5. Live ads চালু করার আগে Start.io-এর নির্দেশনা মেনে `testAds: false` করো।

Demo App ID `205489527` শুধু test করার জন্য; নিজের App ID-এর জায়গায় production-এ এটি ব্যবহার করবে না।

## ৫) APK + AAB Build
1. GitHub repository → Actions।
2. বাম পাশে Build App workflow নির্বাচন করো।
3. Run workflow → সবুজ Run workflow চাপো।
4. Build শেষ হলে সবুজ tick দেখাবে।
5. Run-এর Summary → Artifacts থেকে APK, AAB এবং (প্রথম build হলে) signing-key-backup নামাও।

## ৭) খুব গুরুত্বপূর্ণ
- `game` ফোল্ডারে একবারে একটি ZIP রাখবে।
- Repository Private রাখবে। Signing key/password Git repository-তে রাখবে না; Actions secrets ব্যবহার করবে।
- `signing-key-backup` Google Drive-এ সংরক্ষণ করবে।
- একই app update করতে একই repository এবং একই signing key ব্যবহার করবে।
- শিশুদের জন্য প্রধানত তৈরি Google Play অ্যাপে Start.io ব্যবহার করা যাবে না। Mixed audience-এর জন্য age-gating ও per-user compliance handling দরকার; এই template তা নিজে থেকে করে না।
- Start.io ad আসা guaranteed নয়; no-fill হলে গেম যেন চলতে পারে।
