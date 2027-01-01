import { ObdTransport } from "./baseTransport";

interface BleProfile {
  serviceUuid: string;
  txUuid?: string;
  rxUuid?: string;
  label: string;
}

export interface BleConnectOptions {
  mode?: "all" | "name_filter";
  namePrefix?: string;
}

const BLE_PROFILES: BleProfile[] = [
  {
    serviceUuid: "0000fff0-0000-1000-8000-00805f9b34fb",
    txUuid: "0000fff2-0000-1000-8000-00805f9b34fb",
    rxUuid: "0000fff1-0000-1000-8000-00805f9b34fb",
    label: "Vgate / Generic ELM327 FFF0",
  },
  {
    serviceUuid: "0000ffe0-0000-1000-8000-00805f9b34fb",
    txUuid: "0000ffe1-0000-1000-8000-00805f9b34fb",
    rxUuid: "0000ffe1-0000-1000-8000-00805f9b34fb",
    label: "HM-10 / ELM327 FFE0",
  },
  {
    serviceUuid: "000018f0-0000-1000-8000-00805f9b34fb",
    txUuid: "00002af1-0000-1000-8000-00805f9b34fb",
    rxUuid: "00002af0-0000-1000-8000-00805f9b34fb",
    label: "Veepeak / Vgate 18F0",
  },
  {
    serviceUuid: "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
    txUuid: "bef8d6c9-9c21-4c9e-b632-bd58c1009f9f",
    rxUuid: "bef8d6c9-9c21-4c9e-b632-bd58c1009f9f",
    label: "Vgate vLinker / Custom UART",
  },
  {
    serviceUuid: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
    txUuid: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
    rxUuid: "6e400003-b5a3-f393-e0a9-e50e24dcca9e",
    label: "Nordic UART (OBDLink / ESP32)",
  },
  {
    serviceUuid: "49535343-fe7d-4ae5-8fa9-9fafd205e455",
    txUuid: "49535343-8841-43f4-a8d4-ecbe34729bb3",
    rxUuid: "49535343-1e4d-4bd9-ba61-23c647249616",
    label: "ISSC / Microchip Transparent UART",
  },
  {
    serviceUuid: "0000fefb-0000-1000-8000-00805f9b34fb",
    label: "Telit / Stollmann BLE UART",
  },
  {
    serviceUuid: "0000ffb0-0000-1000-8000-00805f9b34fb",
    label: "Generic BLE Serial FFB0",
  },
  {
    serviceUuid: "0000ffa0-0000-1000-8000-00805f9b34fb",
    label: "Generic BLE Serial FFA0",
  },
  {
    serviceUuid: "0000ff00-0000-1000-8000-00805f9b34fb",
    label: "Generic BLE Serial FF00",
  },
  {
    serviceUuid: "0000ae00-0000-1000-8000-00805f9b34fb",
    label: "Custom BLE UART AE00",
  },
  {
    serviceUuid: "0000abf0-0000-1000-8000-00805f9b34fb",
    label: "Custom BLE UART ABF0",
  },
];

// Common adapter + user car Bluetooth prefixes (explicitly includes "my car" variants)
const KNOWN_NAME_PREFIXES = [
  "my car",
  "My Car",
  "MY CAR",
  "MY_CAR",
  "MyCar",
  "Car",
  "CAR",
  "OBD",
  "ELM",
  "V-LINK",
  "Vgate",
  "IOS-Vlink",
  "VEEPEAK",
  "Veepeak",
  "iCar",
  "vLinker",
  "OBDLink",
  "BLE",
];

interface WebBluetoothCharacteristic {
  uuid: string;
  properties: {
    write?: boolean;
    writeWithoutResponse?: boolean;
    notify?: boolean;
    indicate?: boolean;
  };
  value?: DataView;
  startNotifications(): Promise<WebBluetoothCharacteristic>;
  stopNotifications(): Promise<WebBluetoothCharacteristic>;
  writeValue(value: Uint8Array): Promise<void>;
  writeValueWithoutResponse?(value: Uint8Array): Promise<void>;
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
}

interface WebBluetoothService {
  uuid?: string;
  getCharacteristic(uuid: string): Promise<WebBluetoothCharacteristic>;
  getCharacteristics(): Promise<WebBluetoothCharacteristic[]>;
}

interface WebBluetoothGattServer {
  connected: boolean;
  connect(): Promise<WebBluetoothGattServer>;
  disconnect(): void;
  getPrimaryService(uuid: string): Promise<WebBluetoothService>;
  getPrimaryServices?(): Promise<WebBluetoothService[]>;
}

interface WebBluetoothDevice {
  id: string;
  name?: string;
  gatt?: WebBluetoothGattServer;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

interface WebBluetoothNavigator extends Navigator {
  bluetooth?: {
    requestDevice(options: {
      acceptAllDevices?: boolean;
      filters?: Array<{ namePrefix?: string; services?: string[] }>;
      optionalServices?: string[];
    }): Promise<WebBluetoothDevice>;
  };
}

interface CapacitorBleCharacteristic {
  uuid: string;
  properties?: {
    write?: boolean;
    writeWithoutResponse?: boolean;
    notify?: boolean;
    indicate?: boolean;
  };
}

interface CapacitorBleService {
  uuid: string;
  characteristics?: CapacitorBleCharacteristic[];
}

interface CapacitorBlePlugin {
  initialize(options?: { androidNeverForLocation?: boolean }): Promise<void>;
  requestDevice(options?: {
    services?: string[];
    optionalServices?: string[];
    namePrefix?: string;
  }): Promise<{ deviceId: string; name?: string }>;
  connect(options: { deviceId: string }): Promise<void>;
  disconnect(options: { deviceId: string }): Promise<void>;
  getServices(options: { deviceId: string }): Promise<{ services: CapacitorBleService[] }>;
  startNotifications(options: {
    deviceId: string;
    service: string;
    characteristic: string;
  }): Promise<void>;
  stopNotifications(options: {
    deviceId: string;
    service: string;
    characteristic: string;
  }): Promise<void>;
  write(options: {
    deviceId: string;
    service: string;
    characteristic: string;
    value: string;
  }): Promise<void>;
  writeWithoutResponse?(options: {
    deviceId: string;
    service: string;
    characteristic: string;
    value: string;
  }): Promise<void>;
  addListener(
    eventName: string,
    listener: (data: { value?: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

interface PendingRequest {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

function getCapacitorBle(): CapacitorBlePlugin | null {
  if (typeof window === "undefined") return null;
  const cap = (
    window as unknown as {
      Capacitor?: { Plugins?: { BluetoothLe?: CapacitorBlePlugin } };
    }
  ).Capacitor;
  return cap?.Plugins?.BluetoothLe ?? null;
}

function bytesToHexString(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(" ");
}

function hexStringToUtf8(hex: string, decoder: TextDecoder): string {
  const clean = hex.replace(/[^0-9a-fA-F]/g, "");
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return decoder.decode(out);
}

export class BleObdTransport implements ObdTransport {
  public readonly type = "ble" as const;
  private device: WebBluetoothDevice | null = null;
  private server: WebBluetoothGattServer | null = null;
  private txChar: WebBluetoothCharacteristic | null = null;
  private rxChar: WebBluetoothCharacteristic | null = null;

  // Native Capacitor CoreBluetooth / Android BLE state
  private capBle: CapacitorBlePlugin | null = null;
  private capDeviceId: string | null = null;
  private capServiceUuid: string | null = null;
  private capTxUuid: string | null = null;
  private capRxUuid: string | null = null;
  private capWriteNoResp = false;
  private capListenerRemove: (() => Promise<void>) | null = null;

  private adapterLabel = "BLE OBD-II Adapter";
  private rxBuffer = "";
  private activeRequest: PendingRequest | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private disconnectListeners = new Set<() => void>();
  private reconnecting = false;
  private manualDisconnect = false;
  private readonly options: BleConnectOptions;
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder("utf-8");

  public constructor(options: BleConnectOptions = {}) {
    this.options = options;
  }

  public get name(): string {
    return this.adapterLabel;
  }

  public isConnected(): boolean {
    if (this.capBle && this.capDeviceId && this.capTxUuid && this.capRxUuid) {
      return true;
    }
    return Boolean(this.server?.connected && this.txChar && this.rxChar);
  }

  public onDisconnect(callback: () => void): () => void {
    this.disconnectListeners.add(callback);
    return () => {
      this.disconnectListeners.delete(callback);
    };
  }

  private pushIncomingChunk(chunk: string): void {
    this.rxBuffer += chunk;
    if (this.rxBuffer.includes(">")) {
      const promptIndex = this.rxBuffer.indexOf(">");
      const completed = this.rxBuffer.slice(0, promptIndex);
      this.rxBuffer = this.rxBuffer.slice(promptIndex + 1);
      if (this.activeRequest) {
        clearTimeout(this.activeRequest.timer);
        const req = this.activeRequest;
        this.activeRequest = null;
        req.resolve(completed.trim());
      }
    }
  }

  private readonly handleNotification = (event: Event): void => {
    const target = event.target as unknown as WebBluetoothCharacteristic;
    if (!target.value) return;
    this.pushIncomingChunk(this.decoder.decode(target.value));
  };

  private readonly handleGattDisconnected = (): void => {
    if (this.activeRequest) {
      clearTimeout(this.activeRequest.timer);
      this.activeRequest.reject(new Error("BLE adapter disconnected"));
      this.activeRequest = null;
    }

    if (this.manualDisconnect || !this.device) {
      this.emitDisconnect();
      return;
    }

    if (!this.reconnecting) {
      this.reconnecting = true;
      void this.attemptAutoReconnect();
    }
  };

  private async attemptAutoReconnect(): Promise<void> {
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (!this.device?.gatt || this.manualDisconnect) {
        this.emitDisconnect();
        return;
      }
      this.server = await this.device.gatt.connect();
      await this.bindCharacteristics(this.server);
    } catch {
      this.emitDisconnect();
    } finally {
      this.reconnecting = false;
    }
  }

  private emitDisconnect(): void {
    this.txChar = null;
    this.rxChar = null;
    this.server = null;
    this.capDeviceId = null;
    this.capServiceUuid = null;
    this.capTxUuid = null;
    this.capRxUuid = null;
    this.disconnectListeners.forEach((cb) => cb());
  }

  private async connectViaCapacitor(plugin: CapacitorBlePlugin): Promise<void> {
    this.manualDisconnect = false;
    await plugin.initialize({ androidNeverForLocation: false });

    const optionalServices = BLE_PROFILES.map((p) => p.serviceUuid);
    const reqOpts: { optionalServices: string[]; namePrefix?: string } = {
      optionalServices,
    };
    if (this.options.mode === "name_filter" && this.options.namePrefix?.trim()) {
      reqOpts.namePrefix = this.options.namePrefix.trim();
    }

    const dev = await plugin.requestDevice(reqOpts);
    await plugin.connect({ deviceId: dev.deviceId });

    const { services } = await plugin.getServices({ deviceId: dev.deviceId });
    let matchedSvc: string | null = null;
    let matchedTx: string | null = null;
    let matchedRx: string | null = null;
    let writeNoResp = false;

    for (const svc of services ?? []) {
      let tx: CapacitorBleCharacteristic | null = null;
      let rx: CapacitorBleCharacteristic | null = null;
      for (const ch of svc.characteristics ?? []) {
        if (!tx && (ch.properties?.write || ch.properties?.writeWithoutResponse)) {
          tx = ch;
        }
        if (!rx && (ch.properties?.notify || ch.properties?.indicate)) {
          rx = ch;
        }
      }
      if (tx && rx) {
        matchedSvc = svc.uuid;
        matchedTx = tx.uuid;
        matchedRx = rx.uuid;
        writeNoResp = Boolean(tx.properties?.writeWithoutResponse);
        break;
      }
    }

    if (!matchedSvc || !matchedTx || !matchedRx) {
      await plugin.disconnect({ deviceId: dev.deviceId }).catch(() => undefined);
      throw new Error(
        `Connected to "${dev.name || dev.deviceId}" via native Bluetooth, but no ELM327 GATT UART service was found. Plug a BLE 4.0+ ELM327 adapter into the 16-pin OBD-II port.`
      );
    }

    this.capBle = plugin;
    this.capDeviceId = dev.deviceId;
    this.capServiceUuid = matchedSvc;
    this.capTxUuid = matchedTx;
    this.capRxUuid = matchedRx;
    this.capWriteNoResp = writeNoResp;
    this.adapterLabel = dev.name?.trim() || "Native BLE OBD-II Adapter";
    this.rxBuffer = "";

    const eventKey = `notification|${dev.deviceId}|${matchedSvc}|${matchedRx}`;
    const handle = await plugin.addListener(eventKey, (data) => {
      if (data?.value) {
        this.pushIncomingChunk(hexStringToUtf8(data.value, this.decoder));
      }
    });
    this.capListenerRemove = handle.remove;

    await plugin.startNotifications({
      deviceId: dev.deviceId,
      service: matchedSvc,
      characteristic: matchedRx,
    });
  }

  public async connect(): Promise<void> {
    // 1. Native iOS / Android Capacitor CoreBluetooth path (works inside native .ipa / .apk!)
    const capBle = getCapacitorBle();
    if (capBle) {
      await this.connectViaCapacitor(capBle);
      return;
    }

    // 2. Standard Web Bluetooth (Android Chrome/Edge/Brave, Desktop Chrome/Edge, iOS Bluefy)
    const nav = navigator as WebBluetoothNavigator;
    if (!nav.bluetooth) {
      const ua = navigator.userAgent || "";
      const isIos =
        /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (isIos) {
        throw new Error(
          "Apple iOS blocks browser Bluetooth in Safari, Chrome on iOS, and Home Screen (.mobileconfig) WebClips. For Bluetooth on iPhone, use the signed native Car Buddy .ipa (CoreBluetooth), open Car Buddy in Bluefy (App Store), or connect via Wi-Fi OBD-II Bridge."
        );
      }
      throw new Error(
        "Web Bluetooth is not available in this browser. Open /get for compatible iOS, Android, and desktop apps, or use Chrome/Edge."
      );
    }

    this.manualDisconnect = false;
    const optionalServices = BLE_PROFILES.map((p) => p.serviceUuid);

    let device: WebBluetoothDevice;
    if (this.options.mode === "name_filter") {
      const customPrefix = this.options.namePrefix?.trim();
      const prefixes = customPrefix
        ? Array.from(
            new Set([
              customPrefix,
              customPrefix.toLowerCase(),
              customPrefix.toUpperCase(),
              ...KNOWN_NAME_PREFIXES,
            ])
          )
        : KNOWN_NAME_PREFIXES;

      const filters: Array<{ namePrefix?: string; services?: string[] }> = [
        ...prefixes.map((namePrefix) => ({ namePrefix })),
        ...BLE_PROFILES.slice(0, 6).map((p) => ({ services: [p.serviceUuid] })),
      ];

      device = await nav.bluetooth.requestDevice({
        filters,
        optionalServices,
      });
    } else {
      device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices,
      });
    }

    if (!device.gatt) {
      throw new Error("Selected Bluetooth device does not expose a GATT server.");
    }

    this.device = device;
    this.adapterLabel = device.name?.trim() || "BLE OBD-II Adapter";
    this.device.addEventListener("gattserverdisconnected", this.handleGattDisconnected);

    this.server = await device.gatt.connect();
    await this.bindCharacteristics(this.server);
  }

  private async tryBindService(
    service: WebBluetoothService,
    txUuid?: string,
    rxUuid?: string
  ): Promise<boolean> {
    let tx: WebBluetoothCharacteristic | null = null;
    let rx: WebBluetoothCharacteristic | null = null;

    if (txUuid && rxUuid) {
      try {
        tx = await service.getCharacteristic(txUuid);
        rx = txUuid === rxUuid ? tx : await service.getCharacteristic(rxUuid);
      } catch {
        tx = null;
        rx = null;
      }
    }

    if (!tx || !rx) {
      const allChars = await service.getCharacteristics();
      for (const ch of allChars) {
        if (!tx && (ch.properties.write || ch.properties.writeWithoutResponse)) {
          tx = ch;
        }
        if (!rx && (ch.properties.notify || ch.properties.indicate)) {
          rx = ch;
        }
      }
    }

    if (tx && rx) {
      this.txChar = tx;
      this.rxChar = rx;
      this.rxBuffer = "";
      await this.rxChar.startNotifications();
      this.rxChar.addEventListener(
        "characteristicvaluechanged",
        this.handleNotification
      );
      return true;
    }

    return false;
  }

  private async bindCharacteristics(server: WebBluetoothGattServer): Promise<void> {
    for (const profile of BLE_PROFILES) {
      try {
        const service = await server.getPrimaryService(profile.serviceUuid);
        const bound = await this.tryBindService(
          service,
          profile.txUuid,
          profile.rxUuid
        );
        if (bound) return;
      } catch {
        // Try next known GATT profile
      }
    }

    if (server.getPrimaryServices) {
      try {
        const allServices = await server.getPrimaryServices();
        for (const svc of allServices) {
          try {
            const bound = await this.tryBindService(svc);
            if (bound) return;
          } catch {
            // Skip non-UART services
          }
        }
      } catch {
        // getPrimaryServices restricted on some browsers
      }
    }

    throw new Error(
      `Connected to "${this.adapterLabel}", but it does not expose an ELM327 OBD-II GATT UART service. Note: Your car's built-in stereo/hands-free Bluetooth (often named "my car") only handles calls/audio, not ECU diagnostics. Plug a BLE 4.0+ ELM327 adapter into the 16-pin OBD-II port, disconnect it from Phone Bluetooth Settings, and pair it inside Car Buddy.`
    );
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    if (this.activeRequest) {
      clearTimeout(this.activeRequest.timer);
      this.activeRequest.reject(new Error("Disconnected by user"));
      this.activeRequest = null;
    }

    if (this.capBle && this.capDeviceId) {
      try {
        if (this.capServiceUuid && this.capRxUuid) {
          await this.capBle.stopNotifications({
            deviceId: this.capDeviceId,
            service: this.capServiceUuid,
            characteristic: this.capRxUuid,
          });
        }
        if (this.capListenerRemove) {
          await this.capListenerRemove();
          this.capListenerRemove = null;
        }
        await this.capBle.disconnect({ deviceId: this.capDeviceId });
      } catch {
        // Ignore teardown errors
      }
    }

    if (this.rxChar) {
      try {
        this.rxChar.removeEventListener(
          "characteristicvaluechanged",
          this.handleNotification
        );
        await this.rxChar.stopNotifications();
      } catch {
        // Ignore teardown errors
      }
    }

    if (this.device) {
      this.device.removeEventListener(
        "gattserverdisconnected",
        this.handleGattDisconnected
      );
    }

    if (this.server?.connected) {
      this.server.disconnect();
    }

    this.emitDisconnect();
  }

  public sendCommand(command: string, timeoutMs = 2500): Promise<string> {
    const task = this.queue.then(() => this.executeCommand(command, timeoutMs));
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async executeCommand(command: string, timeoutMs: number): Promise<string> {
    if (!this.isConnected()) {
      throw new Error("BLE transport is not connected.");
    }

    this.rxBuffer = "";
    const payload = this.encoder.encode(`${command.trim()}\r`);

    const responsePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.activeRequest) {
          this.activeRequest = null;
          const partial = this.rxBuffer.trim();
          this.rxBuffer = "";
          if (partial) {
            resolve(partial);
          } else {
            reject(new Error(`Timeout waiting for ELM327 response to ${command}`));
          }
        }
      }, timeoutMs);

      this.activeRequest = { resolve, reject, timer };
    });

    if (this.capBle && this.capDeviceId && this.capServiceUuid && this.capTxUuid) {
      const hexVal = bytesToHexString(payload);
      const writeOpts = {
        deviceId: this.capDeviceId,
        service: this.capServiceUuid,
        characteristic: this.capTxUuid,
        value: hexVal,
      };
      if (this.capWriteNoResp && this.capBle.writeWithoutResponse) {
        try {
          await this.capBle.writeWithoutResponse(writeOpts);
        } catch {
          await this.capBle.write(writeOpts);
        }
      } else {
        await this.capBle.write(writeOpts);
      }
      return responsePromise;
    }

    if (!this.txChar) {
      throw new Error("BLE TX characteristic not bound.");
    }

    if (
      this.txChar.properties.writeWithoutResponse &&
      this.txChar.writeValueWithoutResponse
    ) {
      try {
        await this.txChar.writeValueWithoutResponse(payload);
      } catch {
        await this.txChar.writeValue(payload);
      }
    } else {
      await this.txChar.writeValue(payload);
    }

    return responsePromise;
  }
}
