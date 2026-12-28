"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Wrench,
} from "lucide-react";
import { useCarBuddy } from "@/context/CarBuddyContext";
import {
  getStatusBadgeClasses,
  getStatusColor,
} from "@/components/ScoreGauge";
import {
  MechanicalCheckItem,
  MechanicalStatus,
  SensorReading,
  SubsystemId,
} from "@/lib/obd/types";

function SensorRangeBar({ sensor }: { sensor: SensorReading }) {
  const span = sensor.max - sensor.min || 1;
  const normalStartPct = Math.max(
    0,
    Math.min(100, ((sensor.normalMin - sensor.min) / span) * 100)
  );
  const normalEndPct = Math.max(
    normalStartPct,
    Math.min(100, ((sensor.normalMax - sensor.min) / span) * 100)
  );
  const valuePct =
    sensor.value !== null
      ? Math.max(0, Math.min(100, ((sensor.value - sensor.min) / span) * 100))
      : 0;

  const dotColor =
    sensor.status === "pass"
      ? "bg-emerald-400 border-emerald-200"
      : sensor.status === "warn"
      ? "bg-amber-400 border-amber-200"
      : "bg-rose-500 border-rose-200";

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-100">
            {sensor.name}
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            PID {sensor.pid} | Normal: {sensor.normalMin} to {sensor.normalMax}{" "}
            {sensor.unit}
          </div>
        </div>
        <div className="text-right font-mono tabular-nums">
          <div className="text-base font-bold text-slate-50">
            {sensor.value !== null ? `${sensor.value} ${sensor.unit}` : "N/A"}
          </div>
          <span
            className={`text-[10px] uppercase font-semibold ${
              sensor.status === "pass"
                ? "text-emerald-400"
                : sensor.status === "warn"
                ? "text-amber-400"
                : sensor.status === "fail"
                ? "text-rose-400"
                : "text-slate-500"
            }`}
          >
            {sensor.status}
          </span>
        </div>
      </div>

      {/* Visual Range Bar */}
      <div className="relative h-2.5 rounded-full bg-slate-800 overflow-visible">
        <div
          className="absolute top-0 bottom-0 rounded-full bg-emerald-500/35 border border-emerald-500/50"
          style={{
            left: `${normalStartPct}%`,
            width: `${Math.max(4, normalEndPct - normalStartPct)}%`,
          }}
        />
        {sensor.value !== null && (
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 shadow ${dotColor}`}
            style={{ left: `${valuePct}%` }}
          />
        )}
      </div>

      <div className="flex justify-between text-[10px] font-mono text-slate-500">
        <span>
          {sensor.min} {sensor.unit}
        </span>
        <span>
          {sensor.max} {sensor.unit}
        </span>
      </div>
    </div>
  );
}

function SystemsPageContent() {
  const searchParams = useSearchParams();
  const {
    report,
    mechanicalChecks,
    updateMechanicalCheck,
    vehicleProfile,
  } = useCarBuddy();

  const initialTab =
    (searchParams.get("tab") as SubsystemId | null) ?? "engine_core";
  const [selectedId, setSelectedId] = useState<SubsystemId>(initialTab);

  useEffect(() => {
    const paramTab = searchParams.get("tab") as SubsystemId | null;
    if (paramTab && report.subsystems.some((s) => s.id === paramTab)) {
      setSelectedId(paramTab);
    }
  }, [searchParams, report.subsystems]);

  const activeSub =
    report.subsystems.find((s) => s.id === selectedId) ?? report.subsystems[0];
  const linkedRepairs = report.repairs.filter(
    (r) => r.subsystem === activeSub.id
  );

  const handleMechanicalStatusChange = (
    item: MechanicalCheckItem,
    nextStatus: MechanicalStatus
  ) => {
    void updateMechanicalCheck({
      ...item,
      status: nextStatus,
      lastCheckedKm: vehicleProfile.odometerKm,
      lastCheckedDate: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-50">
          Part-by-Part & Subsystem Analysis
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Inspect all 10 vehicle subsystems, live sensor threshold bars, and the
          interactive 60-Second Mechanical Inspection Checklist.
        </p>
      </div>

      {/* Filterable Subsystem Tabs */}
      <div className="flex flex-wrap gap-2">
        {report.subsystems.map((sub) => {
          const active = sub.id === activeSub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSelectedId(sub.id)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors flex items-center gap-2 ${
                active
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                  : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-100"
              }`}
            >
              <span>{sub.shortName}</span>
              <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-200">
                {sub.score}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Subsystem Deep Dive Card */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-slate-50">
                {activeSub.name}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClasses(
                  activeSub.status
                )}`}
              >
                {activeSub.status}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1.5 flex items-start gap-1.5">
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>{activeSub.explanation}</span>
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="text-3xl font-bold font-mono tabular-nums text-slate-50">
              {activeSub.score}
              <span className="text-sm text-slate-500 font-normal">/100</span>
            </div>
            <div className="w-36 h-2 rounded-full bg-slate-800 mt-1.5 overflow-hidden ml-auto">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${activeSub.score}%`,
                  backgroundColor: getStatusColor(activeSub.status),
                }}
              />
            </div>
          </div>
        </div>

        {/* Detected Anomalies */}
        {activeSub.anomalies.length > 0 ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5">
            <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Detected Anomalies ({activeSub.anomalies.length})
            </div>
            <ul className="list-disc list-inside text-xs text-amber-100/90 space-y-1">
              {activeSub.anomalies.map((anom, i) => (
                <li key={i}>{anom}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {activeSub.summary}
          </div>
        )}

        {/* Interactive Mechanical Inspection Checklist (Subsystem 10) */}
        {activeSub.id === "mechanical_wear" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                60-Second Mechanical Inspection Checklist
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Odometer: {vehicleProfile.odometerKm.toLocaleString()} km
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {mechanicalChecks.map((item) => {
                const kmSince = Math.max(
                  0,
                  vehicleProfile.odometerKm - item.lastCheckedKm
                );
                const overdue = kmSince > item.intervalKm;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-100">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {item.category} | Interval:{" "}
                          {item.intervalKm.toLocaleString()} km
                        </div>
                      </div>
                      {overdue && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Overdue
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-400">{item.notes}</p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-mono text-slate-500">
                        Last: {item.lastCheckedKm.toLocaleString()} km (
                        {item.lastCheckedDate})
                      </span>
                      <div className="flex items-center gap-1.5">
                        {(["good", "watch", "replace"] as MechanicalStatus[]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                handleMechanicalStatusChange(item, st)
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize border transition-colors ${
                                item.status === st
                                  ? st === "good"
                                    ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-200"
                                    : st === "watch"
                                    ? "bg-amber-500/20 border-amber-500/50 text-amber-200"
                                    : "bg-rose-500/20 border-rose-500/50 text-rose-200"
                                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Contributing Sensors Grid */
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Contributing Live Sensors ({activeSub.sensors.length})
            </h3>
            {activeSub.sensors.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400">
                This subsystem is scored from ECU protocol status, CAN bus U-codes,
                and VIN handshake verification rather than Mode 01 analog PIDs.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {activeSub.sensors.map((sensor) => (
                  <SensorRangeBar key={sensor.pid} sensor={sensor} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Linked Repairs */}
        {linkedRepairs.length > 0 && (
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-rose-400" />
                Linked Repairs ({linkedRepairs.length})
              </h3>
              <Link
                href="/repairs"
                className="text-xs text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
              >
                Manage in Repair Queue
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="space-y-2">
              {linkedRepairs.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-100">
                      {rep.title}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {rep.safetyVerdict} | Est. {rep.estimatedCostINR}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 w-fit">
                    {rep.severity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function SystemsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-400">Loading subsystems...</div>
      }
    >
      <SystemsPageContent />
    </Suspense>
  );
}
