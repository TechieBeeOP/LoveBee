import { Droplets, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import {
  GLASS_DEFAULTS,
  resetGlassFx,
  setGlass,
  setGlassFx,
  useBee,
  type GlassFx,
} from "@/lib/music/store";
import { PageHeader, SectionHead } from "./Common";

function Slider({
  label,
  value,
  unit,
  min,
  max,
  def,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  def: number;
  onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="glass mb-2 rounded-3xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[15px] font-semibold">{label}</span>
        <button
          type="button"
          aria-label={`Reset ${label}`}
          onClick={() => onChange(def)}
          className="press flex items-center gap-1.5 rounded-full bg-cta px-3 py-1 text-xs font-bold text-cta-foreground"
        >
          {value}
          {unit}
          <RotateCcw className="size-3.5" />
        </button>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--cta)]"
        style={{
          background: `linear-gradient(to right, var(--cta) ${pct}%, var(--border) ${pct}%)`,
          height: 6,
          borderRadius: 999,
          appearance: "none",
          WebkitAppearance: "none",
        }}
      />
    </div>
  );
}

export function GlassSettings() {
  const glass = useBee((s) => s.glass);
  const theme = useBee((s) => s.theme);
  const fx = useBee((s) => s.glassFx) ?? GLASS_DEFAULTS;
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
      );
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
  const set = (key: keyof GlassFx) => (v: number) => { if (theme !== "crimson" && !glass) setGlass(true); setGlassFx({ [key]: v }); };
  return (
    <div>
      <PageHeader title="Glass and blur" />
      <div
        className="relative mb-3 overflow-hidden rounded-3xl p-4"
        style={{ background: "var(--feature)", minHeight: 170 }}
      >
        <div
          className="glass flex h-full min-h-[138px] items-center rounded-3xl px-5"
          style={glass && theme !== "crimson" ? undefined : { background: "transparent", borderColor: "oklch(1 0 0 / 0.5)" }}
        >
          <span className="text-5xl font-bold tracking-tight text-feature-foreground drop-shadow">
            {time}
          </span>
          <span className="ml-auto text-right text-xs font-semibold text-feature-foreground/90">
            Glass
            <br />
            preview
          </span>
        </div>
      </div>

      <div className="glass mb-2 flex items-center gap-3 rounded-3xl p-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent">
          <Droplets className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Glass effect</span>
          <span className="block text-xs text-muted-foreground">
            {theme === "crimson" ? "Crimson Dark is flat only" : glass ? "On" : "Off"}
          </span>
        </span>
        <Switch aria-label="Glass effect" checked={glass && theme !== "crimson"} disabled={theme === "crimson"} onCheckedChange={setGlass} />
      </div>

      <SectionHead title="Widgets" />
      <Slider label="Blur" value={fx.blur} unit="px" min={0} max={40} def={GLASS_DEFAULTS.blur} onChange={set("blur")} />
      <Slider label="Tint" value={fx.tint} unit="%" min={0} max={100} def={GLASS_DEFAULTS.tint} onChange={set("tint")} />
      <Slider label="Background" value={fx.bg} unit="%" min={0} max={100} def={GLASS_DEFAULTS.bg} onChange={set("bg")} />

      <SectionHead title="Advanced" />
      <Slider label="Refraction" value={fx.refraction} unit="%" min={0} max={100} def={GLASS_DEFAULTS.refraction} onChange={set("refraction")} />
      <Slider label="Depth" value={fx.depth} unit="%" min={0} max={100} def={GLASS_DEFAULTS.depth} onChange={set("depth")} />

      <button
        type="button"
        onClick={resetGlassFx}
        className="press glass mt-1 w-full rounded-full py-3.5 text-sm font-semibold"
      >
        Reset all
      </button>
    </div>
  );
}
