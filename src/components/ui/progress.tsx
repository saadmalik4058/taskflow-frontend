// components/ui/progress.tsx — linear bar and ring
import { cn } from "@/lib/utils";

export function ProgressBar({
  percent,
  color = "#5B21B6",
  label,
  className,
}: {
  percent: number;
  color?: string;
  label: string;
  className?: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-[#EEEEF6]", className)}
    >
      <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${value}%`, backgroundColor: color }} />
    </div>
  );
}

export function ProgressRing({ percent, size = 84, label }: { percent: number; size?: number; label: string }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 84 84" role="img" aria-label={label} className="shrink-0">
      <circle cx="42" cy="42" r={r} fill="none" stroke="#EDE9F6" strokeWidth="9" />
      <circle
        cx="42"
        cy="42"
        r={r}
        fill="none"
        stroke="#5B21B6"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${(c * value) / 100} ${c}`}
        transform="rotate(-90 42 42)"
      />
      <text x="42" y="47" textAnchor="middle" fontSize="16" fontWeight="800" fill="#14122B">
        {value}%
      </text>
    </svg>
  );
}
