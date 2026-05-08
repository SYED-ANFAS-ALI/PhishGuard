import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flag, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportButtonProps {
  isPhishing: boolean;
}

export default function ReportButton({ isPhishing }: ReportButtonProps) {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  const handleReport = async () => {
    if (state !== "idle") return;
    setState("loading");

    // Simulate report submission (replace with actual endpoint)
    await new Promise((r) => setTimeout(r, 1200));
    setState("done");

    // Reset after 3s
    setTimeout(() => setState("idle"), 3000);
  };

  return (
    <div className="px-4">
      <motion.button
        onClick={handleReport}
        disabled={state !== "idle"}
        whileTap={{ scale: 0.97 }}
        whileHover={{ scale: state === "idle" ? 1.01 : 1 }}
        className={cn(
          "w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl",
          "text-[13px] font-semibold transition-all duration-200 outline-none",
          "border focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-900",
          state === "done"
            ? "bg-brand-500/15 border-brand-500/30 text-brand-500 focus-visible:ring-brand-500"
            : isPhishing
            ? "bg-danger-500/10 border-danger-500/30 text-danger-400 hover:bg-danger-500/20 focus-visible:ring-danger-500"
            : "bg-surface-700 border-white/8 text-slate-400 hover:bg-surface-600 hover:text-slate-300 focus-visible:ring-slate-500",
          state === "loading" && "cursor-wait opacity-70"
        )}
      >
        <AnimatePresence mode="wait">
          {state === "idle" && (
            <motion.span
              key="idle"
              className="flex items-center gap-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <Flag size={14} strokeWidth={2} />
              {isPhishing ? "Report False Positive" : "Report as Phishing"}
            </motion.span>
          )}
          {state === "loading" && (
            <motion.span
              key="loading"
              className="flex items-center gap-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                className="inline-block"
              >
                ◌
              </motion.span>
              Submitting report…
            </motion.span>
          )}
          {state === "done" && (
            <motion.span
              key="done"
              className="flex items-center gap-2"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <CheckCheck size={14} strokeWidth={2.5} />
              Report Submitted!
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
