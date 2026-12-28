"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Car,
  CheckCircle2,
  GitCompare,
  Printer,
  Save,
  Trash2,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCarBuddy } from "@/context/CarBuddyContext";
import { SUBSYSTEM_METADATA } from "@/lib/obd/diagnosticEngine";
import { VehicleProfile } from "@/lib/obd/types";

export default function GaragePage() {
  const {
    vehicleProfile,
    updateVehicleProfile,
    scanHistory,
    saveCurrentSnapshot,
    removeScanSnapshot,
    report,
  } = useCarBuddy();

  const [form, setForm] = useState<VehicleProfile>(vehicleProfile);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string>("");

  useEffect(() => {
    setForm(vehicleProfile);
  }, [vehicleProfile]);

  const latestScan = scanHistory[0] ?? null;
  const baselineScan = useMemo(() => {
    if (scanHistory.length < 2) return null;
    return (
      scanHistory.find((s) => s.id === compareId) ?? scanHistory[1] ?? null
    );
  }, [compareId, scanHistory]);

  const trendData = useMemo(() => {
    return [...scanHistory]
      .reverse()
      .map((snap) => ({
        date: new Date(snap.timestamp).toLocaleDateString([], {
          month: "short",
          day: "numeric",
        }),
        label: snap.label,
        score: snap.overallScore,
      }));
  }, [scanHistory]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateVehicleProfile(form);
    setSavedMsg("Vehicle details saved to local IndexedDB garage.");
    setTimeout(() => setSavedMsg(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2">
            <Car className="w-5 h-5 text-emerald-400" />
            Garage, History & Printable Health Certificate
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your car profile, track historical efficiency scores, diff
            past scans, and print a mechanic-ready certificate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void saveCurrentSnapshot()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700"
          >
            <Save className="w-3.5 h-3.5" />
            Snapshot Current Scan
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
          >
            <Printer className="w-4 h-4" />
            Print Full Vehicle Health Certificate
          </button>
        </div>
      </div>

      {/* Vehicle Profile Editor + Historical Health Trend */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-100">
            Vehicle Details (Local-First IndexedDB)
          </h2>

          {savedMsg && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {savedMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Nickname</span>
              <input
                type="text"
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Registration</span>
              <input
                type="text"
                value={form.registration}
                onChange={(e) =>
                  setForm({ ...form, registration: e.target.value })
                }
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-slate-400">VIN (17-Character)</span>
              <input
                type="text"
                value={form.vin}
                onChange={(e) =>
                  setForm({ ...form, vin: e.target.value.toUpperCase() })
                }
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Make</span>
              <input
                type="text"
                value={form.make}
                onChange={(e) => setForm({ ...form, make: e.target.value })}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Model</span>
              <input
                type="text"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Year</span>
              <input
                type="text"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Fuel Type</span>
              <select
                value={form.fuelType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    fuelType: e.target.value as VehicleProfile["fuelType"],
                  })
                }
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
                <option value="EV">EV</option>
              </select>
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-slate-400">Odometer (km)</span>
              <input
                type="number"
                value={form.odometerKm}
                onChange={(e) =>
                  setForm({
                    ...form,
                    odometerKm: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            Save Vehicle Profile
          </button>
        </form>

        {/* Historical Health Score Trend */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Historical Health Score Trend ({scanHistory.length} Saved Scans)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Save snapshots before and after repairs to verify score recovery.
            </p>
          </div>

          {trendData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
              No saved scan snapshots yet. Click &quot;Snapshot Current Scan&quot;
              above (or in /scan) to start tracking vehicle health history.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Overall Score"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#10b981" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Side-by-Side Scan Diff */}
      {latestScan && baselineScan && (
        <section className="no-print rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Side-by-Side Scan Diff (Latest vs Previous)
              </h2>
            </div>

            <select
              aria-label="Compare against previous scan"
              value={baselineScan.id}
              onChange={(e) => setCompareId(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-200"
            >
              {scanHistory.slice(1).map((snap) => (
                <option key={snap.id} value={snap.id}>
                  Compare vs: {snap.label} (
                  {new Date(snap.timestamp).toLocaleTimeString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {SUBSYSTEM_METADATA.map((sub) => {
              const latestVal = latestScan.subsystemScores[sub.id] ?? 0;
              const prevVal = baselineScan.subsystemScores[sub.id] ?? 0;
              const delta = latestVal - prevVal;
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs space-y-1"
                >
                  <div className="text-slate-400 truncate">{sub.shortName}</div>
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-200 font-bold">
                      {prevVal} -&gt; {latestVal}
                    </span>
                    <span
                      className={`inline-flex items-center text-[11px] font-semibold ${
                        delta > 0
                          ? "text-emerald-400"
                          : delta < 0
                          ? "text-rose-400"
                          : "text-slate-500"
                      }`}
                    >
                      {delta > 0 && <ArrowUpRight className="w-3 h-3" />}
                      {delta < 0 && <ArrowDownRight className="w-3 h-3" />}
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Past Scan Archive */}
      <section className="no-print rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">
            Past Scan Archive
          </h2>
        </div>

        {scanHistory.length === 0 ? (
          <div className="p-6 text-xs text-slate-400">
            No archived scans stored locally yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Date / Time</th>
                  <th className="px-4 py-3">Label</th>
                  <th className="px-4 py-3">Odometer</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3">DTCs</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {scanHistory.map((snap) => (
                  <tr key={snap.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {new Date(snap.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-slate-100 font-medium">
                      {snap.label}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-400">
                      {snap.odometerKm.toLocaleString()} km
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right font-bold text-emerald-300">
                      {snap.overallScore}/100
                    </td>
                    <td className="px-4 py-3 font-mono text-rose-300">
                      {snap.activeDtcCodes.length > 0
                        ? snap.activeDtcCodes.join(", ")
                        : "None"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void removeScanSnapshot(snap.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        aria-label="Delete snapshot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Printable Full Vehicle Health Certificate */}
      <section className="print-card rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Car Buddy Diagnostic Certificate
            </div>
            <h2 className="text-xl font-bold text-slate-50 mt-0.5">
              Full Vehicle Health Report: {vehicleProfile.make}{" "}
              {vehicleProfile.model} ({vehicleProfile.year})
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              VIN: {vehicleProfile.vin} | Reg: {vehicleProfile.registration} |
              Odometer: {vehicleProfile.odometerKm.toLocaleString()} km
            </p>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-3xl font-bold text-emerald-400">
              {report.overallScore}/100
            </div>
            <div className="text-xs text-slate-400">
              Status: {report.overallStatus}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          {report.subsystems.map((sub) => (
            <div
              key={sub.id}
              className="rounded-xl border border-slate-800 p-3 space-y-1"
            >
              <div className="font-semibold text-slate-200">{sub.shortName}</div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-50">
                {sub.score}/100
              </div>
              <div className="text-[11px] text-slate-400">{sub.status}</div>
            </div>
          ))}
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-slate-100">
            Active Fault Codes & Recommended Repairs ({report.repairs.length})
          </div>
          {report.repairs.length === 0 ? (
            <p className="text-slate-400">
              No active faults or overdue mechanical items at time of inspection.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {report.repairs.map((r) => (
                <li
                  key={r.id}
                  className="rounded-lg border border-slate-800 px-3 py-2 flex flex-wrap justify-between gap-2"
                >
                  <span className="font-medium text-slate-200">
                    [{r.severity}] {r.title}
                  </span>
                  <span className="font-mono text-slate-400">
                    {r.estimatedCostINR}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
