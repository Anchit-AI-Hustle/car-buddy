import { ObdTransport } from "./baseTransport";

/**
 * Wi-Fi / HTTP ELM327 Bridge Transport.
 * Works across ALL browsers and platforms (including Chrome on iOS, Safari on iOS,
 * Firefox, Android, macOS, and Windows) by speaking to a local Wi-Fi OBD-II bridge
 * endpoint (e.g. http://192.168.0.10:35000/cmd or local companion bridge).
 */
export class WifiObdTransport implements ObdTransport {
  public readonly type = "wifi" as const;
  private endpointUrl: string;
  private connected = false;
  private disconnectListeners = new Set<() => void>();

  public constructor(endpointUrl = "http://192.168.0.10:35000") {
    this.endpointUrl = endpointUrl.replace(/\/$/, "");
  }

  public get name(): string {
    return `Wi-Fi OBD Bridge (${this.endpointUrl})`;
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
    if (!this.endpointUrl.startsWith("http://") && !this.endpointUrl.startsWith("https://")) {
      throw new Error("Wi-Fi OBD bridge URL must start with http:// or https://");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(`${this.endpointUrl}/cmd?q=ATI`, {
        method: "GET",
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Wi-Fi bridge returned HTTP ${res.status}`);
      }
      this.connected = true;
    } catch {
      throw new Error(
        `Could not reach Wi-Fi OBD bridge at ${this.endpointUrl}. Connect to your Wi-Fi ELM327 hotspot or run a local bridge, or use Bluefy on iOS (/get) for direct BLE.`
      );
    } finally {
      clearTimeout(timer);
    }
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    this.disconnectListeners.forEach((cb) => cb());
  }

  public async sendCommand(command: string, timeoutMs = 2500): Promise<string> {
    if (!this.connected) {
      throw new Error("Wi-Fi OBD bridge is not connected.");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(
        `${this.endpointUrl}/cmd?q=${encodeURIComponent(command.trim())}`,
        { method: "GET", signal: controller.signal }
      );
      if (!res.ok) {
        throw new Error(`Wi-Fi bridge HTTP ${res.status}`);
      }
      return (await res.text()).trim();
    } finally {
      clearTimeout(timer);
    }
  }
}
