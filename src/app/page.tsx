"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bluetooth,
  Cpu,
  Flame,
  Gauge,
  ScanSearch,
  ShieldCheck,
  Thermometer,
  Usb,
  Wrench,
  Zap,
} from "lucide-react";
import { useCarBuddy } from "@/context/CarBuddyContext";
import {
  ScoreGauge,
  getStatusBadgeClasses,
  getStatusColor,
} from "@/components/ScoreGauge";

export default function CommandCenterPage() {
  const {
    connectionStatus,
    transportType,
    connectionError,
    report,
    vehicleProfile,
    connectBle,
    connectSerial,
    disconnect,
  } = useCarBuddy();

  const rpm = report.sensors["010C"]?.value;
  const coolant = report.sensors["0105"]?.value;
  const voltage = report.sensors["0142"]?.value;
  const load = report.sensors["0104"]?.value;
  const stft = report.sensors["0106"]?.value;
  const ltft = report.sensors["0107"]?.value;
  const combinedTrim =
    stft !== null && stft !== undefined && ltft !== null && ltft !== undefined
      ? stft + ltft
      : null;

  const topRepairs = report.repairs.slice(0, 3);
  const scanTimeText = new Date(report.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const kpiCards = [
    {
      label: "Engine RPM",
      value: rpm !== null && rpm !== undefined ? `${Math.round(rpm)}` : "--",
      unit: "rpm",
      sub: "Normal idle: 650-950",
      icon: Gauge,
      warn: rpm !== null && rpm !== undefined && rpm > 4500,
    },
    {
      label: "Coolant Temp",
      value: coolant !== null && coolant !== undefined ? `${coolant.toFixed(1)}` : "--",
      unit: "C",
      sub: "Normal: 75-100C",
      icon: Thermometer,
      warn: coolant !== null && coolant !== undefined && coolant >= 104,
    },
    {
      label: "Alternator Voltage",
      value: voltage !== null && voltage !== undefined ? `${voltage.toFixed(2)}` : "--",
      unit: "V",
      sub: "Running: 13.4-14.7V",
      icon: Zap,
      warn: voltage !== null && voltage !== undefined && voltage < 12.6,
    },
    {
      label: "Engine Load",
      value: load !== null && load !== undefined ? `${load.toFixed(1)}` : "--",
      unit: "%",
      sub: "Calculated airflow load",
      icon: Cpu,
      warn: load !== null && load !== undefined && load > 85,
    },
    {
      label: "Combined Fuel Trim",
      value:
        combinedTrim !== null
          ? `${combinedTrim > 0 ? "+" : ""}${combinedTrim.toFixed(1)}`
          : "--",
      unit: "%",
      sub: `STFT ${stft?.toFixed(1) ?? "--"}% / LTFT ${ltft?.toFixed(1) ?? "--"}%`,
      icon: Flame,
      warn: combinedTrim !== null && Math.abs(combinedTrim) >= 15,
    },
    {
      label: "Active Faults",
      value: `${report.dtcs.length}`,
      unit: "DTCs",
      sub: report.readiness.milOn ? "MIL Lamp: ON" : "MIL Lamp: OFF",
      icon: AlertTriangle,
      warn: report.dtcs.length > 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Connection Error Banner */}
      {connectionError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-rose-100">Connection Notice</div>
              <p className="text-xs mt-0.5 text-rose-200/90 leading-relaxed">
                {connectionError}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 sm:pl-0">
            <Link
              href="/setup"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
            >
              Wi-Fi OBD / Setup
            </Link>
            <Link
              href="/get"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-700 font-semibold text-xs"
            >
              Get iOS / Android App
            </Link>
          </div>
        </div>
      )}

      {/* Top Priority Repair Alerts Banner */}
      {topRepairs.length > 0 && (
        <div className="rounded-2xl border border-rose-500/35 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-900 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                  Priority Repair Alerts ({report.repairs.length})
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-rose-500/20 text-rose-200 border border-rose-500/30">
                  Top: {topRepairs[0].severity}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-100 mt-1">
                {topRepairs[0].title}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {topRepairs[0].safetyVerdict} ({topRepairs[0].estimatedCostINR})
              </p>
            </div>
          </div>
          <Link
            href="/repairs"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-semibold text-xs shrink-0 transition-colors"
          >
            Open Repair Queue
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Hero Row: Efficiency Gauge + Vehicle Identity + Quick Connect Switcher */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Hero Gauge + Identity */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
          <ScoreGauge
            score={report.overallScore}
            status={report.overallStatus}
            size={196}
            label="Overall Health"
          />

          <div className="flex-1 w-full space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-50">
                  {vehicleProfile.nickname}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  {report.vin.valid ? `${report.vin.year} ${report.vin.make} (${report.vin.region})` : `${vehicleProfile.year} ${vehicleProfile.make} ${vehicleProfile.model}`}
                </p>
              </div>
              <Link
                href="/scan"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-colors shrink-0"
              >
                <ScanSearch className="w-3.5 h-3.5" />
                Deep Scan
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3">
                <div className="text-slate-500">VIN (Mode 0902)</div>
                <div className="font-mono font-semibold text-slate-200 mt-0.5 truncate">
                  {report.vin.valid ? report.vin.vin : "Connect car to read"}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3">
                <div className="text-slate-500">OBD-II Protocol</div>
                <div className="font-mono font-semibold text-slate-200 mt-0.5 truncate">
                  {report.protocol}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3">
                <div className="text-slate-500">Odometer</div>
                <div className="font-mono tabular-nums font-semibold text-slate-200 mt-0.5">
                  {vehicleProfile.odometerKm.toLocaleString()} km
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3">
                <div className="text-slate-500">Last Telemetry Tick</div>
                <div className="font-mono tabular-nums font-semibold text-slate-200 mt-0.5">
                  {scanTimeText}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Real Hardware Connection Panel */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Real OBD-II Hardware Connection
              </h2>
              {connectionStatus === "connected" && (
                <button
                  type="button"
                  onClick={() => void disconnect()}
                  className="text-xs text-slate-400 hover:text-rose-300 transition-colors"
                >
                  Disconnect
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Plug a BLE 4.0+ ELM327 adapter (Vgate iCar Pro BLE / Veepeak BLE)
              into your {vehicleProfile.nickname} OBD-II port, turn ignition ON, and connect.
              Zero simulated data is ever shown.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void connectBle()}
              className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs font-semibold border transition-colors ${
                transportType === "ble"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border-emerald-500/40"
              }`}
            >
              <Bluetooth className="w-4 h-4" />
              Connect Bluetooth (BLE)
            </button>
            <button
              type="button"
              onClick={() => void connectSerial(38400)}
              className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs font-semibold border transition-colors ${
                transportType === "serial"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-950 hover:bg-slate-800 text-slate-100 border-slate-700"
              }`}
            >
              <Usb className="w-4 h-4" />
              USB Serial (38400)
            </button>
          </div>

          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3 text-xs text-slate-400 space-y-1">
            <div className="font-semibold text-slate-200">
              {connectionStatus === "connected"
                ? "Live ECU Stream Active"
                : "Waiting for Vehicle ECU"}
            </div>
            <p className="text-[11px] leading-relaxed">
              {connectionStatus === "connected"
                ? "Reading verified hex frames directly from your car over ISO 15765-4 CAN."
                : "All gauges, VIN, DTCs, and scores stay blank until a real OBD-II adapter completes handshake."}
            </p>
          </div>
        </div>
      </div>

      {/* 6 Live KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-4 transition-colors ${
                card.warn
                  ? "border-rose-500/40 bg-rose-950/20"
                  : "border-slate-800 bg-slate-900/60"
              }`}
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium truncate">{card.label}</span>
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    card.warn ? "text-rose-400" : "text-emerald-400"
                  }`}
                />
              </div>
              <div className="mt-2 flex items-baseline gap-1 font-mono tabular-nums">
                <span
                  className={`text-2xl font-bold ${
                    card.warn ? "text-rose-300" : "text-slate-50"
                  }`}
                >
                  {card.value}
                </span>
                <span className="text-xs text-slate-400">{card.unit}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500 truncate">
                {card.sub}
              </div>
            </div>
          );
        })}
      </section>

      {/* 10-Subsystem Health Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              10-Subsystem Vehicle Health Grid
            </h2>
            <p className="text-xs text-slate-400">
              Click any subsystem to inspect live sensor bounds, plain-English
              explanations, and linked repairs.
            </p>
          </div>
          <Link
            href="/systems"
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
          >
            Full Breakdown
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {report.subsystems.map((sub) => {
            const barColor = getStatusColor(sub.status);
            return (
              <Link
                key={sub.id}
                href={`/systems?tab=${sub.id}`}
                className="group rounded-2xl border border-slate-800 hover:border-slate-600 bg-slate-900/60 p-4 flex flex-col justify-between gap-3 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors leading-snug">
                    {sub.shortName}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${getStatusBadgeClasses(
                      sub.status
                    )}`}
                  >
                    {sub.status}
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-2xl font-bold font-mono tabular-nums text-slate-50">
                      {sub.score}
                      <span className="text-xs text-slate-500 font-normal">
                        /100
                      </span>
                    </span>
                    {sub.dtcCodes.length > 0 ? (
                      <span className="text-[11px] font-mono text-rose-300">
                        {sub.dtcCodes.join(", ")}
                      </span>
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-emerald-500/70" />
                    )}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${sub.score}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 line-clamp-2">
                    {sub.summary}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
