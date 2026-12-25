import { memo, useState } from "react";
import type { Song } from "@/lib/music/types";
import { cn } from "@/lib/utils";

function BeeShape() {
  return (
    <g>
      <ellipse cx="17" cy="14" rx="9" ry="6" fill="#fff" opacity=".92" transform="rotate(-25 17 14)" />
      <ellipse cx="30" cy="11" rx="9" ry="6" fill="#fff" opacity=".8" transform="rotate(20 30 11)" />
      <ellipse cx="23" cy="29" rx="13" ry="10" fill="#f8c832" />
      <path d="M18 20.5v17M26 19.5v19" stroke="#1c1c1c" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="36" cy="27" r="6.5" fill="#1c1c1c" />
      <circle cx="38" cy="26" r="1.5" fill="#fff" />
      <path d="M36 21c0-4 2-6 5-6M40 22c1-3 3-4 5-3" stroke="#1c1c1c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

export function Bee({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <BeeShape />
    </svg>
  );
}

export function BeeLogo({ className }: { className?: string }) {
  return (
    <div className={cn("grid size-10 shrink-0 place-items-center rounded-[14px] bg-logo shadow-md", className)}>
      <Bee className="size-[72%]" />
    </div>
  );
}

export function Avatar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("rounded-full", className)} aria-hidden>
      <rect width="40" height="40" fill="var(--art-b)" />
      <path d="M8 40c0-9 5-13 12-13s12 4 12 13z" fill="var(--art-a)" />
      <path d="M10 19c0-8 4-12 10-12s10 4 10 12c0 4-1 7-2 9H12c-1-2-2-5-2-9z" fill="var(--art-c)" />
      <ellipse cx="20" cy="19" rx="6.5" ry="7.5" fill="#f3c9a5" />
      <path d="M13 17c2-5 6-6 9-5 3 0 5 2 5 5-3-1-6-3-8-4-2 2-4 3-6 4z" fill="var(--art-c)" />
    </svg>
  );
}

function ArtBody({ v, big }: { v: number; big: boolean }) {
  const bars = (x: number, fill: string) =>
    [8, 16, 24, 14, 20, 10].map((h, i) => (
      <rect key={i} x={x + i * 5} y={62 - h / 2} width="2.6" height={h} rx="1.3" fill={fill} />
    ));
  switch (v) {
    case 0:
      return (
        <>
          <rect width="100" height="100" fill="var(--art-a)" />
          <circle cx="82" cy="16" r="36" fill="var(--art-b)" />
          <path d="M27 62V52a23 23 0 0 1 46 0v10" stroke="var(--art-c)" strokeWidth="6" fill="none" />
          <rect x="20" y="56" width="13" height="22" rx="6" fill="var(--art-c)" />
          <rect x="67" y="56" width="13" height="22" rx="6" fill="var(--art-c)" />
          {bars(36, "var(--art-d)")}
          {big && (
            <g transform="translate(62 6) scale(.62)">
              <BeeShape />
            </g>
          )}
        </>
      );
    case 1:
      return (
        <>
          <rect width="100" height="100" fill="var(--art-b)" />
          <circle cx="46" cy="52" r="34" fill="var(--art-c)" />
          <circle cx="46" cy="52" r="25" fill="none" stroke="var(--art-d)" strokeOpacity=".2" />
          <circle cx="46" cy="52" r="18" fill="none" stroke="var(--art-d)" strokeOpacity=".2" />
          <circle cx="46" cy="52" r="11" fill="var(--art-a)" />
          <circle cx="46" cy="52" r="2.5" fill="var(--art-d)" />
          <path d="M78 22v22a5 5 0 1 1-3-4.6V26l12-3v4z" fill="var(--art-a)" />
        </>
      );
    case 2:
      return (
        <>
          <rect width="100" height="100" fill="var(--art-c)" />
          <path d="M40 28l28-6v34a9 9 0 1 1-5-8V34l-18 4v24a9 9 0 1 1-5-8z" fill="var(--art-a)" />
          <path d="M76 44h12M76 52h9M76 60h12" stroke="var(--art-b)" strokeWidth="3.5" strokeLinecap="round" />
        </>
      );
    case 3:
      return (
        <>
          <rect width="100" height="100" fill="var(--art-b)" />
          <circle cx="52" cy="46" r="15" fill="var(--art-d)" />
          <path d="M0 68l24-20 20 14 24-22 32 26v34H0z" fill="var(--art-a)" />
          <path d="M0 84q28-18 54-4t46-6v26H0z" fill="var(--art-c)" />
        </>
      );
    case 4:
      return (
        <>
          <rect width="100" height="100" fill="var(--art-c)" />
          <circle cx="60" cy="36" r="16" fill="var(--art-d)" />
          <circle cx="67" cy="31" r="14" fill="var(--art-c)" />
          <circle cx="24" cy="24" r="2" fill="var(--art-b)" />
          <circle cx="82" cy="58" r="1.6" fill="var(--art-b)" />
          <path d="M0 72q16-10 34 0t34 0 32-2v30H0z" fill="var(--art-a)" />
          <path d="M0 86q20-8 40 0t60-2v16H0z" fill="var(--art-b)" opacity=".8" />
        </>
      );
    default:
      return (
        <>
          <rect width="100" height="100" fill="var(--art-a)" />
          <circle cx="16" cy="88" r="34" fill="var(--art-b)" opacity=".85" />
          <path d="M50 76C24 58 22 40 32 32c8-6 15-2 18 4 3-6 10-10 18-4 10 8 8 26-18 44z" fill="var(--art-d)" />
          <path d="M40 50h4M48 44v12M54 47v6M60 50h1" stroke="var(--art-c)" strokeWidth="3" strokeLinecap="round" />
        </>
      );
  }
}

export const Cover = memo(function Cover({
  song,
  className,
  big = false,
}: {
  song: Pick<Song, "art" | "coverUrl" | "title"> | undefined;
  className?: string;
  big?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  if (song?.coverUrl && !broken)
    return (
      <img
        onError={() => setBroken(true)}
        src={song.coverUrl}
        alt={`${song.title} cover`}
        decoding="async"
        loading={big ? "eager" : "lazy"}
        draggable={false}
        className={cn("shrink-0 object-cover", className)}
      />
    );
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className={cn("shrink-0", className)}
      role="img"
      aria-label={song ? `${song.title} cover` : "Cover"}
    >
      <ArtBody v={song?.art ?? 0} big={big} />
    </svg>
  );
});
