"use client";

import React, { useEffect, useState } from "react";
import {
  Bluetooth,
  CheckCircle2,
  Cpu,
  Send,
  Settings2,
  Smartphone,
  Terminal,
  Trash2,
  Usb,
  XCircle,
} from "lucide-react";
import { useCarBuddy } from "@/context/CarBuddyContext";

interface BrowserCapabilities {
  isSecureContext: boolean;
  hasBluetooth: boolean;
  hasSerial: boolean;
  isIos: boolean;
  userAgent: string;
}

const QUICK_COMMANDS = [
  { cmd: "ATI", desc: "Adapter Version" },
  { cmd: "ATRV", desc: "Battery Voltage" },
  { cmd: "ATDP", desc: "Active Protocol" },
  { cmd: "0100", desc: "PIDs 01-20" },
  { cmd: "010C", desc: "Engine RPM" },
  { cmd: "0105", desc: "Coolant Temp" },
  { cmd: "03", desc: "Confirmed DTCs" },
  { cmd: "0902", desc: "Read VIN" },
];

const SETUP_STEPS = [
  {
    step: 1,
    title: "Plug In BLE 4.0+ Adapter",
    detail:
      "Insert a genuine Vgate iCar Pro BLE 4.0, Veepeak OBDCheck BLE, or Vgate vLinker MC+ into the 16-pin OBD-II port under the driver-side footwell.",
  },
  {
    step: 2,
    title: "Start the Engine",
    detail:
      "Turn ignition ON and start the car so live alternator voltage (13.6-14.4V), coolant temp, O2 sensors, and fuel trims are active.",
  },
  {
    step: 3,
    title: "Skip Manual OS Pairing",
    detail:
      "Keep Bluetooth turned ON, but do NOT manually pair the BLE adapter inside iOS or macOS Bluetooth Settings. Car Buddy connects directly via GATT.",
  },
  {
    step: 4,
    title: "Tap Connect Car",
    detail:
      "Click the Connect Car (BLE) button in the top bar. Select your adapter (e.g., IOS-Vlink or VEEPEAK) in the browser picker.",
  },
  {
    step: 5,
    title: "Automatic ELM327 Handshake",
    detail:
      "Car Buddy binds GATT UUIDs (FFF0, FFE0, 18F0, or vLinker), sends ATZ/ATE0/ATL0/ATS0/ATH0/ATSP0, reads VIN (0902), sweeps PIDs, and begins live streaming.",
  },
];

export default function SetupPage() {
  const {
    atLogs,
    sendRawAtCommand,
    clearAtLogs,
    connectBle,
    connectSerial,
    transportType,
    adapterName,
  } = useCarBuddy();

  const [caps, setCaps] = useState<BrowserCapabilities>({
    isSecureContext: true,
    hasBluetooth: false,
    hasSerial: false,
    isIos: false,
    userAgent: "",
  });

  const [commandInput, setCommandInput] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isIos =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setCaps({
      isSecureContext: window.isSecureContext,
      hasBluetooth: "bluetooth" in navigator,
      hasSerial: "serial" in navigator,
      isIos,
      userAgent: ua,
    });
  }, []);

  const handleSend = async (cmdToSend?: string) => {
    const raw = (cmdToSend ?? commandInput).trim();
    if (!raw) return;
    setSending(true);
    try {
      await sendRawAtCommand(raw);
      if (!cmdToSend) setCommandInput("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-emerald-400" />
            Hardware, Bluetooth & AT Diagnostics Console
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Verify browser Web Bluetooth / Web Serial support, follow the 5-step
            OBD-II setup, or send raw ELM327 AT commands directly.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void connectBle()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
          >
            <Bluetooth className="w-4 h-4" />
            Pair BLE Adapter
          </button>
          <button
            type="button"
            onClick={() => void connectSerial(38400)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700"
          >
            <Usb className="w-4 h-4" />
            Connect USB Serial
          </button>
        </div>
      </div>

      {/* Automatic Browser Capability Checker */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Automatic Browser Capability Checker
          </h2>
          <span className="text-xs font-mono text-slate-400">
            Active: {adapterName} ({transportType})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-200">HTTPS Secure</div>
              <div className="text-[11px] text-slate-500">Required for BLE</div>
            </div>
            {caps.isSecureContext ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-400" />
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-200">Web Bluetooth</div>
              <div className="text-[11px] text-slate-500">
                navigator.bluetooth
              </div>
            </div>
            {caps.hasBluetooth ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <XCircle className="w-5 h-5 text-amber-400" />
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-200">Web Serial</div>
              <div className="text-[11px] text-slate-500">
                navigator.serial (USB)
              </div>
            </div>
            {caps.hasSerial ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <XCircle className="w-5 h-5 text-slate-500" />
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-200">iOS / iPadOS</div>
              <div className="text-[11px] text-slate-500">
                {caps.isIos ? "Detected iOS" : "Desktop / Android"}
              </div>
            </div>
            <Smartphone
              className={`w-5 h-5 ${
                caps.isIos ? "text-amber-400" : "text-emerald-400"
              }`}
            />
          </div>
        </div>

        {(caps.isIos || !caps.hasBluetooth) && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1">
            <div className="font-semibold text-amber-100">
              iPhone / iPad (iOS) & Safari Guidance
            </div>
            <p>
              Apple WebKit blocks Web Bluetooth inside Safari and Chrome on iOS.
              To connect your BLE OBD-II adapter on iPhone with zero extra setup,
              open{" "}
              <span className="font-mono text-amber-100">
                https://car-buddy.anchit-tandon.com
              </span>{" "}
              inside the free <strong>Bluefy</strong> or <strong>WebBLE</strong>{" "}
              browser from the App Store. On macOS or Android, use Chrome, Edge,
              or Brave directly.
            </p>
          </div>
        )}
      </section>

      {/* 5-Step Hardware Setup Guide */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            5-Step Car-to-App Hardware Setup (Vgate iCar Pro BLE 4.0 & Veepeak
            OBDCheck BLE)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {SETUP_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono font-bold text-xs flex items-center justify-center">
                {item.step}
              </div>
              <div className="text-xs font-semibold text-slate-100">
                {item.title}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Raw ELM327 AT-Command Terminal */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Raw ELM327 AT-Command Terminal
            </h2>
          </div>
          <button
            type="button"
            onClick={clearAtLogs}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Output
          </button>
        </div>

        {/* Quick Command Pills */}
        <div className="flex flex-wrap gap-2">
          {QUICK_COMMANDS.map((q) => (
            <button
              key={q.cmd}
              type="button"
              disabled={sending}
              onClick={() => void handleSend(q.cmd)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-200 transition-colors"
            >
              <span className="text-emerald-400 font-bold">{q.cmd}</span>{" "}
              <span className="text-slate-500">({q.desc})</span>
            </button>
          ))}
        </div>

        {/* Input Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder="Enter raw AT or OBD-II hex command (e.g. ATI, ATRV, 0100, 03)"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={sending || !commandInput.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>

        {/* Console Output Log */}
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs min-h-[180px] max-h-[320px] overflow-y-auto space-y-2">
          {atLogs.length === 0 ? (
            <div className="text-slate-500">
              &gt; Ready. Click a quick command above or type an ELM327 command
              to inspect raw hex responses.
            </div>
          ) : (
            atLogs.map((log) => (
              <div
                key={log.id}
                className="border-b border-slate-900 pb-2 last:border-b-0"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <span>
                    <span className="text-slate-600">[{log.timestamp}]</span>{" "}
                    <span className="text-emerald-400 font-bold">
                      &gt; {log.command}
                    </span>
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {log.latencyMs} ms
                  </span>
                </div>
                <div
                  className={`mt-1 pl-3 break-all ${
                    log.ok ? "text-slate-200" : "text-rose-400"
                  }`}
                >
                  {log.response}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
