import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  WifiOff,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/types";

interface StatusCardProps {
  status: RiskLevel;
  phishingProb?: number;
}

const configs = {
  SAFE: {
    icon:        CheckCircle2,
    iconColor:   "text-brand-500",
    bg:          "bg-brand-500/8",
    border:      "border-brand-500/25",
    glow:        "glow-green",
    title:       "Site is Safe",
    subtitle:    "No phishing indicators detected",
    titleColor:  "text-brand-500",
    ring:        false,
  },
  HIGH: {
    icon:        XCircle,
    iconColor:   "text-danger-500",
    bg:          "bg-danger-500/10",
    border:      "border-danger-500/30",
    glow:        "glow-red",
    title:       "Phishing Detected!",
    subtitle:    "This site is likely malicious",
    titleColor:  "text-danger-500",
    ring:        true,
  },
  MEDIUM: {
    icon:        AlertTriangle,
    iconColor:   "text-warn-500",
    bg:          "bg-warn-500/8",
    border:      "border-warn-500/25",
    glow:        "glow-yellow",
    title:       "Suspicious Site",
    subtitle:    "Proceed with caution",
    titleColor:  "text-warn-500",
    ring:        true,
  },
  SCANNING: {
    icon:        Loader2,
    iconColor:   "text-indigo-400",
    bg:          "bg-indigo-500/8",
    border:      "border-indigo-500/20",
    glow:        "",
    title:       "Scanning URL…",
    subtitle:    "Analyzing page characteristics",
    titleColor:  "text-indigo-400",
    ring:        false,
  },
  ERROR: {
    icon:        WifiOff,
    iconColor:   "text-slate-400",
    bg:          "bg-slate-700/30",
    border:      "border-slate-600/30",
    glow:        "",
    title:       "API Offline",
    subtitle:    "Start the Flask server to scan",
    titleColor:  "text-slate-300",
    ring:        false,
  },
  IDLE: {
    icon:        Shield,
    iconColor:   "text-slate-500",
    bg:          "bg-slate-700/20",
    border:      "border-slate-600/20",
    glow:        "",
    title:       "Ready to Scan",
    subtitle:    "Visit a webpage to begin",
    titleColor:  "text-slate-300",
    ring:        false,
  },
};

export default function StatusCard({ status, phishingProb }: StatusCardProps) {
  const cfg  = configs[status] ?? configs.IDLE;
  const Icon = cfg.icon;
  const pct  = phishingProb !== undefined ? Math.round(phishingProb * 100) : null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={status}
        initial={{ opacity: 0, scale: 0.92, y: 8 }}
        animate={{ opacity: 1, scale: 1,    y: 0 }}
        exit={{    opacity: 0, scale: 0.92, y: -8 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          "relative mx-4 rounded-2xl border p-5 overflow-hidden",
          cfg.bg, cfg.border, cfg.glow
        )}
      >
        {/* Pulsing ring for danger states */}
        {cfg.ring && (
          <motion.div
            className={cn(
              "absolute inset-0 rounded-2xl border-2",
              status === "HIGH"   ? "border-danger-500/40" : "border-warn-500/40"
            )}
            animate={{ opacity: [0.6, 0, 0.6], scale: [1, 1.03, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />
        )}

        {/* Icon + Text */}
        <div className="flex items-start gap-4">
          <motion.div
            animate={
              status === "SCANNING"
                ? { rotate: 360 }
                : cfg.ring
                ? { scale: [1, 1.12, 1] }
                : {}
            }
            transition={
              status === "SCANNING"
                ? { duration: 1, repeat: Infinity, ease: "linear" }
                : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
            }
            className={cn(
              "p-2.5 rounded-xl flex-shrink-0",
              cfg.bg, "border", cfg.border
            )}
          >
            <Icon size={26} strokeWidth={2} className={cfg.iconColor} />
          </motion.div>

          <div className="flex-1 min-w-0">
            <p className={cn("text-[17px] font-bold leading-tight", cfg.titleColor)}>
              {cfg.title}
            </p>
            <p className="text-[12px] text-slate-400 mt-1 leading-snug">
              {cfg.subtitle}
            </p>

            {/* Risk percentage badge */}
            {pct !== null && status !== "SCANNING" && status !== "IDLE" && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className={cn(
                  "inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold",
                  status === "SAFE"
                    ? "bg-brand-500/15 text-brand-500"
                    : status === "HIGH"
                    ? "bg-danger-500/15 text-danger-500"
                    : "bg-warn-500/15 text-warn-500"
                )}
              >
                <span className="text-[9px]">●</span>
                {pct}% phishing probability
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
