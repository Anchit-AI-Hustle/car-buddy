import { ObdTransport } from "./baseTransport";

interface BleProfile {
  serviceUuid: string;
  txUuid: string;
  rxUuid: string;
  label: string;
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
];

interface WebBluetoothCharacteristic {
  uuid: string;
  properties: {
    write: boolean;
    writeWithoutResponse: boolean;
    notify: boolean;
    indicate: boolean;
  };
  value?: DataView;
  startNotifications(): Promise<WebBluetoothCharacteristic>;
  stopNotifications(): Promise<WebBluetoothCharacteristic>;
  writeValue(value: BufferSource): Promise<void>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
}

interface WebBluetoothService {
  getCharacteristic(uuid: string): Promise<WebBluetoothCharacteristic>;
  getCharacteristics(): Promise<WebBluetoothCharacteristic[]>;
}

interface WebBluetoothGattServer {
  connected: boolean;
  connect(): Promise<WebBluetoothGattServer>;
  disconnect(): void;
  getPrimaryService(uuid: string): Promise<WebBluetoothService>;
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

interface PendingRequest {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class BleObdTransport implements ObdTransport {
  public readonly type = "ble" as const;
  private device: WebBluetoothDevice | null = null;
  private server: WebBluetoothGattServer | null = null;
  private txChar: WebBluetoothCharacteristic | null = null;
  private rxChar: WebBluetoothCharacteristic | null = null;
  private adapterLabel = "BLE OBD-II Adapter";
  private rxBuffer = "";
  private activeRequest: PendingRequest | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private disconnectListeners = new Set<() => void>();
  private reconnecting = false;
  private manualDisconnect = false;
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder("utf-8");

  public get name(): string {
    return this.adapterLabel;
  }

  public isConnected(): boolean {
    return Boolean(this.server?.connected && this.txChar && this.rxChar);
  }

  public onDisconnect(callback: () => void): () => void {
    this.disconnectListeners.add(callback);
    return () => {
      this.disconnectListeners.delete(callback);
    };
  }

  private readonly handleNotification = (event: Event): void => {
    const target = event.target as unknown as WebBluetoothCharacteristic;
    if (!target.value) return;
    const chunk = this.decoder.decode(target.value);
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
    this.disconnectListeners.forEach((cb) => cb());
  }

  public async connect(): Promise<void> {
    const nav = navigator as WebBluetoothNavigator;
    if (!nav.bluetooth) {
      throw new Error(
        "Web Bluetooth is not supported in this browser. Use Chrome or Edge on desktop/Android, or Bluefy on iOS."
      );
    }

    this.manualDisconnect = false;
    const optionalServices = BLE_PROFILES.map((p) => p.serviceUuid);

    const device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices,
    });

    if (!device.gatt) {
      throw new Error("Selected Bluetooth device does not expose a GATT server.");
    }

    this.device = device;
    this.adapterLabel = device.name?.trim() || "BLE OBD-II Adapter";
    this.device.addEventListener("gattserverdisconnected", this.handleGattDisconnected);

    this.server = await device.gatt.connect();
    await this.bindCharacteristics(this.server);
  }

  private async bindCharacteristics(server: WebBluetoothGattServer): Promise<void> {
    for (const profile of BLE_PROFILES) {
      try {
        const service = await server.getPrimaryService(profile.serviceUuid);
        let tx: WebBluetoothCharacteristic | null = null;
        let rx: WebBluetoothCharacteristic | null = null;

        try {
          tx = await service.getCharacteristic(profile.txUuid);
          rx =
            profile.txUuid === profile.rxUuid
              ? tx
              : await service.getCharacteristic(profile.rxUuid);
        } catch {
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
          return;
        }
      } catch {
        // Try next known GATT profile
      }
    }

    throw new Error(
      "Connected to Bluetooth device, but no compatible ELM327 GATT UART service (FFF0, FFE0, 18F0, or vLinker) was found."
    );
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    if (this.activeRequest) {
      clearTimeout(this.activeRequest.timer);
      this.activeRequest.reject(new Error("Disconnected by user"));
      this.activeRequest = null;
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
    if (!this.isConnected() || !this.txChar) {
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

    if (
      this.txChar.properties.writeWithoutResponse &&
      this.txChar.writeValueWithoutResponse
    ) {
      await this.txChar.writeValueWithoutResponse(payload);
    } else {
      await this.txChar.writeValue(payload);
    }

    return responsePromise;
  }
}
