# Product & Technical Specification / مشخصات فنی

## Confirmed decisions / تصمیمات قطعی
- Windows 10/11 x64 desktop application.
- Persian (default) and English; correct RTL/LTR switching.
- Multiple WordPress sites, initially at least four.
- Operator selects exactly one destination site for each content item.
- Every site has independent category IDs and a locally cached category list.
- No manager approval step; publishing begins automatically when queued.
- Offline drafts, metadata, media and queue jobs are stored locally.
- MVP priority: WooCommerce simple, virtual and downloadable PDF products.
- WordPress articles are supported by the architecture and follow the product-first MVP.

## MVP requirements
### Site management
- Add, edit, disable and remove site profiles.
- Securely store site URL and API credentials using Windows DPAPI-backed protection.
- Test connectivity and permissions.
- Synchronize WooCommerce product categories, WordPress categories and tags.
- Isolate category caches by site and show cache freshness.

### Product editor
- Name, slug, short/full description, regular/sale price, SKU and stock status.
- Simple product type in MVP.
- Virtual/downloadable flags, one or more files, download name, limit and expiry.
- Featured image and gallery.
- Site-specific categories and tags.
- Draft and direct publish behavior.
- Local validation and preview before queueing.

### Offline-first behavior
- Creating/editing drafts never requires network access.
- Copy media into an application-managed local directory.
- Preserve database and media references across restarts.
- Use last cached categories while offline and warn when stale.
- Never silently map categories across different sites.

### Publishing queue
- Durable SQLite-backed queue.
- FIFO ordering per destination site; an unavailable site must not block other sites.
- One active publishing job globally in the first release.
- Exponential backoff with bounded retries for transient errors.
- Permanent validation/authentication failures move to an attention-required state.
- Resume after restart and record sanitized state transitions.
- Retain local files until remote publishing is confirmed.

### Duplicate prevention
- Generate a stable UUID per publishing operation.
- Persist uploaded media IDs and remote product ID.
- Reconcile ambiguous create timeouts before retrying.
- Build a small companion WordPress plugin, wp-publisher-connector, with an authenticated idempotency/reconciliation endpoint.
- Do not claim exactly-once delivery using the standard WooCommerce API alone.

### Localization
- All UI strings use translation keys.
- Persian is the default locale; English is selectable.
- Language change updates document direction, alignment and navigation.
- Persist locale preference locally.
- Format dates/numbers by locale; send prices in the target site's expected currency format.

### Donations
- Display wallet 0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1 in app support/about and GitHub page.
- Network is unconfirmed; display a bilingual warning not to send funds until confirmed.
- No wallet connection or payment processing in MVP.

## Proposed architecture
- Electron main: lifecycle, secure credential access, filesystem and database.
- Preload: narrow typed IPC bridge; context isolation on, Node integration off.
- Renderer: React + TypeScript.
- SQLite with versioned migrations.
- Zod validation at UI and IPC boundaries.
- Separate WordPress and WooCommerce API clients.
- Durable queue worker with explicit state machine and reconciliation.
- i18next/react-i18next localization resources.

## Queue state model
draft → queued → uploading_media → publishing → published

Recoverable: retry_wait, paused_offline.  
Action required: needs_attention, authentication_error, cancelled.

## Security baseline
- Electron contextIsolation true, nodeIntegration false, sandbox enabled where compatible.
- Strict Content Security Policy.
- Renderer never receives API secrets or unrestricted filesystem access.
- Validate all IPC payloads.
- Minimum API permissions and HTTPS only.
- DPAPI-backed secret storage.
- Redact credentials, tokens and signed download URLs from logs.
- Never commit .env files, private URLs, credentials or user media.

## Out of scope for MVP
- Variable products, subscriptions, bookings and product bundles.
- Shared multi-user server and cross-device synchronization.
- Automatic AI writing/translation.
- Automatic multi-site replication of one product.
- Payment processing.
- Exactly-once guarantees without the companion connector plugin.

## Acceptance criteria
1. Create a virtual downloadable simple product while fully offline.
2. Product and media survive application restart.
3. Only the chosen site's cached categories are available.
4. Media uploads precede product creation.
5. Temporary outages do not lose jobs.
6. Ambiguous timeouts do not blindly create duplicates.
7. Successful jobs store remote product ID and URL.
8. Persian/English correctly switch RTL/LTR.
9. Donation address is visible with unconfirmed-network warning.
10. CI can reproducibly build a Windows installer.
