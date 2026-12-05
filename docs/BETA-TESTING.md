# Beta testing guide / راهنمای آزمایش نسخه بتا

This build is an early desktop beta. It currently supports website setup, API connection checks, local encrypted site profiles, offline WooCommerce product drafts, and local PDF storage. It does **not** publish products yet. Do not rely on it for live publishing until the publishing worker and end-to-end tests are complete.

## Windows installation

1. Download the `wp-publisher-desktop-windows-x64` artifact from the latest successful **Windows Desktop CI** run.
2. Extract the artifact ZIP and run `WP Publisher Desktop Setup 0.1.0.exe`.
3. If Windows SmartScreen warns that the publisher is unknown, verify that the file came from this public repository's Actions artifact before choosing **More info → Run anyway**. The beta installer is not code-signed.
4. Launch WP Publisher Desktop from the Start menu or desktop shortcut.

## Connect a WooCommerce website

1. In WordPress admin, open **WooCommerce → Settings → Advanced → REST API**.
2. Create an API key for the account that will publish products. Set permissions to **Read/Write**.
3. In the desktop app, open **Sites → Add website**.
4. Enter a display name, the HTTPS website URL, and the Consumer Key/Secret.
5. Choose **Test and save website**. The site is saved only after the API check succeeds.

## Connect a WordPress website

1. Open your WordPress user profile.
2. Create a dedicated **Application Password**. Do not use your normal account password.
3. In the desktop app, choose WordPress, then enter the username and Application Password.
4. Test and save the connection.

## Test offline product drafts

1. Connect at least one WooCommerce website.
2. Open **Products → New product** and select the destination website.
3. Enter a product name, descriptions, SKU and prices.
4. Optionally mark it virtual or downloadable and attach a PDF.
5. Save the draft, close the app and reopen it. Confirm the draft is still present.
6. Confirm the PDF filename remains attached to the draft.

## Important limitations

- Product publishing, category synchronization, images/gallery, queue execution, article publishing and backup/restore are not yet enabled.
- The beta stores website credentials encrypted using the operating system's secure storage. Do not send API keys or application passwords in screenshots or support messages.
- Use a staging/test website for beta testing.
- Uninstalling the application may not remove its local user data. Back up important local data manually until backup/restore is implemented.
