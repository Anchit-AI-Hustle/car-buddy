"use client";

import React, { useState } from "react";
import { AlertTriangle, ShieldAlert, X } from "lucide-react";

interface ClearDtcModalProps {
  open: boolean;
  dtcCount: number;
  onClose: () => void;
  onConfirm: () => Promise<boolean>;
}

export function ClearDtcModal({
  open,
  dtcCount,
  onClose,
  onConfirm,
}: ClearDtcModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setStep(1);
    setConfirmText("");
    onClose();
  };

  const handleExecute = async () => {
    setBusy(true);
    try {
      await onConfirm();
      handleClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">
                Clear ECU Fault Codes (Mode 04)
              </h3>
              <p className="text-xs text-slate-400">
                Step {step} of 2: Safety Verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-200 p-1"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 1 ? (
          <div className="mt-4 space-y-3 text-sm text-slate-300">
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-amber-200 text-xs flex gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Sending Mode 04 clears {dtcCount} active fault code(s), turns off
                the Check Engine light, and resets all emissions readiness
                monitors to Incomplete. Only clear codes after diagnosing or
                completing a repair.
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Make sure the vehicle is safely parked (ignition ON, engine OFF or
              idling in Park/Neutral).
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-500 hover:bg-rose-400 text-slate-950"
              >
                Continue to Step 2
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-slate-300">
              Type <span className="font-mono font-bold text-rose-300">CLEAR</span>{" "}
              below to send OBD-II Mode 04 to the connected ECU:
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type CLEAR"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Back
              </button>
              <button
                type="button"
                disabled={confirmText.trim().toUpperCase() !== "CLEAR" || busy}
                onClick={() => void handleExecute()}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-slate-950"
              >
                {busy ? "Clearing..." : "Send Mode 04 Clear"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
