"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bluetooth,
  Car,
  Cpu,
  Gauge,
  ScanSearch,
  Settings2,
  Wrench,
  Zap,
} from "lucide-react";
import { useCarBuddy } from "@/context/CarBuddyContext";
import { SIMULATOR_PRESETS } from "@/lib/obd/transports/simulatorTransport";
import { SimulatorPresetId } from "@/lib/obd/types";

const NAV_ITEMS = [
  { href: "/", label: "Command", fullLabel: "Command Center", icon: Gauge },
  { href: "/scan", label: "Scan", fullLabel: "Deep Scanner", icon: ScanSearch },
  { href: "/systems", label: "Systems", fullLabel: "10 Subsystems", icon: Cpu },
  { href: "/repairs", label: "Repairs", fullLabel: "Repair Queue", icon: Wrench },
  { href: "/live", label: "Live", fullLabel: "Telemetry Studio", icon: Activity },
  { href: "/garage", label: "Garage", fullLabel: "Garage & History", icon: Car },
  { href: "/setup", label: "Setup", fullLabel: "Hardware & AT", icon: Settings2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    connectionStatus,
    transportType,
    protocol,
    vin,
    report,
    simulatorPreset,
    connectBle,
    switchSimulatorPreset,
  } = useCarBuddy();

  // Register offline Service Worker for basement parking usage
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  const rpm = report.sensors["010C"]?.value;
  const voltage = report.sensors["0142"]?.value;
  const activeRepairsCount = report.repairs.length;

  const isNavActive = (href: string) => {
    const cleanPath = pathname.replace(/\/$/, "") || "/";
    const cleanHref = href.replace(/\/$/, "") || "/";
    return cleanPath === cleanHref;
  };

  const statusBadgeClass =
    connectionStatus === "connected"
      ? transportType === "simulator"
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : "bg-rose-500/15 text-rose-300 border-rose-500/30";

  const statusLabel =
    connectionStatus === "connected"
      ? transportType === "simulator"
        ? "Simulator Active"
        : transportType === "ble"
        ? "BLE Connected"
        : "USB Serial"
      : connectionStatus === "connecting"
      ? "Connecting..."
      : "Offline";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-slate-950/95 z-30">
        <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold tracking-tight text-slate-50 text-base">
              Car Buddy
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              OBD-II Cockpit v2.0
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.fullLabel}
                </span>
                {item.href === "/repairs" && activeRepairsCount > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-mono rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {activeRepairsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
            Simulator Preset
          </div>
          <select
            aria-label="Select Simulator Preset"
            value={simulatorPreset}
            onChange={(e) =>
              void switchSimulatorPreset(e.target.value as SimulatorPresetId)
            }
            className="w-full rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            {SIMULATOR_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <div className="text-[11px] text-slate-500 font-mono truncate">
            car-buddy.anchit-tandon.com
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Live Connection Status Bar */}
        <header className="no-print sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusBadgeClass}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                {statusLabel}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                VIN: <strong className="text-slate-200">{vin.vin}</strong>
              </span>
              <span className="hidden xl:inline-flex items-center text-xs font-mono text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                {protocol}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 font-mono tabular-nums text-xs">
                <span className="text-slate-400">
                  RPM{" "}
                  <strong className="text-slate-100">
                    {rpm !== null && rpm !== undefined ? Math.round(rpm) : "--"}
                  </strong>
                </span>
                <span className="text-slate-700">|</span>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-400" />
                  <strong
                    className={
                      voltage !== null && voltage !== undefined && voltage < 12.6
                        ? "text-rose-400"
                        : "text-emerald-300"
                    }
                  >
                    {voltage !== null && voltage !== undefined
                      ? `${voltage.toFixed(1)}V`
                      : "--"}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => void connectBle()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Connect Car</span>
                <span className="sm:hidden">BLE</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 py-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="grid grid-cols-7 gap-0.5 px-1 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium transition-colors ${
                  active ? "text-emerald-400 bg-emerald-500/10" : "text-slate-400"
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
