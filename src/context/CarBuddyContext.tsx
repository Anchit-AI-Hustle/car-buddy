"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BleConnectOptions,
  BleObdTransport,
} from "@/lib/obd/transports/bleTransport";
import { SerialObdTransport } from "@/lib/obd/transports/serialTransport";
import { WifiObdTransport } from "@/lib/obd/transports/wifiTransport";
import {
  SIMULATOR_PRESETS,
  SimulatorObdTransport,
} from "@/lib/obd/transports/simulatorTransport";
import { ObdTransport } from "@/lib/obd/transports/baseTransport";
import { Elm327Driver, decodeVin } from "@/lib/obd/elm327";
import { lookupDtc } from "@/lib/obd/dtcDatabase";
import {
  DEFAULT_MECHANICAL_CHECKS,
  runDiagnosticEngine,
} from "@/lib/obd/diagnosticEngine";
import {
  ActiveDtc,
  AtLogEntry,
  ConnectionStatus,
  DiagnosticReport,
  MechanicalCheckItem,
  ReadinessSummary,
  ScanSnapshot,
  SensorReading,
  SimulatorPresetId,
  SubsystemId,
  TelemetryPoint,
  TransportType,
  VehicleProfile,
  VinDecoded,
} from "@/lib/obd/types";
import {
  DEFAULT_VEHICLE_PROFILE,
  deleteScanSnapshot,
  loadMechanicalChecks,
  loadResolvedRepairs,
  loadScanSnapshots,
  loadVehicleProfile,
  saveMechanicalCheck,
  saveResolvedRepairs,
  saveScanSnapshot,
  saveVehicleProfile,
} from "@/lib/storage/db";

export interface ScanStage {
  id: number;
  label: string;
  status: "pending" | "active" | "done";
  detail: string;
}

const INITIAL_SCAN_STAGES: ScanStage[] = [
  { id: 1, label: "Adapter & Protocol Handshake", status: "pending", detail: "ATZ, ATE0, ATSP0, ATDP" },
  { id: 2, label: "VIN & ECU Module Discovery", status: "pending", detail: "Mode 0902 vehicle identification" },
  { id: 3, label: "Supported PID Bitmap Sweep", status: "pending", detail: "0100, 0120, 0140, 0160 bitmaps" },
  { id: 4, label: "Fault Code Sweep", status: "pending", detail: "Modes 03, 07, and 0A DTC scan" },
  { id: 5, label: "Emissions & Readiness Monitors", status: "pending", detail: "Mode 0101 MIL and readiness checks" },
  { id: 6, label: "Diagnostic Scoring & Repair Plan", status: "pending", detail: "10-subsystem weighted health rubric" },
];

interface CarBuddyContextValue {
  connectionStatus: ConnectionStatus;
  transportType: TransportType;
  adapterName: string;
  protocol: string;
  vin: VinDecoded;
  connectionError: string | null;
  simulatorPreset: SimulatorPresetId;
  report: DiagnosticReport;
  telemetryHistory: TelemetryPoint[];
  isPolling: boolean;
  setIsPolling: (val: boolean) => void;
  isRecordingTrip: boolean;
  tripLogCount: number;
  startTripRecording: () => void;
  stopAndExportTripCsv: () => void;
  connectBle: (options?: BleConnectOptions) => Promise<void>;
  connectSerial: (baudRate?: 38400 | 115200) => Promise<void>;
  connectWifi: (endpointUrl?: string) => Promise<void>;
  connectSimulator: (preset?: SimulatorPresetId) => Promise<void>;
  disconnect: () => Promise<void>;
  switchSimulatorPreset: (preset: SimulatorPresetId) => Promise<void>;
  isScanning: boolean;
  scanStages: ScanStage[];
  runFullScan: () => Promise<DiagnosticReport | null>;
  clearEcuDtcs: () => Promise<boolean>;
  vehicleProfile: VehicleProfile;
  updateVehicleProfile: (next: VehicleProfile) => Promise<void>;
  mechanicalChecks: MechanicalCheckItem[];
  updateMechanicalCheck: (item: MechanicalCheckItem) => Promise<void>;
  scanHistory: ScanSnapshot[];
  saveCurrentSnapshot: (label?: string) => Promise<ScanSnapshot>;
  removeScanSnapshot: (id: string) => Promise<void>;
  resolvedRepairs: string[];
  toggleRepairResolved: (repairId: string) => Promise<void>;
  atLogs: AtLogEntry[];
  sendRawAtCommand: (command: string) => Promise<AtLogEntry>;
  clearAtLogs: () => void;
}

const CarBuddyContext = createContext<CarBuddyContextValue | null>(null);

const FAST_POLL_PIDS = [
  "010C",
  "010D",
  "0104",
  "0105",
  "0106",
  "0107",
  "010F",
  "0110",
  "0111",
  "0142",
  "015C",
  "015E",
];

function buildActiveDtcs(raw: {
  confirmed: string[];
  pending: string[];
  permanent: string[];
}): ActiveDtc[] {
  const list: ActiveDtc[] = [];
  for (const code of raw.confirmed) {
    list.push({ ...lookupDtc(code), category: "Confirmed" });
  }
  for (const code of raw.pending) {
    list.push({ ...lookupDtc(code), category: "Pending" });
  }
  for (const code of raw.permanent) {
    list.push({ ...lookupDtc(code), category: "Permanent" });
  }
  return list;
}

function formatClock(ts: number): string {
  const d = new Date(ts);
  return d.toTimeString().slice(0, 8);
}

export function CarBuddyProvider({ children }: { children: React.ReactNode }) {
  const transportRef = useRef<ObdTransport | null>(null);
  const driverRef = useRef<Elm327Driver | null>(null);
  const simRef = useRef<SimulatorObdTransport | null>(null);
  const pollingBusyRef = useRef(false);
  const tripRowsRef = useRef<TelemetryPoint[]>([]);

  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("disconnected");
  const [transportType, setTransportType] = useState<TransportType>("offline");
  const [adapterName, setAdapterName] = useState<string>("Not Connected");
  const [protocol, setProtocol] = useState<string>("Not Connected");
  const [vin, setVin] = useState<VinDecoded>(decodeVin(""));
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [simulatorPreset, setSimulatorPreset] =
    useState<SimulatorPresetId>("healthy");

  const [supportedPids, setSupportedPids] = useState<string[]>([]);
  const [sensors, setSensors] = useState<Record<string, SensorReading>>({});
  const [dtcs, setDtcs] = useState<ActiveDtc[]>([]);
  const [readiness, setReadiness] = useState<ReadinessSummary>({
    milOn: false,
    dtcCount: 0,
    compressionIgnition: false,
    monitors: [],
  });

  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>([]);
  const [isPolling, setIsPolling] = useState<boolean>(true);
  const [isRecordingTrip, setIsRecordingTrip] = useState<boolean>(false);
  const [tripLogCount, setTripLogCount] = useState<number>(0);

  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStages, setScanStages] = useState<ScanStage[]>(INITIAL_SCAN_STAGES);

  const [vehicleProfile, setVehicleProfile] = useState<VehicleProfile>(
    DEFAULT_VEHICLE_PROFILE
  );
  const [mechanicalChecks, setMechanicalChecks] = useState<MechanicalCheckItem[]>(
    DEFAULT_MECHANICAL_CHECKS
  );
  const [scanHistory, setScanHistory] = useState<ScanSnapshot[]>([]);
  const [resolvedRepairs, setResolvedRepairs] = useState<string[]>([]);
  const [atLogs, setAtLogs] = useState<AtLogEntry[]>([]);

  // Load persisted IndexedDB data on client mount
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [profile, checks, scans, resolved] = await Promise.all([
        loadVehicleProfile(),
        loadMechanicalChecks(),
        loadScanSnapshots(),
        loadResolvedRepairs(),
      ]);
      if (!active) return;
      setVehicleProfile(profile);
      setMechanicalChecks(checks);
      setScanHistory(scans);
      setResolvedRepairs(resolved);
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const refreshFullSnapshotFromDriver = useCallback(
    async (driver: Elm327Driver, transport: ObdTransport) => {
      const [allSensors, rawDtcs, ready] = await Promise.all([
        driver.readAllSensors(),
        driver.readDtcs(),
        driver.readReadiness(),
      ]);
      setSensors(allSensors);
      setDtcs(buildActiveDtcs(rawDtcs));
      setReadiness(ready);
      setAdapterName(transport.name);
      setProtocol(driver.getProtocol());
      setSupportedPids(driver.getSupportedPids());
    },
    []
  );

  const attachTransport = useCallback(
    async (transport: ObdTransport) => {
      setConnectionError(null);
      setConnectionStatus("connecting");
      try {
        if (transportRef.current && transportRef.current !== transport) {
          await transportRef.current.disconnect().catch(() => undefined);
        }
        transportRef.current = null;
        driverRef.current = null;
        await transport.connect();
        const driver = new Elm327Driver(transport);
        const init = await driver.initialize();
        const pids = await driver.discoverSupportedPids();
        const decodedVin = await driver.readVin();

        transportRef.current = transport;
        driverRef.current = driver;

        transport.onDisconnect(() => {
          setConnectionStatus("disconnected");
          setTransportType("offline");
          setAdapterName("Disconnected");
        });

        setTransportType(transport.type);
        setAdapterName(transport.name);
        setProtocol(init.protocol);
        setSupportedPids(Array.from(pids));
        if (decodedVin.valid) {
          setVin(decodedVin);
        }

        await refreshFullSnapshotFromDriver(driver, transport);
        setConnectionStatus("connected");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to connect to OBD-II adapter.";
        transportRef.current = null;
        driverRef.current = null;
        setTransportType("offline");
        setAdapterName("Not Connected");
        setProtocol("Not Connected");
        setVin(decodeVin(""));
        setSupportedPids([]);
        setSensors({});
        setDtcs([]);
        setReadiness({ milOn: false, dtcCount: 0, compressionIgnition: false, monitors: [] });
        setTelemetryHistory([]);
        setScanStages(INITIAL_SCAN_STAGES);
        setConnectionError(message);
        setConnectionStatus("error");
      }
    },
    [refreshFullSnapshotFromDriver]
  );

  const connectBle = useCallback(
    async (options?: BleConnectOptions) => {
      const ble = new BleObdTransport(options);
      await attachTransport(ble);
    },
    [attachTransport]
  );

  const connectSerial = useCallback(
    async (baudRate: 38400 | 115200 = 38400) => {
      const serial = new SerialObdTransport(baudRate);
      await attachTransport(serial);
    },
    [attachTransport]
  );

  const connectWifi = useCallback(
    async (endpointUrl = "http://192.168.0.10:35000") => {
      const wifi = new WifiObdTransport(endpointUrl);
      await attachTransport(wifi);
    },
    [attachTransport]
  );

  const connectSimulator = useCallback(
    async (preset?: SimulatorPresetId) => {
      const targetPreset = preset ?? simulatorPreset;
      setSimulatorPreset(targetPreset);
      const sim = new SimulatorObdTransport(targetPreset);
      simRef.current = sim;
      setTelemetryHistory([]);
      await attachTransport(sim);
    },
    [attachTransport, simulatorPreset]
  );

  const disconnect = useCallback(async () => {
    if (transportRef.current) {
      await transportRef.current.disconnect().catch(() => undefined);
    }
    transportRef.current = null;
    driverRef.current = null;
    setConnectionStatus("disconnected");
    setTransportType("offline");
    setAdapterName("Not Connected");
    setProtocol("Not Connected");
    setVin(decodeVin(""));
    setSupportedPids([]);
    setSensors({});
    setDtcs([]);
    setReadiness({ milOn: false, dtcCount: 0, compressionIgnition: false, monitors: [] });
    setTelemetryHistory([]);
    setScanStages(INITIAL_SCAN_STAGES);
    setConnectionError(null);
  }, []);

  const switchSimulatorPreset = useCallback(
    async (preset: SimulatorPresetId) => {
      setSimulatorPreset(preset);
      if (transportType === "simulator" && simRef.current && driverRef.current) {
        simRef.current.setPreset(preset);
        await refreshFullSnapshotFromDriver(driverRef.current, simRef.current);
      } else {
        await connectSimulator(preset);
      }
    },
    [connectSimulator, refreshFullSnapshotFromDriver, transportType]
  );

  // Real-hardware-only boot: stay strictly Offline until a real BLE or USB OBD-II adapter connects.

  // Continuous live polling loop
  useEffect(() => {
    if (connectionStatus !== "connected" || !isPolling || isScanning) return;

    const intervalMs = transportType === "simulator" ? 1100 : 1600;
    const timer = setInterval(async () => {
      if (pollingBusyRef.current || !driverRef.current) return;
      pollingBusyRef.current = true;
      try {
        const updated = await driverRef.current.readAllSensors(FAST_POLL_PIDS);
        setSensors((prev) => ({ ...prev, ...updated }));

        const now = Date.now();
        const point: TelemetryPoint = {
          time: formatClock(now),
          timestamp: now,
          rpm: updated["010C"]?.value ?? 0,
          load: updated["0104"]?.value ?? 0,
          speed: updated["010D"]?.value ?? 0,
          coolant: updated["0105"]?.value ?? 0,
          iat: updated["010F"]?.value ?? 0,
          stft: updated["0106"]?.value ?? 0,
          ltft: updated["0107"]?.value ?? 0,
          voltage: updated["0142"]?.value ?? 0,
          maf: updated["0110"]?.value ?? 0,
          throttle: updated["0111"]?.value ?? 0,
          oilTemp: updated["015C"]?.value ?? 0,
        };

        setTelemetryHistory((prev) => [...prev.slice(-59), point]);

        if (isRecordingTrip) {
          tripRowsRef.current.push(point);
          setTripLogCount(tripRowsRef.current.length);
        }
      } catch {
        // Skip transient frame errors
      } finally {
        pollingBusyRef.current = false;
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [connectionStatus, isPolling, isRecordingTrip, isScanning, transportType]);

  // Derived diagnostic report computed reactively whenever sensors, DTCs, or mechanical checks change
  const report = useMemo<DiagnosticReport>(
    () =>
      runDiagnosticEngine({
        sensors,
        dtcs,
        readiness,
        vin,
        protocol,
        adapterName,
        transport: transportType,
        supportedPids,
        mechanicalChecks,
        odometerKm: vehicleProfile.odometerKm,
      }),
    [
      sensors,
      dtcs,
      readiness,
      vin,
      protocol,
      adapterName,
      transportType,
      supportedPids,
      mechanicalChecks,
      vehicleProfile.odometerKm,
    ]
  );

  const runFullScan = useCallback(async (): Promise<DiagnosticReport | null> => {
    const driver = driverRef.current;
    const transport = transportRef.current;
    if (!driver || !transport || !transport.isConnected() || transport.type === "simulator") {
      setConnectionError(
        "No real OBD-II adapter connected. Plug a BLE 4.0+ or USB Serial ELM327 adapter into your 2016 Baleno, turn ignition ON, and click Connect Car first."
      );
      return null;
    }
    setConnectionError(null);

    setIsScanning(true);
    const setStage = (stageId: number, status: "active" | "done", detail?: string) => {
      setScanStages((prev) =>
        prev.map((s) =>
          s.id === stageId ? { ...s, status, detail: detail ?? s.detail } : s
        )
      );
    };

    setScanStages(INITIAL_SCAN_STAGES);

    try {
      // Stage 1: Handshake
      setStage(1, "active");
      const init = await driver.initialize();
      setProtocol(init.protocol);
      await new Promise((r) => setTimeout(r, 260));
      setStage(1, "done", `${init.protocol} verified`);

      // Stage 2: VIN & ECU
      setStage(2, "active");
      const decodedVin = await driver.readVin();
      if (decodedVin.valid) setVin(decodedVin);
      await new Promise((r) => setTimeout(r, 240));
      setStage(2, "done", `VIN ${decodedVin.vin}`);

      // Stage 3: PID Bitmap Sweep
      setStage(3, "active");
      const pids = await driver.discoverSupportedPids();
      const pidList = Array.from(pids);
      setSupportedPids(pidList);
      const allSensors = await driver.readAllSensors();
      setSensors(allSensors);
      await new Promise((r) => setTimeout(r, 260));
      setStage(3, "done", `${pidList.length} PIDs supported, 19 probed`);

      // Stage 4: DTC Sweep
      setStage(4, "active");
      const rawDtcs = await driver.readDtcs();
      const activeDtcs = buildActiveDtcs(rawDtcs);
      setDtcs(activeDtcs);
      await new Promise((r) => setTimeout(r, 240));
      setStage(
        4,
        "done",
        `${rawDtcs.confirmed.length} confirmed, ${rawDtcs.pending.length} pending, ${rawDtcs.permanent.length} permanent`
      );

      // Stage 5: Readiness Monitors
      setStage(5, "active");
      const ready = await driver.readReadiness();
      setReadiness(ready);
      await new Promise((r) => setTimeout(r, 220));
      const completeCount = ready.monitors.filter((m) => m.supported && m.complete).length;
      const supportedCount = ready.monitors.filter((m) => m.supported).length;
      setStage(5, "done", `${completeCount}/${supportedCount} monitors ready`);

      // Stage 6: Diagnostic Scoring
      setStage(6, "active");
      await new Promise((r) => setTimeout(r, 220));
      const finalReport = runDiagnosticEngine({
        sensors: allSensors,
        dtcs: activeDtcs,
        readiness: ready,
        vin: decodedVin.valid ? decodedVin : vin,
        protocol: init.protocol,
        adapterName: transport.name,
        transport: transport.type,
        supportedPids: pidList,
        mechanicalChecks,
        odometerKm: vehicleProfile.odometerKm,
      });
      setStage(6, "done", `Overall Efficiency Score ${finalReport.overallScore}/100`);
      return finalReport;
    } finally {
      setIsScanning(false);
    }
  }, [
    mechanicalChecks,
    vehicleProfile.odometerKm,
    vin,
  ]);

  const clearEcuDtcs = useCallback(async (): Promise<boolean> => {
    if (!driverRef.current || !transportRef.current) return false;
    const ok = await driverRef.current.clearDtcs();
    if (ok) {
      await refreshFullSnapshotFromDriver(driverRef.current, transportRef.current);
    }
    return ok;
  }, [refreshFullSnapshotFromDriver]);

  const updateVehicleProfile = useCallback(async (next: VehicleProfile) => {
    setVehicleProfile(next);
    await saveVehicleProfile(next);
  }, []);

  const updateMechanicalCheck = useCallback(async (item: MechanicalCheckItem) => {
    setMechanicalChecks((prev) =>
      prev.map((existing) => (existing.id === item.id ? item : existing))
    );
    await saveMechanicalCheck(item);
  }, []);

  const saveCurrentSnapshot = useCallback(
    async (label?: string): Promise<ScanSnapshot> => {
      const subsystemScores = Object.fromEntries(
        report.subsystems.map((s) => [s.id, s.score])
      ) as Record<SubsystemId, number>;

      const presetMeta = SIMULATOR_PRESETS.find((p) => p.id === simulatorPreset);
      const snapshot: ScanSnapshot = {
        id: `scan-${Date.now()}`,
        timestamp: Date.now(),
        label:
          label?.trim() ||
          (transportType === "simulator"
            ? `Sim: ${presetMeta?.shortLabel ?? simulatorPreset}`
            : `OBD Scan (${vehicleProfile.odometerKm.toLocaleString()} km)`),
        transport: transportType,
        presetId: transportType === "simulator" ? simulatorPreset : undefined,
        odometerKm: vehicleProfile.odometerKm,
        overallScore: report.overallScore,
        overallStatus: report.overallStatus,
        vin: report.vin.vin,
        protocol: report.protocol,
        activeDtcCodes: report.dtcs.map((d) => d.code),
        subsystemScores,
        keyMetrics: {
          rpm: report.sensors["010C"]?.value ?? null,
          coolantTemp: report.sensors["0105"]?.value ?? null,
          voltage: report.sensors["0142"]?.value ?? null,
          engineLoad: report.sensors["0104"]?.value ?? null,
          stft: report.sensors["0106"]?.value ?? null,
          ltft: report.sensors["0107"]?.value ?? null,
        },
        repairCount: report.repairs.length,
      };

      await saveScanSnapshot(snapshot);
      setScanHistory((prev) => [snapshot, ...prev]);
      return snapshot;
    },
    [report, simulatorPreset, transportType, vehicleProfile.odometerKm]
  );

  const removeScanSnapshot = useCallback(async (id: string) => {
    await deleteScanSnapshot(id);
    setScanHistory((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const toggleRepairResolved = useCallback(
    async (repairId: string) => {
      const next = resolvedRepairs.includes(repairId)
        ? resolvedRepairs.filter((id) => id !== repairId)
        : [...resolvedRepairs, repairId];
      setResolvedRepairs(next);
      await saveResolvedRepairs(next);
    },
    [resolvedRepairs]
  );

  const startTripRecording = useCallback(() => {
    tripRowsRef.current = [];
    setTripLogCount(0);
    setIsRecordingTrip(true);
  }, []);

  const stopAndExportTripCsv = useCallback(() => {
    setIsRecordingTrip(false);
    const rows = tripRowsRef.current;
    if (rows.length === 0) return;

    const header = [
      "timestamp_iso",
      "clock",
      "rpm",
      "load_pct",
      "speed_kmh",
      "coolant_c",
      "iat_c",
      "stft_pct",
      "ltft_pct",
      "voltage_v",
      "maf_gs",
      "throttle_pct",
      "oil_temp_c",
    ];
    const csvLines = [
      header.join(","),
      ...rows.map((r) =>
        [
          new Date(r.timestamp).toISOString(),
          r.time,
          r.rpm,
          r.load,
          r.speed,
          r.coolant,
          r.iat,
          r.stft,
          r.ltft,
          r.voltage,
          r.maf,
          r.throttle,
          r.oilTemp,
        ].join(",")
      ),
    ];

    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `car-buddy-trip-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const sendRawAtCommand = useCallback(async (command: string): Promise<AtLogEntry> => {
    const started = performance.now();
    const cleaned = command.trim().toUpperCase();
    try {
      if (!driverRef.current) {
        throw new Error("No active OBD-II transport. Connect BLE, USB, or Simulator first.");
      }
      const response = await driverRef.current.sendRaw(cleaned);
      const entry: AtLogEntry = {
        id: `at-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        timestamp: formatClock(Date.now()),
        command: cleaned,
        response: response || "(empty)",
        latencyMs: Math.round(performance.now() - started),
        ok: true,
      };
      setAtLogs((prev) => [entry, ...prev.slice(0, 49)]);
      return entry;
    } catch (err) {
      const entry: AtLogEntry = {
        id: `at-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        timestamp: formatClock(Date.now()),
        command: cleaned,
        response: err instanceof Error ? err.message : "Command failed",
        latencyMs: Math.round(performance.now() - started),
        ok: false,
      };
      setAtLogs((prev) => [entry, ...prev.slice(0, 49)]);
      return entry;
    }
  }, []);

  const clearAtLogs = useCallback(() => setAtLogs([]), []);

  const value = useMemo<CarBuddyContextValue>(
    () => ({
      connectionStatus,
      transportType,
      adapterName,
      protocol,
      vin,
      connectionError,
      simulatorPreset,
      report,
      telemetryHistory,
      isPolling,
      setIsPolling,
      isRecordingTrip,
      tripLogCount,
      startTripRecording,
      stopAndExportTripCsv,
      connectBle,
      connectSerial,
      connectWifi,
      connectSimulator,
      disconnect,
      switchSimulatorPreset,
      isScanning,
      scanStages,
      runFullScan,
      clearEcuDtcs,
      vehicleProfile,
      updateVehicleProfile,
      mechanicalChecks,
      updateMechanicalCheck,
      scanHistory,
      saveCurrentSnapshot,
      removeScanSnapshot,
      resolvedRepairs,
      toggleRepairResolved,
      atLogs,
      sendRawAtCommand,
      clearAtLogs,
    }),
    [
      connectionStatus,
      transportType,
      adapterName,
      protocol,
      vin,
      connectionError,
      simulatorPreset,
      report,
      telemetryHistory,
      isPolling,
      isRecordingTrip,
      tripLogCount,
      startTripRecording,
      stopAndExportTripCsv,
      connectBle,
      connectSerial,
      connectWifi,
      connectSimulator,
      disconnect,
      switchSimulatorPreset,
      isScanning,
      scanStages,
      runFullScan,
      clearEcuDtcs,
      vehicleProfile,
      updateVehicleProfile,
      mechanicalChecks,
      updateMechanicalCheck,
      scanHistory,
      saveCurrentSnapshot,
      removeScanSnapshot,
      resolvedRepairs,
      toggleRepairResolved,
      atLogs,
      sendRawAtCommand,
      clearAtLogs,
    ]
  );

  return (
    <CarBuddyContext.Provider value={value}>{children}</CarBuddyContext.Provider>
  );
}

export function useCarBuddy(): CarBuddyContextValue {
  const ctx = useContext(CarBuddyContext);
  if (!ctx) {
    throw new Error("useCarBuddy must be used within CarBuddyProvider");
  }
  return ctx;
}
