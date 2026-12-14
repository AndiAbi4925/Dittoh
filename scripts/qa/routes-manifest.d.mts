export const PRIMARY_QA_ROUTES: readonly string[];
export const FLAGSHIP_STUDIO_ROUTES: readonly string[];
export const ALL_QA_ROUTES: readonly string[];
export const SHOWCASE_SHOTS: ReadonlyArray<{
  name: string;
  route: string;
  width: number;
  height: number;
  theme: "light" | "dark";
  mobile?: boolean;
  scrollY?: number;
  scrollSelector?: string;
}>;
