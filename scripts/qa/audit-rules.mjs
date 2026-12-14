export function evaluateRouteAudit(route, viewportLabel, audit) {
  const issues = [];

  if (!audit || typeof audit !== "object") {
    return {
      route,
      viewport: viewportLabel,
      passed: false,
      issues: ["Missing audit payload"],
    };
  }

  if (audit.scrollWidth > audit.clientWidth + 1) {
    issues.push(
      `Horizontal overflow: scrollWidth=${audit.scrollWidth} > clientWidth=${audit.clientWidth}`
    );
  }

  if ((audit.bodyTextLen ?? 0) < 20) {
    issues.push(`Blank or near-empty body (${audit.bodyTextLen ?? 0} chars)`);
  }

  if ((audit.brokenImages?.length ?? 0) > 0) {
    issues.push(`Broken images: ${audit.brokenImages.join(", ")}`);
  }

  if ((audit.pageExceptions?.length ?? 0) > 0) {
    issues.push(`Uncaught page errors: ${audit.pageExceptions.join(" | ")}`);
  }

  if ((audit.consoleErrors?.length ?? 0) > 0) {
    issues.push(`Console errors: ${audit.consoleErrors.join(" | ")}`);
  }

  return {
    route,
    viewport: viewportLabel,
    passed: issues.length === 0,
    issues,
    metrics: {
      clientWidth: audit.clientWidth,
      scrollWidth: audit.scrollWidth,
      svgs: audit.svgs ?? 0,
      canvases: audit.canvases?.length ?? 0,
      plateFrames: audit.plateFrames ?? 0,
    },
  };
}

export function summarizeAuditRun(results) {
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;
  return {
    total,
    passed,
    failed,
    allPassed: failed === 0 && total > 0,
  };
}
