import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function truncateUrl(url: string, maxLength = 42): string {
  if (url.length <= maxLength) return url;
  try {
    const parsed = new URL(url);
    const short  = parsed.hostname + parsed.pathname;
    if (short.length <= maxLength) return short;
    return short.slice(0, maxLength - 3) + "…";
  } catch {
    return url.slice(0, maxLength - 3) + "…";
  }
}

export function formatConfidence(value: number): string {
  return `${Math.round(value * 100)}%`;
}
