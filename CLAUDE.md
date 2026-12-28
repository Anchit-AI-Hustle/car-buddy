# Car Buddy Repository Guide

## Stack & Deployment
- Zero-build static HTML/CSS/JS web app designed for Cloudflare Pages (`car-buddy.anchit-tandon.com`).
- No npm dependencies, no external CDN fonts/scripts, no paid APIs.
- All scripts attach cleanly to `window.CB` (`db`, `diag`, `elm`, `charts`) so local `file://` and HTTP serving both work without module CORS errors.

## Directory Layout
- `index.html`: App shell, 7-route navigation, toast stack, modal host.
- `styles.css`: Dark cockpit theme, responsive breakpoints (`1120px`, `720px`), `@media print` report theme.
- `js/db.js`: IndexedDB (`car-buddy-db`) persistence with v1 `localStorage` migration and fallback.
- `js/diagnostics.js`: 10 subsystems, 51 DTC entries (INR estimates), 16 Mode 01 PIDs, hex decoders, scoring engine.
- `js/elm327.js`: Hardware-agnostic BLE/Web Serial ELM327 command queue + matching virtual simulator.
- `js/charts.js`: Zero-dependency SVG line/area charts and sparklines.
- `js/app.js`: 7-route SPA controller, escaping helper `esc()`, scan pipeline, live stream recorder, garage CRUD & comparison.
- `sw.js`, `manifest.webmanifest`, `icons/`: Offline PWA assets.
- `_headers`, `_redirects`: Cloudflare Pages security, Permissions-Policy, cache rules, SPA fallback.

## Safety & Quality Invariants
- Never display `BLE LIVE` or `USB LIVE` unless TX/RX command transport initialized successfully.
- Escape every dynamic string passed into HTML templates with `esc()`.
- Never penalize `Verified OK` items in the mechanical inspection checklist.
- Gate Mode 04 (`clearDTCs`) strictly to live hardware connections behind an explicit confirmation modal.
- Keep `sw.js` cache name versioned whenever precached files change.
- Avoid em-dashes and en-dashes in UI copy and documentation.
