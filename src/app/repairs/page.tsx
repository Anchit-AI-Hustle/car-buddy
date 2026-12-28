"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wrench,
} from "lucide-react";
import { useCarBuddy } from "@/context/CarBuddyContext";
import { ClearDtcModal } from "@/components/ClearDtcModal";
import { SUBSYSTEM_METADATA } from "@/lib/obd/diagnosticEngine";
import { Severity, SubsystemId } from "@/lib/obd/types";

const SEVERITY_BADGE: Record<Severity, string> = {
  Critical: "bg-rose-500/20 text-rose-200 border-rose-500/40",
  High: "bg-orange-500/20 text-orange-200 border-orange-500/40",
  Medium: "bg-amber-500/20 text-amber-200 border-amber-500/40",
  Low: "bg-sky-500/20 text-sky-200 border-sky-500/40",
};

export default function RepairsPage() {
  const {
    report,
    resolvedRepairs,
    toggleRepairResolved,
    clearEcuDtcs,
  } = useCarBuddy();

  const [severityFilter, setSeverityFilter] = useState<Severity | "All">("All");
  const [subsystemFilter, setSubsystemFilter] = useState<SubsystemId | "All">("All");
  const [showClearModal, setShowClearModal] = useState(false);

  const filteredRepairs = useMemo(() => {
    return report.repairs.filter((item) => {
      if (severityFilter !== "All" && item.severity !== severityFilter) {
        return false;
      }
      if (subsystemFilter !== "All" && item.subsystem !== subsystemFilter) {
        return false;
      }
      return true;
    });
  }, [report.repairs, severityFilter, subsystemFilter]);

  const openCount = report.repairs.filter(
    (r) => !resolvedRepairs.includes(r.id)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50">
            Repair Queue & Efficiency Optimizer
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Prioritized action plan from ECU fault codes, live telemetry anomalies,
            and mechanical inspection intervals ({openCount} open item(s)).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowClearModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-semibold transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          Clear ECU Fault Codes (Mode 04)
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Filter className="w-3.5 h-3.5" />
          Severity:
        </div>
        {(["All", "Critical", "High", "Medium", "Low"] as const).map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setSeverityFilter(sev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              severityFilter === sev
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            {sev}
          </button>
        ))}

        <select
          aria-label="Filter by Subsystem"
          value={subsystemFilter}
          onChange={(e) =>
            setSubsystemFilter(e.target.value as SubsystemId | "All")
          }
          className="ml-auto rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        >
          <option value="All">All 10 Subsystems</option>
          {SUBSYSTEM_METADATA.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Repair Cards */}
      {filteredRepairs.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center space-y-2">
          <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto" />
          <h2 className="text-base font-bold text-emerald-100">
            No Active Repairs Matching Current Filter
          </h2>
          <p className="text-xs text-emerald-200/80 max-w-md mx-auto">
            All monitored ECU sensors, fault codes, and mechanical items in this
            view are operating within normal thresholds.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRepairs.map((repair) => {
            const isResolved = resolvedRepairs.includes(repair.id);
            const isUrgentSafety =
              repair.safetyVerdict.toUpperCase().includes("STOP") ||
              repair.severity === "Critical";

            return (
              <article
                key={repair.id}
                className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-opacity ${
                  isResolved
                    ? "border-slate-800 bg-slate-900/40 opacity-65"
                    : "border-slate-800 bg-slate-900/80"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          SEVERITY_BADGE[repair.severity]
                        }`}
                      >
                        {repair.severity}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                        {repair.subsystemName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-950 text-slate-300 border border-slate-800">
                        {repair.diyDifficulty}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-50">
                      {repair.title}
                    </h2>
                    <p className="text-xs font-mono text-slate-400">
                      Trigger: {repair.trigger}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">
                        Est. Service Cost
                      </div>
                      <div className="text-sm font-mono font-bold text-emerald-300">
                        {repair.estimatedCostINR}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleRepairResolved(repair.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        isResolved
                          ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-200"
                          : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isResolved ? "Resolved" : "Mark Resolved"}
                    </button>
                  </div>
                </div>

                {/* Safety & Efficiency Strip */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                      isUrgentSafety
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                        : "border-slate-800 bg-slate-950/70 text-slate-300"
                    }`}
                  >
                    {isUrgentSafety ? (
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-semibold">Safety Verdict: </span>
                      {repair.safetyVerdict}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300 flex items-start gap-2">
                    <Wrench className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">Efficiency Impact: </span>
                      {repair.efficiencyImpact}
                    </div>
                  </div>
                </div>

                {/* Symptom, Root Causes, Steps */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs pt-1">
                  <div className="space-y-1">
                    <div className="font-semibold text-slate-200">
                      Exact Symptom
                    </div>
                    <p className="text-slate-400 leading-relaxed">
                      {repair.symptom}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="font-semibold text-slate-200">
                      Root Cause Analysis
                    </div>
                    <ul className="list-disc list-inside text-slate-400 space-y-1">
                      {repair.rootCauses.map((cause, idx) => (
                        <li key={idx}>{cause}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <div className="font-semibold text-slate-200">
                      Step-by-Step Repair Action
                    </div>
                    <ol className="list-decimal list-inside text-slate-300 space-y-1">
                      {repair.steps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ClearDtcModal
        open={showClearModal}
        dtcCount={report.dtcs.length}
        onClose={() => setShowClearModal(false)}
        onConfirm={clearEcuDtcs}
      />
    </div>
  );
}
