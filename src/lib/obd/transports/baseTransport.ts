import { TransportType } from "../types";

export interface ObdTransport {
  readonly type: TransportType;
  readonly name: string;
  isConnected(): boolean;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  sendCommand(command: string, timeoutMs?: number): Promise<string>;
  onDisconnect(callback: () => void): () => void;
}
