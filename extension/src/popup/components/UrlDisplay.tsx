import { Link2, Lock, LockOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { truncateUrl } from "@/lib/utils";

interface UrlDisplayProps {
  url: string;
  usesHttps: boolean;
}

export default function UrlDisplay({ url, usesHttps }: UrlDisplayProps) {
  const isInternal =
    !url.startsWith("http://") && !url.startsWith("https://");
  const display = isInternal ? "Browser internal page" : truncateUrl(url, 44);

  return (
    <div className="px-4">
      <div className="glass rounded-xl p-3.5 flex items-start gap-3">
        {/* HTTPS lock icon */}
        <div
          className={cn(
            "flex-shrink-0 p-1.5 rounded-lg mt-0.5",
            usesHttps
              ? "bg-brand-500/15 text-brand-500"
              : "bg-danger-500/15 text-danger-500"
          )}
        >
          {usesHttps ? (
            <Lock size={13} strokeWidth={2.5} />
          ) : (
            <LockOpen size={13} strokeWidth={2.5} />
          )}
        </div>

        {/* URL text */}
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider mb-0.5 flex items-center gap-1">
            <Link2 size={9} />
            Current Page
          </p>
          <p
            className="text-[12px] text-slate-200 font-mono leading-snug break-all"
            title={url}
          >
            {display}
          </p>
          {!usesHttps && !isInternal && (
            <p className="text-[10px] text-danger-500 mt-1 font-medium">
              ⚠ Not using HTTPS
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
