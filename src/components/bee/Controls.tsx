import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function usePointerValue(vertical: boolean, onChange: (v: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const pending = useRef<number | null>(null);
  const read = (e: PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    pending.current = clamp(vertical ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width);
    // Coalesce drag events to one update per frame: seek/volume stay smooth
    // without flooding React with pointermove renders.
    if (!raf.current) {
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        if (pending.current !== null) onChange(pending.current);
      });
    }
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
  variant = "standard",
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  vertical?: boolean;
  thumb?: boolean;
  /** pill = thick track, big glass bubble thumb (Terracotta); thin = slim track, small solid thumb + ticks (Navy Coral). */
  variant?: "standard" | "pill" | "thin";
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
          vertical
            ? "inset-y-0 left-1/2 w-1 -translate-x-1/2"
            : variant === "pill"
              ? "inset-x-0 top-1/2 h-2.5 -translate-y-1/2 bg-wave-rest/70 shadow-inner"
              : variant === "thin"
                ? "inset-x-0 top-1/2 h-[3px] -translate-y-1/2"
                : "inset-x-0 top-1/2 h-1 -translate-y-1/2",
        )}
      />
      <div
        className={cn(
          "absolute rounded-full bg-wave",
          vertical
            ? "bottom-0 left-1/2 w-1 -translate-x-1/2"
            : variant === "pill"
              ? "left-0 top-1/2 h-2.5 -translate-y-1/2"
              : variant === "thin"
                ? "left-0 top-1/2 h-[3px] -translate-y-1/2"
                : "left-0 top-1/2 h-1 -translate-y-1/2",
        )}
        style={vertical ? { height: pct } : { width: pct }}
      />
      {!vertical && variant === "thin" &&
        [0, 25, 50, 75, 100].map((t) => (
          <div
            key={t}
            aria-hidden
            className="absolute top-[calc(50%+6px)] size-[3px] -translate-x-1/2 rounded-full bg-wave-rest"
            style={{ left: `${t}%` }}
          />
        ))}
      {thumb && (
        <div
          className={cn(
            "absolute rounded-full shadow",
            !vertical && variant === "pill"
              ? "size-6 border-2 border-white/80 bg-white/35 shadow-lg backdrop-blur-md"
              : !vertical && variant === "thin"
                ? "size-3 bg-wave"
                : "size-3.5 border-2 border-wave bg-card",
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
  variant = "standard",
  className,
}: {
  seed: string;
  value: number;
  onChange: (v: number) => void;
  bars?: number;
  /** thick = fewer, fatter bars with a big glass ring thumb (Terracotta).
   * eq = equalizer-style wavy bars on a flat baseline, theme-coloured arrow
   * at the playhead, no round thumb (Lime). */
  variant?: "standard" | "thick" | "eq";
  className?: string;
}) {
  const p = usePointerValue(false, onChange);
  const heights = useMemo(() => {
    let h = 7;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 100003;
    return Array.from({ length: bars }, (_, i) => {
      h = (h * 1103 + 12345) % 100003;
      if (variant === "eq") {
        // Smooth equalizer wave: layered sines + a little per-song jitter,
        // capped at 76% so the playhead arrow sits above the tallest bar.
        const x = i / Math.max(1, bars - 1);
        const wave =
          0.52 +
          0.3 * Math.sin(x * Math.PI * 2.6 + (h % 7)) +
          0.18 * Math.sin(x * Math.PI * 6.5 + (h % 13));
        return Math.min(76, Math.max(12, wave * 76 + ((h % 9) - 4)));
      }
      const shape = 0.45 + 0.55 * Math.sin((i / bars) * Math.PI);
      return 18 + (h % 82) * shape;
    });
  }, [seed, bars, variant]);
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
      className={cn("relative flex h-12 w-full cursor-pointer touch-none select-none outline-hidden", variant === "eq" ? "items-end gap-[3px]" : "items-center", variant === "thick" ? "gap-[5px]" : variant === "eq" ? "" : "gap-[2px]", className)}
    >
      {heights.map((h, i) => (
        <div
          key={i}
          className={cn("flex-1 rounded-full", (i + 0.5) / bars <= v ? "bg-wave" : "bg-wave-rest")}
          style={{ height: `${h}%` }}
        />
      ))}
      {variant === "eq" ? (
        <div
          aria-hidden
          className="absolute top-0 h-2.5 w-3.5 -translate-x-1/2 bg-wave drop-shadow"
          style={{
            left: `clamp(7px, ${v * 100}%, calc(100% - 7px))`,
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          }}
        />
      ) : (
        <div
          className={cn(
            "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full shadow",
            variant === "thick"
              ? "size-6 border-[3px] border-wave bg-white/40 shadow-lg backdrop-blur-md"
              : "size-3.5 border-2 border-wave bg-card",
          )}
          style={{ left: `${v * 100}%` }}
        />
      )}
    </div>
  );
}

/** Dotted seek bar: a row of dots, played ones filled (Navy Coral). Seek works like Wave. */
export function Dots({
  value,
  onChange,
  dots = 36,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  dots?: number;
  className?: string;
}) {
  const p = usePointerValue(false, onChange);
  const v = clamp(value);
  const played = Math.round(v * dots);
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
      className={cn("relative flex h-12 w-full cursor-pointer touch-none select-none items-center justify-between outline-hidden", className)}
    >
      {Array.from({ length: dots }, (_, i) => (
        <div
          key={i}
          className={cn(
            "size-2 rounded-full transition-transform duration-150",
            i < played ? "bg-wave" : "scale-75 bg-wave-rest",
            i === played - 1 && "scale-150 shadow",
          )}
        />
      ))}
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
