"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  Save,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useCarBuddy } from "@/context/CarBuddyContext";
import { PID_DEFINITIONS } from "@/lib/obd/elm327";

export default function DeepScannerPage() {
  const {
    connectionStatus,
    connectionError,
    report,
    isScanning,
    scanStages,
    runFullScan,
    saveCurrentSnapshot,
    connectBle,
  } = useCarBuddy();

  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const completedStages = scanStages.filter((s) => s.status === "done").length;
  const progressPct = Math.round((completedStages / scanStages.length) * 100);

  const handleSaveSnapshot = async () => {
    const snap = await saveCurrentSnapshot();
    setSavedNotice(`Saved snapshot "${snap.label}" to local Garage history.`);
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(report, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `car-buddy-diagnostic-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50">
            Full-System Deep Scanner
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Runs the full 6-stage ELM327 handshake, PID bitmap sweep, Mode 03/07/0A
            DTC scan, emissions readiness check, and 10-subsystem scoring rubric.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isScanning || connectionStatus !== "connected"}
            onClick={() => void runFullScan()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs transition-colors"
          >
            {isScanning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ScanSearch className="w-4 h-4" />
            )}
            {isScanning ? "Scanning Vehicle..." : "Run Complete Vehicle Scan"}
          </button>

          <button
            type="button"
            onClick={() => void handleSaveSnapshot()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium border border-slate-700"
          >
            <Save className="w-3.5 h-3.5" />
            Save Scan Snapshot
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF
          </button>
        </div>
      </div>

      {connectionStatus !== "connected" && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-xs text-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="font-semibold text-amber-100">
              {connectionError ||
                "Connect a BLE 4.0+ ELM327 adapter, USB Serial cable, or Wi-Fi OBD Bridge before running a deep ECU scan."}
            </div>
            <div className="text-[11px] text-amber-200/80">
              Not seeing &ldquo;my car&rdquo;? Disconnect it in Phone Bluetooth Settings first, or try Filtered Scan. On Chrome/Safari for iOS? Open{" "}
              <a href="/get/" className="underline text-emerald-300 font-semibold">
                /get
              </a>{" "}
              for the iOS/Android app &amp; Bluefy BLE launcher.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void connectBle({ mode: "all" })}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
            >
              Connect Car (All BLE)
            </button>
            <button
              type="button"
              onClick={() =>
                void connectBle({ mode: "name_filter", namePrefix: "my car" })
              }
              className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 font-semibold text-xs"
            >
              Find &ldquo;my car&rdquo;
            </button>
            <a
              href="/get/"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-700 font-semibold text-xs"
            >
              iOS / Android App
            </a>
          </div>
        </div>
      )}

      {savedNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {savedNotice}
        </div>
      )}

      {/* 6-Stage Animated Scan Progress */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            6-Stage Diagnostic Workflow
          </h2>
          <span className="font-mono tabular-nums text-xs text-emerald-300">
            {progressPct}% Complete
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {scanStages.map((stage) => (
            <div
              key={stage.id}
              className={`rounded-xl border p-3.5 transition-colors ${
                stage.status === "done"
                  ? "border-emerald-500/35 bg-emerald-500/10"
                  : stage.status === "active"
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "border-slate-800 bg-slate-950/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  {stage.id}. {stage.label}
                </span>
                {stage.status === "done" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : stage.status === "active" ? (
                  <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-700" />
                )}
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-1.5">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Fault Codes + Readiness Monitors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Active DTCs */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Fault Code Sweep (Modes 03 / 07 / 0A)
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {report.dtcs.length} code(s)
            </span>
          </div>

          {report.dtcs.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3 text-xs text-emerald-200">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              No confirmed, pending, or permanent fault codes detected in the ECU.
            </div>
          ) : (
            <div className="space-y-2.5">
              {report.dtcs.map((dtc, idx) => (
                <div
                  key={`${dtc.code}-${dtc.category}-${idx}`}
                  className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      <span className="font-mono font-bold text-rose-200 text-sm">
                        {dtc.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                        {dtc.category}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-rose-300">
                      {dtc.severity}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-100 mt-1">
                    {dtc.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {dtc.symptoms}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Emissions Readiness Monitors */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Emissions & Readiness Monitors (Mode 0101)
            </h2>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono border ${
                report.readiness.milOn
                  ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              }`}
            >
              MIL: {report.readiness.milOn ? "ON" : "OFF"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {report.readiness.monitors.map((mon) => (
              <div
                key={mon.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 flex items-center justify-between text-xs"
              >
                <span className="text-slate-300 truncate">{mon.name}</span>
                {!mon.supported ? (
                  <span className="text-[11px] font-mono text-slate-500">N/A</span>
                ) : mon.complete ? (
                  <span className="text-[11px] font-mono text-emerald-400">
                    READY
                  </span>
                ) : (
                  <span className="text-[11px] font-mono text-amber-400">
                    INCOMPLETE
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Complete Sensor Inventory Table */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Complete OBD-II Sensor Inventory ({PID_DEFINITIONS.length} PIDs Probed)
            </h2>
            <p className="text-xs text-slate-400">
              Raw hex response, decoded metric, normal factory bounds, and live
              pass/warn/fail evaluation.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[11px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">PID</th>
                <th className="px-4 py-3">Sensor Name</th>
                <th className="px-4 py-3">Supported</th>
                <th className="px-4 py-3">Raw Hex</th>
                <th className="px-4 py-3 text-right">Decoded Value</th>
                <th className="px-4 py-3 text-right">Normal Range</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {PID_DEFINITIONS.map((def) => {
                const reading = report.sensors[def.pid];
                const status = reading?.status ?? "unsupported";
                const badgeClass =
                  status === "pass"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : status === "warn"
                    ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    : status === "fail"
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : "bg-slate-800 text-slate-400 border-slate-700";

                return (
                  <tr
                    key={def.pid}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-slate-300">
                      {def.pid}
                    </td>
                    <td className="px-4 py-3 text-slate-200 font-medium">
                      {def.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400">
                      {reading?.supported ? "Yes" : "No"}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400">
                      {reading?.rawHex ?? "--"}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right font-semibold text-slate-100">
                      {reading?.value !== null && reading?.value !== undefined
                        ? `${reading.value} ${def.unit}`
                        : "--"}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-400">
                      {def.normalMin} to {def.normalMax} {def.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${badgeClass}`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
