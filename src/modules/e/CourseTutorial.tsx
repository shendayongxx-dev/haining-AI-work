import {useMemo, useState} from 'react';
import type {StructureSnapshotV03} from '../d/v03/types';
import {resolveFixedFan} from '../../data/fixedFanRegistry';
import CourseTutorialDiagram, {type TutorialFigure} from './CourseTutorialDiagram';
import {getWeavingRows, type WeavingRow} from './weavingRows';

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
  const rows = useMemo(() => getWeavingRows(snapshot), [snapshot]);
  const firstFour = rows.slice(0, 4);
  const warps = firstFour[0]?.operations ?? [];
  const carrier = resolveFixedFan(snapshot.sourceKey);
  const diameter = (carrier.boundary.r ?? 0) * 2;
  const halfDiameter = diameter / 2;
  const {width, height} = carrier.rawBlankBoundary;

  const steps: Step[] = [
    {
      title: '备料与纸样',
      figure: 'prepare',
      caption: '分别备好经篾、纬篾和圆形纸样。纸样上的十字线用于后续定位。',
      instruction: `对照版本 ${snapshot.designRevision} 的结构，先清点 ${snapshot.grid.warpCount} 根经篾和 ${snapshot.grid.weftCount} 根纬篾。准备可移除胶带、尺、铅笔、剪具、包边材料和配套扇柄。用圆规以 ${halfDiameter} mm 为半径画纸样，标出圆心、横线和柄侧中线。`,
      check: `用尺确认纸样横竖直径均为 ${diameter} mm，竹篾平直、无开裂，能覆盖 ${width} × ${height} mm 的毛坯区域，并留出上手夹持空间。`,
      correction: 'B 组课程密排样例采用 280–300 mm 的竹篾。实际长度和额外余量按手上的材料及配件核对。夹持空间不足时，换合适长度的竹篾再铺排。',
    },
    {
      title: '排经与编号',
      figure: 'warp',
      caption: '图中只放大最左侧的几根经篾，浅色横带表示临时固定处。',
      instruction: `正面朝上，把经篾从左向右按 ${warps[0]?.referenceStripId ?? 'V001'} 到 ${warps.at(-1)?.referenceStripId ?? ''} 平行排好。先对齐上端，暂时固定在穿织区外。保留下端可掀起，从上沿附近开始穿第一根纬篾，上方胶带留在计划裁掉的区域。`,
      check: `量相邻经篾的中心距，按本设计约 ${Number(snapshot.grid.pitchMm.toFixed(2))} mm 的中心距排列，竹篾宽度对照 ${snapshot.grid.stripWidthMm} mm。抽查第一根、中间一根和最后一根，确认编号递增，篾身平行、无扭转。`,
      correction: '如果间隔忽宽忽窄，揭开临时固定重新对齐。先排稳经篾，再穿纬。',
    },
    ...firstFour.map((row, index): Step => {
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
        instruction: `拿 ${row.id} 从左侧送入，依次经过 ${opening}。后面的交点按图中节奏交替上下穿，末尾按剩余经篾数结束。${index === 0 ? '排第一根时，要从经篾下方经过就轻抬经篾，把纬篾送到下面；从上方经过时，让纬篾贴着经篾表面滑过。拉齐两端，把第一根推至预留毛坯上沿。' : `穿到右端后，把它轻推至上一根 ${firstFour[index - 1].id} 旁边。`}`,
        check: `先对照图确认左端起穿和第一次换层，再看右端：${row.id} 应在 ${last.referenceStripId} ${lastLayer}。确认经过全部 ${row.operations.length} 根经篾，纬篾无翻折，两端留有可抓握的篾头。`,
        correction: '如果有漏穿或上下颠倒，沿原路退到错误交点前，重新过该根经篾；顺一遍再推紧。',
      };
    }),
    {
      title: '四行循环编满毛坯',
      figure: 'repeat',
      caption: '四行一组，从上往下读。箭头后的下一组从第一行重新开始。',
      instruction: rows[4]
        ? `从 ${rows[4].id} 起，按前四根的顺序循环。每穿完一根都推齐再穿下一根，直到 ${rows.at(-1)?.id}。末组不足四根时，按实际根数结束。`
        : '按前四根的节奏循环，完成结构里剩余各根纬篾。末组不足四根时，按实际根数结束。',
      check: '每完成一组，从左边核对四行的起始上下关系，再检查编面有没有斜行、明显空隙或鼓包。最后用圆形纸样比对，整圈应落在已交织的区域内。',
      correction: '发现错行先退回最近的正确一行。纸样如果压到未交织区域，先复查编面覆盖范围与纸样的中心位置。',
    },
    {
      title: '用纸样定位裁切线',
      figure: 'template',
      caption: '红色虚线是成品裁切线。十字线定位圆心，扇柄位在竖中线下端。',
      instruction: '把编面放平，先在圆线外暂时固定四边。将等大纸样的圆心对准毛坯中心，柄侧中线朝下。压住纸样，用铅笔轻描外圈，并在下方记下柄口位置。',
      check: '拿开纸样后核对圆线是否闭合、四周是否有完整的交织支撑、柄口是否对准中线。有图样时同时检查朝向。',
      correction: '圆形偏心或压到疏松处时，擦掉标线后重新定位。这个步骤只标线。',
    },
    {
      title: '固定圆线并裁切',
      figure: 'cut',
      caption: '圆线附近的实点示意需固定的位置。剪具沿红色圆线分段走。',
      instruction: '按实际材料确认固定方法。课程的点胶做法是在圆线附近的松动篾端缝隙固定，保持圆线可见。等固定处稳定后，扶住圆内编面，沿已核对的圆线短段裁切，分次去掉外侧余边。',
      check: '先选一小段核对切口，确认篾端没有回弹或抽松，再继续剪其余圆周。剪完绕圈检查毛刺、缺口和撕裂。',
      correction: '看到篾端移位就停剪，重新固定后再处理。胶量和固化时间按所用胶黏剂说明执行。',
    },
    {
      title: '沿圆周包边',
      figure: 'bind',
      caption: '绿色弧线表示包边路径。起点和接缝都落在柄侧中线附近。',
      instruction: '使用配套的包边材料，从扇面底部中线起沿圆周分段包。若使用课程示例的包边布，一边逐段揭离型纸，一边将布居中折覆在正反两面，压平后继续，最后在起点处收合。',
      check: '绕一圈摸查正反两面是否都压实，有没有漏出的篾头、皱折或翘边。接缝贴齐，检查会不会妨碍柄槽就位。',
      correction: '包偏时先松开尚未压实的小段，重新对齐两侧后再压贴。接头堆叠时按实际包边材料修整。',
    },
    {
      title: '装柄并对准中线',
      figure: 'handle',
      caption: '竖虚线是扇柄中线。右侧放大图表示带槽扇柄与扇面边缘的接合位置。',
      instruction: '先对照扇柄配件做一次干装。带槽扇柄从扇面底部向上就位，让槽口夹住包好的边并对准中线。确认贴合后，再按配件说明固定接合处，保持扇面平放直至固定完成。',
      check: '正看柄身和扇面中线是否对齐，侧看扇面是否完整进入槽内，确认包边未被顶起，柄口两侧未张开。',
      correction: '试装卡住时退回检查槽宽和接缝厚度。换用匹配的配件或按配件说明调整。',
    },
    {
      title: '成品自查',
      figure: 'review',
      caption: '按图标所指顺序检查编面、包边和柄口。',
      instruction: '平放扇面，先看编面是否平整和完整；再沿圆周轻摸，查找露篾、毛刺和翘边；最后确认连接已按材料说明固定，轻握扇柄检查接合处是否松动。',
      check: '编面无松散篾条，边缘连续，柄身对准中线，轻握时连接没有位移。需要返工时，回到对应图解复查。',
      correction: '发现柄口晃动、边缘松脱或篾片裂开时先停止使用，检查对应固定处并按配件要求修整。',
    },
  ];

  const step = steps[current];
  const rowIndex = current - 2;
  const row = step.figure === 'row' ? firstFour[rowIndex] : undefined;
  return <details className="course-tutorial round-cross-tutorial">
    <summary>查看圆扇十字编图文教程</summary>
    <p>依据 B 组 v2.0 课程十字编与当前设计快照整理。插图为操作示意，备料余量和连接方式按实际材料及配件说明核对。</p>
    <nav aria-label="教程步骤">
      {steps.map(({title}, index) => <button type="button" key={title} aria-current={index === current ? 'step' : undefined}
        onClick={() => setCurrent(index)}>{index + 1}. {title}</button>)}
    </nav>
    <div className="course-tutorial-content" aria-live="polite">
      <figure>
        <CourseTutorialDiagram figure={step.figure} rows={firstFour} activeRow={rowIndex} diameter={diameter} shownCrossings={shownCrossings}/>
        <figcaption>{step.caption}</figcaption>
      </figure>
      <div className="course-step-copy">
        <h3>第 {current + 1} 步　{step.title}</h3>
        <section><h4>怎么做</h4><p>{step.instruction}</p></section>
        <section><h4>怎么自查</h4><p>{step.check}</p></section>
        <section><h4>出错怎么改</h4><p>{step.correction}</p></section>
        {row && <details className="course-row-order">
          <summary>核对本根全部 {row.operations.length} 个交点</summary>
          <ol>
            {groupCrossings(row).map(({action, references}) => <li key={references[0]}>
              {references.join('、')} {action === 'over' ? '上方' : '下方'}
            </li>)}
          </ol>
        </details>}
      </div>
    </div>
    <div className="course-tutorial-actions">
      <button type="button" disabled={current === 0} onClick={() => setCurrent(current - 1)}>上一步</button>
      <span aria-hidden="true">{current + 1} / {steps.length}</span>
      <button type="button" disabled={current === steps.length - 1} onClick={() => setCurrent(current + 1)}>下一步</button>
    </div>
  </details>;
}
