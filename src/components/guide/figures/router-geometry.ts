import {
  boxCorners,
  byDepth,
  corners,
  cylinder,
  dotGrid,
  fitCamera,
  haloOf,
  insetPlan,
  iso,
  knurl,
  lineOnTop,
  planOutline,
  radialTicks,
  ring,
  slabOf,
  topMatrix,
  topTicks,
  type Flat,
  type LineTone,
  type Plan,
  type Projection,
  type SolidPaths,
} from "@/lib/iso";

export const ROUTER_WIDTH = 760;
export const ROUTER_HEIGHT = 380;

const BASE: Plan = { x: -130, y: -56, w: 260, d: 112, r: 8 };
const RULER: Plan = { x: -108, y: 40, w: 216, d: 7, r: 1 };

export const ROUTER_CAM: Projection = fitCamera(
  boxCorners(BASE, -16, 48),
  ROUTER_WIDTH,
  ROUTER_HEIGHT,
  { pad: 24, headroom: 12, azimuth: 44, elevation: 29 }
);

export interface RouterStationSpec {
  id: string;
  code: string;
  label: string;
  xCenter: number;
  tone: LineTone;
  extensions: string;
  href: string;
  ctaLabel: string;
  height: number;
}

export const ROUTER_STATIONS: readonly RouterStationSpec[] = [
  {
    id: "photo",
    code: "CH 01",
    label: "PHOTO",
    xCenter: -78,
    tone: "red",
    extensions: "PNG · JPG · HEIC · RAW",
    href: "/studio/image/sticker",
    ctaLabel: "Open Sticker Lab",
    height: 12,
  },
  {
    id: "pdf",
    code: "CH 02",
    label: "PDF/MD",
    xCenter: -26,
    tone: "blue",
    extensions: "PDF · DOCX · PPTX · XLSX",
    href: "/studio/pdf",
    ctaLabel: "Open PDF Hub",
    height: 15,
  },
  {
    id: "design",
    code: "CH 03",
    label: "DESIGN",
    xCenter: 26,
    tone: "green",
    extensions: "CSV · JSON · HEX · SVG",
    href: "/studio/design/charts",
    ctaLabel: "Open Motion Charts",
    height: 11,
  },
  {
    id: "video",
    code: "CH 04",
    label: "MEDIA",
    xCenter: 78,
    tone: "ochre",
    extensions: "MP4 · MOV · GIF · MP3",
    href: "/studio/video/captions",
    ctaLabel: "Open Whisper Captions",
    height: 14,
  },
] as const;

export interface RouterGeometry {
  cam: Projection;
  halo: string;
  feet: { flange: SolidPaths; foot: SolidPaths }[];
  baseSlab: SolidPaths;
  baseGroove: string;
  baseScrews: { ring: string; dot: Flat }[];
  rulerSlab: SolidPaths;
  rulerTicks: { minor: string; major: string };
  rails: SolidPaths[];
  endStops: SolidPaths[];
  stations: {
    spec: RouterStationSpec;
    block: SolidPaths;
    labelMatrix: string;
    dots: Flat[];
    wireFrom: Flat;
    wireTo: Flat;
  }[];
  carriageBase: SolidPaths;
  carriageHead: SolidPaths;
  carriageKnob: SolidPaths;
  carriageKnurl: string;
  dialPuck: SolidPaths;
  dialRing: string;
  dialTicks: { minor: string; major: string };
  dialHub: string;
}

export function needlePathAtAngle(angleRad: number, cam: Projection): string {
  const cx = 0;
  const cy = -34;
  const z = 34.4;
  const tipX = cx + Math.sin(angleRad) * 10.5;
  const tipY = cy - Math.cos(angleRad) * 10.5;
  const tailX = cx - Math.sin(angleRad) * 3.5;
  const tailY = cy + Math.cos(angleRad) * 3.5;
  return lineOnTop([tailX, tailY], [tipX, tipY], z, cam);
}

export function buildRouterGeometry(): RouterGeometry {
  const cam = ROUTER_CAM;

  const feet = byDepth(corners(BASE, 22), cam, -12).map(([x, y]) => ({
    flange: cylinder(x, y, 6.6, -16, 1.8, cam, 24),
    foot: cylinder(x, y, 5, -14.2, 3.2, cam, 24),
  }));

  const baseSlab = slabOf(BASE, -11, 11, cam, 6, 1.4);
  const baseGroove = planOutline(insetPlan(BASE, 5), 0, cam, 6);
  const baseScrews = corners(BASE, 10).map(([x, y]) => ({
    ring: ring(x, y, 2, 0, cam, 16),
    dot: iso([x, y, 0], cam),
  }));

  const rulerSlab = slabOf(RULER, 0, 0.8, cam, 3);
  const rulerTicks = topTicks(
    RULER.x + 6,
    RULER.x + RULER.w - 6,
    5,
    5,
    RULER.y + 0.8,
    0.8,
    [1.8, 3.6],
    cam
  );

  const rails = [-42, -22].map((y) =>
    slabOf({ x: -108, y, w: 216, d: 4.5, r: 1 }, 0, 3.2, cam, 3, 0.4)
  );
  const endStops = [-113, 108].map((x) =>
    slabOf({ x, y: -45, w: 5, d: 30, r: 1.2 }, 0, 7.5, cam, 3, 0.4)
  );

  const stations = ROUTER_STATIONS.map((spec) => {
    const plan: Plan = {
      x: spec.xCenter - 19,
      y: -4,
      w: 38,
      d: 34,
      r: 3,
    };
    return {
      spec,
      block: slabOf(plan, 0, spec.height, cam, 4, 0.7),
      labelMatrix: topMatrix(
        [plan.x + 5, plan.y + 22],
        spec.height + 0.1,
        cam,
        "x"
      ),
      dots: dotGrid(plan.x + 6, plan.y + 6, 4, 1, 8, spec.height + 0.1, cam),
      wireFrom: iso([spec.xCenter, -4, spec.height * 0.5], cam),
      wireTo: iso([spec.xCenter, -17.5, 3.2], cam),
    };
  });

  // Carriage built at x = 0 and translated along X dynamically
  const carriageBase = slabOf(
    { x: -18, y: -46, w: 36, d: 30, r: 3 },
    3.2,
    6,
    cam,
    4,
    0.6
  );
  const carriageHead = slabOf(
    { x: -14, y: -42, w: 28, d: 22, r: 2.5 },
    9.2,
    14,
    cam,
    4,
    0.6
  );
  const carriageKnob = cylinder(0, -19, 5.2, 10, 6, cam, 24, 0.4);
  const carriageKnurl = knurl(0, -19, 5.2, 10.5, 15.5, 22, cam, 0.3);

  const dialPuck = cylinder(0, -34, 14.5, 23.2, 11, cam, 48, 0.7);
  const dialRing = ring(0, -34, 12.6, 34.2, cam, 48);
  const dialTicks = radialTicks(
    0,
    -34,
    12,
    24,
    4,
    34.2,
    [1.1, 2.5],
    cam,
    -Math.PI * 0.7,
    Math.PI * 1.4
  );
  const dialHub = ring(0, -34, 1.8, 34.3, cam, 16);

  return {
    cam,
    halo: haloOf(BASE, -16, 11, cam),
    feet,
    baseSlab,
    baseGroove,
    baseScrews,
    rulerSlab,
    rulerTicks,
    rails,
    endStops,
    stations,
    carriageBase,
    carriageHead,
    carriageKnob,
    carriageKnurl,
    dialPuck,
    dialRing,
    dialTicks,
    dialHub,
  };
}
