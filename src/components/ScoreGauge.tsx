"use client";

import React from "react";
import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from "recharts";
import { HealthStatus } from "@/lib/obd/types";

interface ScoreGaugeProps {
  score: number;
  status: HealthStatus;
  size?: number;
  label?: string;
}

export function getStatusColor(status: HealthStatus): string {
  switch (status) {
    case "Optimal":
      return "#10b981";
    case "Watch":
      return "#38bdf8";
    case "Warning":
      return "#f59e0b";
    case "Critical":
      return "#f43f5e";
    default:
      return "#64748b";
  }
}

export function getStatusBadgeClasses(status: HealthStatus): string {
  switch (status) {
    case "Optimal":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "Watch":
      return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    case "Warning":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "Critical":
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    default:
      return "bg-slate-800 text-slate-400 border-slate-700";
  }
}

export function ScoreGauge({
  score,
  status,
  size = 190,
  label = "Efficiency Score",
}: ScoreGaugeProps) {
  const color = getStatusColor(status);
  const data = [{ name: "score", value: score, fill: color }];

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="74%"
          outerRadius="96%"
          barSize={14}
          data={data}
          startAngle={220}
          endAngle={-40}
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            angleAxisId={0}
            tick={false}
          />
          <RadialBar
            background={{ fill: "#1e293b" }}
            dataKey="value"
            cornerRadius={10}
            isAnimationActive={false}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-4xl font-bold font-mono tabular-nums text-slate-50">
          {status === "Unsupported" ? "--" : score}
        </span>
        <span className="text-[11px] uppercase tracking-wider text-slate-400 mt-0.5">
          {label}
        </span>
        <span
          className={`mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeClasses(
            status
          )}`}
        >
          {status}
        </span>
      </div>
    </div>
  );
}
