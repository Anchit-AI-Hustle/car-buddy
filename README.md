# Car Buddy v2

Local-first OBD-II vehicle diagnostics, live telemetry studio, subsystem health scoring, and repair planning dashboard built for zero-cost static deployment on Cloudflare Pages (`car-buddy.anchit-tandon.com`).

## What changed in v2

This release combines the zero-dependency Cloudflare Pages portability of `car-buddy1.zip` with the modular production architecture planned for Car Buddy:

- **Real ELM327 Hardware Layer (`js/elm327.js`)**: Web Bluetooth LE + Web Serial transport with adapter profiles (Vgate iCar Pro `FFF0`, Veepeak OBDCheck `18F0`, HM-10 `FFE0`, OBDLink/ISS `E7810A71`, Nordic UART `6E400001`), automatic characteristic mapping, BLE 20-byte write chunking, async command queue waiting on `>`, AT initialization (`ATZ`, `ATE0`, `ATL0`, `ATS0`, `ATH0`, `ATSP0`, `ATDP`), disconnect recovery, and honest status states (`SIMULATOR`, `GATT ONLY`, `BLE LIVE`, `USB LIVE`).
- **Diagnostic Engine & DTC Knowledge Base (`js/diagnostics.js`)**: 51 curated Powertrain/Chassis/Body/Network DTC definitions with Indian workshop INR cost estimates and DIY difficulty ratings, 16 Mode 01 PID hex decoders, Mode 03/07 DTC parsing, Mode 0902 VIN parsing, Mode 0100/0120/0140 supported-PID bitmasks, and Mode 0101 emissions readiness decoding.
- **IndexedDB Persistence (`js/db.js`)**: Local `car-buddy-db` database storing vehicle profile, checklists, resolved issues, scan snapshots, and recorded trips, with automatic migration from v1 `localStorage` (`cb-*`) keys and a `localStorage` fallback.
- **Live SVG Telemetry Studio (`js/charts.js`)**: Zero-dependency rolling 60-sample area/line charts with normal reference bands, dual-series overlays, live Stream/Pause controls, configurable polling rate (`500 ms` / `1 sec` / `2 sec`), min/avg/max summary stats, and real CSV recording/export.
- **Bug & Safety Fixes**:
  - Fixed inverted mechanical inspection scoring (3-state checklist: `Not verified`, `Verified OK`, `Needs attention`, `Critical fault`).
  - Eliminated false green `CONNECTED` state when BLE GATT connects without verified TX/RX characteristics.
  - Added dynamic health-gauge coloring (green / amber / red) and severity-weighted DTC penalties.
  - Made `Mark resolved` immediately update active fault counts, repair budgets, and Health Score.
  - Fixed `runScan()` cancellation/double-click guard and `#/systems?item=N` deep linking.
  - Escaped all rendered dynamic strings (`esc()`) against XSS/attribute breakage.
  - Added full `@media print` light-theme report styles, real PWA icons (`192x192`, `512x512`, maskable `512x512`), v2 Service Worker cache cleanup, and safer Cloudflare `_headers`.

## Run locally

Serve the directory over HTTP (`https://` or `http://localhost` is required for Web Bluetooth, Web Serial, and Service Workers):

```bash
cd car-buddy
python3 -m http.server 8000
```

Open http://localhost:8000.

## Deploy to Cloudflare Pages (zero cost)

- **Framework preset**: None
- **Build command**: (leave empty)
- **Build output directory**: `car-buddy` (or `/` if repository root contains `index.html`)
- **Custom domain**: `car-buddy.anchit-tandon.com`

## Hardware compatibility & safety boundaries

- Web Bluetooth requires a Chromium-based browser on desktop or Android over HTTPS. iOS Safari does not expose Web Bluetooth; use a compatible BLE browser wrapper or desktop Chrome via USB Serial.
- Verify live RPM and voltage against your cluster before trusting live diagnostics.
- Never operate the telemetry screen while driving.
- Clearing DTCs (Mode 04) is disabled outside live sessions and includes an explicit confirmation warning because it erases freeze-frame data and resets emissions readiness monitors.
- Diagnostic scores and INR cost ranges are advisory estimates, not OEM-certified appraisals.
