const GUIDE_ANCHORS = [
  { href: "#fig-workbench", label: "Fig 01 / Air-Gap" },
  { href: "#fig-router", label: "Fig 02 / Omni-Router" },
  { href: "#fig-press", label: "Fig 03 / 4K Press" },
  { href: "#manifesto", label: "Fig 04 / Engine Chassis" },
  { href: "#formats", label: "Supported Formats" },
  { href: "#faq", label: "FAQ" },
] as const;

export function GuideAnchorBar() {
  return (
    <nav
      aria-label="Guide sections"
      className="flex flex-wrap items-center gap-2 pt-2"
    >
      {GUIDE_ANCHORS.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--muted-ink)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
