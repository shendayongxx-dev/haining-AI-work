import {useMemo, useState} from 'react';
import type {StructureSnapshotV03} from '../d/v03/types';
import {getWeavingRows} from './weavingRows';
import {findUninterlockedStrips, groupPasses} from './tutorialInterlace';

export default function DesignWeavingGuide({snapshot}: {snapshot: StructureSnapshotV03}) {
  const [selected, setSelected] = useState(0);
  const rows = useMemo(() => getWeavingRows(snapshot), [snapshot]);

  const unlocked = useMemo(() => findUninterlockedStrips(rows.flatMap(({id, operations}) =>
    operations.map(operation => ({warp: operation.referenceStripId, weft: id, top: operation.action === 'over' ? 'weft' : 'warp'})))), [rows]);
  const row = rows[selected];
  if (!row) return null;
  if (unlocked.length > 0) return <p role="status">以下竹篾的交点始终在同一层，缺少交锁。修正交点后再查看逐根指导。{unlocked.join('、')}</p>;
  const groups = groupPasses(row.operations.map(operation => ({id: operation.referenceStripId, over: operation.action === 'over'})),
    (previous, next) => Number(next.id.slice(1)) === Number(previous.id.slice(1)) + 1);
  const start =  row.operations[0].positionMm;
  const end = row.operations.at(-1)!.positionMm;
  const from = Math.min(start.x, end.x) - 8;
  const width = Math.abs(start.x - end.x) + 16;

  return <details className="course-tutorial design-weaving-guide">
    <summary>查看当前设计的逐根穿织图解</summary>
    <p>设计版本 {snapshot.designRevision}。毛坯结构预览。图解依据当前快照，包含裁切前的交点。备料、收边和装柄仍需试编核实。</p>
    <label>选择纬篾{' '}
      <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
        {rows.map((item, index) => <option key={item.id} value={index}>{index + 1} / {rows.length}（{item.id}）</option>)}
      </select>
    </label>
    <div aria-live="polite"><h3>{row.id}（{row.operations.length} 个交点）</h3>
      <svg className="course-tutorial-diagram" viewBox={`${from} -15 ${width} 30`} role="img" aria-label={`${row.id} 的经纬上下关系`}>
        <rect x={from} y={-15} width={width} height={30} rx="3" fill="#f3ead9"/>
        {row.operations.map(({crossingId, positionMm}) => <line key={crossingId} x1={positionMm.x} x2={positionMm.x} y1="-11" y2="11" stroke="#a18050" strokeWidth="2.6"/>)}
        <line x1={from+3} x2={from+width-3} y1="0" y2="0" stroke="#2b6956" strokeWidth="3"/>
        {row.operations.filter(operation => operation.action === 'under').map(({crossingId, positionMm}) => <line key={crossingId} x1={positionMm.x} x2={positionMm.x} y1="-2" y2="2" stroke="#a18050" strokeWidth="2.6"/>)}
      </svg>
      <p>深绿色是当前纬篾。正面朝上，从图左侧向右穿。</p>
      <p><strong>分段穿法</strong> {groups.map(group => `${group[0].id}${group.length > 1 ? ' 至 ' + group.at(-1)!.id : ''} ${group[0].over ? '上方跨过' : '下方穿过'}`).join(' → ')}</p>
      <p><strong>自查与纠错</strong> 核对首尾和每处换层。若穿反或漏穿，退回首个错点前，重新穿过该处。</p>
    </div>
    <details><summary>查看 {row.operations.length} 个交点的顺序</summary>
      <ol className="design-weaving-crossings">
        {row.operations.map(operation => <li key={operation.operationId}>{row.id} 在 {operation.referenceStripId} {operation.action === 'over' ? '上方' : '下方'}</li>)}
      </ol>
    </details>
    <div className="course-tutorial-actions">
      <button type="button" disabled={selected === 0} onClick={() => setSelected(selected-1)}>上一根</button>
      <button type="button" disabled={selected === rows.length-1} onClick={() => setSelected(selected+1)}>下一根</button>
    </div>
  </details>;
}
