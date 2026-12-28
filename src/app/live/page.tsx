"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Circle,
  Download,
  Pause,
  Play,
  Square,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCarBuddy } from "@/context/CarBuddyContext";

interface ChartToggleState {
  rpmLoad: boolean;
  thermal: boolean;
  fuelTrims: boolean;
  voltage: boolean;
}

export default function LiveTelemetryPage() {
  const {
    telemetryHistory,
    report,
    isPolling,
    setIsPolling,
    isRecordingTrip,
    tripLogCount,
    startTripRecording,
    stopAndExportTripCsv,
  } = useCarBuddy();

  const [visibleCharts, setVisibleCharts] = useState<ChartToggleState>({
    rpmLoad: true,
    thermal: true,
    fuelTrims: true,
    voltage: true,
  });

  const toggleChart = (key: keyof ChartToggleState) => {
    setVisibleCharts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const chartData = telemetryHistory;

  return (
    <div className="space-y-6">
      {/* Passenger-Only Safety Banner */}
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Passenger-Only Telemetry Notice:</strong> Never operate or
          stare at live telemetry graphs while driving. Use a passenger or mount
          your phone and review exported CSV trip logs after parking safely.
        </span>
      </div>

      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            Real-Time Telemetry Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Rolling 60-sample high-frequency sensor stream with CSV trip logging
            for offline analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPolling(!isPolling)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700"
          >
            {isPolling ? (
              <>
                <Pause className="w-3.5 h-3.5 text-amber-400" />
                Pause Stream
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                Resume Stream
              </>
            )}
          </button>

          {!isRecordingTrip ? (
            <button
              type="button"
              onClick={startTripRecording}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              <Circle className="w-3 h-3 fill-current" />
              Record Trip Log (CSV)
            </button>
          ) : (
            <button
              type="button"
              onClick={stopAndExportTripCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop & Export CSV ({tripLogCount} rows)
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Toggleable Sensor Graph Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400 mr-1">Visible Graphs:</span>
        {(
          [
            { key: "rpmLoad", label: "RPM & Engine Load" },
            { key: "thermal", label: "Coolant & Intake Temp" },
            { key: "fuelTrims", label: "Short & Long Fuel Trims" },
            { key: "voltage", label: "Charging Voltage" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => toggleChart(opt.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              visibleCharts[opt.key]
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                : "bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 4 Live Rolling Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleCharts.rpmLoad && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Engine RPM & Calculated Load
              </h2>
              <span className="font-mono tabular-nums text-xs text-emerald-300">
                {Math.round(report.sensors["010C"]?.value ?? 0)} rpm |{" "}
                {(report.sensors["0104"]?.value ?? 0).toFixed(1)}%
              </span>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                  <YAxis yAxisId="left" stroke="#10b981" fontSize={10} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    stroke="#38bdf8"
                    fontSize={10}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="rpm"
                    name="RPM"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="load"
                    name="Load (%)"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {visibleCharts.thermal && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Coolant & Intake Air Temperature (C)
              </h2>
              <span className="font-mono tabular-nums text-xs text-amber-300">
                ECT {(report.sensors["0105"]?.value ?? 0).toFixed(1)}C | IAT{" "}
                {(report.sensors["010F"]?.value ?? 0).toFixed(1)}C
              </span>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                  <YAxis domain={[0, 130]} stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    type="monotone"
                    dataKey="coolant"
                    name="Coolant (C)"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="iat"
                    name="Intake Air (C)"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {visibleCharts.fuelTrims && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Short-Term & Long-Term Fuel Trims (%)
              </h2>
              <span className="font-mono tabular-nums text-xs text-sky-300">
                STFT {(report.sensors["0106"]?.value ?? 0).toFixed(1)}% | LTFT{" "}
                {(report.sensors["0107"]?.value ?? 0).toFixed(1)}%
              </span>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                  <YAxis domain={[-25, 25]} stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    type="monotone"
                    dataKey="stft"
                    name="STFT B1 (%)"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ltft"
                    name="LTFT B1 (%)"
                    stroke="#a855f7"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {visibleCharts.voltage && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Charging & Control Module Voltage (V)
              </h2>
              <span className="font-mono tabular-nums text-xs text-emerald-300">
                {(report.sensors["0142"]?.value ?? 0).toFixed(2)} V
              </span>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                  <YAxis domain={[10.5, 15.5]} stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    type="monotone"
                    dataKey="voltage"
                    name="ECU Voltage (V)"
                    stroke="#facc15"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
