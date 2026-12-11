import {useId, type SVGProps} from 'react';
import type {WeavingRow} from './weavingRows';

export type TutorialFigure = 'prepare' | 'warp' | 'row' | 'repeat' | 'template' | 'cut' | 'bind' | 'handle' | 'review';

const ink = '#244d3e';
const warp = '#c19a62';
const weft = '#2b6956';
const cut = '#a74b36';
const paper = '#fffdf6';
const guide = '#746a56';

const labels: Record<TutorialFigure, string> = {
  prepare: '经篾、纬篾和扇面纸样',
  warp: '排经与临时固定位置',
  row: '穿纬方向和局部交点的上下关系',
  repeat: '循环的上下关系',
  template: '扇面纸样、裁切线和柄侧中线',
  cut: '沿轮廓线固定篾端和分段裁切',
  bind: '包边的方向与接缝位置',
  handle: '扇柄中线和槽口接合放大图',
  review: '编面、包边和柄口的成品自查位置',
};

export default function CourseTutorialDiagram({figure, rows, activeRow, shape, size, cycle, shownCrossings}: {
  figure: TutorialFigure;
  rows: WeavingRow[];
  activeRow: number;
  shape: string; size: string; cycle: number;
  shownCrossings: number;
}) {
  const id = useId();
  const firstCrossings = (rows[0]?.operations ?? []).slice(0, shownCrossings);
  const row = rows[activeRow];
  const openWeave = cycle === 2;
  const rowCount = figure === 'row' ? activeRow + 1 : rows.length;
  const x = (column: number) => 110 + column * 40;
  const y = (index: number) => 102 + index * (cycle > 4 ? 29 : 39);
  const gridName = `${id}-grid`;
  const arrowName = `${id}-arrow`;
  const arrow = `url(#${arrowName})`;
  const gridFill = `url(#${gridName})`;

  function outline(cx: number, cy: number, radius: number, props: Pick<SVGProps<SVGElement>, 'fill' | 'stroke' | 'strokeWidth' | 'strokeDasharray' | 'opacity'>) {
    if (shape === 'ellipse') return <ellipse cx={cx} cy={cy} rx={radius * 5 / 6} ry={radius} {...props}/>;
    if (shape === 'polygon') {
      const inset = radius * 11 / 17;
      const points = [[-inset,-radius],[inset,-radius],[radius,-inset],[radius,inset],[inset,radius],[-inset,radius],[-radius,inset],[-radius,-inset]];
      return <polygon points={points.map(([x, y]) => (cx+x)+','+(cy+y)).join(' ')} {...props}/>;
    }
    return <circle cx={cx} cy={cy} r={radius} {...props}/>;
  }
  return <svg className="course-tutorial-diagram" viewBox="0 0 460 328" role="img"
    aria-label={figure === 'row' && row ? `${row.id} ${labels.row}` : figure === 'repeat' ? `${cycle === 4 ? '四行' : `${cycle} 行`}${labels.repeat}` : labels[figure]}
    fontFamily="inherit" fontSize="16" fill={ink}>
    <defs>
      <pattern id={gridName} width={cycle * 8} height={cycle * 8} patternUnits="userSpaceOnUse">
        <rect width={cycle * 8} height={cycle * 8} fill={openWeave ? "#f3ead9" : "#e8cfa5"}/>
        {rows.map((_, index) => <path key={index} d={`M${index * 8 + 4} 0v${cycle * 8}`} stroke="#b69566" strokeWidth="7.5"/>)}
        {rows.map((_, index) => <path key={index} d={`M0 ${index * 8 + 4}h${cycle * 8}`} stroke="#e8cfa5" strokeWidth="7.5"/>)}
        {rows.flatMap(({operations}, index) => operations.slice(0, cycle).map(({crossingId, action}, col) =>
          action === 'under' && <rect key={crossingId} x={col * 8 + .25} y={index * 8}
            width="7.5" height="8" fill="#b69566"/>))}
      </pattern>
      <marker id={arrowName} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M1 1l8 4-8 4z" fill={weft}/>
      </marker>
    </defs>
    <rect x="1" y="1" width="458" height="326" rx="13" fill="#f3ead9" stroke="#d8c9a9"/>

    {figure === 'prepare' && <>
      <text x="68" y="50" textAnchor="middle">经篾</text>
      {[58, 69, 80].map(at => <rect key={at} x={at} y="66" width="8" height="157" rx="3" fill={warp}/>)}
      <text x="139" y="50" textAnchor="middle">纬篾</text>
      {[129, 140, 151].map(at => <rect key={at} x={at} y="66" width="8" height="157" rx="3" fill={weft}/>)}
      {outline(326,151,84,{fill:paper,stroke:weft,strokeWidth:2.5})}
      <path d="M242 151h168M326 67v168" fill="none" stroke={guide} strokeDasharray="5 5"/>
      <circle cx="326" cy="151" r="4" fill={weft}/>
      <text x="326" y="264" textAnchor="middle">纸样 {size}</text>
      <text x="326" y="290" textAnchor="middle" fill={guide}>柄侧中线朝下</text>
    </>}

    {(figure === 'warp' || figure === 'row' || figure === 'repeat') && <>
      <text x="26" y="34" fontWeight="700">
        {figure === 'warp' ? '正面朝上，左侧开始编号' : figure === 'row' ? `从左侧送入 ${row?.id ?? ''}` : '每组按行号往下穿'}
      </text>
      {firstCrossings.map(({referenceStripId}, col) => <g key={referenceStripId}>
        <rect x={x(col) - 9} y="75" width="18" height="181" rx="4" fill={warp}/>
        <text x={x(col)} y="67" textAnchor="middle" fontSize="14">{referenceStripId}</text>
      </g>)}
      {figure === 'warp' ? <>
        <rect x="90" y="78" width="320" height="19" rx="4" fill="#a4b29b" opacity=".85"/>
        <text x="250" y="119" textAnchor="middle" fill={ink}>胶带临时固定上端</text>
        <path d="M110 273h280" fill="none" stroke={weft} strokeWidth="2" markerEnd={arrow}/>
        <text x="250" y="300" textAnchor="middle">后续经篾继续向右排列</text>
      </> : <>
        {rows.slice(0, rowCount).map(({id: rowId, operations}, index) => {
          const isActive = figure === 'row' && index === activeRow;
          return <g key={rowId} data-weft={rowId} opacity={figure === 'repeat' || isActive ? 1 : .42}>
            <text x="23" y={y(index) + 5} fontWeight={isActive ? 700 : 400}>{rowId}</text>
            <path d={`M77 ${y(index)}H420`} stroke={weft} strokeWidth="13" strokeLinecap="round"/>
            {operations.slice(0, shownCrossings).map(({crossingId, action}, col) => <rect key={crossingId}
              data-crossing={crossingId} data-action={action} x={x(col) - 9} y={y(index) - 7.5} width="18" height="15"
              fill={action === 'over' ? weft : warp}/>)}
          </g>;
        })}
        {figure === 'row' ? <>
          <path d="M85 272h327" fill="none" stroke={weft} strokeWidth="2" markerEnd={arrow}/>
          <text x="250" y="300" textAnchor="middle">前 {firstCrossings.length} 个交点，后续查交点清单</text>
        </> : <>
          <path d="M422 110v140" fill="none" stroke={weft} strokeWidth="2" markerEnd={arrow}/>
          <text x="250" y="300" textAnchor="middle">第 {cycle + 1} 根回到第 1 根的穿法</text>
        </>}
      </>}
    </>}

    {(figure === 'template' || figure === 'cut') && <>
      <rect x="92" y="36" width="220" height="220" rx="5" fill={gridFill} stroke="#b49465"/>
      {figure === 'template' ? <>
        <path d="M98 45h208M98 247h208M101 48v196M303 48v196" stroke="#a4b29b" strokeWidth="11" opacity=".85"/>
        {outline(202,146,91,{fill:paper,opacity:.85})}
        <path d="M111 146h182M202 55v185" stroke={guide} fill="none" strokeDasharray="5 5"/>
        <circle cx="202" cy="146" r="4" fill={weft}/>
        <path d="M299 85l48-21" fill="none" stroke={guide}/>
        <text x="351" y="68">等大纸样</text>
        <text x="202" y="288" textAnchor="middle">标记柄侧中线</text>
      </> : <>
        {shape === 'circle' && [-104, -72, -42, -10, 24, 62, 111, 141, 177, 214].map(angle => <circle key={angle}
          cx={202 + 88 * Math.cos(angle * Math.PI / 180)} cy={146 + 88 * Math.sin(angle * Math.PI / 180)}
          r="3.2" fill={ink}/>)}
        <path d="M321 115l-28 20m28 1l-28-1" stroke={guide} strokeWidth="2.5" fill="none"/>
        <circle cx="326" cy="113" r="5" fill="none" stroke={guide} strokeWidth="2"/>
        <circle cx="326" cy="138" r="5" fill="none" stroke={guide} strokeWidth="2"/>
        <text x="343" y="134">分段裁切</text>
        <text x="202" y="288" textAnchor="middle">先固定松动篾端，再沿线剪</text>
      </>}
      {outline(202,146,91,{fill:"none",stroke:cut,strokeWidth:3,strokeDasharray:"7 5"})}
    </>}

    {(figure === 'bind' || figure === 'handle' || figure === 'review') && <>
      {outline(185,142,91,{fill:gridFill,stroke:weft,strokeWidth:9})}
      {figure === 'bind' ? <>
        {shape === 'circle' && <path d="M183 234a92 92 0 1 1 55-17" fill="none" stroke={weft} strokeWidth="5" markerEnd={arrow}/>}
        <circle cx="185" cy="234" r="5.5" fill={cut} stroke={paper} strokeWidth="2"/>
        <path d="M194 237l61 23" stroke={guide}/>
        <text x="263" y="265">起点 / 接缝</text>
        <text x="280" y="104">正反两面居中包覆</text>
      </> : <>
        <rect x="171" y="217" width="28" height="85" rx="8" fill="#a68458" stroke="#78572f" strokeWidth="2"/>
        {figure === 'handle' ? <>
          <path d="M185 45v258" stroke={guide} fill="none" strokeDasharray="5 5"/>
          <path d="M202 233l88-60" stroke={guide}/>
          <rect x="288" y="119" width="147" height="113" rx="9" fill={paper} stroke="#c2aa85"/>
          <path d="M310 140v67h26v-28h20v28h26v-67" fill="none" stroke="#a68458" strokeWidth="10" strokeLinejoin="round"/>
          <rect x="339" y="136" width="14" height="62" rx="4" fill={weft}/>
          <text x="362" y="256" textAnchor="middle">槽口接合示意</text>
          <path d="M218 276v-38" stroke={weft} strokeWidth="2.5" markerEnd={arrow}/>
        </> : [
          {from: [213, 118], to: [302, 96], label: '1 编面'},
          {from: [268, 172], to: [302, 172], label: '2 包边'},
          {from: [199, 233], to: [302, 249], label: '3 柄口'},
        ].map(({from, to, label}) => <g key={label}>
          <path d={`M${from.join(' ')}L${to.join(' ')}`} stroke={guide} strokeWidth="1.5"/>
          <circle cx={from[0]} cy={from[1]} r="5" fill={weft} stroke={paper} strokeWidth="2"/>
          <text x={to[0] + 8} y={to[1] + 5}>{label}</text>
        </g>)}
      </>}
    </>}
  </svg>;
}
