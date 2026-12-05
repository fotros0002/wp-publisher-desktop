# Roadmap / نقشه راه

## Phase 0 — Foundation
- [x] Verify public repository
- [x] Bilingual GitHub landing page
- [x] Technical specification
- [x] Donation notice and network warning
- [x] Electron/React/TypeScript scaffold
- [x] CI workflow and dependency policy

## Phase 1 — Desktop foundation
- [x] Electron main/preload/renderer separation
- [x] Persian/English localization and RTL/LTR shell
- [x] App shell, navigation and dashboard shell
- [x] SQLite database bootstrap and schema version table
- [x] Encrypted site credential persistence (Windows DPAPI via Electron safeStorage)
- [ ] Site management UI and edit flow
- [ ] Backup and restore

## Phase 2 — WordPress connections
- [ ] Site profile management completion
- [ ] Connection test
- [ ] WordPress/WooCommerce API clients
- [ ] Per-site category and tag synchronization
- [ ] Stale-cache indicators

## Phase 3 — Product workflow
- [ ] Simple product editor
- [ ] Virtual/downloadable settings
- [ ] Local PDF and image manager
- [ ] Draft persistence and preview
- [ ] Destination-site selection

## Phase 4 — Reliable publishing
- [ ] Durable FIFO queue
- [ ] Media upload pipeline
- [ ] Product publishing
- [ ] Retry/backoff and offline pause
- [ ] Idempotency connector plugin
- [ ] Recovery and duplicate-prevention tests

## Phase 5 — Release
- [ ] Logs and diagnostics
- [ ] Windows installer
- [ ] Automated tests and CI build
- [ ] Documentation and beta release

## Later
- [ ] WordPress article editor
- [ ] Import/export
- [ ] Shared multi-user workspace
- [ ] Variable and advanced product types
