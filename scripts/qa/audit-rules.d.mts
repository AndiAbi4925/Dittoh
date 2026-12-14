export interface RawRouteAudit {
  clientWidth: number;
  scrollWidth: number;
  bodyTextLen?: number;
  brokenImages?: string[];
  pageExceptions?: string[];
  consoleErrors?: string[];
  svgs?: number;
  canvases?: Array<{ w: number; h: number }>;
  plateFrames?: number;
}

export interface EvaluatedRouteAudit {
  route: string;
  viewport: string;
  passed: boolean;
  issues: string[];
  metrics?: {
    clientWidth: number;
    scrollWidth: number;
    svgs: number;
    canvases: number;
    plateFrames: number;
  };
}

export interface AuditRunSummary {
  total: number;
  passed: number;
  failed: number;
  allPassed: boolean;
}

export function evaluateRouteAudit(
  route: string,
  viewportLabel: string,
  audit: RawRouteAudit | null
): EvaluatedRouteAudit;

export function summarizeAuditRun(
  results: readonly EvaluatedRouteAudit[]
): AuditRunSummary;
