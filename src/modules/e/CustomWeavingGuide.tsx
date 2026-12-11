import {useState} from 'react';
import type {CustomStructureSnapshot} from '../d/customTypes';

export default function CustomWeavingGuide({snapshot}: {snapshot: CustomStructureSnapshot}) {
  const [selected, setSelected] = useState(0);
  const wefts = snapshot.strips.list.filter(strip => strip.direction === 'weft');
  const row = wefts[selected];
  if (!row) return null;
  const crossings = snapshot.interlace.crossings.filter(c => c.weftStripId === row.id)
    .sort((a,b) => a.positionMm.x-b.positionMm.x);
  const start = row.startMm.x;
  const end = row.endMm.x;
  return <details className="course-tutorial custom-weaving-guide">
    <summary>查看自定义形状排篾与穿织图</summary>
    <p>按当前设计预览的编号辨认各段。先核对经向段位置，再选择一段纬篾，从图左往右对照交点。</p>
    <label>纬篾段 <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
      {wefts.map((strip, index) => <option key={strip.id} value={index}>{strip.id}</option>)}
    </select></label>
    <div aria-live="polite">
      <h3>{row.id}（{crossings.length} 个交点）</h3>
      <svg className="course-tutorial-diagram" viewBox={`${start-5} -12 ${end-start+10} 24`} role="img" aria-label={`${row.id} 经纬交点示意`}>
        <rect x={start-5} y="-12" width={end-start+10} height="24" fill="#f3ead9"/>
        {crossings.map(c => <path key={c.id} d={`M${c.positionMm.x} -8v16`} stroke="#a18050" strokeWidth="2"/>)}
        <path d={`M${start} 0H${end}`} stroke="#2b6956" strokeWidth="3"/>
        {crossings.filter(c=>c.top==='warp').map(c => <path key={c.id} d={`M${c.positionMm.x} -2v4`} stroke="#a18050" strokeWidth="2"/>)}
      </svg>
      <p>绿色是所选纬篾段。自查时沿图从左数到右，逐个核对编号和上下关系。同一轴上的各段按各自编号查看。</p>
      <ol className="design-weaving-crossings">{crossings.map(c => <li key={c.id}>{row.id} 在 {c.warpStripId} {c.top==='weft'?'上方':'下方'}</li>)}</ol>
      <p>本图定位轮廓内的交点。毛坯备料、裁切、收边和装柄需按具体形状另行确定。</p>
    </div>
  </details>;
}
