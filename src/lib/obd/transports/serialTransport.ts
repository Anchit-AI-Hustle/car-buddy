import { ObdTransport } from "./baseTransport";

interface SerialPortLike {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

interface WebSerialNavigator extends Navigator {
  serial?: {
    requestPort(): Promise<SerialPortLike>;
  };
}

interface PendingRequest {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class SerialObdTransport implements ObdTransport {
  public readonly type = "serial" as const;
  private port: SerialPortLike | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private connected = false;
  private baudRate = 38400;
  private rxBuffer = "";
  private activeRequest: PendingRequest | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private disconnectListeners = new Set<() => void>();
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder("utf-8");

  public constructor(baudRate: 38400 | 115200 = 38400) {
    this.baudRate = baudRate;
  }

  public get name(): string {
    return `USB Serial ELM327 (${this.baudRate} baud)`;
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
    const nav = navigator as WebSerialNavigator;
    if (!nav.serial) {
      throw new Error(
        "Web Serial API is not supported in this browser. Use Chrome or Edge on desktop."
      );
    }

    const port = await nav.serial.requestPort();
    try {
      await port.open({ baudRate: this.baudRate });
    } catch {
      const fallbackBaud = this.baudRate === 38400 ? 115200 : 38400;
      await port.open({ baudRate: fallbackBaud });
      this.baudRate = fallbackBaud;
    }

    this.port = port;
    this.connected = true;
    this.rxBuffer = "";

    if (port.writable) {
      this.writer = port.writable.getWriter();
    }
    if (port.readable) {
      this.reader = port.readable.getReader();
      void this.readLoop();
    }
  }

  private async readLoop(): Promise<void> {
    try {
      while (this.connected && this.reader) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          this.rxBuffer += this.decoder.decode(value, { stream: true });
          if (this.rxBuffer.includes(">")) {
            const idx = this.rxBuffer.indexOf(">");
            const completed = this.rxBuffer.slice(0, idx);
            this.rxBuffer = this.rxBuffer.slice(idx + 1);
            if (this.activeRequest) {
              clearTimeout(this.activeRequest.timer);
              const req = this.activeRequest;
              this.activeRequest = null;
              req.resolve(completed.trim());
            }
          }
        }
      }
    } catch {
      // Stream closed or unplugged
    } finally {
      if (this.connected) {
        this.connected = false;
        this.disconnectListeners.forEach((cb) => cb());
      }
    }
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    if (this.activeRequest) {
      clearTimeout(this.activeRequest.timer);
      this.activeRequest.reject(new Error("Serial port disconnected"));
      this.activeRequest = null;
    }

    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }
    } catch {
      // Ignore reader cancel errors
    }

    try {
      if (this.writer) {
        this.writer.releaseLock();
        this.writer = null;
      }
    } catch {
      // Ignore writer release errors
    }

    try {
      if (this.port) {
        await this.port.close();
        this.port = null;
      }
    } catch {
      // Ignore port close errors
    }

    this.disconnectListeners.forEach((cb) => cb());
  }

  public sendCommand(command: string, timeoutMs = 2500): Promise<string> {
    const task = this.queue.then(() => this.executeCommand(command, timeoutMs));
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async executeCommand(command: string, timeoutMs: number): Promise<string> {
    if (!this.connected || !this.writer) {
      throw new Error("USB Serial transport is not connected.");
    }

    this.rxBuffer = "";
    const payload = this.encoder.encode(`${command.trim()}\r`);

    const responsePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.activeRequest) {
          this.activeRequest = null;
          reject(new Error(`Serial timeout on ${command}`));
        }
      }, timeoutMs);
      this.activeRequest = { resolve, reject, timer };
    });

    await this.writer.write(payload);
    return responsePromise;
  }
}
