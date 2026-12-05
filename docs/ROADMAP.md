# Roadmap / نقشه راه

## Phase 0 — Foundation
- [x] Public repository and bilingual project documentation
- [x] Product and technical specification
- [x] Donation address and Ethereum Mainnet network details
- [x] Electron/React/TypeScript scaffold and CI

## Phase 1 — Desktop foundation
- [x] Electron main/preload/renderer separation
- [x] Persian/English localization and RTL/LTR shell
- [x] SQLite database bootstrap and schema version table
- [x] Encrypted site credential persistence via Electron safeStorage
- [x] Responsive dashboard and site management UI
- [ ] Site edit/disable flow
- [ ] Backup and restore

## Phase 2 — WordPress connections
- [x] WordPress Application Password connection test
- [x] WooCommerce REST API key connection test
- [x] HTTPS enforcement for public websites
- [ ] Edit and re-test saved site credentials
- [ ] Per-site category and tag synchronization
- [ ] Stale-cache indicators

## Phase 3 — Product workflow
- [x] Offline WooCommerce product draft editor
- [x] Virtual/downloadable product flags
- [x] Local PDF copy and persistence
- [x] Destination WooCommerce site selection
- [ ] Site-specific category and tag selection
- [ ] Product images and gallery
- [ ] Draft editing and preview

## Phase 4 — Reliable publishing
- [x] SQLite publishing-job schema and local queue persistence
- [ ] Queue management UI and worker
- [ ] Media upload pipeline
- [ ] WooCommerce product publishing
- [ ] Retry/backoff and offline pause
- [ ] Idempotency connector plugin
- [ ] Recovery and duplicate-prevention tests

## Phase 5 — Release
- [ ] Windows NSIS installer and downloadable CI artifact
- [ ] Automated unit/integration tests
- [ ] Real-site beta testing
- [ ] Diagnostics, release notes and user guide

## Later
- [ ] WordPress article editor
- [ ] Import/export and backup UI
- [ ] Shared multi-user workspace
- [ ] Variable and advanced product types
