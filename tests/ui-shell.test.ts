import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONTACT_EMAIL,
  getContactEmail,
  SITE_MENU_ITEMS,
  SITE_NAV_ITEMS,
} from "@/lib/site-config";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "generated") {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

describe("UI shell configuration and negative design constraints", () => {
  it("resolves default and overridden contact email", () => {
    const previous = process.env.ADMIN_CONTACT_EMAIL;
    delete process.env.ADMIN_CONTACT_EMAIL;
    expect(getContactEmail()).toBe(DEFAULT_CONTACT_EMAIL);

    process.env.ADMIN_CONTACT_EMAIL = "legal@dittoh.app";
    expect(getContactEmail()).toBe("legal@dittoh.app");

    if (previous === undefined) {
      delete process.env.ADMIN_CONTACT_EMAIL;
    } else {
      process.env.ADMIN_CONTACT_EMAIL = previous;
    }
  });

  it("exposes unique primary navigation routes and excludes privacy/terms clutter from the navbar", () => {
    const hrefs = SITE_NAV_ITEMS.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toEqual(["/", "/tools", "/templates", "/guide"]);
    expect(hrefs).not.toContain("/privacy");
    expect(hrefs).not.toContain("/terms");

    const menuHrefs = SITE_MENU_ITEMS.map((item) => item.href);
    expect(menuHrefs).toContain("/templates");
    expect(menuHrefs).toContain("/tools");
    expect(menuHrefs).toContain("/studio/pdf");
    expect(menuHrefs).toContain("/video");
    expect(menuHrefs).toContain("/convert/photo");
  });

  it("excludes Admin and GitHub links from public SiteFooter", () => {
    const footerPath = path.resolve(
      import.meta.dirname,
      "../src/components/SiteFooter.tsx"
    );
    const footer = fs.readFileSync(footerPath, "utf8");
    expect(footer).not.toContain('href="/admin"');
    expect(footer).not.toContain("GitHub");
  });

  it("forbids em dashes, emojis, and banned animation libraries across src while providing v4.2 Anodized Aluminum tokens", () => {
    const srcRoot = path.resolve(import.meta.dirname, "../src");
    const files = collectSourceFiles(srcRoot);
    const emojiPattern = /\p{Extended_Pictographic}/u;
    const disallowedLibPattern = /(animejs|scrollreveal|popmotion|@splinetool)/i;

    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `em/en dash found in ${file}`).not.toMatch(
        /[\u2014\u2013]/
      );
      expect(content, `emoji found in ${file}`).not.toMatch(emojiPattern);
      expect(content, `disallowed library found in ${file}`).not.toMatch(
        disallowedLibPattern
      );
    }

    const globalsCss = fs.readFileSync(
      path.resolve(import.meta.dirname, "../src/app/globals.css"),
      "utf8"
    );
    expect(globalsCss).toContain("--paper: #ecebe6");
    expect(globalsCss).toContain("--ink: #18191b");
    expect(globalsCss).toContain("--highlight: #ff5722");
    expect(globalsCss).toContain(".dittoh-grain");
    expect(globalsCss).toContain(".dittoh-sticker-ribbon");
  });

  it("enforces petergyang/no-ai-slop copy guardrails across home and studio UI components", () => {
    const bannedBuzzwords =
      /\b(delve|tapestry|realm|beacon|paradigm shift|game changer|supercharge|ever-evolving|transformative|paramount|multifaceted)\b/i;
    const targets = [
      path.resolve(import.meta.dirname, "../src/components/home"),
      path.resolve(import.meta.dirname, "../src/components/studio"),
      path.resolve(import.meta.dirname, "../src/components/templates"),
      path.resolve(import.meta.dirname, "../src/components/social"),
      path.resolve(import.meta.dirname, "../src/components/image"),
      path.resolve(import.meta.dirname, "../src/components/design"),
      path.resolve(import.meta.dirname, "../src/components/guide"),
      path.resolve(import.meta.dirname, "../src/components/iso"),
      path.resolve(import.meta.dirname, "../src/components/MinimalHomeHero.tsx"),
    ];

    const files = targets.flatMap((target) =>
      fs.statSync(target).isDirectory() ? collectSourceFiles(target) : [target]
    );

    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `AI-slop buzzword found in ${file}`).not.toMatch(
        bannedBuzzwords
      );
    }
  });

  it("mounts HeroCollageSticker inside MinimalHomeHero and ManifestoEnginePlate inside LocalManifestoSection", () => {
    const heroSource = fs.readFileSync(
      path.resolve(import.meta.dirname, "../src/components/MinimalHomeHero.tsx"),
      "utf8"
    );
    const manifestoSource = fs.readFileSync(
      path.resolve(
        import.meta.dirname,
        "../src/components/home/LocalManifestoSection.tsx"
      ),
      "utf8"
    );
    expect(heroSource).toContain("<HeroCollageSticker");
    expect(manifestoSource).toContain("<ManifestoEnginePlate");
  });

  it("ships a valid Nothing-palette geometric SVG favicon", () => {
    const iconPath = path.resolve(import.meta.dirname, "../src/app/icon.svg");
    const svg = fs.readFileSync(iconPath, "utf8");
    expect(svg).toContain("<svg");
    expect(svg).toContain("#000000");
    expect(svg).toContain("#ffffff");
    expect(svg).toContain("#d71921");
  });
});
