import {
  ActiveDtc,
  DiagnosticReport,
  HealthStatus,
  MechanicalCheckItem,
  ReadinessSummary,
  RepairAction,
  SensorReading,
  Severity,
  SubsystemId,
  SubsystemScore,
  TransportType,
  VinDecoded,
} from "./types";

interface SubsystemMeta {
  id: SubsystemId;
  name: string;
  shortName: string;
  weight: number;
  explanation: string;
}

export const SUBSYSTEM_METADATA: SubsystemMeta[] = [
  {
    id: "engine_core",
    name: "Engine Core & Load",
    shortName: "Engine Core",
    weight: 0.13,
    explanation:
      "Tracks crankshaft RPM stability, calculated engine load, and powertrain mechanical health.",
  },
  {
    id: "fuel_air",
    name: "Fuel & Air Delivery",
    shortName: "Fuel & Air",
    weight: 0.13,
    explanation:
      "Monitors short-term and long-term fuel trims plus fuel rail pressure to catch vacuum leaks, weak pumps, or clogged injectors.",
  },
  {
    id: "cooling_thermal",
    name: "Cooling & Thermal Management",
    shortName: "Cooling",
    weight: 0.12,
    explanation:
      "Monitors coolant and engine oil temperatures to prevent overheating, thermostat failure, and head gasket wear.",
  },
  {
    id: "electrical_charging",
    name: "Electrical & Charging System",
    shortName: "Electrical",
    weight: 0.11,
    explanation:
      "Evaluates alternator charging output and ECU module voltage stability so the battery never drains unexpectedly.",
  },
  {
    id: "ignition_combustion",
    name: "Ignition & Combustion",
    shortName: "Ignition",
    weight: 0.11,
    explanation:
      "Watches spark timing advance and cylinder misfire faults to ensure smooth combustion and protect the catalytic converter.",
  },
  {
    id: "intake_airflow",
    name: "Intake & Airflow",
    shortName: "Intake",
    weight: 0.08,
    explanation:
      "Checks MAF airflow, intake manifold vacuum (MAP), throttle opening, and intake air temperature for clean breathing.",
  },
  {
    id: "exhaust_emissions",
    name: "Exhaust & Emissions",
    shortName: "Emissions",
    weight: 0.09,
    explanation:
      "Tracks upstream/downstream O2 sensors, catalytic converter efficiency, and onboard emissions readiness monitors.",
  },
  {
    id: "ecu_can_bus",
    name: "ECU & CAN Bus Connectivity",
    shortName: "ECU & CAN",
    weight: 0.06,
    explanation:
      "Verifies OBD-II protocol stability, module response latency, and absence of U-series CAN communication faults.",
  },
  {
    id: "driving_efficiency",
    name: "Driving Efficiency & Fuel Economy Index",
    shortName: "Efficiency",
    weight: 0.07,
    explanation:
      "Combines instantaneous fuel rate, fuel trim deviation, and load efficiency to estimate real-world fuel economy health.",
  },
  {
    id: "mechanical_wear",
    name: "Mechanical & Wear Checklist",
    shortName: "Mechanical",
    weight: 0.1,
    explanation:
      "Covers non-electronic wear items (tires, brake pads, fluids, belts, wipers, suspension) tied to odometer intervals.",
  },
];

export const DEFAULT_MECHANICAL_CHECKS: MechanicalCheckItem[] = [
  {
    id: "tires",
    name: "Tires & Tread Depth / Pressure",
    category: "Wheels & Tires",
    status: "good",
    intervalKm: 5000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-11-18",
    notes: "All 4 tires at 33 PSI, tread above 4.5 mm.",
    diyDifficulty: "DIY Easy",
    estimatedCostINR: "INR 400 - 24,000",
  },
  {
    id: "brakes",
    name: "Brake Pads & Rotors",
    category: "Braking",
    status: "good",
    intervalKm: 10000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-10-12",
    notes: "Front pads ~7 mm remaining, no squeal.",
    diyDifficulty: "Workshop Required",
    estimatedCostINR: "INR 2,500 - 6,500",
  },
  {
    id: "engine_oil",
    name: "Engine Oil Level & Condition",
    category: "Fluids",
    status: "good",
    intervalKm: 10000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-10-05",
    notes: "Synthetic 5W-30, amber color, at full mark.",
    diyDifficulty: "DIY Easy",
    estimatedCostINR: "INR 2,200 - 4,800",
  },
  {
    id: "coolant_level",
    name: "Coolant Reservoir & Hoses",
    category: "Fluids",
    status: "good",
    intervalKm: 10000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-11-10",
    notes: "Level between MIN and MAX, hoses firm.",
    diyDifficulty: "DIY Easy",
    estimatedCostINR: "INR 600 - 2,200",
  },
  {
    id: "battery_terminals",
    name: "12V Battery Terminals & Age",
    category: "Electrical",
    status: "good",
    intervalKm: 10000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-11-10",
    notes: "Clean clamps, zero white corrosion.",
    diyDifficulty: "DIY Easy",
    estimatedCostINR: "INR 4,500 - 7,500",
  },
  {
    id: "air_filter",
    name: "Engine Air & Cabin Filter",
    category: "Intake & Cabin",
    status: "good",
    intervalKm: 10000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-07-20",
    notes: "Log your real filter inspection in Systems -> Mechanical Checklist.",
    diyDifficulty: "DIY Easy",
    estimatedCostINR: "INR 450 - 1,400",
  },
  {
    id: "wiper_blades",
    name: "Wiper Blades & Washer Fluid",
    category: "Visibility",
    status: "good",
    intervalKm: 10000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-11-18",
    notes: "Clean wipe with zero streaking.",
    diyDifficulty: "DIY Easy",
    estimatedCostINR: "INR 500 - 1,500",
  },
  {
    id: "suspension",
    name: "Suspension Bushings, Struts & Belts",
    category: "Chassis",
    status: "good",
    intervalKm: 15000,
    lastCheckedKm: 54200,
    lastCheckedDate: "2026-10-05",
    notes: "No clunks over speed breakers; serpentine belt intact.",
    diyDifficulty: "Workshop Required",
    estimatedCostINR: "INR 3,000 - 12,000",
  },
];

export function scoreToStatus(score: number): HealthStatus {
  if (score >= 88) return "Optimal";
  if (score >= 74) return "Watch";
  if (score >= 55) return "Warning";
  return "Critical";
}

const SEVERITY_ORDER: Record<Severity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function severityPenalty(severity: Severity): number {
  switch (severity) {
    case "Critical":
      return 42;
    case "High":
      return 28;
    case "Medium":
      return 16;
    case "Low":
      return 8;
  }
}

export function runDiagnosticEngine(params: {
  sensors: Record<string, SensorReading>;
  dtcs: ActiveDtc[];
  readiness: ReadinessSummary;
  vin: VinDecoded;
  protocol: string;
  adapterName: string;
  transport: TransportType;
  supportedPids: string[];
  mechanicalChecks: MechanicalCheckItem[];
  odometerKm: number;
}): DiagnosticReport {
  const {
    sensors,
    dtcs,
    readiness,
    vin,
    protocol,
    adapterName,
    transport,
    supportedPids,
    mechanicalChecks,
    odometerKm,
  } = params;

  const allSensorList = Object.values(sensors);
  const repairs: RepairAction[] = [];

  // Convert active DTCs into RepairActions
  const seenDtcCodes = new Set<string>();
  for (const dtc of dtcs) {
    if (seenDtcCodes.has(dtc.code)) continue;
    seenDtcCodes.add(dtc.code);
    const subMeta = SUBSYSTEM_METADATA.find((s) => s.id === dtc.subsystem);
    repairs.push({
      id: `dtc-${dtc.code}`,
      title: `${dtc.code}: ${dtc.title}`,
      subsystem: dtc.subsystem,
      subsystemName: subMeta?.name ?? "Powertrain",
      trigger: `${dtc.category} DTC (${dtc.code})`,
      source: "DTC",
      severity: dtc.severity,
      symptom: dtc.symptoms,
      rootCauses: dtc.rootCauses,
      steps: dtc.recommendedRepairs,
      efficiencyImpact: dtc.efficiencyImpact,
      safetyVerdict: dtc.safetyVerdict,
      diyDifficulty: dtc.diyDifficulty,
      estimatedCostINR: dtc.estimatedCostINR,
    });
  }

  // Telemetry-driven anomaly checks
  const coolant = sensors["0105"]?.value;
  const voltage = sensors["0142"]?.value;
  const stft = sensors["0106"]?.value;
  const ltft = sensors["0107"]?.value;
  const oilTemp = sensors["015C"]?.value;
  const o2S2 = sensors["0115"]?.value;
  const fuelRate = sensors["015E"]?.value;

  if (coolant !== null && coolant !== undefined && coolant >= 104) {
    repairs.push({
      id: "telemetry-coolant-high",
      title: "Elevated Engine Coolant Temperature",
      subsystem: "cooling_thermal",
      subsystemName: "Cooling & Thermal Management",
      trigger: `Live Coolant Temp ${coolant.toFixed(1)}C (Normal: 75-100C)`,
      source: "Telemetry",
      severity: coolant >= 108 ? "Critical" : "High",
      symptom: "Engine running above normal thermal range; overheating risk.",
      rootCauses: [
        "Sticking thermostat or low coolant level",
        "Radiator fan relay or motor failure",
        "Blocked radiator fins",
      ],
      steps: [
        "Switch off A/C and monitor temperature; stop safely if above 108C",
        "Check coolant expansion tank level only after engine cools",
        "Verify radiator cooling fan turns on above 98C",
      ],
      efficiencyImpact: "Severe thermal wear and head gasket risk",
      safetyVerdict:
        coolant >= 108
          ? "STOP ENGINE / Inspect immediately"
          : "Avoid heavy traffic; inspect soon",
      diyDifficulty: "DIY Moderate",
      estimatedCostINR: "INR 1,200 - 5,500",
    });
  }

  if (voltage !== null && voltage !== undefined && voltage < 12.6) {
    repairs.push({
      id: "telemetry-voltage-low",
      title: "Low Charging Voltage Detected",
      subsystem: "electrical_charging",
      subsystemName: "Electrical & Charging System",
      trigger: `Live ECU Voltage ${voltage.toFixed(2)}V (Running Normal: 13.4-14.7V)`,
      source: "Telemetry",
      severity: voltage < 12.1 ? "Critical" : "High",
      symptom: "Alternator is not adequately replenishing the 12V battery.",
      rootCauses: [
        "Worn alternator brushes or voltage regulator",
        "Loose serpentine drive belt",
        "Corroded battery clamps",
      ],
      steps: [
        "Turn off non-essential cabin loads (rear defogger, seat heaters)",
        "Inspect alternator drive belt for cracks or slack",
        "Test alternator output at 2,000 RPM and load-test battery",
      ],
      efficiencyImpact: "Risk of electrical shutdown and no-start",
      safetyVerdict:
        voltage < 12.1
          ? "Inspect immediately; battery may deplete while driving"
          : "Schedule electrical test soon",
      diyDifficulty: "Workshop Required",
      estimatedCostINR: "INR 3,500 - 13,000",
    });
  }

  if (
    stft !== null &&
    stft !== undefined &&
    ltft !== null &&
    ltft !== undefined &&
    Math.abs(stft + ltft) >= 16
  ) {
    const combined = stft + ltft;
    const isLean = combined > 0;
    repairs.push({
      id: "telemetry-fuel-trim",
      title: isLean
        ? "Excessive Positive Fuel Trim (Lean Mixture)"
        : "Excessive Negative Fuel Trim (Rich Mixture)",
      subsystem: "fuel_air",
      subsystemName: "Fuel & Air Delivery",
      trigger: `Combined Trim ${combined > 0 ? "+" : ""}${combined.toFixed(1)}% (STFT ${stft.toFixed(1)}%, LTFT ${ltft.toFixed(1)}%)`,
      source: "Telemetry",
      severity: Math.abs(combined) >= 22 ? "High" : "Medium",
      symptom: isLean
        ? "ECU is adding extra fuel to compensate for unmetered air or low fuel delivery."
        : "ECU is cutting fuel due to excessive fuel pressure or leaking injectors.",
      rootCauses: isLean
        ? ["Intake vacuum hose crack", "Dirty MAF sensor", "Weak fuel pump"]
        : ["Leaking injector", "Stuck EVAP purge valve", "Dirty air filter"],
      steps: [
        "Inspect intake hoses and vacuum lines for hissing or cracks",
        "Clean MAF sensor and inspect engine air filter",
        "Verify fuel rail pressure under load",
      ],
      efficiencyImpact: "-10% to -15% fuel economy risk",
      safetyVerdict: "Safe for light driving; repair soon to protect catalyst",
      diyDifficulty: "DIY Moderate",
      estimatedCostINR: "INR 1,200 - 6,000",
    });
  }

  // Mechanical checklist repair items
  for (const item of mechanicalChecks) {
    const kmSinceCheck = Math.max(0, odometerKm - item.lastCheckedKm);
    const overdue = kmSinceCheck > item.intervalKm;
    if (item.status === "replace" || item.status === "watch" || overdue) {
      const severity: Severity =
        item.status === "replace"
          ? item.id === "brakes" || item.id === "tires"
            ? "Critical"
            : "High"
          : overdue
          ? "Medium"
          : "Low";

      repairs.push({
        id: `mech-${item.id}`,
        title:
          item.status === "replace"
            ? `Replace ${item.name}`
            : overdue
            ? `Overdue Inspection: ${item.name}`
            : `Monitor ${item.name}`,
        subsystem: "mechanical_wear",
        subsystemName: "Mechanical & Wear Checklist",
        trigger:
          item.status === "replace"
            ? "Marked Replace in Mechanical Checklist"
            : overdue
            ? `${kmSinceCheck.toLocaleString()} km since last check (Interval: ${item.intervalKm.toLocaleString()} km)`
            : "Marked Watch in Mechanical Checklist",
        source: "Mechanical",
        severity,
        symptom: item.notes || "Scheduled preventive maintenance item.",
        rootCauses: ["Normal odometer wear and environmental aging"],
        steps: [
          `Inspect ${item.name} thoroughly`,
          "Replace worn component using OEM-spec parts and update odometer log",
        ],
        efficiencyImpact:
          item.id === "tires" || item.id === "air_filter"
            ? "-4% to -7% fuel economy impact"
            : "Preventive safety and longevity protection",
        safetyVerdict:
          severity === "Critical"
            ? "Inspect before next highway drive"
            : "Safe to drive; schedule maintenance",
        diyDifficulty: item.diyDifficulty,
        estimatedCostINR: item.estimatedCostINR,
      });
    }
  }

  // Evaluate each of the 10 subsystems independently
  const subsystems: SubsystemScore[] = SUBSYSTEM_METADATA.map((meta) => {
    const subSensors = allSensorList.filter((s) => s.subsystem === meta.id);
    const subDtcs = dtcs.filter((d) => d.subsystem === meta.id);
    const anomalies: string[] = [];
    let score = 100;

    // Special scoring for Subsystem 10: Mechanical Checklist
    if (meta.id === "mechanical_wear") {
      for (const item of mechanicalChecks) {
        const overdue = Math.max(0, odometerKm - item.lastCheckedKm) > item.intervalKm;
        if (item.status === "replace") {
          score -= 18;
          anomalies.push(`${item.name}: requires replacement`);
        } else if (item.status === "watch") {
          score -= 7;
          anomalies.push(`${item.name}: flagged to watch`);
        } else if (overdue) {
          score -= 8;
          anomalies.push(`${item.name}: overdue by odometer interval`);
        }
      }
      for (const dtc of subDtcs) {
        score -= severityPenalty(dtc.severity) * 0.7;
        anomalies.push(`${dtc.code}: ${dtc.title}`);
      }
      score = Math.max(15, Math.min(100, Math.round(score)));
      return {
        id: meta.id,
        name: meta.name,
        shortName: meta.shortName,
        score,
        status: scoreToStatus(score),
        weight: meta.weight,
        summary:
          anomalies.length === 0
            ? "All 8 mechanical items verified good and within service interval."
            : `${anomalies.length} mechanical item(s) need attention.`,
        explanation: meta.explanation,
        sensors: [],
        anomalies,
        dtcCodes: subDtcs.map((d) => d.code),
      };
    }

    // Special scoring for Subsystem 8: ECU & CAN Bus
    if (meta.id === "ecu_can_bus") {
      if (transport === "offline") {
        score = 0;
        return {
          id: meta.id,
          name: meta.name,
          shortName: meta.shortName,
          score: 0,
          status: "Unsupported",
          weight: meta.weight,
          summary: "No active OBD-II connection.",
          explanation: meta.explanation,
          sensors: [],
          anomalies: ["Connect Bluetooth, USB Serial, or Simulator to scan ECU."],
          dtcCodes: [],
        };
      }
      if (!vin.valid) {
        score -= 6;
        anomalies.push("VIN did not decode via Mode 0902 (older protocol or masked).");
      }
      for (const dtc of subDtcs) {
        score -= severityPenalty(dtc.severity);
        anomalies.push(`${dtc.code}: ${dtc.title}`);
      }
      score = Math.max(15, Math.min(100, Math.round(score)));
      return {
        id: meta.id,
        name: meta.name,
        shortName: meta.shortName,
        score,
        status: scoreToStatus(score),
        weight: meta.weight,
        summary:
          subDtcs.length === 0
            ? `${protocol} active, ${supportedPids.length} PIDs supported.`
            : `${subDtcs.length} network/module fault(s) active.`,
        explanation: meta.explanation,
        sensors: [],
        anomalies,
        dtcCodes: subDtcs.map((d) => d.code),
      };
    }

    // Standard sensor + DTC scoring
    const supportedSubSensors = subSensors.filter((s) => s.supported);

    if (supportedSubSensors.length === 0 && subDtcs.length === 0) {
      return {
        id: meta.id,
        name: meta.name,
        shortName: meta.shortName,
        score: 0,
        status: "Unsupported",
        weight: meta.weight,
        summary: "No supported PIDs reported by ECU for this subsystem.",
        explanation: meta.explanation,
        sensors: subSensors,
        anomalies: [],
        dtcCodes: [],
      };
    }

    for (const sensor of supportedSubSensors) {
      if (sensor.status === "fail") {
        score -= 22;
        anomalies.push(
          `${sensor.shortName} out of bounds (${sensor.value}${sensor.unit}, normal ${sensor.normalMin}-${sensor.normalMax}${sensor.unit})`
        );
      } else if (sensor.status === "warn") {
        score -= 10;
        anomalies.push(
          `${sensor.shortName} borderline (${sensor.value}${sensor.unit})`
        );
      }
    }

    // Extra domain-specific heuristics
    if (meta.id === "fuel_air" && stft !== null && stft !== undefined && ltft !== null && ltft !== undefined) {
      const totalTrim = Math.abs(stft + ltft);
      if (totalTrim >= 20) score -= 18;
      else if (totalTrim >= 12) score -= 8;
    }

    if (meta.id === "cooling_thermal" && oilTemp !== null && oilTemp !== undefined && oilTemp > 114) {
      score -= 10;
      anomalies.push(`Engine oil temperature elevated (${oilTemp.toFixed(1)}C)`);
    }

    if (meta.id === "exhaust_emissions") {
      const incompleteMonitors = readiness.monitors.filter(
        (m) => m.supported && !m.complete
      );
      if (incompleteMonitors.length > 0) {
        score -= incompleteMonitors.length * 6;
        anomalies.push(
          `${incompleteMonitors.length} emissions readiness monitor(s) incomplete`
        );
      }
      if (o2S2 !== null && o2S2 !== undefined && o2S2 < 0.35) {
        score -= 6;
      }
    }

    if (meta.id === "driving_efficiency") {
      if (stft !== null && stft !== undefined && ltft !== null && ltft !== undefined) {
        const trimDrift = Math.abs(stft) + Math.abs(ltft);
        if (trimDrift > 15) {
          score -= 18;
          anomalies.push("Fuel trim drift reducing combustion efficiency");
        }
      }
      if (fuelRate !== null && fuelRate !== undefined && fuelRate > 5.2) {
        score -= 12;
        anomalies.push(`Elevated fuel burn rate (${fuelRate.toFixed(2)} L/h)`);
      }
      if (dtcs.some((d) => d.code.startsWith("P03") || d.code === "P0420")) {
        score -= 15;
        anomalies.push("Active misfire or catalyst fault penalizing fuel economy");
      }
    }

    // Apply DTC penalties for this subsystem
    for (const dtc of subDtcs) {
      score -= severityPenalty(dtc.severity);
      anomalies.push(`${dtc.code}: ${dtc.title}`);
    }

    score = Math.max(12, Math.min(100, Math.round(score)));
    const status = scoreToStatus(score);

    const summary =
      anomalies.length === 0
        ? `All ${supportedSubSensors.length} monitored sensor(s) operating within factory thresholds.`
        : anomalies[0];

    return {
      id: meta.id,
      name: meta.name,
      shortName: meta.shortName,
      score,
      status,
      weight: meta.weight,
      summary,
      explanation: meta.explanation,
      sensors: subSensors,
      anomalies,
      dtcCodes: subDtcs.map((d) => d.code),
    };
  });

  const isHardwareOffline = transport === "offline" && allSensorList.length === 0;
  if (isHardwareOffline) {
    for (const sub of subsystems) {
      if (sub.id !== "mechanical_wear") {
        sub.score = 0;
        sub.status = "Unsupported";
        sub.summary = "Connect a real OBD-II adapter to read live ECU telemetry.";
        sub.anomalies = [];
      }
    }
  }

  let totalWeight = 0;
  let weightedSum = 0;
  for (const sub of subsystems) {
    if (sub.status === "Unsupported") continue;
    if (isHardwareOffline && sub.id === "mechanical_wear") continue;
    totalWeight += sub.weight;
    weightedSum += sub.score * sub.weight;
  }

  let overallScore =
    totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;

  if (!isHardwareOffline && totalWeight > 0) {
    const criticalCount = dtcs.filter(
      (d) => d.category === "Confirmed" && d.severity === "Critical"
    ).length;
    overallScore = Math.max(10, Math.min(100, overallScore - criticalCount * 6));
  }

  repairs.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return {
    timestamp: Date.now(),
    overallScore,
    overallStatus: isHardwareOffline || totalWeight === 0 ? "Unsupported" : scoreToStatus(overallScore),
    vin,
    protocol,
    adapterName,
    transport,
    supportedPids,
    sensors,
    dtcs,
    readiness,
    subsystems,
    repairs,
  };
}
