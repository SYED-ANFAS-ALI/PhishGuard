import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/types";

interface ConfidenceBarProps {
  probability: number; // 0–1
  status: RiskLevel;
}

export default function ConfidenceBar({ probability, status }: ConfidenceBarProps) {
  const pct = Math.round(probability * 100);

  const barColor =
    status === "SAFE"
      ? "from-brand-600 to-brand-500"
      : status === "HIGH"
      ? "from-danger-600 to-danger-500"
      : status === "MEDIUM"
      ? "from-yellow-600 to-warn-500"
      : "from-slate-600 to-slate-500";

  const label =
    status === "SAFE"
      ? "Low Risk"
      : status === "HIGH"
      ? "High Risk"
      : status === "MEDIUM"
      ? "Medium Risk"
      : "Analyzing";

  return (
    <div className="px-4">
      <div className="glass rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">
            Threat Probability
          </span>
          <span
            className={cn(
              "text-[12px] font-bold",
              status === "SAFE"   && "text-brand-500",
              status === "HIGH"   && "text-danger-500",
              status === "MEDIUM" && "text-warn-500",
              (status === "SCANNING" || status === "IDLE" || status === "ERROR") && "text-slate-400"
            )}
          >
            {status === "SCANNING" ? "—" : `${pct}%`}
          </span>
        </div>

        {/* Track */}
        <div className="h-2 bg-surface-700 rounded-full overflow-hidden">
          <motion.div
            className={cn("h-full rounded-full bg-gradient-to-r", barColor)}
            initial={{ width: "0%" }}
            animate={{ width: status === "SCANNING" ? "30%" : `${pct}%` }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            style={
              status === "SCANNING"
                ? { animation: "phishguard-shimmer 1.5s infinite" }
                : {}
            }
          />
        </div>

        {/* Risk labels */}
        <div className="flex justify-between mt-1.5">
          <span className="text-[9px] text-slate-600 font-medium">0% Safe</span>
          <span className="text-[10px] text-slate-500 font-semibold">{label}</span>
          <span className="text-[9px] text-slate-600 font-medium">100% Phishing</span>
        </div>
      </div>
    </div>
  );
}
