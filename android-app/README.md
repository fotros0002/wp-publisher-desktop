# WP Publisher — Android

Standalone Android application for WordPress and WooCommerce. It runs independently on the phone and does not require the desktop application, a desktop sync service, or a remote WP Publisher server.

## Implemented mobile workflows

- Multiple WordPress and WooCommerce site profiles, connection verification, secure credential storage, edit and remove.
- WooCommerce product listing, create/edit/delete, regular and sale prices, SKU, product type, virtual/downloadable flags, descriptions, status, categories and tags.
- Nested product categories (parent category selection) and product tag creation.
- Product media upload, image conversion to WebP where supported by the device, and multiple downloadable/file attachments.
- Product SEO fields: slug, SEO title, meta description and focus keyword; Yoast SEO and Rank Math metadata keys are sent when the site's REST API exposes writable metadata.
- Local offline drafts and a persistent publishing queue with retry after network reconnection.
- Connection/API checks, latency history and in-app status.
- Encrypted backup/restore for site profiles, drafts, publishing queue and health history. Backup uses PBKDF2-SHA-256 and AES-256-GCM; choose a strong password and keep it safe.
- Persian RTL interface with an English language toggle.
- Native Android local notification when queued items are sent.

## Important compatibility notes

- WooCommerce uses a REST API Consumer Key and Consumer Secret with read/write permissions.
- WordPress uses a dedicated Application Password, not the account's normal password.
- Site REST API permissions and plugin configuration determine whether SEO metadata can be written. Yoast/Rank Math metadata is not guaranteed to be writable on every site.
- Image conversion to WebP depends on the Android WebView/device codec support. Unsupported images are uploaded in their original format.
- Offline mode stores drafts and queued operations locally. Actual publication, API retrieval and media upload require internet access.
- Direct APK builds are debug-signed for testing. A Play Store release needs a separately configured release signing key.

## Build locally

```sh
cd android-app
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```
