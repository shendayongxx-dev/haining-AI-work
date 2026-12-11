import type {StructureSnapshotV03} from '../d/v03/types';

export function isRoundCrossDelivery(snapshot: StructureSnapshotV03|null|undefined): boolean {
  return snapshot?.carrierId === 'FAN-ROUND-170-V1' && snapshot.weaveId === 'CROSS-COURSE-2X2-V1';
}