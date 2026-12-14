export const PRIMARY_QA_ROUTES = [
  "/",
  "/tools",
  "/templates",
  "/guide",
  "/privacy",
  "/terms",
];

export const FLAGSHIP_STUDIO_ROUTES = [
  "/studio/design/isometric",
  "/studio/design/charts",
  "/studio/design/colour",
  "/studio/design/mockup",
  "/studio/design/assets",
  "/studio/image/sticker",
  "/studio/image/halftone",
  "/studio/image/background",
  "/studio/social/mockups",
  "/studio/social/chat",
  "/studio/print/zine",
  "/studio/docs/to-markdown",
  "/studio/video/captions",
  "/studio/pdf",
];

export const ALL_QA_ROUTES = [
  ...PRIMARY_QA_ROUTES,
  ...FLAGSHIP_STUDIO_ROUTES,
];

export const SHOWCASE_SHOTS = [
  {
    name: "01-home-hero-light-desktop",
    route: "/",
    width: 1440,
    height: 900,
    theme: "light",
    scrollY: 0,
  },
  {
    name: "02-home-hero-dark-desktop",
    route: "/",
    width: 1440,
    height: 900,
    theme: "dark",
    scrollY: 0,
  },
  {
    name: "03-home-manifesto-exploded",
    route: "/#manifesto",
    width: 1440,
    height: 900,
    theme: "light",
    scrollSelector: "#manifesto",
  },
  {
    name: "04-guide-anatomy-plates",
    route: "/guide",
    width: 1440,
    height: 900,
    theme: "light",
    scrollSelector: "#fig-workbench",
  },
  {
    name: "05-isometric-lab-studio",
    route: "/studio/design/isometric",
    width: 1440,
    height: 900,
    theme: "light",
    scrollY: 0,
  },
  {
    name: "06-templates-gallery",
    route: "/templates",
    width: 1440,
    height: 900,
    theme: "light",
    scrollY: 0,
  },
  {
    name: "07-motion-charts-studio",
    route: "/studio/design/charts",
    width: 1440,
    height: 900,
    theme: "light",
    scrollY: 0,
  },
  {
    name: "08-home-mobile-390",
    route: "/",
    width: 390,
    height: 844,
    theme: "light",
    mobile: true,
    scrollY: 0,
  },
];
