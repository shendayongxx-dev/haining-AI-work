import type {CustomStructureSnapshot} from '../d/customTypes';

export type InterlacePoint = {warp: string; weft: string; top: 'warp' | 'weft'};

export function findUninterlockedStrips(points: InterlacePoint[]) {
  const layers = new Map<string, Set<string>>();
  for (const {warp, weft, top} of points) {
    for (const id of [warp, weft]) {
      const stripLayers = layers.get(id) ?? new Set<string>();
      stripLayers.add(top);
      layers.set(id, stripLayers);
    }
  }
  return [...layers].filter(([, stripLayers]) => stripLayers.size === 1).map(([id]) => id);
}

export function findCustomUninterlockedStrips(snapshot: CustomStructureSnapshot) {
  const ids = new Set(findUninterlockedStrips(snapshot.interlace.crossings.map(crossing => ({
    warp: crossing.warpStripId, weft: crossing.weftStripId, top: crossing.top,
  }))));
  return snapshot.strips.list.filter(strip => ids.has(strip.id));
}

export function groupPasses<T extends {id: string; over: boolean}>(points: T[], adjacent: (previous: T, next: T) => boolean = () => true) {
  const groups: T[][] = [];
  for (const point of points) {
    const group = groups.at(-1);
    const previous = group?.at(-1);
    if (group && previous && previous.over === point.over && adjacent(previous, point)) group.push(point);
    else groups.push([point]);
  }
  return groups;
}

export function matchesRowCycle(rows: {operations: {referenceStripId: string; action: string}[]}[], cycle: number) {
  if (cycle < 1 || rows.length <= cycle) return false;
  if (!rows[0].operations.length) return false;
  return rows.every(({operations}, index) => {
    const reference = rows[index % cycle].operations;
    return operations.length === rows[0].operations.length && operations.every((point, column) =>
      point.referenceStripId === rows[0].operations[column].referenceStripId && point.action === reference[column]?.action);
  });
}
