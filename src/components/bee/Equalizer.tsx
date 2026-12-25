import { RotateCcw } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { EQ_LABELS, EQ_PRESETS, setEq, useBee } from "@/lib/music/store";
import { cn } from "@/lib/utils";
import { PageHeader } from "./Common";
import { Track } from "./Controls";

const RANGE = 12;

export function Equalizer() {
  const eq = useBee((s) => s.eq);
  const playing = useBee((s) => s.isPlaying);
  return (
    <div>
      <PageHeader title="Equalizer" sub={eq.on ? `On • ${eq.preset}` : "Off"}>
        <Switch aria-label="Equalizer on" checked={eq.on} onCheckedChange={(on) => setEq({ on })} />
      </PageHeader>

      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {Object.entries(EQ_PRESETS).map(([name, gains]) => (
          <button
            key={name}
            type="button"
            aria-pressed={eq.preset === name}
            onClick={() => setEq({ preset: name, gains: [...gains], on: true })}
            className={cn(
              "press shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium",
              eq.preset === name ? "bg-primary text-primary-foreground shadow" : "glass",
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className={cn("glass mt-3 rounded-3xl p-3 transition-opacity", !eq.on && "opacity-50")}>
        <div className="flex justify-between">
          {EQ_LABELS.map((label, i) => {
            const g = eq.gains[i] ?? 0;
            return (
              <div key={label} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold tabular-nums">
                  {g > 0 ? "+" : ""}
                  {g}
                </span>
                <div className="h-40">
                  <Track
                    vertical
                    label={`${label} band`}
                    value={(g + RANGE) / (RANGE * 2)}
                    onChange={(v) => {
                      const gains = [...eq.gains];
                      gains[i] = Math.round(v * RANGE * 2 - RANGE);
                      setEq({ gains, preset: "Custom", on: true });
                    }}
                  />
                </div>
                <span className="text-[9px] text-muted-foreground">{label}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">8 bands • −12 dB to +12 dB</p>
      </div>

      <div className={cn("glass mt-2.5 rounded-3xl p-3", !eq.on && "opacity-50")}>
        {(
          [
            ["Bass Boost", "bass"],
            ["Virtualizer", "virt"],
          ] as const
        ).map(([label, key]) => (
          <div key={key} className="py-1">
            <div className="flex justify-between text-xs font-semibold">
              <span>{label}</span>
              <span className="tabular-nums text-muted-foreground">{eq[key]}%</span>
            </div>
            <Track label={label} value={eq[key] / 100} onChange={(v) => setEq({ [key]: Math.round(v * 100), on: true })} />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setEq({ gains: [...(EQ_PRESETS["Flat"] ?? [])], bass: 0, virt: 0, preset: "Flat" })}
        className="press mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-cta py-2.5 text-xs font-semibold text-cta-foreground shadow"
      >
        <RotateCcw className="size-3.5" /> Reset
      </button>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        {playing ? "Changes apply to the playing song right away." : "Play a song to hear your changes live."}
      </p>
    </div>
  );
}
