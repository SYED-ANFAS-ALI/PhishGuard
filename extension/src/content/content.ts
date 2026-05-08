/**
 * Content Script — injected into every page
 * Reads the scan result from storage and injects a warning banner
 * if the current page is flagged as phishing.
 */

import type { StoredScan } from "../types";

const BANNER_ID    = "phishguard-warning-banner";
const STORAGE_KEY  = "phishguard_scan";
const POLL_INTERVAL = 1500; // ms

function injectBanner(_url: string, reasons: string[]) {
  if (document.getElementById(BANNER_ID)) return;

  const banner = document.createElement("div");
  banner.id = BANNER_ID;
  banner.setAttribute("role", "alert");
  banner.style.cssText = `
    position: fixed;
    top: 0; left: 0; right: 0;
    z-index: 2147483647;
    background: linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%);
    color: #fef2f2;
    font-family: Inter, system-ui, sans-serif;
    font-size: 14px;
    padding: 12px 16px;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.5);
    border-bottom: 2px solid #ef4444;
    animation: phishguard-slide-in 0.35s cubic-bezier(0.16,1,0.3,1);
  `;

  const styleTag = document.createElement("style");
  styleTag.textContent = `
    @keyframes phishguard-slide-in {
      from { transform: translateY(-100%); opacity: 0; }
      to   { transform: translateY(0);    opacity: 1; }
    }
    #phishguard-warning-banner button:hover { opacity: 0.8; }
  `;
  document.head.appendChild(styleTag);

  const icon = document.createElement("span");
  icon.textContent = "⚠️";
  icon.style.fontSize = "20px";
  icon.style.flexShrink = "0";

  const content = document.createElement("div");
  content.style.flex = "1";

  const title = document.createElement("div");
  title.style.fontWeight = "700";
  title.style.fontSize   = "15px";
  title.style.marginBottom = "4px";
  title.textContent = "PhishGuard: Phishing Site Detected!";

  const subtitle = document.createElement("div");
  subtitle.style.opacity = "0.85";
  subtitle.style.fontSize = "12.5px";
  subtitle.textContent = "This page may be trying to steal your information. Do not enter passwords or personal data.";

  const reasonList = document.createElement("ul");
  reasonList.style.cssText = "margin: 6px 0 0 0; padding: 0 0 0 16px; font-size: 12px; opacity: 0.8;";
  reasons.slice(0, 3).forEach((r) => {
    const li = document.createElement("li");
    li.textContent = r;
    reasonList.appendChild(li);
  });

  content.appendChild(title);
  content.appendChild(subtitle);
  if (reasons.length > 0) content.appendChild(reasonList);

  const closeBtn = document.createElement("button");
  closeBtn.textContent = "✕";
  closeBtn.title = "Dismiss warning";
  closeBtn.style.cssText = `
    background: rgba(255,255,255,0.15);
    border: none;
    color: white;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    padding: 4px 8px;
    border-radius: 6px;
    flex-shrink: 0;
    transition: opacity 0.2s;
  `;
  closeBtn.addEventListener("click", () => banner.remove());

  banner.appendChild(icon);
  banner.appendChild(content);
  banner.appendChild(closeBtn);
  document.body.insertAdjacentElement("afterbegin", banner);
}

function removeBanner() {
  document.getElementById(BANNER_ID)?.remove();
}

// ─── Poll storage for scan result ─────────────────────────────────────────────
function checkResult() {
  const currentUrl = window.location.href;

  chrome.storage.local.get("phishguard_scan", (data) => {
    const scan = data[STORAGE_KEY] as StoredScan | undefined;
    if (!scan || scan.url !== currentUrl) return;

    if (scan.status === "HIGH" || scan.status === "MEDIUM") {
      const reasons = scan.result?.flagged_reasons ?? [];
      injectBanner(currentUrl, reasons);
    } else {
      removeBanner();
    }
  });
}

// Poll until result arrives
const interval = setInterval(checkResult, POLL_INTERVAL);
setTimeout(() => clearInterval(interval), 30_000); // stop after 30s

export {};
