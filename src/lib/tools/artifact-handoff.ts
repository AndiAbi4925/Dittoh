/**
 * In-memory client handoff bus so files dropped on the Home Omni-Drop or
 * exported from one Dittoh studio can be opened directly in another tool
 * with zero re-uploading and zero disk persistence.
 */

export interface StagedArtifactBatch {
  files: File[];
  sourceToolId?: string;
  targetToolId?: string;
  createdAt: number;
}

const MAX_HANDOFF_AGE_MS = 5 * 60 * 1000;

let stagedBatch: StagedArtifactBatch | null = null;

export function stageHandoffFiles(
  files: File[],
  options: { sourceToolId?: string; targetToolId?: string } = {}
): void {
  if (files.length === 0) {
    stagedBatch = null;
    return;
  }
  stagedBatch = {
    files: [...files],
    sourceToolId: options.sourceToolId,
    targetToolId: options.targetToolId,
    createdAt: Date.now(),
  };
}

export function peekHandoffFiles(targetToolId?: string): File[] {
  if (!stagedBatch) {
    return [];
  }
  if (Date.now() - stagedBatch.createdAt > MAX_HANDOFF_AGE_MS) {
    stagedBatch = null;
    return [];
  }
  if (
    targetToolId &&
    stagedBatch.targetToolId &&
    stagedBatch.targetToolId !== targetToolId
  ) {
    return [];
  }
  return [...stagedBatch.files];
}

export function consumeHandoffFiles(targetToolId?: string): File[] {
  const files = peekHandoffFiles(targetToolId);
  if (files.length > 0) {
    stagedBatch = null;
  }
  return files;
}

export function clearHandoffFiles(): void {
  stagedBatch = null;
}
