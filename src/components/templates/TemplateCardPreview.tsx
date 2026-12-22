import type { TemplateRecipe } from "@/lib/templates/template-types";

export function TemplateCardPreview({ recipe }: { recipe: TemplateRecipe }) {
  const { previewKind, bgHex, fgHex, accentHex, glyph } = recipe;

  return (
    <div
      data-theme-preserve="true"
      className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-[2px] border border-[var(--rule)] p-4 transition-transform duration-200 group-hover:scale-[1.015]"
      style={{ backgroundColor: bgHex, color: fgHex }}
    >
      {previewKind === "widget" && (
        <div className="flex w-full max-w-[210px] items-end justify-between rounded-[12px] border border-current/15 bg-current/[0.04] p-3">
          <div className="space-y-1">
            <span className="block font-mono text-[9px] uppercase tracking-[0.14em] opacity-65">
              DITTOH KPI
            </span>
            <span className="block font-sans text-2xl font-bold leading-none">
              {glyph}
            </span>
            <span
              className="inline-block rounded-full px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#fbf8f3]"
              style={{ backgroundColor: accentHex }}
            >
              +24.8%
            </span>
          </div>
          <div className="flex h-12 items-end gap-1" aria-hidden="true">
            {[16, 26, 20, 34, 44].map((h, i) => (
              <span
                key={`${h}-${i}`}
                className="w-2 rounded-[2px]"
                style={{
                  height: `${h}px`,
                  backgroundColor: i === 4 ? accentHex : "currentColor",
                  opacity: i === 4 ? 1 : 0.22,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {previewKind === "thread" && (
        <div className="w-full max-w-[210px] space-y-2 rounded-[10px] border border-current/15 bg-current/[0.04] p-3">
          <div className="flex items-center gap-2">
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full font-mono text-[9px] font-bold text-[#fbf8f3]"
              style={{ backgroundColor: accentHex }}
            >
              NH
            </span>
            <div className="leading-tight">
              <span className="block text-[10.5px] font-bold">Nadia Hartono</span>
              <span className="block font-mono text-[8.5px] opacity-65">
                @nadia.builds
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <span className="block h-1.5 w-full rounded-full bg-current opacity-20" />
            <span className="block h-1.5 w-4/5 rounded-full bg-current opacity-20" />
          </div>
        </div>
      )}

      {previewKind === "pill" && (
        <div className="flex items-center gap-2.5 rounded-full border border-current/15 bg-current/[0.04] py-2 pl-2.5 pr-3">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-[9px] font-bold text-[#fbf8f3]"
            style={{ backgroundColor: accentHex }}
          >
            NH
          </span>
          <div className="leading-tight">
            <span className="block text-[10px] font-bold">@nadia.builds</span>
            <span className="block font-mono text-[8px] opacity-65">48.2K</span>
          </div>
          <span
            className="rounded-full px-2.5 py-1 font-mono text-[9px] font-bold text-[#fbf8f3]"
            style={{ backgroundColor: accentHex }}
          >
            Follow
          </span>
        </div>
      )}

      {previewKind === "toast" && (
        <div className="dittoh-fade-group dittoh-shadow-sm flex w-full max-w-[215px] items-center gap-2.5 rounded-[12px] border border-[#1f1a14]/10 bg-[#fbf8f3]/95 p-2.5 text-[#1f1a14]">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] font-mono text-[10px] font-bold text-[#fbf8f3]"
            style={{ backgroundColor: accentHex }}
          >
            DT
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <span className="block text-[10.5px] font-bold">Export Complete</span>
            <span className="block truncate font-mono text-[8.5px] text-[var(--muted-ink)]">
              launch-4k.png saved
            </span>
          </div>
        </div>
      )}

      {previewKind === "chat" && (
        <div className="w-full max-w-[205px] space-y-1.5">
          <div className="w-3/4 rounded-[12px] bg-current/15 px-2.5 py-1.5 font-sans text-[10px]">
            Did the 4K clip finish?
          </div>
          <div
            className="ml-auto w-4/5 rounded-[12px] px-2.5 py-1.5 font-sans text-[10px] text-[var(--pure-white)]"
            style={{ backgroundColor: accentHex }}
          >
            Exported locally in 11s.
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-current/15 px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-25" />
          </div>
        </div>
      )}

      {previewKind === "diecut" && (
        <div
          className="dittoh-fade-group -rotate-3 rounded-[14px] border-4 px-5 py-3"
          style={{
            borderColor: "#fbf8f3",
            backgroundColor: accentHex,
            color: "#fbf8f3",
            boxShadow: `0 10px 24px -6px ${accentHex}66, 0 2px 6px rgba(31, 26, 20, 0.16)`,
          }}
        >
          <span className="block font-mono text-sm font-bold tracking-[0.16em]">
            {glyph}
          </span>
          <span className="block font-mono text-[8.5px] uppercase tracking-[0.12em] opacity-85">
            DIE-CUT 4K
          </span>
        </div>
      )}

      {previewKind === "stamp" && (
        <div
          className="dittoh-fade-group dittoh-shadow-sm rotate-2 rounded-[4px] border-2 border-dashed px-5 py-4 text-center"
          style={{ borderColor: accentHex }}
        >
          <span className="block font-mono text-[8px] font-bold tracking-[0.18em] opacity-70">
            DITTOH POST
          </span>
          <span className="mt-1 block font-editorial text-2xl font-bold leading-none">
            {glyph}
          </span>
          <span
            className="mt-1.5 inline-block h-1 w-10 rounded-full"
            style={{ backgroundColor: accentHex }}
          />
        </div>
      )}

      {previewKind === "bars" && (
        <div className="flex h-20 w-full max-w-[200px] items-end justify-between gap-2">
          {[28, 42, 36, 54, 62, 76].map((h, i) => (
            <span
              key={`${h}-${i}`}
              className="flex-1 rounded-t-[4px]"
              style={{
                height: `${h}px`,
                backgroundColor: i === 5 ? accentHex : "currentColor",
                opacity: i === 5 ? 1 : 0.22,
              }}
            />
          ))}
        </div>
      )}

      {previewKind === "area" && (
        <svg viewBox="0 0 200 84" className="h-20 w-full max-w-[205px]" aria-hidden="true">
          <path
            d="M8 74 C44 68, 62 46, 98 42 C132 38, 154 20, 192 10 L192 78 L8 78 Z"
            fill={accentHex}
            fillOpacity="0.24"
          />
          <path
            d="M8 74 C44 68, 62 46, 98 42 C132 38, 154 20, 192 10"
            fill="none"
            stroke={accentHex}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="192" cy="10" r="4.5" fill={accentHex} />
        </svg>
      )}

      {previewKind === "donut" && (
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 80 80" className="h-20 w-20" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r="28"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="12"
            />
            <circle
              cx="40"
              cy="40"
              r="28"
              fill="none"
              stroke={accentHex}
              strokeWidth="12"
              strokeDasharray="112 64"
              transform="rotate(-90 40 40)"
            />
          </svg>
          <div className="space-y-1 font-mono text-[9.5px]">
            <span className="block font-bold">64% LOCAL</span>
            <span className="block opacity-65">36% PRINT</span>
          </div>
        </div>
      )}

      {previewKind === "kpi" && (
        <div className="text-center">
          <span className="block font-sans text-4xl font-bold leading-none">
            {glyph}
          </span>
          <span className="mt-1.5 block font-mono text-[9px] uppercase tracking-[0.16em] opacity-65">
            60FPS MOTION CARD
          </span>
        </div>
      )}

      {previewKind === "mockup" && (
        <div className="dittoh-shadow-sm w-full max-w-[205px] overflow-hidden rounded-[8px] border border-current/20 bg-current/[0.06]">
          <div className="flex items-center gap-1 border-b border-current/15 px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: accentHex }}
            />
            <span className="ml-auto font-mono text-[8px] uppercase opacity-65">
              {glyph}
            </span>
          </div>
          <div className="flex h-16 items-center justify-center font-mono text-xs font-bold tracking-[0.18em]">
            FRAME 4K
          </div>
        </div>
      )}

      {previewKind === "halftone" && (
        <div className="grid grid-cols-7 gap-2" aria-hidden="true">
          {Array.from({ length: 21 }).map((_, idx) => {
            const r = 3 + ((idx * 5) % 7);
            return (
              <span
                key={idx}
                className="rounded-full"
                style={{
                  width: `${r}px`,
                  height: `${r}px`,
                  backgroundColor: idx % 3 === 0 ? accentHex : "currentColor",
                }}
              />
            );
          })}
        </div>
      )}

      {previewKind === "qr" && (
        <div className="grid grid-cols-5 gap-1 rounded-[8px] border border-current/15 p-2.5">
          {[1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1].map(
            (on, idx) => (
              <span
                key={idx}
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{
                  backgroundColor:
                    idx === 0 || idx === 4 || idx === 20
                      ? accentHex
                      : on
                        ? "currentColor"
                        : "transparent",
                }}
              />
            )
          )}
        </div>
      )}

      {previewKind === "banner" && (
        <div className="rounded-[6px] border border-current/25 px-4 py-2.5 text-center font-mono">
          <span className="block text-xl font-bold tracking-[0.2em]">
            {glyph} DITTOH
          </span>
          <span className="mt-1 block text-[8.5px] uppercase tracking-[0.16em] opacity-70">
            8 BITMAP FONTS
          </span>
        </div>
      )}

      {previewKind === "isometric" && (
        <svg
          viewBox="0 0 180 104"
          className="h-24 w-40 overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points="90,56 140,74 90,92 40,74"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <polygon
            points="90,34 134,50 90,66 46,50"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <polygon
            points="90,12 126,26 90,40 54,26"
            fill={accentHex}
            fillOpacity="0.22"
            stroke={accentHex}
            strokeWidth="1.5"
          />
          <line
            x1="90"
            y1="40"
            x2="90"
            y2="56"
            stroke={accentHex}
            strokeWidth="1"
            strokeDasharray="2 2.5"
          />
        </svg>
      )}

      {previewKind === "bubble" && (
        <div
          className="rounded-[16px] px-4 py-2.5 text-xs font-medium text-[#fbf8f3]"
          style={{
            backgroundColor: accentHex,
            boxShadow: `0 8px 18px -4px ${accentHex}59`,
          }}
        >
          Rendered locally in 3s
        </div>
      )}

      {previewKind === "vector" && (
        <svg
          viewBox="0 0 180 96"
          className="h-24 w-44 overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M24 72 C46 22, 86 20, 108 56 C122 76, 142 66, 156 30"
            fill="none"
            stroke={accentHex}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M24 72 C46 22, 86 20, 108 56"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <rect x="20" y="68" width="8" height="8" rx="1.5" fill={accentHex} />
          <rect x="104" y="52" width="8" height="8" rx="1.5" fill="currentColor" />
          <rect x="152" y="26" width="8" height="8" rx="1.5" fill={accentHex} />
          <circle cx="56" cy="24" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <line x1="24" y1="72" x2="56" y2="24" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      )}

      {previewKind === "audiogram" && (
        <div className="w-full max-w-[210px] space-y-2.5 rounded-[10px] border border-current/15 bg-current/[0.04] p-3">
          <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em] opacity-70">
            <span>{glyph} PODCAST</span>
            <span>00:06</span>
          </div>
          <div className="flex h-12 items-center justify-between gap-1" aria-hidden="true">
            {[18, 34, 24, 44, 38, 20, 42, 30, 16, 36, 26, 14].map((h, idx) => (
              <span
                key={`${h}-${idx}`}
                className="flex-1 rounded-full"
                style={{
                  height: `${h}px`,
                  backgroundColor: idx < 7 ? accentHex : "currentColor",
                  opacity: idx < 7 ? 1 : 0.25,
                }}
              />
            ))}
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-current/15">
            <div className="h-full w-3/5 rounded-full" style={{ backgroundColor: accentHex }} />
          </div>
        </div>
      )}

      {recipe.animated && (
        <span className="dittoh-fade-group absolute right-2 top-2 whitespace-nowrap rounded-[2px] bg-[#18191b]/80 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--pure-white)] backdrop-blur-sm">
          Motion
        </span>
      )}
    </div>
  );
}
