import {useMemo, useState} from 'react';
import type {StructureSnapshotV03} from '../d/v03/types';
import {resolveFixedFan} from '../../data/fixedFanRegistry';
import CourseTutorialDiagram, {type TutorialFigure} from './CourseTutorialDiagram';
import {getWeavingRows, type WeavingRow} from './weavingRows';

import DesignWeavingGuide from './DesignWeavingGuide';
import plainTutorial from '../../../data/b-plain-v3.3/tutorial.json';
import {matchesRowCycle} from './tutorialInterlace';

const shownCrossings = 8;

function groupCrossings(row: WeavingRow) {
  const groups: {action: 'over' | 'under'; references: string[]}[] = [];
  for (const {action, referenceStripId} of row.operations) {
    const previous = groups.at(-1);
    if (previous?.action === action) previous.references.push(referenceStripId);
    else groups.push({action, references: [referenceStripId]});
  }
  return groups;
}

type Step = {
  title: string;
  figure: TutorialFigure;
  caption: string;
  instruction: string;
  check: string;
  correction: string;
};

export default function CourseTutorial({snapshot}: {snapshot: StructureSnapshotV03}) {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(0);
  const rows = useMemo(() => getWeavingRows(snapshot), [snapshot]);
  const profiles = {
    'CROSS-COURSE-2X2-V1': 4,
    'HERRING-3X3-V1': 6,
    'SQUARE-HOLE-1X1-V1': 2,
    'CROSS-1X1-V1': 2,
  };
  const cycle = profiles[snapshot.weaveId];
  const referenceOnly = snapshot.weaveId === 'CROSS-1X1-V1';
  const plainScope = plainTutorial.scopes.find(scope => scope.carrierId === snapshot.carrierId);
  const open = snapshot.weaveId === 'SQUARE-HOLE-1X1-V1';
  const cycleRows = rows.slice(0, cycle);
  const repeatVerified = matchesRowCycle(rows, cycle);
  const warps = cycleRows[0]?.operations ?? [];
  const carrier = resolveFixedFan(snapshot.sourceKey);
  const shape = carrier.boundary.type;
  const size = shape === 'ellipse' ? '150 × 180 mm' : shape === 'polygon' ? '170 × 170 mm' : '直径 170 mm';
  const template = shape === 'circle' ? '用圆规以 85 mm 为半径画圆' : shape === 'ellipse' ? '准备宽 150 mm、高 180 mm 的等大椭圆纸样' : '准备 170 × 170 mm 的纸样，四角各沿相邻两边量 30 mm，连接两标记点后切角';
  const {width, height} = carrier.rawBlankBoundary;

  const steps: Step[] = [
    {
      title: '备料与纸样',
      figure: 'prepare',
      caption: '分别备好经篾、纬篾和扇面纸样。纸样上的十字线用于后续定位。',
      instruction: referenceOnly
        ? `当前设计使用 ${snapshot.grid.warpCount} 根经篾和 ${snapshot.grid.weftCount} 根纬篾。${template}，标出中心和横线，供比对扇面位置。`
        : `先清点 ${snapshot.grid.warpCount} 根经篾和 ${snapshot.grid.weftCount} 根纬篾。准备可移除胶带、尺、铅笔、剪具、包边材料和配套扇柄。${template}，标出中心、横线和柄侧中线。`,
      check: `用尺确认纸样为 ${size}，竹篾平直、无开裂，能覆盖 ${width} × ${height} mm 的毛坯区域，并在两端留出可抓握的篾头。`,
      correction: '实际长度和额外余量按手上的材料及配件核对。夹持空间不足时，换合适长度的竹篾再铺排。',
    },
    {
      title: '排经与编号',
      figure: 'warp',
      caption: '图中只放大最左侧的几根经篾，浅色横带表示临时固定处。',
      instruction: `正面朝上，把经篾从左向右按 ${warps[0]?.referenceStripId ?? 'V001'} 到 ${warps.at(-1)?.referenceStripId ?? ''} 平行排好。先对齐上端，暂时固定在穿织区外。保留下端可掀起，从上沿附近开始穿第一根纬篾，临时胶带避开成品轮廓。`,
      check: `量相邻经篾的中心距，按本设计约 ${Number(snapshot.grid.pitchMm.toFixed(2))} mm 的中心距排列，竹篾宽度对照 ${snapshot.grid.stripWidthMm} mm。抽查第一根、中间一根和最后一根，确认编号递增，篾身平行、无扭转。`,
      correction: '如果间隔忽宽忽窄，揭开临时固定重新对齐。先排稳经篾，再穿纬。',
    },
    ...cycleRows.map((row, index): Step => {
      const groups = groupCrossings(row);
      const opening = groups.slice(0, 3).map(({action, references}) => {
        const start = references[0];
        const end = references.at(-1);
        return `${start === end ? start : `${start} 至 ${end}`} ${action === 'over' ? '上方' : '下方'}`;
      }).join(' → ');
      const last = row.operations.at(-1)!;
      const lastLayer = last.action === 'over' ? '上方' : '下方';
      return {
        title: `穿第 ${index + 1} 根纬篾 ${row.id}`,
        figure: 'row',
        caption: `从左往右看。绿色是 ${row.id}，米色是经篾。交点上可见哪种颜色，哪根篾就在上面。`,
        instruction: `拿 ${row.id} 从左侧送入，依次经过 ${opening}。后续按本行的上下分组继续穿。按交点清单核对到右端。${index === 0 ? '排第一根时，要从经篾下方经过就轻抬经篾，把纬篾送到下面；从上方经过时，让纬篾贴着经篾表面滑过。调整左右两端，留出可抓握的篾头，把第一根推至预留毛坯上沿。' : `穿到右端后，按本设计中心距把它排在 ${cycleRows[index - 1].id} 下方，两根纬篾保持平行。`}`,
        check: `先对照图确认左端起穿和第一次换层，再看右端：${row.id} 应在 ${last.referenceStripId} ${lastLayer}。确认经过全部 ${row.operations.length} 根经篾，纬篾无翻折，两端留有可抓握的篾头。`,
        correction: '如果有漏穿或上下颠倒，沿原路退到错误交点前，重新穿过该根经篾。核对无误后恢复原定间距。',
      };
    }),
    {
      title: repeatVerified ? `${cycle === 4 ? '四行' : `${cycle} 行`}循环编满毛坯` : '按实际交点逐行穿编',
      figure: repeatVerified ? 'repeat' : 'row',
      caption: repeatVerified ? `${cycle} 行一组，从上往下读。下一组从第一行重新开始。` : '图示仅供辨认经纬方向。每行穿法请用逐根图解核对。',
      instruction: !repeatVerified ? '按纬篾编号从上往下逐根穿织。' : rows[cycle]
        ? `从 ${rows[cycle].id} 起，重复前 ${cycle} 根的上下穿法。${open ? '每根保持设计间距，留出方孔' : '每穿完一根先对齐上一根、核对中心距，再穿下一根'}，直到 ${rows.at(-1)?.id}。`
        : '按图解逐根穿织，末组按实际根数结束。',
      check: !repeatVerified ? '每行核对起始交点、换层位置及末端交点。' : open ? '逐组核对起穿关系，再量中心距和方孔大小。纸样定位后，沿裁切线核对哪些孔会被切开。' : '逐组核对每行起穿关系，检查斜行、空隙和鼓包，再用纸样检查覆盖。',
      correction: '发现错行先退回最近的正确一行。纸样如果压到未交织区域，先复查编面覆盖范围与纸样的中心位置。',
    },
    {
      title: '用纸样定位裁切线',
      figure: 'template',
      caption: '红色虚线是成品裁切线。十字线定位中心，扇柄位在竖中线下端。',
      instruction: '把编面放平，用胶带在毛坯四边做临时固定，给纸样留出位置。将等大纸样的中心对准毛坯中心，柄侧中线朝下。压住纸样，用铅笔轻描外圈，并在下方记下柄口位置。',
      check: '拿开纸样后核对外轮廓线是否闭合、四周是否有完整的交织支撑、柄口是否对准中线。有图样时同时检查朝向。',
      correction: '纸样偏心或压到疏松处时，擦掉标线后重新定位。这个步骤只标线。',
    },
    {
      title: '固定外轮廓线并裁切',
      figure: 'cut',
      caption: '沿红色虚线分段裁切，先固定松动篾端。',
      instruction: open ? '先确认纸样边缘的半孔可以被配套包边固定。先固定篾端，再沿线分段裁切；出现松动就停剪。' : '确认实际材料的固定方法，在裁切线附近固定松动篾端。固定处稳定后，扶住轮廓内编面，沿线分段裁切。',
      check: '先选一小段核对切口，确认篾端没有回弹或抽松，再继续剪其余扇边。剪完绕圈检查毛刺、缺口和撕裂。',
      correction: '看到篾端移位就停剪，重新固定后再处理。胶量和固化时间按所用胶黏剂说明执行。',
    },
    {
      title: '沿扇边包边',
      figure: 'bind',
      caption: '绿色轮廓表示包边路径。起点和接缝都落在柄侧中线附近。',
      instruction: '使用配套的包边材料，从扇面底部中线起沿扇边分段包。八角扇每到一个转角，先贴平转角两侧，再继续下一段。若使用自带背胶的包边布，一边逐段揭离型纸，一边将布居中折覆在正反两面，压平后继续，最后在起点处收合。',
      check: '沿整圈摸查正反两面是否都压实，有没有漏出的篾头、皱折或翘边。接缝贴齐，检查会不会妨碍柄槽就位。',
      correction: '包偏时先松开尚未压实的小段，重新对齐两侧后再压贴。接头堆叠时按实际包边材料修整。',
    },
    {
      title: '装柄并对准中线',
      figure: 'handle',
      caption: '竖虚线是扇柄中线。右侧放大图表示带槽扇柄与扇面边缘的接合位置。',
      instruction: '先拿扇柄试装，确认槽口和扇边贴合，再固定。带槽扇柄从扇面底部向上就位，让槽口夹住包好的边并对准中线。确认贴合后，再按配件说明固定接合处，保持扇面平放直至固定完成。',
      check: '正看柄身和扇面中线是否对齐，侧看扇面是否完整进入槽内，确认包边未被顶起，柄口两侧未张开。',
      correction: '试装卡住时退回检查槽宽和接缝厚度。换用匹配的配件或按配件说明调整。',
    },
    {
      title: '成品自查',
      figure: 'review',
      caption: '按图标所指顺序检查编面、包边和柄口。',
      instruction: '平放扇面，先看编面是否平整和完整；再沿扇边轻摸，查找露篾、毛刺和翘边；最后确认连接已按材料说明固定，轻握扇柄检查接合处是否松动。',
      check: '编面无松散篾条，边缘连续，柄身对准中线，轻握时连接没有位移。需要返工时，回到对应图解复查。',
      correction: '发现柄口晃动、边缘松脱或篾片裂开时先停止使用，检查对应固定处并按配件要求修整。',
    },
  ];

  const repeatIndex = cycleRows.length + 2;
  const cutIndex = repeatIndex + 1;
  const finishIndex = cutIndex + 2;
  const stages = [
    {title: '备料与纸样', start: 0},
    {title: '排经与编号', start: 1},
    {title: '逐根穿织', start: 2},
    {title: '定型与裁切', start: cutIndex},
    {title: '收边与自查', start: finishIndex},
  ];
  const activeStage = stages.filter(stage => current >= stage.start).length - 1;
  const weaving = activeStage === 2;
  const step = steps[current];
  const rowStep = selected < cycleRows.length ? steps[selected + 2] : undefined;
  const repeatStep = steps[repeatIndex];
  const plainStep = referenceOnly ? plainTutorial.steps[activeStage] : undefined;
  const canAdvance = referenceOnly ? activeStage < stages.length - 1 : current < steps.length - 1;

  function goToStep(index: number) {
    setCurrent(index);
    if (index === 2) setSelected(0);
  }

  function goBack() {
    if (weaving && selected > 0) {
      setSelected(selected - 1);
    } else if (current === cutIndex) {
      setSelected(Math.max(0, rows.length - 1));
      setCurrent(2);
    } else if (referenceOnly) {
      goToStep(stages[activeStage - 1].start);
    } else {
      goToStep(current - 1);
    }
  }

  function goForward() {
    if (weaving && selected + 1 < rows.length) {
      setSelected(selected + 1);
    } else if (referenceOnly) {
      goToStep(stages[activeStage + 1].start);
    } else {
      goToStep(weaving ? cutIndex : current + 1);
    }
  }

  return <section className="course-tutorial round-cross-tutorial" aria-label={referenceOnly?'平编五步教程预览':'扇面制作教程'}>
    <nav className="tutorial-stages" aria-label="教程阶段">
      {stages.map(({title, start}, index) => <button type="button" key={start}
        aria-current={index === activeStage ? 'step' : undefined} onClick={() => goToStep(start)}>
        <span aria-hidden="true">{index + 1}</span>{title}
      </button>)}
    </nav>
    {weaving ? <>
      <DesignWeavingGuide rows={rows} selected={selected} onSelect={setSelected}/>
      <details className="tutorial-help">
        <summary>{plainStep || rowStep ? '操作与纠错' : repeatStep.title}</summary>
        <p>{plainStep?.[1] ?? (rowStep ?? repeatStep).instruction}</p>
        <p><strong>自查</strong>　{plainStep?.[2] ?? (rowStep ?? repeatStep).check}</p>
        {!plainStep&&<p><strong>纠错</strong>　{(rowStep ?? repeatStep).correction}</p>}
      </details>
    </> : <div className="course-tutorial-content" aria-live="polite">
      <figure>
        <CourseTutorialDiagram figure={step.figure} rows={cycleRows} activeRow={0} shape={shape} size={size} cycle={cycle} shownCrossings={shownCrossings}/>
        <figcaption>{step.caption}</figcaption>
      </figure>
      <div className="course-step-copy">
        <h3>{plainStep?.[0] ?? step.title}</h3>
        <section><h4>怎么做</h4><p>{plainStep?.[1] ?? step.instruction}</p></section>
        {plainStep&&plainScope&&activeStage!==1&&<p>{plainScope.note}</p>}
        <section><h4>自查</h4><p>{plainStep?.[2] ?? step.check}</p></section>
        {!plainStep&&<details><summary>出错怎么改</summary><p>{step.correction}</p></details>}
      </div>
    </div>}
    <div className="course-tutorial-actions">
      <button type="button" disabled={current === 0} onClick={goBack}>{weaving && selected > 0 ? '上一根' : '上一步'}</button>
      <button type="button" disabled={!canAdvance} onClick={goForward}>
        {weaving ? rows[selected + 1] ? `下一根 ${rows[selected + 1].id} →` : '开始定型与裁切 →' : '下一步 →'}
      </button>
    </div>
  </section>;
}
