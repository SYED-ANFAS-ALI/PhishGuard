import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";

interface FlaggedReasonsProps {
  reasons: string[];
}

export default function FlaggedReasons({ reasons }: FlaggedReasonsProps) {
  if (!reasons || reasons.length === 0) return null;

  return (
    <div className="px-4">
      <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <AlertCircle size={10} className="text-danger-500" />
        Flagged Indicators
      </p>
      <div className="space-y-1.5">
        {reasons.slice(0, 5).map((reason, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06, duration: 0.25 }}
            className="flex items-start gap-2 glass rounded-lg px-3 py-2"
          >
            <span className="text-danger-500 text-[10px] mt-0.5 flex-shrink-0">▸</span>
            <span className="text-[11px] text-slate-300 leading-snug">{reason}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
