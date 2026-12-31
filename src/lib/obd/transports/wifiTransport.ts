import { ObdTransport } from "./baseTransport";

/**
 * Wi-Fi / WebSocket / HTTP ELM327 Bridge Transport.
 * Works across ALL browsers and platforms (including Chrome on iOS, Safari on iOS,
 * Firefox, Android, macOS, and Windows).
 *
 * Supports:
 * 1. WebSocket bridge: ws://127.0.0.1:8765 or wss://...
 * 2. HTTP bridge: http://127.0.0.1:8765 (run `node scripts/wifi-obd-bridge.mjs` to bridge
 *    any standard TCP 192.168.0.10:35000 Wi-Fi ELM327 dongle to the browser).
 */
export class WifiObdTransport implements ObdTransport {
  public readonly type = "wifi" as const;
  private endpointUrl: string;
  private connected = false;
  private ws: WebSocket | null = null;
  private rxBuffer = "";
  private activeResolve: ((val: string) => void) | null = null;
  private activeReject: ((err: Error) => void) | null = null;
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private disconnectListeners = new Set<() => void>();

  public constructor(endpointUrl = "http://127.0.0.1:8765") {
    this.endpointUrl = endpointUrl.trim().replace(/\/$/, "");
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

  private isWebSocketUrl(): boolean {
    return (
      this.endpointUrl.startsWith("ws://") ||
      this.endpointUrl.startsWith("wss://")
    );
  }

  public async connect(): Promise<void> {
    if (
      !this.endpointUrl.startsWith("http://") &&
      !this.endpointUrl.startsWith("https://") &&
      !this.isWebSocketUrl()
    ) {
      throw new Error(
        "Wi-Fi OBD bridge URL must start with http://, https://, ws://, or wss://"
      );
    }

    if (this.isWebSocketUrl()) {
      await new Promise<void>((resolve, reject) => {
        const socket = new WebSocket(this.endpointUrl);
        const timer = setTimeout(() => {
          socket.close();
          reject(
            new Error(
              `Timed out connecting to WebSocket OBD bridge at ${this.endpointUrl}.`
            )
          );
        }, 4000);

        socket.onopen = () => {
          clearTimeout(timer);
          this.ws = socket;
          this.connected = true;
          resolve();
        };

        socket.onerror = () => {
          clearTimeout(timer);
          reject(
            new Error(
              `Could not reach WebSocket OBD bridge at ${this.endpointUrl}. Start scripts/wifi-obd-bridge.mjs on a device joined to your Wi-Fi ELM327 hotspot.`
            )
          );
        };

        socket.onmessage = (ev) => {
          const text = typeof ev.data === "string" ? ev.data : "";
          this.rxBuffer += text;
          if (this.rxBuffer.includes(">")) {
            const idx = this.rxBuffer.indexOf(">");
            const done = this.rxBuffer.slice(0, idx).trim();
            this.rxBuffer = this.rxBuffer.slice(idx + 1);
            if (this.activeTimer) clearTimeout(this.activeTimer);
            const res = this.activeResolve;
            this.activeResolve = null;
            this.activeReject = null;
            res?.(done);
          }
        };

        socket.onclose = () => {
          if (this.connected) {
            this.connected = false;
            this.disconnectListeners.forEach((cb) => cb());
          }
        };
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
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
        `Could not reach Wi-Fi OBD bridge at ${this.endpointUrl}. Standard Wi-Fi ELM327 dongles (192.168.0.10:35000) speak raw TCP — run "node scripts/wifi-obd-bridge.mjs" to bridge it to this browser, or connect directly via BLE 4.0+.`
      );
    } finally {
      clearTimeout(timer);
    }
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    if (this.activeTimer) clearTimeout(this.activeTimer);
    if (this.activeReject) {
      this.activeReject(new Error("Wi-Fi OBD bridge disconnected"));
      this.activeResolve = null;
      this.activeReject = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.disconnectListeners.forEach((cb) => cb());
  }

  public sendCommand(command: string, timeoutMs = 3000): Promise<string> {
    const task = this.queue.then(() => this.executeCommand(command, timeoutMs));
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async executeCommand(
    command: string,
    timeoutMs: number
  ): Promise<string> {
    if (!this.connected) {
      throw new Error("Wi-Fi OBD bridge is not connected.");
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.rxBuffer = "";
      return new Promise<string>((resolve, reject) => {
        this.activeResolve = resolve;
        this.activeReject = reject;
        this.activeTimer = setTimeout(() => {
          const partial = this.rxBuffer.trim();
          this.rxBuffer = "";
          this.activeResolve = null;
          this.activeReject = null;
          if (partial) resolve(partial);
          else reject(new Error(`Wi-Fi WS timeout on ${command}`));
        }, timeoutMs);
        this.ws?.send(`${command.trim()}\r`);
      });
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
