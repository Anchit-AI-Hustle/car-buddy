import { ObdTransport } from "./baseTransport";
import { SimulatorPresetId, SimulatorPresetMeta } from "../types";

export const SIMULATOR_PRESETS: SimulatorPresetMeta[] = [
  {
    id: "healthy",
    label: "Healthy Optimal Car",
    shortLabel: "Healthy (98)",
    description:
      "Clean fuel trims, 14.1V alternator output, 90C coolant, and zero active DTCs.",
    expectedScoreBand: "95-100",
  },
  {
    id: "fuel_vacuum_leak",
    label: "Fuel & Vacuum Leak Fault",
    shortLabel: "Vacuum Leak",
    description:
      "STFT +14%, LTFT +12%, lean Bank 1 condition with confirmed P0171 active.",
    expectedScoreBand: "72-82",
  },
  {
    id: "overheat_alternator",
    label: "Overheating & Alternator Drop",
    shortLabel: "Overheat + 11.8V",
    description:
      "Coolant climbing to 109C, voltage dropping to 11.8V, active P0128 and P0562.",
    expectedScoreBand: "50-65",
  },
  {
    id: "misfire_catalyst",
    label: "Misfire & Catalyst Warning",
    shortLabel: "Misfire + Cat",
    description:
      "Confirmed P0300 random misfire and P0420 catalyst efficiency below threshold with rough RPM jitter.",
    expectedScoreBand: "48-62",
  },
];

interface SimState {
  rpm: number;
  speed: number;
  coolant: number;
  load: number;
  stft: number;
  ltft: number;
  mapKpa: number;
  timingDeg: number;
  iat: number;
  mafGs: number;
  throttlePct: number;
  o2B1S1: number;
  o2B1S2: number;
  runTimeSec: number;
  fuelRailKpa: number;
  voltage: number;
  ambientTemp: number;
  oilTemp: number;
  fuelRateLph: number;
  confirmedDtcs: string[];
  pendingDtcs: string[];
  permanentDtcs: string[];
  vin: string;
}

function toHexByte(val: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(val)));
  return clamped.toString(16).toUpperCase().padStart(2, "0");
}

function encodeDtcToHex(code: string): string {
  const prefixMap: Record<string, number> = { P: 0, C: 1, B: 2, U: 3 };
  const firstChar = code[0]?.toUpperCase() ?? "P";
  const prefixBits = (prefixMap[firstChar] ?? 0) << 6;
  const secondDigit = parseInt(code[1] ?? "0", 16) << 4;
  const thirdDigit = parseInt(code[2] ?? "0", 16);
  const byte1 = prefixBits | secondDigit | thirdDigit;
  const byte2 = parseInt(code.slice(3, 5) || "00", 16);
  return `${toHexByte(byte1)}${toHexByte(byte2)}`;
}

function encodeVinHex(vin: string): string {
  const bytes = Array.from(vin)
    .map((ch) => ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))
    .join("");
  return `490201${bytes}`;
}

export class SimulatorObdTransport implements ObdTransport {
  public readonly type = "simulator" as const;
  private connected = false;
  private preset: SimulatorPresetId = "healthy";
  private tickCount = 0;
  private clearedDtcs = false;
  private disconnectListeners = new Set<() => void>();

  public constructor(initialPreset: SimulatorPresetId = "healthy") {
    this.preset = initialPreset;
  }

  public get name(): string {
    const meta = SIMULATOR_PRESETS.find((p) => p.id === this.preset);
    return `Live Simulator (${meta?.label ?? this.preset})`;
  }

  public getPreset(): SimulatorPresetId {
    return this.preset;
  }

  public setPreset(preset: SimulatorPresetId): void {
    this.preset = preset;
    this.clearedDtcs = false;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public onDisconnect(callback: () => void): () => void {
    this.disconnectListeners.add(callback);
    return () => {
      this.disconnectListeners.delete(callback);
    };
  }

  public async connect(): Promise<void> {
    this.connected = true;
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    this.disconnectListeners.forEach((cb) => cb());
  }

  private computeState(): SimState {
    this.tickCount += 1;
    const t = this.tickCount * 0.35;
    const wave = Math.sin(t);
    const waveFast = Math.sin(t * 2.7);
    const runTimeSec = 420 + this.tickCount * 2;

    if (this.preset === "fuel_vacuum_leak") {
      return {
        rpm: 860 + wave * 35 + waveFast * 18,
        speed: 38 + wave * 6,
        coolant: 91 + wave * 1.2,
        load: 34 + wave * 4,
        stft: 14.1 + wave * 1.4,
        ltft: 12.2 + wave * 0.4,
        mapKpa: 44 + wave * 3,
        timingDeg: 13.5 + wave * 1.5,
        iat: 35 + wave * 0.8,
        mafGs: 4.1 + wave * 0.4,
        throttlePct: 18.5 + wave * 2.1,
        o2B1S1: 0.22 + Math.abs(waveFast) * 0.28,
        o2B1S2: 0.35 + wave * 0.08,
        runTimeSec,
        fuelRailKpa: 3150 + wave * 90,
        voltage: 14.0 + wave * 0.08,
        ambientTemp: 29,
        oilTemp: 95 + wave * 1,
        fuelRateLph: 4.6 + wave * 0.3,
        confirmedDtcs: this.clearedDtcs ? [] : ["P0171"],
        pendingDtcs: this.clearedDtcs ? [] : ["P0174"],
        permanentDtcs: [],
        vin: "MA3EJKD1S00482915",
      };
    }

    if (this.preset === "overheat_alternator") {
      return {
        rpm: 1120 + wave * 45,
        speed: 44 + wave * 5,
        coolant: 109 + wave * 1.8,
        load: 52 + wave * 5,
        stft: 2.8 + wave * 0.9,
        ltft: 1.9 + wave * 0.4,
        mapKpa: 49 + wave * 3,
        timingDeg: 9.5 + wave * 1.2,
        iat: 48 + wave * 1.5,
        mafGs: 6.4 + wave * 0.5,
        throttlePct: 24 + wave * 2.5,
        o2B1S1: 0.48 + waveFast * 0.24,
        o2B1S2: 0.61 + wave * 0.05,
        runTimeSec,
        fuelRailKpa: 3480 + wave * 80,
        voltage: 11.8 + wave * 0.12,
        ambientTemp: 34,
        oilTemp: 116 + wave * 1.6,
        fuelRateLph: 5.4 + wave * 0.35,
        confirmedDtcs: this.clearedDtcs ? [] : ["P0128", "P0562"],
        pendingDtcs: this.clearedDtcs ? [] : ["P0217"],
        permanentDtcs: this.clearedDtcs ? [] : ["P0562"],
        vin: "MA3EJKD1S00482915",
      };
    }

    if (this.preset === "misfire_catalyst") {
      const jitter = Math.sin(t * 7.3) * 145 + Math.cos(t * 11.1) * 70;
      return {
        rpm: 940 + jitter,
        speed: 32 + wave * 4,
        coolant: 93 + wave * 1.4,
        load: 46 + Math.abs(waveFast) * 8,
        stft: 7.4 + waveFast * 3.1,
        ltft: 6.2 + wave * 0.7,
        mapKpa: 53 + Math.abs(waveFast) * 6,
        timingDeg: 6.2 + waveFast * 3.4,
        iat: 37 + wave * 1.0,
        mafGs: 5.2 + waveFast * 0.7,
        throttlePct: 22 + wave * 2.8,
        o2B1S1: 0.52 + waveFast * 0.36,
        o2B1S2: 0.54 + waveFast * 0.31,
        runTimeSec,
        fuelRailKpa: 3320 + wave * 110,
        voltage: 13.8 + wave * 0.14,
        ambientTemp: 30,
        oilTemp: 99 + wave * 1.1,
        fuelRateLph: 6.1 + wave * 0.4,
        confirmedDtcs: this.clearedDtcs ? [] : ["P0300", "P0420"],
        pendingDtcs: this.clearedDtcs ? [] : ["P0302"],
        permanentDtcs: this.clearedDtcs ? [] : ["P0420"],
        vin: "MA3EJKD1S00482915",
      };
    }

    // Default: healthy optimal car
    return {
      rpm: 780 + wave * 22 + (this.tickCount % 15 > 9 ? 650 : 0),
      speed: this.tickCount % 15 > 9 ? 42 + wave * 3 : 0,
      coolant: 90 + wave * 0.8,
      load: 24 + wave * 2.5,
      stft: 0.8 + wave * 0.9,
      ltft: 0.6 + wave * 0.3,
      mapKpa: 33 + wave * 2,
      timingDeg: 14.5 + wave * 1.0,
      iat: 31 + wave * 0.6,
      mafGs: 3.4 + wave * 0.25,
      throttlePct: 14.2 + wave * 1.1,
      o2B1S1: 0.45 + waveFast * 0.34,
      o2B1S2: 0.68 + wave * 0.03,
      runTimeSec,
      fuelRailKpa: 3500 + wave * 50,
      voltage: 14.1 + wave * 0.05,
      ambientTemp: 28,
      oilTemp: 92 + wave * 0.7,
      fuelRateLph: 2.1 + wave * 0.18,
      confirmedDtcs: [],
      pendingDtcs: [],
      permanentDtcs: [],
      vin: "MA3EJKD1S00482915",
    };
  }

  public async sendCommand(command: string): Promise<string> {
    if (!this.connected) {
      throw new Error("Simulator is not connected.");
    }

    const cmd = command.trim().toUpperCase().replace(/\s+/g, "");
    const s = this.computeState();

    // Small realistic latency
    await new Promise((resolve) => setTimeout(resolve, 18));

    if (cmd === "ATZ") return "ELM327 v2.3 (Car Buddy Sim)";
    if (cmd === "ATI") return "ELM327 v2.3";
    if (cmd === "ATDP") return "AUTO, ISO 15765-4 (CAN 11/500)";
    if (cmd === "ATDPN") return "A6";
    if (cmd === "ATRV") return `${s.voltage.toFixed(1)}V`;
    if (cmd.startsWith("AT")) return "OK";

    // Supported PID bitmaps covering all 19 implemented PIDs
    if (cmd === "0100") return "4100BE3FA813";
    if (cmd === "0120") return "4120A0010001";
    if (cmd === "0140") return "414044000015";
    if (cmd === "0160") return "416000000000";

    // Mode 0101 MIL & Readiness
    if (cmd === "0101") {
      const dtcCount = s.confirmedDtcs.length;
      const byteA = (dtcCount > 0 ? 0x80 : 0x00) | (dtcCount & 0x7f);
      const byteB = 0x07; // Misfire, Fuel, Components supported & complete
      const byteC = 0x65; // Catalyst, EVAP, O2, O2 Heater, EGR supported
      const byteD = this.preset === "misfire_catalyst" ? 0x21 : 0x00; // Catalyst/O2 incomplete on misfire preset
      return `4101${toHexByte(byteA)}${toHexByte(byteB)}${toHexByte(byteC)}${toHexByte(byteD)}`;
    }

    // Mode 01 Live PIDs
    if (cmd === "0104") return `4104${toHexByte((s.load * 255) / 100)}`;
    if (cmd === "0105") return `4105${toHexByte(s.coolant + 40)}`;
    if (cmd === "0106") return `4106${toHexByte(((s.stft + 100) * 128) / 100)}`;
    if (cmd === "0107") return `4107${toHexByte(((s.ltft + 100) * 128) / 100)}`;
    if (cmd === "010B") return `410B${toHexByte(s.mapKpa)}`;
    if (cmd === "010C") {
      const raw = Math.round(s.rpm * 4);
      return `410C${toHexByte((raw >> 8) & 0xff)}${toHexByte(raw & 0xff)}`;
    }
    if (cmd === "010D") return `410D${toHexByte(s.speed)}`;
    if (cmd === "010E") return `410E${toHexByte((s.timingDeg + 64) * 2)}`;
    if (cmd === "010F") return `410F${toHexByte(s.iat + 40)}`;
    if (cmd === "0110") {
      const raw = Math.round(s.mafGs * 100);
      return `4110${toHexByte((raw >> 8) & 0xff)}${toHexByte(raw & 0xff)}`;
    }
    if (cmd === "0111") return `4111${toHexByte((s.throttlePct * 255) / 100)}`;
    if (cmd === "0114") return `4114${toHexByte(s.o2B1S1 / 0.005)}80`;
    if (cmd === "0115") return `4115${toHexByte(s.o2B1S2 / 0.005)}80`;
    if (cmd === "011F") {
      const raw = Math.round(s.runTimeSec);
      return `411F${toHexByte((raw >> 8) & 0xff)}${toHexByte(raw & 0xff)}`;
    }
    if (cmd === "0123") {
      const raw = Math.round(s.fuelRailKpa / 10);
      return `4123${toHexByte((raw >> 8) & 0xff)}${toHexByte(raw & 0xff)}`;
    }
    if (cmd === "0142") {
      const raw = Math.round(s.voltage * 1000);
      return `4142${toHexByte((raw >> 8) & 0xff)}${toHexByte(raw & 0xff)}`;
    }
    if (cmd === "0146") return `4146${toHexByte(s.ambientTemp + 40)}`;
    if (cmd === "015C") return `415C${toHexByte(s.oilTemp + 40)}`;
    if (cmd === "015E") {
      const raw = Math.round(s.fuelRateLph * 20);
      return `415E${toHexByte((raw >> 8) & 0xff)}${toHexByte(raw & 0xff)}`;
    }

    // Mode 03 Confirmed DTCs
    if (cmd === "03") {
      if (s.confirmedDtcs.length === 0) return "4300";
      return `43${toHexByte(s.confirmedDtcs.length)}${s.confirmedDtcs.map(encodeDtcToHex).join("")}`;
    }

    // Mode 07 Pending DTCs
    if (cmd === "07") {
      if (s.pendingDtcs.length === 0) return "4700";
      return `47${toHexByte(s.pendingDtcs.length)}${s.pendingDtcs.map(encodeDtcToHex).join("")}`;
    }

    // Mode 0A Permanent DTCs
    if (cmd === "0A") {
      if (s.permanentDtcs.length === 0) return "4A00";
      return `4A${toHexByte(s.permanentDtcs.length)}${s.permanentDtcs.map(encodeDtcToHex).join("")}`;
    }

    // Mode 04 Clear DTCs
    if (cmd === "04") {
      this.clearedDtcs = true;
      return "44";
    }

    // Mode 0902 VIN
    if (cmd === "0902") {
      return encodeVinHex(s.vin);
    }

    return "NO DATA";
  }
}
