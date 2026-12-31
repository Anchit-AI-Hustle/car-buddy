export type TransportType = "ble" | "serial" | "wifi" | "simulator" | "offline";

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

export type SimulatorPresetId =
  | "healthy"
  | "fuel_vacuum_leak"
  | "overheat_alternator"
  | "misfire_catalyst";

export interface SimulatorPresetMeta {
  id: SimulatorPresetId;
  label: string;
  shortLabel: string;
  description: string;
  expectedScoreBand: string;
}

export type SubsystemId =
  | "engine_core"
  | "fuel_air"
  | "cooling_thermal"
  | "electrical_charging"
  | "ignition_combustion"
  | "intake_airflow"
  | "exhaust_emissions"
  | "ecu_can_bus"
  | "driving_efficiency"
  | "mechanical_wear";

export type HealthStatus =
  | "Optimal"
  | "Watch"
  | "Warning"
  | "Critical"
  | "Unsupported";

export type Severity = "Critical" | "High" | "Medium" | "Low";

export type DiyDifficulty =
  | "DIY Easy"
  | "DIY Moderate"
  | "Workshop Required";

export interface PidDefinition {
  pid: string;
  mode: string;
  shortName: string;
  name: string;
  unit: string;
  subsystem: SubsystemId;
  min: number;
  max: number;
  normalMin: number;
  normalMax: number;
  warnMin?: number;
  warnMax?: number;
  decimals: number;
  description: string;
  parse: (bytes: number[]) => number;
}

export interface SensorReading {
  pid: string;
  name: string;
  shortName: string;
  unit: string;
  subsystem: SubsystemId;
  supported: boolean;
  rawHex: string;
  value: number | null;
  min: number;
  max: number;
  normalMin: number;
  normalMax: number;
  status: "pass" | "warn" | "fail" | "unsupported";
  timestamp: number;
}

export interface DtcKnowledgeEntry {
  code: string;
  subsystem: SubsystemId;
  title: string;
  severity: Severity;
  symptoms: string;
  rootCauses: string[];
  recommendedRepairs: string[];
  efficiencyImpact: string;
  diyDifficulty: DiyDifficulty;
  estimatedCostINR: string;
  safetyVerdict: string;
}

export interface ActiveDtc extends DtcKnowledgeEntry {
  category: "Confirmed" | "Pending" | "Permanent";
}

export interface ReadinessMonitor {
  id: string;
  name: string;
  supported: boolean;
  complete: boolean;
}

export interface ReadinessSummary {
  milOn: boolean;
  dtcCount: number;
  compressionIgnition: boolean;
  monitors: ReadinessMonitor[];
}

export interface VinDecoded {
  vin: string;
  year: string;
  make: string;
  region: string;
  valid: boolean;
}

export interface SubsystemScore {
  id: SubsystemId;
  name: string;
  shortName: string;
  score: number;
  status: HealthStatus;
  weight: number;
  summary: string;
  explanation: string;
  sensors: SensorReading[];
  anomalies: string[];
  dtcCodes: string[];
}

export interface RepairAction {
  id: string;
  title: string;
  subsystem: SubsystemId;
  subsystemName: string;
  trigger: string;
  source: "DTC" | "Telemetry" | "Mechanical";
  severity: Severity;
  symptom: string;
  rootCauses: string[];
  steps: string[];
  efficiencyImpact: string;
  safetyVerdict: string;
  diyDifficulty: DiyDifficulty;
  estimatedCostINR: string;
}

export type MechanicalStatus = "good" | "watch" | "replace";

export interface MechanicalCheckItem {
  id: string;
  name: string;
  category: string;
  status: MechanicalStatus;
  intervalKm: number;
  lastCheckedKm: number;
  lastCheckedDate: string;
  notes: string;
  diyDifficulty: DiyDifficulty;
  estimatedCostINR: string;
}

export interface VehicleProfile {
  id: string;
  nickname: string;
  vin: string;
  make: string;
  model: string;
  year: string;
  fuelType: "Petrol" | "Diesel" | "Hybrid" | "CNG" | "EV";
  odometerKm: number;
  registration: string;
}

export interface DiagnosticReport {
  timestamp: number;
  overallScore: number;
  overallStatus: HealthStatus;
  vin: VinDecoded;
  protocol: string;
  adapterName: string;
  transport: TransportType;
  supportedPids: string[];
  sensors: Record<string, SensorReading>;
  dtcs: ActiveDtc[];
  readiness: ReadinessSummary;
  subsystems: SubsystemScore[];
  repairs: RepairAction[];
}

export interface ScanSnapshot {
  id: string;
  timestamp: number;
  label: string;
  transport: TransportType;
  presetId?: SimulatorPresetId;
  odometerKm: number;
  overallScore: number;
  overallStatus: HealthStatus;
  vin: string;
  protocol: string;
  activeDtcCodes: string[];
  subsystemScores: Record<SubsystemId, number>;
  keyMetrics: {
    rpm: number | null;
    coolantTemp: number | null;
    voltage: number | null;
    engineLoad: number | null;
    stft: number | null;
    ltft: number | null;
  };
  repairCount: number;
}

export interface TelemetryPoint {
  time: string;
  timestamp: number;
  rpm: number;
  load: number;
  speed: number;
  coolant: number;
  iat: number;
  stft: number;
  ltft: number;
  voltage: number;
  maf: number;
  throttle: number;
  oilTemp: number;
}

export interface AtLogEntry {
  id: string;
  timestamp: string;
  command: string;
  response: string;
  latencyMs: number;
  ok: boolean;
}
