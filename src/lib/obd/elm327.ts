import { ObdTransport } from "./transports/baseTransport";
import {
  PidDefinition,
  ReadinessMonitor,
  ReadinessSummary,
  SensorReading,
  VinDecoded,
} from "./types";

export const PID_DEFINITIONS: PidDefinition[] = [
  {
    pid: "010C",
    mode: "01",
    shortName: "RPM",
    name: "Engine RPM",
    unit: "rpm",
    subsystem: "engine_core",
    min: 0,
    max: 7000,
    normalMin: 600,
    normalMax: 3500,
    warnMax: 5200,
    decimals: 0,
    description: "Crankshaft rotational speed measured by the CKP sensor.",
    parse: ([a, b]) => ((a * 256) + b) / 4,
  },
  {
    pid: "010D",
    mode: "01",
    shortName: "Speed",
    name: "Vehicle Speed",
    unit: "km/h",
    subsystem: "driving_efficiency",
    min: 0,
    max: 220,
    normalMin: 0,
    normalMax: 120,
    decimals: 0,
    description: "Road speed reported by the transmission or wheel speed sensors.",
    parse: ([a]) => a,
  },
  {
    pid: "0104",
    mode: "01",
    shortName: "Load",
    name: "Calculated Engine Load",
    unit: "%",
    subsystem: "engine_core",
    min: 0,
    max: 100,
    normalMin: 12,
    normalMax: 75,
    warnMax: 88,
    decimals: 1,
    description: "Percentage of peak available airflow currently demanded from the engine.",
    parse: ([a]) => (a * 100) / 255,
  },
  {
    pid: "0105",
    mode: "01",
    shortName: "Coolant",
    name: "Engine Coolant Temp",
    unit: "C",
    subsystem: "cooling_thermal",
    min: -40,
    max: 140,
    normalMin: 75,
    normalMax: 100,
    warnMin: 65,
    warnMax: 105,
    decimals: 1,
    description: "Primary engine block coolant temperature from the ECT sensor.",
    parse: ([a]) => a - 40,
  },
  {
    pid: "0106",
    mode: "01",
    shortName: "STFT B1",
    name: "Short Term Fuel Trim (Bank 1)",
    unit: "%",
    subsystem: "fuel_air",
    min: -30,
    max: 30,
    normalMin: -8,
    normalMax: 8,
    warnMin: -12,
    warnMax: 12,
    decimals: 1,
    description: "Instantaneous ECU fuel correction reacting to O2 sensor feedback.",
    parse: ([a]) => ((a - 128) * 100) / 128,
  },
  {
    pid: "0107",
    mode: "01",
    shortName: "LTFT B1",
    name: "Long Term Fuel Trim (Bank 1)",
    unit: "%",
    subsystem: "fuel_air",
    min: -30,
    max: 30,
    normalMin: -8,
    normalMax: 8,
    warnMin: -11,
    warnMax: 11,
    decimals: 1,
    description: "Learned baseline fuel adjustment compensating for wear or air leaks.",
    parse: ([a]) => ((a - 128) * 100) / 128,
  },
  {
    pid: "010B",
    mode: "01",
    shortName: "MAP",
    name: "Intake Manifold Pressure",
    unit: "kPa",
    subsystem: "intake_airflow",
    min: 10,
    max: 255,
    normalMin: 25,
    normalMax: 105,
    decimals: 0,
    description: "Absolute pressure inside the intake manifold indicating engine vacuum.",
    parse: ([a]) => a,
  },
  {
    pid: "010E",
    mode: "01",
    shortName: "Timing",
    name: "Ignition Timing Advance",
    unit: "deg",
    subsystem: "ignition_combustion",
    min: -20,
    max: 50,
    normalMin: 8,
    normalMax: 35,
    warnMin: 4,
    decimals: 1,
    description: "Spark advance before top dead center for cylinder 1.",
    parse: ([a]) => a / 2 - 64,
  },
  {
    pid: "010F",
    mode: "01",
    shortName: "IAT",
    name: "Intake Air Temperature",
    unit: "C",
    subsystem: "intake_airflow",
    min: -20,
    max: 90,
    normalMin: 10,
    normalMax: 50,
    warnMax: 60,
    decimals: 1,
    description: "Temperature of air entering the intake tract before combustion.",
    parse: ([a]) => a - 40,
  },
  {
    pid: "0110",
    mode: "01",
    shortName: "MAF",
    name: "MAF Air Flow Rate",
    unit: "g/s",
    subsystem: "intake_airflow",
    min: 0,
    max: 120,
    normalMin: 2,
    normalMax: 65,
    decimals: 2,
    description: "Mass air flow entering the engine measured by the MAF hot-wire sensor.",
    parse: ([a, b]) => ((a * 256) + b) / 100,
  },
  {
    pid: "0111",
    mode: "01",
    shortName: "Throttle",
    name: "Throttle Position",
    unit: "%",
    subsystem: "intake_airflow",
    min: 0,
    max: 100,
    normalMin: 10,
    normalMax: 85,
    decimals: 1,
    description: "Opening angle of the throttle body butterfly plate.",
    parse: ([a]) => (a * 100) / 255,
  },
  {
    pid: "0114",
    mode: "01",
    shortName: "O2 B1S1",
    name: "O2 Sensor Bank 1 Sensor 1",
    unit: "V",
    subsystem: "exhaust_emissions",
    min: 0,
    max: 1.275,
    normalMin: 0.1,
    normalMax: 0.9,
    decimals: 2,
    description: "Upstream oxygen sensor voltage used for closed-loop air-fuel control.",
    parse: ([a]) => a * 0.005,
  },
  {
    pid: "0115",
    mode: "01",
    shortName: "O2 B1S2",
    name: "O2 Sensor Bank 1 Sensor 2",
    unit: "V",
    subsystem: "exhaust_emissions",
    min: 0,
    max: 1.275,
    normalMin: 0.45,
    normalMax: 0.85,
    warnMin: 0.3,
    decimals: 2,
    description: "Downstream post-catalyst oxygen sensor verifying catalytic efficiency.",
    parse: ([a]) => a * 0.005,
  },
  {
    pid: "011F",
    mode: "01",
    shortName: "Run Time",
    name: "Engine Run Time",
    unit: "s",
    subsystem: "engine_core",
    min: 0,
    max: 7200,
    normalMin: 0,
    normalMax: 7200,
    decimals: 0,
    description: "Elapsed seconds since the engine was last started.",
    parse: ([a, b]) => (a * 256) + b,
  },
  {
    pid: "0123",
    mode: "01",
    shortName: "Fuel Rail",
    name: "Fuel Rail Gauge Pressure",
    unit: "kPa",
    subsystem: "fuel_air",
    min: 0,
    max: 6000,
    normalMin: 2800,
    normalMax: 4200,
    warnMin: 2400,
    decimals: 0,
    description: "Pressurized fuel delivery rail pressure feeding the injectors.",
    parse: ([a, b]) => ((a * 256) + b) * 10,
  },
  {
    pid: "0142",
    mode: "01",
    shortName: "Voltage",
    name: "Control Module Voltage",
    unit: "V",
    subsystem: "electrical_charging",
    min: 9,
    max: 16,
    normalMin: 13.4,
    normalMax: 14.7,
    warnMin: 12.4,
    warnMax: 15.0,
    decimals: 2,
    description: "ECU supply voltage (with automatic ELM327 ATRV pin-16 fallback).",
    parse: ([a, b]) => ((a * 256) + b) / 1000,
  },
  {
    pid: "0146",
    mode: "01",
    shortName: "Ambient",
    name: "Ambient Air Temperature",
    unit: "C",
    subsystem: "cooling_thermal",
    min: -20,
    max: 60,
    normalMin: -5,
    normalMax: 48,
    decimals: 0,
    description: "Outside air temperature used for thermal and A/C compensation.",
    parse: ([a]) => a - 40,
  },
  {
    pid: "015C",
    mode: "01",
    shortName: "Oil Temp",
    name: "Engine Oil Temperature",
    unit: "C",
    subsystem: "cooling_thermal",
    min: -20,
    max: 150,
    normalMin: 75,
    normalMax: 110,
    warnMax: 120,
    decimals: 1,
    description: "Lubricating oil sump temperature indicating thermal load.",
    parse: ([a]) => a - 40,
  },
  {
    pid: "015E",
    mode: "01",
    shortName: "Fuel Rate",
    name: "Engine Fuel Rate",
    unit: "L/h",
    subsystem: "driving_efficiency",
    min: 0,
    max: 25,
    normalMin: 0.5,
    normalMax: 7.5,
    warnMax: 10,
    decimals: 2,
    description: "Instantaneous fuel consumption rate calculated by the ECU.",
    parse: ([a, b]) => ((a * 256) + b) / 20,
  },
];

export const PID_MAP: Record<string, PidDefinition> = Object.fromEntries(
  PID_DEFINITIONS.map((def) => [def.pid, def])
);

/**
 * Reassembles single-frame and multi-frame ISO-TP CAN ELM327 responses
 * (e.g. "014\r0: 49 02 01 ...\r1: ...\r2: ...") into a contiguous uppercase hex payload.
 */
export function reassembleIsoTpHex(raw: string): string {
  const lines = raw
    .replace(/SEARCHING\.+/gi, "")
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const numberedFrames: Array<{ seq: number; hex: string }> = [];
  const plainLines: string[] = [];

  for (const line of lines) {
    // Skip ISO-TP total byte length header lines like "014" or "00A"
    if (/^[0-9A-Fa-f]{3}$/.test(line)) {
      continue;
    }

    // Match CAN multi-frame sequence prefix like "0: 49 02 01 4D 41 33"
    const seqMatch = /^([0-9A-Fa-f]):\s*(.+)$/.exec(line);
    if (seqMatch) {
      const seq = parseInt(seqMatch[1], 16);
      const hex = seqMatch[2].replace(/[^0-9A-Fa-f]/g, "").toUpperCase();
      numberedFrames.push({ seq, hex });
      continue;
    }

    const cleaned = line.replace(/[^0-9A-Fa-f]/g, "").toUpperCase();
    if (cleaned.length >= 4) {
      // Handle raw PCI frames if adapter outputs 10 XX / 21 / 22 without "0:" prefixes
      if (/^10[0-9A-F]{2}(43|47|4A|49)/.test(cleaned)) {
        plainLines.push(cleaned.slice(4));
      } else if (/^2[0-9A-F][0-9A-F]{12}$/.test(cleaned) && plainLines.length > 0) {
        plainLines.push(cleaned.slice(2));
      } else {
        plainLines.push(cleaned);
      }
    }
  }

  if (numberedFrames.length > 0) {
    numberedFrames.sort((a, b) => a.seq - b.seq);
    return numberedFrames.map((f) => f.hex).join("");
  }

  return plainLines.join("");
}

function hexToBytes(hex: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i + 1 < hex.length; i += 2) {
    bytes.push(parseInt(hex.slice(i, i + 2), 16));
  }
  return bytes;
}

export function decodeVin(vin: string): VinDecoded {
  const cleaned = vin.replace(/[^A-HJ-NPR-Z0-9]/gi, "").toUpperCase();
  if (cleaned.length !== 17) {
    return {
      vin: cleaned || "UNKNOWN",
      year: "Unknown",
      make: "Generic OBD-II Vehicle",
      region: "Unknown",
      valid: false,
    };
  }

  const wmi = cleaned.slice(0, 3);
  const wmiMakes: Record<string, string> = {
    MA3: "Maruti Suzuki India",
    MAL: "Hyundai India",
    MAT: "Tata Motors",
    MA1: "Mahindra & Mahindra",
    MBH: "Suzuki / Maruti",
    MAK: "Honda Cars India",
    MBJ: "Toyota Kirloskar",
    MEX: "Volkswagen / Skoda India",
    MZ7: "MG Motor India",
    MZB: "Kia India",
    JTD: "Toyota Japan",
    JHM: "Honda Japan",
    WBA: "BMW Germany",
    WDB: "Mercedes-Benz",
    WAU: "Audi",
    "1HG": "Honda USA",
    "1FA": "Ford USA",
    "5YJ": "Tesla",
  };

  const regionChar = cleaned[0];
  let region = "International";
  if ("M".includes(regionChar)) region = "Asia (India / SE Asia)";
  else if ("JKL".includes(regionChar)) region = "Asia (Japan / Korea / China)";
  else if ("STUVWXYZ".includes(regionChar)) region = "Europe";
  else if ("12345".includes(regionChar)) region = "North America";

  const yearCode = cleaned[9];
  const yearMap: Record<string, string> = {
    A: "2010",
    B: "2011",
    C: "2012",
    D: "2013",
    E: "2014",
    F: "2015",
    G: "2016",
    H: "2017",
    J: "2018",
    K: "2019",
    L: "2020",
    M: "2021",
    N: "2022",
    P: "2023",
    R: "2024",
    S: "2025",
    T: "2026",
  };

  return {
    vin: cleaned,
    year: yearMap[yearCode] ?? "2016+",
    make: wmiMakes[wmi] ?? `WMI ${wmi} Vehicle`,
    region,
    valid: true,
  };
}

export function evaluateSensorStatus(
  def: PidDefinition,
  value: number
): "pass" | "warn" | "fail" {
  if (value >= def.normalMin && value <= def.normalMax) {
    return "pass";
  }
  const lowWarn = def.warnMin ?? def.normalMin - (def.normalMax - def.normalMin) * 0.25;
  const highWarn = def.warnMax ?? def.normalMax + (def.normalMax - def.normalMin) * 0.25;
  if (value < lowWarn || value > highWarn) {
    return "fail";
  }
  return "warn";
}

export class Elm327Driver {
  private transport: ObdTransport;
  private protocol = "Unknown";
  private supportedPids = new Set<string>();

  public constructor(transport: ObdTransport) {
    this.transport = transport;
  }

  public getProtocol(): string {
    return this.protocol;
  }

  public getSupportedPids(): string[] {
    return Array.from(this.supportedPids);
  }

  public async initialize(): Promise<{ protocol: string; adapterInfo: string }> {
    const atz = await this.transport.sendCommand("ATZ", 4000).catch(() => "ELM327");
    // Give clone ELM327 chips 250ms to finish soft reboot
    await new Promise((r) => setTimeout(r, 250));
    await this.transport.sendCommand("ATE0", 2000).catch(() => "");
    await this.transport.sendCommand("ATL0", 2000).catch(() => "");
    await this.transport.sendCommand("ATS0", 2000).catch(() => "");
    await this.transport.sendCommand("ATH0", 2000).catch(() => "");
    await this.transport.sendCommand("ATSP0", 2500).catch(() => "");
    const atdp = await this.transport
      .sendCommand("ATDP", 2500)
      .catch(() => "AUTO, ISO 15765-4 CAN");
    this.protocol = atdp.replace(/^AUTO,\s*/i, "").trim() || "ISO 15765-4 CAN";
    return {
      protocol: this.protocol,
      adapterInfo: atz.trim() || "ELM327 Compatible",
    };
  }

  public async discoverSupportedPids(): Promise<Set<string>> {
    const supported = new Set<string>();
    const blocks: Array<{ cmd: string; header: string; base: number }> = [
      { cmd: "0100", header: "4100", base: 0x01 },
      { cmd: "0120", header: "4120", base: 0x21 },
      { cmd: "0140", header: "4140", base: 0x41 },
      { cmd: "0160", header: "4160", base: 0x61 },
    ];

    for (const block of blocks) {
      try {
        // First PID 0100 triggers CAN/KWP bus auto-search ("SEARCHING..."), which can take up to 6s
        const timeout = block.cmd === "0100" ? 7000 : 3500;
        let raw = await this.transport.sendCommand(block.cmd, timeout);
        if (block.cmd === "0100" && !raw.includes("41")) {
          await new Promise((r) => setTimeout(r, 400));
          raw = await this.transport.sendCommand(block.cmd, 6000);
        }
        const hex = reassembleIsoTpHex(raw);
        const idx = hex.indexOf(block.header);
        if (idx === -1) break;
        const bitmapHex = hex.slice(idx + 4, idx + 12);
        if (bitmapHex.length < 8) break;

        const bitmap = parseInt(bitmapHex, 16) >>> 0;
        for (let bit = 0; bit < 32; bit += 1) {
          if ((bitmap & (1 << (31 - bit))) !== 0) {
            const pidNum = block.base + bit;
            const pidCode = `01${pidNum.toString(16).toUpperCase().padStart(2, "0")}`;
            supported.add(pidCode);
          }
        }

        if ((bitmap & 1) === 0) break;
      } catch {
        break;
      }
    }

    if (supported.size === 0) {
      throw new Error(
        "Adapter connected, but the car ECU did not reply to PID 0100. Turn ignition ON or start the engine and retry."
      );
    }

    // Always allow 0142 to attempt ATRV fallback even if ECU omits 0142 from bitmap
    supported.add("0142");

    this.supportedPids = supported;
    return supported;
  }

  public async readVin(): Promise<VinDecoded> {
    try {
      const raw = await this.transport.sendCommand("0902", 3500);
      const hex = reassembleIsoTpHex(raw);
      const idx = hex.indexOf("4902");
      if (idx === -1) {
        return decodeVin("");
      }
      // Skip 4902 + 1-byte item count (01)
      const asciiHex = hex.slice(idx + 6);
      const bytes = hexToBytes(asciiHex).filter(
        (b) => (b >= 0x30 && b <= 0x39) || (b >= 0x41 && b <= 0x5a)
      );
      const vin = bytes.map((b) => String.fromCharCode(b)).join("").slice(0, 17);
      return decodeVin(vin);
    } catch {
      return decodeVin("");
    }
  }

  private async readAtrvFallback(def: PidDefinition): Promise<SensorReading> {
    try {
      const raw = await this.transport.sendCommand("ATRV", 2000);
      const match = /(\d+(?:\.\d+)?)\s*V?/i.exec(raw);
      if (match) {
        const volts = Number(parseFloat(match[1]).toFixed(def.decimals));
        return {
          pid: def.pid,
          name: `${def.name} (ATRV)`,
          shortName: def.shortName,
          unit: def.unit,
          subsystem: def.subsystem,
          supported: true,
          rawHex: `ATRV ${volts.toFixed(1)}V`,
          value: volts,
          min: def.min,
          max: def.max,
          normalMin: def.normalMin,
          normalMax: def.normalMax,
          status: evaluateSensorStatus(def, volts),
          timestamp: Date.now(),
        };
      }
    } catch {
      // Ignore fallback error
    }

    return {
      pid: def.pid,
      name: def.name,
      shortName: def.shortName,
      unit: def.unit,
      subsystem: def.subsystem,
      supported: false,
      rawHex: "NO DATA",
      value: null,
      min: def.min,
      max: def.max,
      normalMin: def.normalMin,
      normalMax: def.normalMax,
      status: "unsupported",
      timestamp: Date.now(),
    };
  }

  public async readSensor(pid: string): Promise<SensorReading> {
    const def = PID_MAP[pid];
    if (!def) {
      throw new Error(`Unknown PID ${pid}`);
    }

    if (
      pid !== "0142" &&
      this.supportedPids.size > 0 &&
      !this.supportedPids.has(pid)
    ) {
      return {
        pid: def.pid,
        name: def.name,
        shortName: def.shortName,
        unit: def.unit,
        subsystem: def.subsystem,
        supported: false,
        rawHex: "UNSUPPORTED",
        value: null,
        min: def.min,
        max: def.max,
        normalMin: def.normalMin,
        normalMax: def.normalMax,
        status: "unsupported",
        timestamp: Date.now(),
      };
    }

    try {
      const raw = await this.transport.sendCommand(def.pid);
      const hex = reassembleIsoTpHex(raw);
      const expectedHeader = `41${def.pid.slice(2)}`;
      const idx = hex.indexOf(expectedHeader);
      if (idx === -1) {
        if (pid === "0142") {
          return this.readAtrvFallback(def);
        }
        return {
          pid: def.pid,
          name: def.name,
          shortName: def.shortName,
          unit: def.unit,
          subsystem: def.subsystem,
          supported: false,
          rawHex: raw || "NO DATA",
          value: null,
          min: def.min,
          max: def.max,
          normalMin: def.normalMin,
          normalMax: def.normalMax,
          status: "unsupported",
          timestamp: Date.now(),
        };
      }

      const dataHex = hex.slice(idx + 4);
      const bytes = hexToBytes(dataHex);
      if (bytes.length === 0) {
        throw new Error("Empty PID payload");
      }

      const parsed = Number(def.parse(bytes).toFixed(def.decimals));
      return {
        pid: def.pid,
        name: def.name,
        shortName: def.shortName,
        unit: def.unit,
        subsystem: def.subsystem,
        supported: true,
        rawHex: hex.slice(idx, idx + 8),
        value: parsed,
        min: def.min,
        max: def.max,
        normalMin: def.normalMin,
        normalMax: def.normalMax,
        status: evaluateSensorStatus(def, parsed),
        timestamp: Date.now(),
      };
    } catch {
      if (pid === "0142") {
        return this.readAtrvFallback(def);
      }
      return {
        pid: def.pid,
        name: def.name,
        shortName: def.shortName,
        unit: def.unit,
        subsystem: def.subsystem,
        supported: false,
        rawHex: "ERR",
        value: null,
        min: def.min,
        max: def.max,
        normalMin: def.normalMin,
        normalMax: def.normalMax,
        status: "unsupported",
        timestamp: Date.now(),
      };
    }
  }

  public async readAllSensors(pidSubset?: string[]): Promise<Record<string, SensorReading>> {
    const targets = pidSubset ?? PID_DEFINITIONS.map((d) => d.pid);
    const result: Record<string, SensorReading> = {};
    for (const pid of targets) {
      result[pid] = await this.readSensor(pid);
    }
    return result;
  }

  private parseDtcResponse(raw: string, responsePrefix: string): string[] {
    const hex = reassembleIsoTpHex(raw);
    const idx = hex.indexOf(responsePrefix);
    if (idx === -1) return [];

    let body = hex.slice(idx + 2);
    if (body.length < 4) return [];

    // ISO 15765-4 CAN includes a 1-byte DTC count prefix (e.g., 43 03 0171 0300 0420)
    const maybeCount = parseInt(body.slice(0, 2), 16);
    if (maybeCount > 0 && body.length >= 2 + maybeCount * 4) {
      const remainingAfterCount = body.slice(2, 2 + maybeCount * 4);
      if (remainingAfterCount.length === maybeCount * 4) {
        body = remainingAfterCount;
      }
    }

    const prefixLookup = ["P", "C", "B", "U"];
    const codes = new Set<string>();

    for (let i = 0; i + 3 < body.length; i += 4) {
      const b1 = parseInt(body.slice(i, i + 2), 16);
      const b2 = parseInt(body.slice(i + 2, i + 4), 16);
      if (b1 === 0 && b2 === 0) continue;

      const letter = prefixLookup[(b1 >> 6) & 0x03];
      const digit1 = (b1 >> 4) & 0x03;
      const digit2 = (b1 & 0x0f).toString(16).toUpperCase();
      const digit3 = ((b2 >> 4) & 0x0f).toString(16).toUpperCase();
      const digit4 = (b2 & 0x0f).toString(16).toUpperCase();
      codes.add(`${letter}${digit1}${digit2}${digit3}${digit4}`);
    }

    return Array.from(codes);
  }

  public async readDtcs(): Promise<{
    confirmed: string[];
    pending: string[];
    permanent: string[];
  }> {
    const raw03 = await this.transport.sendCommand("03", 3500).catch(() => "");
    const raw07 = await this.transport.sendCommand("07", 3500).catch(() => "");
    const raw0A = await this.transport.sendCommand("0A", 3500).catch(() => "");

    return {
      confirmed: this.parseDtcResponse(raw03, "43"),
      pending: this.parseDtcResponse(raw07, "47"),
      permanent: this.parseDtcResponse(raw0A, "4A"),
    };
  }

  public async readReadiness(): Promise<ReadinessSummary> {
    try {
      const raw = await this.transport.sendCommand("0101");
      const hex = reassembleIsoTpHex(raw);
      const idx = hex.indexOf("4101");
      if (idx === -1 || hex.length < idx + 12) {
        throw new Error("Invalid 0101 response");
      }
      const bytes = hexToBytes(hex.slice(idx + 4, idx + 12));
      const [a, b, c, d] = bytes;
      const milOn = (a & 0x80) !== 0;
      const dtcCount = a & 0x7f;
      const compressionIgnition = (b & 0x08) !== 0;

      const monitors: ReadinessMonitor[] = [
        {
          id: "misfire",
          name: "Misfire Monitor",
          supported: (b & 0x01) !== 0,
          complete: (b & 0x10) === 0,
        },
        {
          id: "fuel",
          name: "Fuel System Monitor",
          supported: (b & 0x02) !== 0,
          complete: (b & 0x20) === 0,
        },
        {
          id: "components",
          name: "Comprehensive Components",
          supported: (b & 0x04) !== 0,
          complete: (b & 0x40) === 0,
        },
        {
          id: "catalyst",
          name: "Catalytic Converter",
          supported: (c & 0x01) !== 0,
          complete: (d & 0x01) === 0,
        },
        {
          id: "evap",
          name: "Evaporative System (EVAP)",
          supported: (c & 0x04) !== 0,
          complete: (d & 0x04) === 0,
        },
        {
          id: "o2",
          name: "Oxygen Sensor",
          supported: (c & 0x20) !== 0,
          complete: (d & 0x20) === 0,
        },
        {
          id: "o2_heater",
          name: "Oxygen Sensor Heater",
          supported: (c & 0x40) !== 0,
          complete: (d & 0x40) === 0,
        },
        {
          id: "egr",
          name: "EGR / VVT System",
          supported: (c & 0x80) !== 0,
          complete: (d & 0x80) === 0,
        },
      ];

      return { milOn, dtcCount, compressionIgnition, monitors };
    } catch {
      return {
        milOn: false,
        dtcCount: 0,
        compressionIgnition: false,
        monitors: [],
      };
    }
  }

  public async clearDtcs(): Promise<boolean> {
    const raw = await this.transport.sendCommand("04", 3000);
    return reassembleIsoTpHex(raw).includes("44") || raw.toUpperCase().includes("OK");
  }

  public async sendRaw(command: string): Promise<string> {
    return this.transport.sendCommand(command, 3000);
  }
}
