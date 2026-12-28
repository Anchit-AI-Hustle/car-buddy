# Car Buddy (car-buddy.anchit-tandon.com)

Zero-cost, local-first OBD-II vehicle diagnostics, live telemetry studio, and repair optimizer built with Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide React, and IndexedDB.

## Features
- **Web Bluetooth (BLE 4.0+) Engine:** Direct GATT UART support for Vgate iCar Pro BLE 4.0, Veepeak OBDCheck BLE / BLE+, OBDLink CX, and Vgate vLinker MC+ (`FFF0`, `FFE0`, `18F0`, and custom vLinker UART UUIDs).
- **Web Serial Fallback:** Wired USB ELM327 support at 38400 / 115200 baud.
- **Physics-Coupled Live Simulator:** 4 built-in scenarios (`Healthy Optimal Car`, `Fuel & Vacuum Leak Fault`, `Overheating & Alternator Drop`, `Misfire & Catalyst Warning`) speaking genuine ELM327 hex responses.
- **10-Subsystem Health Rubric & Repair Optimizer:** Scores all 10 vehicle subsystems (0-100) including the interactive 60-Second Mechanical Inspection Checklist, with 120+ DTCs mapped to Indian service cost ranges (INR).
- **7 Native Routes:** `/` (Command Center), `/scan` (Deep Scanner), `/systems` (10 Subsystems & Mechanical Checklist), `/repairs` (Repair Queue & Guarded Mode 04 Clear), `/live` (Real-Time Telemetry Studio & CSV Trip Logger), `/garage` (Vehicle Profile, Historical Health Trend, Side-by-Side Diff & Printable Certificate), and `/setup` (Browser Capability Checker, 5-Step Hardware Guide & Raw ELM327 AT Terminal).

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000` and switch between all 4 Live Simulator presets.

## Zero-Cost Deployment to Cloudflare Pages (`car-buddy.anchit-tandon.com`)
1. Build and verify static output (`out/`):
   ```bash
   npm run build
   ```
2. Push to GitHub:
   ```bash
   git init && git add . && git commit -m "Initial Car Buddy v1"
   gh repo create car-buddy --public --source=. --push
   ```
3. Connect Cloudflare Pages (Free Tier):
   - Go to **Workers & Pages -> Create -> Pages -> Connect to Git** and select `car-buddy`.
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
4. Attach Custom Domain:
   - Open **Custom domains -> Set up a custom domain** and enter `car-buddy.anchit-tandon.com`.
   - Cloudflare provisions the CNAME and automatic HTTPS/SSL required for Web Bluetooth.
