import { Shield, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { cn } from "@/lib/utils";

interface HeaderProps {
  status: string;
}

const statusConfig = {
  SAFE:     { icon: ShieldCheck, color: "text-brand-500",  label: "Protected" },
  HIGH:     { icon: ShieldX,     color: "text-danger-500", label: "Danger"    },
  MEDIUM:   { icon: ShieldAlert, color: "text-warn-500",   label: "Warning"   },
  SCANNING: { icon: Shield,      color: "text-indigo-400", label: "Scanning"  },
  ERROR:    { icon: Shield,      color: "text-slate-400",  label: "Offline"   },
  IDLE:     { icon: Shield,      color: "text-slate-400",  label: "Idle"      },
};

export default function Header({ status }: HeaderProps) {
  const cfg = statusConfig[status as keyof typeof statusConfig] ?? statusConfig.IDLE;
  const Icon = cfg.icon;

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
      {/* Logo + Name */}
      <div className="flex items-center gap-2.5">
        <div className={cn("p-1.5 rounded-lg glass", cfg.color)}>
          <Icon size={18} strokeWidth={2.2} />
        </div>
        <div>
          <p className="text-[15px] font-bold tracking-tight text-white leading-none">
            PhishGuard
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5 font-medium uppercase tracking-widest">
            AI Phishing Detection
          </p>
        </div>
      </div>

      {/* Status pill */}
      <span
        className={cn(
          "text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider",
          status === "SAFE"     && "bg-brand-500/15 text-brand-500",
          status === "HIGH"     && "bg-danger-500/15 text-danger-500",
          status === "MEDIUM"   && "bg-warn-500/15 text-warn-500",
          status === "SCANNING" && "bg-indigo-500/15 text-indigo-400",
          (status === "ERROR" || status === "IDLE") && "bg-slate-700 text-slate-400"
        )}
      >
        {cfg.label}
      </span>
    </div>
  );
}
