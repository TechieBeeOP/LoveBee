import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function usePointerValue(vertical: boolean, onChange: (v: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const read = (e: PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    onChange(clamp(vertical ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width));
  };
  return {
    ref,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      read(e);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) read(e);
    },
    onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
    onKeyDown: (e: React.KeyboardEvent, value: number) => {
      const up = e.key === "ArrowRight" || e.key === "ArrowUp";
      const down = e.key === "ArrowLeft" || e.key === "ArrowDown";
      if (up || down) {
        e.preventDefault();
        onChange(clamp(value + (up ? 0.05 : -0.05)));
      }
    },
  };
}

/** Themed slider used for volume, simple seek bars, mini-player progress and EQ bands. */
export function Track({
  value,
  onChange,
  label,
  vertical = false,
  thumb = true,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  vertical?: boolean;
  thumb?: boolean;
  className?: string;
}) {
  const p = usePointerValue(vertical, onChange);
  const pct = `${clamp(value) * 100}%`;
  return (
    <div
      ref={p.ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamp(value) * 100)}
      onPointerDown={p.onPointerDown}
      onPointerMove={p.onPointerMove}
      onClick={p.onClick}
      onKeyDown={(e) => p.onKeyDown(e, value)}
      className={cn(
        "relative cursor-pointer touch-none select-none outline-hidden",
        vertical ? "h-full w-6" : "h-5 w-full",
        className,
      )}
    >
      <div
        className={cn(
          "absolute rounded-full bg-wave-rest/60",
          vertical ? "inset-y-0 left-1/2 w-1 -translate-x-1/2" : "inset-x-0 top-1/2 h-1 -translate-y-1/2",
        )}
      />
      <div
        className={cn(
          "absolute rounded-full bg-wave",
          vertical ? "bottom-0 left-1/2 w-1 -translate-x-1/2" : "left-0 top-1/2 h-1 -translate-y-1/2",
        )}
        style={vertical ? { height: pct } : { width: pct }}
      />
      {thumb && (
        <div
          className={cn(
            "absolute size-3.5 rounded-full border-2 border-wave bg-card shadow",
            vertical ? "left-1/2 -translate-x-1/2 translate-y-1/2" : "top-1/2 -translate-x-1/2 -translate-y-1/2",
          )}
          style={vertical ? { bottom: pct } : { left: pct }}
        />
      )}
    </div>
  );
}

/** Waveform-style seek bar; bar heights are stable per song. */
export function Wave({
  seed,
  value,
  onChange,
  bars = 54,
  className,
}: {
  seed: string;
  value: number;
  onChange: (v: number) => void;
  bars?: number;
  className?: string;
}) {
  const p = usePointerValue(false, onChange);
  const heights = useMemo(() => {
    let h = 7;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 100003;
    return Array.from({ length: bars }, (_, i) => {
      h = (h * 1103 + 12345) % 100003;
      const shape = 0.45 + 0.55 * Math.sin((i / bars) * Math.PI);
      return 18 + (h % 82) * shape;
    });
  }, [seed, bars]);
  const v = clamp(value);
  return (
    <div
      ref={p.ref}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      onPointerDown={p.onPointerDown}
      onPointerMove={p.onPointerMove}
      onClick={p.onClick}
      onKeyDown={(e) => p.onKeyDown(e, value)}
      className={cn("relative flex h-12 w-full cursor-pointer touch-none select-none items-center gap-[2px] outline-hidden", className)}
    >
      {heights.map((h, i) => (
        <div
          key={i}
          className={cn("flex-1 rounded-full", i / bars < v ? "bg-wave" : "bg-wave-rest")}
          style={{ height: `${h}%` }}
        />
      ))}
      <div
        className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-wave bg-card shadow"
        style={{ left: `${v * 100}%` }}
      />
    </div>
  );
}

export function IconBtn({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn("press grid size-9 shrink-0 place-items-center rounded-full glass", className)}
    >
      {children}
    </button>
  );
}
