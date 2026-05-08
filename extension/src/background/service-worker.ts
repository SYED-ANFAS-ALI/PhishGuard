/**
 * Background Service Worker (Manifest V3)
 * - Listens for tab URL changes
 * - Calls the Flask API to classify the URL
 * - Stores result in chrome.storage.local
 * - Shows a notification if phishing is detected
 */

import type { PredictionResult, StoredScan } from "../types";
import { CONFIG } from "../config";

const API_BASE = CONFIG.API_BASE_URL;
const STORAGE_KEY = CONFIG.STORAGE_KEY;
const SCAN_COOLDOWN_MS = 3000; // don't re-scan same URL within 3s

let lastScannedUrl = "";
let lastScannedAt  = 0;

// ─── Helper: set badge ────────────────────────────────────────────────────────
function setBadge(tabId: number, status: string) {
  const configs: Record<string, { text: string; color: string }> = {
    SAFE:     { text: "✓",  color: "#22c55e" },
    HIGH:     { text: "!",  color: "#ef4444" },
    MEDIUM:   { text: "!",  color: "#eab308" },
    SCANNING: { text: "…",  color: "#6366f1" },
    ERROR:    { text: "?",  color: "#6b7280" },
    IDLE:     { text: "",   color: "#6b7280" },
  };
  const cfg = configs[status] ?? configs.IDLE;
  chrome.action.setBadgeText({ text: cfg.text, tabId });
  chrome.action.setBadgeBackgroundColor({ color: cfg.color, tabId });
}

// ─── Helper: store scan result ────────────────────────────────────────────────
function storeScan(scan: StoredScan) {
  chrome.storage.local.set({ [STORAGE_KEY]: scan });
}

// ─── Helper: call Flask API ────────────────────────────────────────────────────
async function scanUrl(url: string, tabId: number): Promise<void> {
  // Skip browser internal pages
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    setBadge(tabId, "IDLE");
    storeScan({ url, result: null, status: "IDLE", timestamp: Date.now() });
    return;
  }

  // Cooldown check
  const now = Date.now();
  if (url === lastScannedUrl && now - lastScannedAt < SCAN_COOLDOWN_MS) return;
  lastScannedUrl = url;
  lastScannedAt  = now;

  setBadge(tabId, "SCANNING");
  storeScan({ url, result: null, status: "SCANNING", timestamp: now });

  try {
    const response = await fetch(`${API_BASE}/predict`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ url }),
    });

    if (!response.ok) throw new Error(`API error ${response.status}`);

    const result: PredictionResult = await response.json();
    const status = result.risk_level ?? (result.is_phishing ? "HIGH" : "SAFE");

    setBadge(tabId, status);
    storeScan({ url, result, status, timestamp: Date.now() });

    // Notify on HIGH risk
    if (status === "HIGH" || status === "MEDIUM") {
      chrome.notifications.create(`phish-${tabId}`, {
        type:     "basic",
        iconUrl:  "icons/icon48.png",
        title:    "⚠️ PhishGuard Warning",
        message:  `This site may be a phishing attempt!\n${url.slice(0, 60)}`,
        priority: 2,
      });
    }
  } catch (err) {
    // API down — fail silently with ERROR state
    setBadge(tabId, "ERROR");
    storeScan({
      url,
      result: null,
      status: "ERROR",
      timestamp: Date.now(),
      error: String(err),
    });
  }
}

// ─── Tab update listener ──────────────────────────────────────────────────────
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    scanUrl(tab.url, tabId);
  }
});

// ─── Tab activated listener ───────────────────────────────────────────────────
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  if (tab.url) scanUrl(tab.url, activeInfo.tabId);
});

export {};
