// components/ui/avatar.tsx
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = [
  "bg-brand-soft text-brand",
  "bg-[#CFFAFE] text-[#0E7490]",
  "bg-[#FEF0C7] text-[#93370D]",
  "bg-[#E0E7FF] text-[#3730A3]",
];

function toneFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

function initials(name: string) {
  const parts = name.replace(/[_-]+/g, " ").trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

interface AvatarProps {
  /** Display name; when missing, a neutral "someone" avatar is shown. */
  name?: string | null;
  /** Seed for a stable colour (usually the user id). */
  seed?: string;
  size?: number;
  title?: string;
  className?: string;
}

export function Avatar({ name, seed, size = 28, title, className }: AvatarProps) {
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) };
  if (!name) {
    return (
      <span
        title={title}
        style={style}
        className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-[#EEEEF6] text-ink-muted", className)}
      >
        <User style={{ width: size * 0.5, height: size * 0.5 }} aria-hidden="true" />
        {title ? <span className="sr-only">{title}</span> : null}
      </span>
    );
  }
  return (
    <span
      title={title ?? name}
      style={style}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold", toneFor(seed ?? name), className)}
    >
      <span aria-hidden="true">{initials(name)}</span>
      <span className="sr-only">{title ?? name}</span>
    </span>
  );
}
