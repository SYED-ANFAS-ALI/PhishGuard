import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { StoredScan, RiskLevel } from "@/types";

import Header        from "./components/Header";
import StatusCard     from "./components/StatusCard";
import ConfidenceBar  from "./components/ConfidenceBar";
import UrlDisplay     from "./components/UrlDisplay";
import FlaggedReasons from "./components/FlaggedReasons";
import ReportButton   from "./components/ReportButton";
import { CONFIG }     from "../config";

const STORAGE_KEY = CONFIG.STORAGE_KEY;

// ─── Default / empty state ────────────────────────────────────────────────────
const DEFAULT_SCAN: StoredScan = {
  url:       "",
  result:    null,
  status:    "IDLE",
  timestamp: 0,
};

export default function App() {
  const [scan,        setScan]        = useState<StoredScan>(DEFAULT_SCAN);
  const [currentUrl,  setCurrentUrl]  = useState<string>("");
  const [apiOnline,   setApiOnline]   = useState<boolean | null>(null);

  // ── Load current tab URL ─────────────────────────────────────────────────
  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url ?? "";
      setCurrentUrl(url);
    });
  }, []);

  // ── Load stored scan result ───────────────────────────────────────────────
  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEY, (data) => {
      if (data[STORAGE_KEY]) {
        setScan(data[STORAGE_KEY] as StoredScan);
      }
    });

    // Listen for live updates from background worker
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>
    ) => {
      if (changes[STORAGE_KEY]) {
        setScan(changes[STORAGE_KEY].newValue as StoredScan);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  // ── Check API health ──────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${CONFIG.API_BASE_URL}/health`, { signal: AbortSignal.timeout(2500) })
      .then((r) => setApiOnline(r.ok))
      .catch(() => setApiOnline(false));
  }, []);

  // ── Derive display values ─────────────────────────────────────────────────
  const displayUrl   = scan.url || currentUrl;
  const status: RiskLevel =
    scan.status === "ERROR" && apiOnline === false ? "ERROR" : scan.status;
  const result       = scan.result;
  const phishingProb = result?.phishing_prob ?? 0;
  const isPhishing   = result?.is_phishing   ?? false;
  const reasons      = result?.flagged_reasons ?? [];
  const usesHttps    = displayUrl.startsWith("https://");

  const showDetails  =
    status !== "IDLE" && status !== "SCANNING" && status !== "ERROR";

  return (
    <div className="flex flex-col bg-surface-900 min-h-[520px] w-[380px]">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <Header status={status} />

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col gap-3 py-4 overflow-y-auto">

        {/* Status card */}
        <StatusCard status={status} phishingProb={phishingProb} />

        {/* URL display */}
        <UrlDisplay url={displayUrl} usesHttps={usesHttps} />

        {/* Confidence bar */}
        {showDetails && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <ConfidenceBar probability={phishingProb} status={status} />
          </motion.div>
        )}

        {/* Flagged reasons */}
        {showDetails && isPhishing && reasons.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <FlaggedReasons reasons={reasons} />
          </motion.div>
        )}

        {/* API offline banner */}
        {apiOnline === false && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-4 glass rounded-xl p-3 border border-orange-500/20"
          >
            <p className="text-[11px] text-orange-400 font-semibold mb-0.5">
              ⚡ Flask API not running
            </p>
            <p className="text-[10px] text-slate-500 leading-snug">
              Run <code className="text-slate-300 font-mono">python api/app.py</code> to enable live scanning.
            </p>
          </motion.div>
        )}

        {/* Scan timestamp */}
        {scan.timestamp > 0 && (
          <p className="text-center text-[10px] text-slate-600 px-4">
            Last scanned {new Date(scan.timestamp).toLocaleTimeString([], {
              hour: "2-digit", minute: "2-digit", second: "2-digit"
            })}
          </p>
        )}
      </div>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <div className="border-t border-white/5 py-3 flex flex-col gap-2">
        <ReportButton isPhishing={isPhishing} />

        {/* Branding */}
        <p className="text-center text-[10px] text-slate-700 font-medium">
          PhishGuard v1.0 · AI-Powered Security
        </p>
      </div>
    </div>
  );
}
