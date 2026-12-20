import {useMemo, useState} from 'react';
import type {CustomCrossing, CustomStrip, CustomStructureSnapshot} from '../d/customTypes';
import type {Point} from '../../model';
import {findCustomUninterlockedStrips, groupPasses} from './tutorialInterlace';
import plainTutorial from '../../../data/b-plain-v3.3/tutorial.json';

const stages = ['备料与定位', '逐段穿纬', '定型与裁切', '收边与装柄', '成品自查'] as const;
const mm = (value: number) => value.toFixed(1);
const coordinate = (point: Point) => `(${mm(point.x)}, ${mm(point.y)})`;

function StripLine({strip, color, width, needsAdjustment}: {strip: CustomStrip; color: string; width: number; needsAdjustment?: boolean}) {
  return <line x1={strip.startMm.x} y1={strip.startMm.y} x2={strip.endMm.x} y2={strip.endMm.y} stroke={color} strokeWidth={width}
    data-adjustment-strip={needsAdjustment?strip.id:undefined} strokeDasharray={needsAdjustment?`${width * 2} ${width}`:undefined}/>;
}

export default function CustomWeavingGuide({snapshot, weaveName}: {snapshot: CustomStructureSnapshot; weaveName: string}) {
  const [chapter, setChapter] = useState(0);
  const [selected, setSelected] = useState(0);
  const {boundary, strips: {list}, interlace: {crossings}} = snapshot;
  const referenceOnly = snapshot.weave.id === 'CROSS-1X1-V1';
  const availableStages = referenceOnly ? plainTutorial.steps.map(([title])=>title) : stages;
  const stage = referenceOnly ? Math.max(0, chapter - 1) : chapter;
  const missingContext = referenceOnly && chapter >= 3;
  const warps = list.filter(strip => strip.direction === 'warp');
  const wefts = list.filter(strip => strip.direction === 'weft');
  const row = wefts[selected];
  const crossingByWeft = useMemo(() => {
    const map = new Map<string, CustomCrossing[]>();
    for (const crossing of crossings) {
      const entries = map.get(crossing.weftStripId) ?? [];
      entries.push(crossing);
      map.set(crossing.weftStripId, entries);
    }
    return map;
  }, [crossings]);
  const rowCrossings = [...(crossingByWeft.get(row?.id ?? '') ?? [])].sort((a, b) => a.positionMm.x - b.positionMm.x);
  const unlocked = useMemo(() => findCustomUninterlockedStrips(snapshot), [snapshot]);
  const unlockedIds = new Set(unlocked.map(strip => strip.id));
  const rowNeedsAdjustment = !!row && unlockedIds.has(row.id);
  const affectedWarps = rowCrossings.filter(crossing => unlockedIds.has(crossing.warpStripId)).map(crossing => crossing.warpStripId);
  const groupedPasses = groupPasses(rowCrossings.map(crossing => ({
    id: crossing.warpStripId, over: crossing.top === 'weft',
  })), (previous, next) => Number(next.id.slice(1).split('-')[0]) === Number(previous.id.slice(1).split('-')[0]) + 1);
  const splitAxes =  list.filter(strip => strip.segmentIndex > 0).length;
  const unconnected = useMemo(() => {
    const joined = new Set(crossings.flatMap(crossing => [crossing.warpStripId, crossing.weftStripId]));
    return list.filter(strip => !joined.has(strip.id)).map(strip => strip.id);
  }, [crossings, list]);
  const xs = boundary.map(point => point.x);
  const ys = boundary.map(point => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const outline = boundary.map(point => `${point.x},${point.y}`).join(' ');
  const stroke = Math.max(0.35, Math.min(width, height) / 115);
  const positionText = `轮廓包围尺寸 ${mm(width)} × ${mm(height)} mm，经向 ${warps.length} 段，纬向 ${wefts.length} 段`;

  return <section className="course-tutorial custom-weaving-guide" aria-label={referenceOnly?'自定义平编五步教程预览':'自定义图文制作指导'}>
    <nav className="tutorial-stages" aria-label="自定义制作步骤">
      {availableStages.map((label, index) => <button type="button" key={label} aria-current={chapter === index ? 'step' : undefined} onClick={() => setChapter(index)}><span aria-hidden="true">{index + 1}</span>{label}</button>)}
    </nav>
    {missingContext ? <article className="tutorial-adjustment-note">
      <h3>{availableStages[chapter]}</h3>
      <p>当前设计还没有以下资料。补齐并核对后，才能生成这一步的做法。</p>
      <ul><li>毛坯边界</li><li>有效图样区</li><li>是否装柄。有柄时还需标出连接区。</li></ul>
    </article> : <div className="course-tutorial-content">
      <figure>
        <svg className="course-tutorial-diagram" role="img" aria-label={`当前轮廓的${stages[stage]}示意图`} viewBox={`${left - 5} ${top - 5} ${width + 10} ${height + 10}`}>
          <polygon points={outline} fill="#f1e7d7"/>
          {list.map(strip => <StripLine key={strip.id} strip={strip} color={strip.direction === 'warp' ? '#8c704b' : '#b9a180'} width={stroke}/>)}
          {stage === 0 && warps.map(strip => <StripLine key={strip.id} strip={strip} color="#24604c" width={stroke * 1.6}/>)}
          {stage === 1 && row && <>
            {!rowNeedsAdjustment&&<StripLine strip={row} color="#24604c" width={stroke * 2.5}/>}
            {unlocked.map(strip => <StripLine key={strip.id} strip={strip} color="#a14431" width={stroke * (strip.id===row.id?3:1.9)} needsAdjustment/>)}
            {rowCrossings.map(crossing => <circle key={crossing.id} cx={crossing.positionMm.x} cy={crossing.positionMm.y} r={stroke * 1.5}
              fill={crossing.top==='weft'?(rowNeedsAdjustment||unlockedIds.has(crossing.warpStripId)?'#a14431':'#24604c'):'#fffaf0'}
              stroke={rowNeedsAdjustment||unlockedIds.has(crossing.warpStripId)?'#a14431':'#24604c'} strokeWidth={stroke / 2}/>)}
          </>}
          <polygon points={outline} fill="none" stroke={stage === 2 ? '#98552b' : '#24604c'} strokeWidth={stroke * 1.35} strokeDasharray={stage === 2 ? `${stroke * 3} ${stroke * 2}` : undefined}/>
          {stage === 4 && list.filter(strip => unconnected.includes(strip.id)).map(strip => <StripLine key={strip.id} strip={strip} color="#a14431" width={stroke * 2.6}/>)}
        </svg>
        <figcaption>{[
          '绿色线为先摆放的经篾，依轮廓内的实际位置排列。',
          `${rowNeedsAdjustment?'较粗的红色虚线是当前纬篾。':'绿色线是当前纬篾。'}实心交点为纬篾在上，空心为纬篾在下。${unlocked.length?'红色标出需调整的位置。':''}`,
          '虚线标记成品轮廓，供对位和描边。',
          '绿色外线标出整圈收边范围，柄位由实际配件决定。',
          '用当前设计图核对外形。若有无交点短段，图中以红线标出。',
        ][stage]}</figcaption>
      </figure>
      <article>
        <h3>{stage === 1 && row ? `穿纬 ${row.id}` : availableStages[chapter]}</h3>
        {stage === 0 && <>
          <p>{weaveName}　{positionText}</p>
          {referenceOnly ? <>
            <p>{plainTutorial.steps[chapter][1]}</p>
            <p><strong>自查</strong>　{plainTutorial.steps[chapter][2]}</p>
          </> : <>
            <p>先在纸样上对齐成品轮廓，按经篾编号从左向右定位，再标出各纬篾段的行位。试排时保留夹持所需的端头，依据手上的竹料、包边或边框样件量取毛坯长度。</p>
            <p><strong>自查</strong>　经篾保持平行，起止位置对准模板。编号带 S02 等后缀表示同一轴的另一个独立段，凹口处保持断开。</p>
          </>}
          <details><summary>查看 {list.length} 段竹篾定位表</summary>
            <p>表中长度为轮廓内可见段，坐标以设计纸面左上角为原点，单位 mm。备料和裁切余量按样件实测。</p>
            <div className="custom-guide-table" tabIndex={0} role="region" aria-label="竹篾定位表"><table>
              <thead><tr><th scope="col">编号</th><th scope="col">起点</th><th scope="col">终点</th><th scope="col">可见长度</th></tr></thead>
              <tbody>{list.map(strip => <tr key={strip.id}><th scope="row">{strip.id}</th><td>{coordinate(strip.startMm)}</td><td>{coordinate(strip.endMm)}</td><td>{mm(strip.geometryLengthMm)} mm</td></tr>)}</tbody>
            </table></div>
          </details>
        </>}
        {stage === 1 && (row ? <>
          <label>选择纬篾段 <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
            {wefts.map((strip, index) => <option key={strip.id} value={index}>{strip.id}{unlockedIds.has(strip.id)?'（需调整）':''}</option>)}
          </select></label>
          <div className="course-tutorial-actions">
            <button type="button" disabled={selected === 0} onClick={() => setSelected(selected - 1)}>上一段纬篾</button>
            <button type="button" disabled={selected === wefts.length - 1} onClick={() => setSelected(selected + 1)}>下一段纬篾</button>
          </div>
          {rowNeedsAdjustment ? <p className="tutorial-adjustment-note" role="status">这一段在所有交点都从同一侧经过，暂无法穿插锁住。请返回编辑后重新检查，也可以继续查看其他纬篾段。</p>
          : <div aria-live="polite">
            {affectedWarps.length>0&&<p className="tutorial-adjustment-note" role="status">本段经过需调整的经篾 {affectedWarps.join('、')}。请先处理图中红色交点，再按本段穿法操作。</p>}
            <p><strong>{row.id}</strong> 从图左端进篾，向右穿过本段的 {rowCrossings.length} 个交点。按实际编号穿行，同一行的独立段分别处理。</p>
            {groupedPasses.length > 0 && <>
              <h4>穿织顺序</h4>
              <ol className="tutorial-pass-list">
                {groupedPasses.map(group => <li key={group[0].id}>
                  <span>{group[0].id}{group.length > 1 ? '–' + group.at(-1)!.id : ''}{group.some(point=>unlockedIds.has(point.id))&&<small> 含需调整的经篾</small>}</span>
                  <strong data-over={group[0].over}>{group[0].over ? '上方跨过' : '下方穿过'}</strong>
                </li>)}
              </ol>
            </>}
            {rowCrossings.length > 0 ? <details key={row.id}><summary>查看全部 {rowCrossings.length} 个交点</summary><ol className="design-weaving-crossings">{rowCrossings.map(crossing =>
              <li key={crossing.id}>{row.id} 从 {crossing.warpStripId} {crossing.top === 'weft' ? '上方跨过' : '下方穿过'}</li>)}</ol></details>
              : <p>这段没有经纬交点。先在纸样上标出它的两端，由边框或收边样件确定如何固定。</p>}
            <p><strong>自查</strong>　从左到右逐个复核经篾编号与上下关系，轻推纬篾到标线后检查是否有漏穿、反穿或跨过凹口。</p><p><strong>纠错</strong>　退回首个错点前，确认纸样正反和起穿侧，再按图重穿。避开凹口，分开处理各独立段。</p>
          </div>}
        </> : <p>当前轮廓没有纬篾段。请返回调整轮廓或排列参数，再提交结构检查。</p>)}
        {(stage === 2 || stage === 3)&&unlocked.length>0&&<p className="tutorial-adjustment-note">请先处理逐段穿纬图中的红色竹篾段，再裁切或收边。</p>}
        {stage === 2 && <>
          <p>排好并复核全部交点后，将编片平放在纸样上，临时固定四周。沿虚线描出成品轮廓，试合准备使用的包边或边框，再根据其搭接或嵌入量画实际裁切线。</p>
          {splitAxes > 0 && <p>当前轮廓有 {splitAxes} 个同轴附加段。凹口从外侧分段修整，留住凹口两侧各段的固定位置。</p>}
          <p><strong>自查</strong>　先用边角料试剪和试合，裁前确认纸样方向、固定位置和余量。逐段修边后对回模板，检查是否有竹篾抽松。</p>
        </>}
        {stage === 3 && <>
          <p>沿图中外轮廓分段试合包边或边框，先处理凹角和急弯，再闭合接缝。按所选配件的固定方式夹住外缘篾端，确认接缝平顺。</p>
          {unconnected.length > 0 && <p>这些短段无交点，收边时逐段检查两端固定方式：{unconnected.join('、')}。</p>}
          <p>需要装柄时，在实物上试摆柄位，先确认接触面能夹住边框且不会压坏交点，再按配件的装配方式固定。没有柄的作品完成收边即可。</p>
          <p><strong>自查</strong>　检查接缝、凹角和柄口附近有没有露出的尖端、松动短段或被顶开的包边。</p>
        </>}
        {stage === 4 && <>
          <ul>
            <li>对照轮廓纸样，检查外形、凹口和朝向。</li>
            <li>沿各纬篾段回查交点上下关系；四角孔编同时检查留孔是否均匀，边缘半孔是否被固定。</li>
            <li>检查整圈收边和接缝，有柄时轻晃确认无松动。</li>
            <li>发现漏穿时退回受影响的纬篾段重新穿；出现松边或松柄时先重做该处固定，再复核相邻交点。</li>
          </ul>
        </>}
      </article>
    </div>}
    <div className="course-tutorial-actions">
      <button type="button" disabled={chapter === 0} onClick={() => setChapter(chapter - 1)}>上一步</button>
      <button type="button" disabled={chapter === availableStages.length - 1} onClick={() => setChapter(chapter + 1)}>下一步</button>
    </div>
  </section>;
}
