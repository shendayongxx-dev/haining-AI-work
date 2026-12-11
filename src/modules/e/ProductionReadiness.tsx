import type { CraftResult } from './craftTypes';

import CourseTutorial from './CourseTutorial';
import {isRoundCrossDelivery} from './deliveryScope';
import DesignWeavingGuide from './DesignWeavingGuide';
import type {StructureSnapshotV03} from '../d/v03/types';

export default function ProductionReadiness({result, snapshot}: {
  result: CraftResult;
  snapshot: StructureSnapshotV03|null;
}) {
  const structureDelivery = isRoundCrossDelivery(snapshot);
  return <section className="craft-production-readiness" aria-labelledby="production-readiness-title">
    <h2 id="production-readiness-title">{structureDelivery?'圆扇十字编结构交付':'结构核对'}</h2>
    <p>当前设计版本 {result.designRevision}已通过结构检查</p>
    {snapshot && snapshot.weaveId !== 'CROSS-1X1-V1' && <CourseTutorial key={`tutorial-${result.inputDigest}`} snapshot={snapshot}/>}
    {snapshot && <DesignWeavingGuide key={`guide-${result.inputDigest}`} snapshot={snapshot}/>}
  </section>;
}
