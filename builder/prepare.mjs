// Builds the web game and creates a Capacitor Android project with the native Start.io SDK.
import fs from 'node:fs';
import path from 'node:path';
import { execSync, execFileSync } from 'node:child_process';

const sh = (cmd, cwd = '.') => {
  console.log('$ ' + cmd);
  execSync(cmd, { stdio: 'inherit', cwd, shell: true });
};
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const app = readJson('app.json');
const ads = readJson('startio.json');

if (typeof app.appName !== 'string' || !app.appName.trim() || !app.packageId) throw new Error('app.json needs a non-empty appName and packageId.');
if (!Number.isInteger(Number(app.versionCode)) || Number(app.versionCode) < 1) throw new Error('app.json versionCode must be a positive integer.');
if (app.versionName && !/^[A-Za-z0-9][A-Za-z0-9._+-]{0,31}$/.test(app.versionName)) throw new Error('app.json versionName may contain only letters, numbers, dot, underscore, plus and hyphen (max 32 characters).');
if (app.backgroundColor && !/^#[0-9A-Fa-f]{6}$/.test(app.backgroundColor)) throw new Error('app.json backgroundColor must be a six-digit hex color such as #0E1330.');
if (String(ads.appId || '').trim() === '205489527' && ads.testAds === false) {
  throw new Error('The Start.io demo App ID 205489527 cannot be used with testAds:false. Add your own App ID before production.');
}
if (!/^\d+$/.test(String(ads.appId || '').trim())) throw new Error('startio.json appId must be the numeric App ID from your Start.io developer portal.');
if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(app.packageId)) {
  throw new Error('Invalid packageId. Use lowercase reverse-domain format, e.g. com.example.mygame');
}
if (ads.childDirected === true) {
  throw new Error('Start.io must not be used in Google Play apps primarily directed at children. Use a suitable child-directed ad provider instead.');
}
if (ads.mixedAudience === true) {
  throw new Error('Mixed-audience support needs app-specific age-gating and per-user child-directed signaling before release. This template is configured for adult/general-audience games only; do not bypass this check.');
}
if (!ads.appId) throw new Error('Add your Start.io App ID to startio.json. The default demo ID is for testing only.');

// 1. Find and extract the uploaded AI Studio ZIP, or use files uploaded directly into /game.
const zips = fs.readdirSync('game').filter((name) => name.toLowerCase().endsWith('.zip'));
if (zips.length > 1) throw new Error('Keep only one game ZIP inside the game folder. Delete old ZIP files first.');
if (zips.length === 1) {
  const zipPath = path.join('game', zips[0]);
  const entries = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  const unsafe = entries.find((entry) => entry.startsWith('/') || /^[A-Za-z]:/.test(entry) || entry.replace(/\\/g, '/').split('/').includes('..'));
  if (unsafe) throw new Error('Unsafe path found inside game ZIP: ' + unsafe);
  fs.rmSync('game_unzipped', { recursive: true, force: true });
  execFileSync('unzip', ['-q', '-o', zipPath, '-d', 'game_unzipped'], { stdio: 'inherit' });
}
let gameDir = zips.length ? 'game_unzipped' : 'game';
for (let depth = 0; depth < 4; depth++) {
  const items = fs.readdirSync(gameDir).filter((name) =>
    !name.startsWith('.') && name !== 'PUT_GAME_FILES_HERE.md' && name !== '__MACOSX'
  );
  if (items.includes('package.json') || items.includes('index.html')) break;
  const dirs = items.filter((name) => fs.statSync(path.join(gameDir, name)).isDirectory());
  if (dirs.length === 1) gameDir = path.join(gameDir, dirs[0]);
  else break;
}
console.log('Game folder:', gameDir);
if (!fs.existsSync(path.join(gameDir, 'package.json')) && !fs.existsSync(path.join(gameDir, 'index.html'))) {
  throw new Error('No game found. Upload the AI Studio ZIP into the "game" folder.');
}

// 2. Build the web game.
let webDir = gameDir;
if (fs.existsSync(path.join(gameDir, 'package.json'))) {
  const gamePackage = readJson(path.join(gameDir, 'package.json'));
  sh(fs.existsSync(path.join(gameDir, 'package-lock.json'))
    ? 'npm ci --legacy-peer-deps --no-audit --no-fund'
    : 'npm install --legacy-peer-deps --no-audit --no-fund', gameDir);
  const hasVite = !!((gamePackage.dependencies && gamePackage.dependencies.vite) ||
    (gamePackage.devDependencies && gamePackage.devDependencies.vite));
  if (hasVite && gamePackage.scripts && gamePackage.scripts.build) {
    sh('npm run build -- --base ./', gameDir);
  } else if (hasVite) {
    sh('npx --no-install vite build --base ./', gameDir);
  } else if (gamePackage.scripts && gamePackage.scripts.build) {
    sh('npm run build', gameDir);
  } else {
    throw new Error('package.json must include Vite or a build script. Add Vite to dependencies or provide a build command.');
  }
  webDir = ['dist', 'build', 'out']
    .map((folder) => path.join(gameDir, folder))
    .find((folder) => fs.existsSync(path.join(folder, 'index.html')));
  if (!webDir) throw new Error('Game build finished but dist/index.html was not found.');
}

fs.rmSync('app', { recursive: true, force: true });
fs.mkdirSync('app/www', { recursive: true });
fs.cpSync(webDir, 'app/www', { recursive: true });

// Insert the configured privacy URL into the built game if it contains the helper placeholder.
if (app.privacyUrl) {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]
  );
  for (const file of walk('app/www').filter((file) => /\.(js|html)$/.test(file))) {
    const source = fs.readFileSync(file, 'utf8');
    const placeholder = 'https://example.github.io/privacy.html';
    if (source.includes(placeholder)) {
      fs.writeFileSync(file, source.split(placeholder).join(app.privacyUrl));
    }
  }
}

// 3. Install Capacitor and bundle the tiny native-plugin adapter.
const packageJson = {
  name: 'game-app',
  private: true,
  version: '1.0.0',
  dependencies: {
    '@capacitor/core': '9.1.0',
    '@capacitor/android': '9.1.0',
    '@capacitor/app': '9.0.3'
  },
  devDependencies: {
    '@capacitor/cli': '9.1.0',
    '@capacitor/assets': '4.0.0',
    'esbuild': '0.25.12'
  }
};
fs.writeFileSync('app/package.json', JSON.stringify(packageJson, null, 2));
fs.writeFileSync('app/capacitor.config.json', JSON.stringify({
  appId: app.packageId,
  appName: app.appName,
  webDir: 'www',
  loggingBehavior: 'production',
  android: { backgroundColor: app.backgroundColor || '#0E1330' }
}, null, 2));
sh('npm install --no-audit --no-fund', 'app');
sh('npm audit --omit=dev --audit-level=high', 'app');
fs.copyFileSync('builder/startio-adapter.js', 'app/startio-adapter.js');
sh('npx esbuild startio-adapter.js --bundle --format=iife --outfile=www/startio-adapter.js', 'app');

// 4. Add the Android project, then install our native Start.io Capacitor plugin.
sh('npx cap add android', 'app');
const androidApp = 'app/android/app';
const javaPackagePath = app.packageId.replace(/\./g, '/');
const javaDir = path.join(androidApp, 'src/main/java', javaPackagePath);
fs.mkdirSync(javaDir, { recursive: true });

const pluginTemplate = fs.readFileSync('builder/StartIoAdsPlugin.java.template', 'utf8');
fs.writeFileSync(path.join(javaDir, 'StartIoAdsPlugin.java'),
  pluginTemplate.replace('__PACKAGE__', app.packageId));

const mainActivity = `package ${app.packageId};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StartIoAdsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
fs.writeFileSync(path.join(javaDir, 'MainActivity.java'), mainActivity);

// 5. Inject the native bridge scripts before the game starts.
const cfg = {
  appId: ads.appId,
  testAds: ads.testAds !== false,
  adsEnabled: ads.adsEnabled !== false,
  bannerEnabled: ads.bannerEnabled !== false,
  interstitialEnabled: ads.interstitialEnabled !== false,
  rewardedEnabled: ads.rewardedEnabled !== false,
  interstitialEvery: ads.interstitialEvery || 3,
  interstitialMinGapSec: ads.interstitialMinGapSec || 90,
  firstInterstitialLevel: ads.firstInterstitialLevel || 3,
  configUrl: ads.configUrl || app.configUrl || ''
};
fs.writeFileSync('app/www/gamebridge.js',
  'window.__GB_CFG=' + JSON.stringify(cfg) + ';\n' +
  fs.readFileSync('builder/bridge.js', 'utf8'));

const indexFile = 'app/www/index.html';
let html = fs.readFileSync(indexFile, 'utf8');
if (!/<head(?:\s|>)/i.test(html)) throw new Error('The game index.html must contain a <head> element for the Android bridge scripts.');
if (!html.includes('startio-adapter.js')) {
  html = html.replace(/<head([^>]*)>/i,
    '<head$1>\n<script src="./startio-adapter.js"></script>\n<script src="./gamebridge.js"></script>');
}
html = html.replace(/(src|href)="\/(?!\/)/g, '$1="./');
fs.writeFileSync(indexFile, html);

const external = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:\/\/[^"]+)"/gi)].map((m) => m[1]);
if (external.length) {
  console.log('::warning::The game loads remote files; those assets need internet on the phone:\n' + external.join('\n'));
}

// 6. Add Start.io SDK dependency and release signing configuration.
const gradleFile = path.join(androidApp, 'build.gradle');
if (!fs.existsSync(gradleFile)) throw new Error('Expected app/android/app/build.gradle was not generated.');
let gradle = fs.readFileSync(gradleFile, 'utf8');
if (!gradle.includes('dependencies')) throw new Error('Could not find dependencies block in generated Android app/build.gradle.');
if (/com\.startapp:inapp-sdk/.test(gradle)) {
  gradle = gradle.replace(/com\.startapp:inapp-sdk:[^'"]+/, 'com.startapp:inapp-sdk:5.5.2');
} else {
  gradle = gradle.replace(/dependencies\s*\{/, (match) =>
    match + "\n    implementation 'com.startapp:inapp-sdk:5.5.2'"
  );
}
gradle = gradle
  .replace(/versionCode\s*=?\s*\d+/, `versionCode ${parseInt(app.versionCode, 10) || 1}`)
  .replace(/versionName\s*=?\s*"[^"]*"/, `versionName "${app.versionName || '1.0.0'}"`);
if (!gradle.includes('signingConfigs {')) {
  const beforeSigning = gradle;
  gradle = gradle.replace(/buildTypes\s*\{\s*release\s*\{/,
`signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_FILE") ?: "release.jks")
            storePassword System.getenv("KEYSTORE_PASSWORD") ?: System.getenv("KEY_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS") ?: "upload"
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release`);
  if (gradle === beforeSigning) throw new Error('Could not find the release buildTypes block to configure Android signing.');
}
if (!gradle.includes('signingConfig signingConfigs.release')) throw new Error('Release signing configuration was not added to app/build.gradle.');
gradle = gradle.replace(/minifyEnabled\s+true/, 'minifyEnabled false');
fs.writeFileSync(gradleFile, gradle);

// Add Start.io's Android 12+ advertising ID permission; no ad-unit IDs are used by this SDK.
const manifestFile = path.join(androidApp, 'src/main/AndroidManifest.xml');
let manifest = fs.readFileSync(manifestFile, 'utf8');
const requiredPermissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.AD_ID'
];
for (const permission of requiredPermissions) {
  if (!manifest.includes(permission)) {
    manifest = manifest.replace(/<manifest([^>]*)>/,
      '<manifest$1>\n    <uses-permission android:name="' + permission + '" />');
  }
}
fs.writeFileSync(manifestFile, manifest);

// 7. Generate the app icon if one was uploaded.
if (fs.existsSync('icon.png')) {
  fs.mkdirSync('app/assets', { recursive: true });
  fs.copyFileSync('icon.png', 'app/assets/icon.png');
  sh(`npx capacitor-assets generate --android --iconBackgroundColor "${app.backgroundColor || '#0E1330'}" --splashBackgroundColor "${app.backgroundColor || '#0E1330'}"`, 'app');
}

sh('npx cap sync android', 'app');
console.log('READY: app/android (Start.io SDK 5.5.2)');
