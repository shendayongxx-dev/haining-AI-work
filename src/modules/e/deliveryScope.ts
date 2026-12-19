import type {StructureSnapshotV03} from '../d/v03/types';
import type {CraftResult} from './craftTypes';

export function isRoundCrossDelivery(snapshot: StructureSnapshotV03|null|undefined): boolean {
  return snapshot?.carrierId === 'FAN-ROUND-170-V1' && snapshot.weaveId === 'CROSS-COURSE-2X2-V1';
}

export function structureDeliveryMode(result: CraftResult|null): 'tutorial'|'reference'|null {
  if (result?.structuralStatus !== 'passed') return null;
  if (result.status !== 'failed') return 'tutorial';

  const failedRules = result.ruleResults.filter(rule => rule.status === 'failed');
  return result.assessmentKey.weaveId === 'CROSS-1X1-V1'
    && failedRules.length === 1 && failedRules[0].ruleId === 'UNSUPPORTED_WEAVE'
    ? 'reference' : null;
}
