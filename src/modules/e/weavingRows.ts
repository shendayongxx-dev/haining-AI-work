import type {StructureSnapshotV03, WeavingOperationV03} from '../d/v03/types';

export type WeavingRow = {id: string; operations: WeavingOperationV03[]};

export function getWeavingRows(snapshot: StructureSnapshotV03): WeavingRow[] {
  const grouped = new Map<string, WeavingOperationV03[]>();
  for (const operation of snapshot.stages.rawBlank.weavingOrder) {
    const row = grouped.get(operation.workingStripId);
    if (row) row.push(operation);
    else grouped.set(operation.workingStripId, [operation]);
  }
  return [...grouped].map(([id, operations]) => ({
    id,
    operations: operations.sort((a, b) => a.crossingSequence - b.crossingSequence),
  })).sort((a, b) => a.operations[0].step - b.operations[0].step);
}
