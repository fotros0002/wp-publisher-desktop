# WP Publisher — Android

Standalone Android companion application built with React, Vite and Capacitor. It does not require the desktop application or a desktop sync service.

## Current mobile MVP
- Save multiple WordPress/WooCommerce site profiles on-device.
- Store site connection data using Android secure storage when the secure-storage plugin is available.
- Create and retain local drafts while offline.
- Fetch WooCommerce products or WordPress posts when connected.
- Send a local draft to WordPress as a draft post.

Publishing and remote data retrieval require an internet connection and valid WordPress REST API permissions. Offline mode is for local drafts and locally saved site profiles.

## Build
```sh
npm ci
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

The CI workflow creates a debug APK for direct testing. A Play Store release requires a separately managed signing key and release-signing configuration.
