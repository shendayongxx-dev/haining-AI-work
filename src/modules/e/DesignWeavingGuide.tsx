import {useMemo} from 'react';
import type {WeavingRow} from './weavingRows';
import {findUninterlockedStrips, groupPasses} from './tutorialInterlace';

export default function DesignWeavingGuide({rows, selected, onSelect}: {
  rows: WeavingRow[];
  selected: number;
  onSelect: (row: number) => void;
}) {
  const unlocked = useMemo(() => findUninterlockedStrips(rows.flatMap(({id, operations}) =>
    operations.map(operation => ({warp: operation.referenceStripId, weft: id, top: operation.action === 'over' ? 'weft' : 'warp'})))), [rows]);
  const row = rows[selected];
  if (!row) return null;
  if (unlocked.length > 0) return <p role="status">以下竹篾无法交锁。请返回编辑，调整后重新检查。{unlocked.join('、')}</p>;

  const groups = groupPasses(row.operations.map(operation => ({id: operation.referenceStripId, over: operation.action === 'over'})),
    (previous, next) => Number(next.id.slice(1)) === Number(previous.id.slice(1)) + 1);
  const start = row.operations[0].positionMm.x;
  const end = row.operations.at(-1)!.positionMm.x;
  const from = Math.min(start, end) - 8;
  const width = Math.abs(start - end) + 16;

  return <div className="design-weaving-guide">
    <div className="tutorial-weft-heading">
      <h3>穿第 {selected + 1} 根纬篾</h3>
      <select aria-label="选择纬篾" value={selected} onChange={event => onSelect(Number(event.target.value))}>
        {rows.map((item, index) => <option key={item.id} value={index}>{item.id}</option>)}
      </select>
      <span>{selected + 1} / {rows.length}</span>
    </div>
    <div className="course-tutorial-content">
      <figure>
        <div className="tutorial-diagram-key">
          <span><i/> 经篾</span><span><i/> 当前纬篾</span>
        </div>
        <div className="tutorial-row-diagram" tabIndex={0} role="region" aria-label="穿织图">
          <svg className="course-tutorial-diagram" viewBox={`${from} -24 ${width} 49`} role="img" aria-label={`${row.id} 的经纬上下关系`}>
            <rect x={from} y={-24} width={width} height={49} rx="3" fill="#f3ead9"/>
            {row.operations.map(({crossingId, positionMm, referenceStripId}) => <g key={crossingId}>
              <text x={positionMm.x} y={-14} textAnchor="middle" fontSize={Math.min(3.4, width / row.operations.length / 2.4)} fill="#655237">{referenceStripId}</text>
              <line x1={positionMm.x} x2={positionMm.x} y1="-10" y2="17" stroke="#a18050" strokeWidth="2.6"/>
            </g>)}
            <line x1={from + 3} x2={from + width - 3} y1="4" y2="4" stroke="#2b6956" strokeWidth="3.4"/>
            {row.operations.filter(operation => operation.action === 'under').map(({crossingId, positionMm}) =>
              <line key={crossingId} x1={positionMm.x} x2={positionMm.x} y1="1.9" y2="6.1" stroke="#a18050" strokeWidth="2.6"/>)}
          </svg>
        </div>
        <figcaption>正面朝上，从左向右穿。每次换层后核对编号。</figcaption>
      </figure>
      <div className="course-step-copy">
        <h4>穿织顺序</h4>
        <ol className="tutorial-pass-list">
          {groups.map(group => <li key={group[0].id}>
            <span>{group[0].id}{group.length > 1 ? '–' + group.at(-1)!.id : ''}</span>
            <strong data-over={group[0].over}>{group[0].over ? '上方跨过' : '下方穿过'}</strong>
          </li>)}
        </ol>
        <details key={row.id}>
          <summary>查看全部 {row.operations.length} 个交点</summary>
          <ol className="design-weaving-crossings">
            {row.operations.map(operation => <li key={operation.operationId}>{row.id} 在 {operation.referenceStripId} {operation.action === 'over' ? '上方' : '下方'}</li>)}
          </ol>
        </details>
      </div>
    </div>
  </div>;
}
