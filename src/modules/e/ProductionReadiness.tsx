import type { CraftResult } from './craftTypes';
import CourseTutorial from './CourseTutorial';
import type {StructureSnapshotV03} from '../d/v03/types';

export default function ProductionReadiness({result, snapshot}: {
  result: CraftResult;
  snapshot: StructureSnapshotV03|null;
}) {
  return snapshot ? <CourseTutorial key={result.inputDigest} snapshot={snapshot}/> : null;
}
