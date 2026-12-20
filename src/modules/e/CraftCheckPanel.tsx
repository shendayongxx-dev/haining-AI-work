import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {acceptCraftResult,craftInputDigest,validateCraft} from './validation';
import type {CraftInput,CraftIssue,CraftResult} from './craftTypes';
import './craft.css';
import {issuePresentation} from './checkPresentation';
import {ruleTitles} from './ruleLedger';
import {findCustomUninterlockedStrips} from './tutorialInterlace';
import {structureDeliveryMode} from './deliveryScope';

const weaveNames:Record<string,string>={'CROSS-1X1-V1':'平编','CROSS-COURSE-2X2-V1':'十字编','HERRING-3X3-V1':'人字编','SQUARE-HOLE-1X1-V1':'四角孔编'};
const carrierNames:Record<string,string>={'FAN-ROUND-170-V1':'圆形扇面','FAN-OVAL-150X180-V1':'长圆扇面','FAN-OCTAGON-170-V1':'八角扇面'};
const labels={passed:'通过',failed:'需修改',pending:'资料不足',notApplicable:'不适用'};

export default function CraftCheckPanel({input,preview,onBack,onPreview,onUseSupportedWeave}:{input:CraftInput|null;preview?:ReactNode;onBack:()=>void;onPreview?:(result:CraftResult)=>void;onUseSupportedWeave?:()=>void}){
  const [result,setResult]=useState<CraftResult|null>(null);
  const [error,setError]=useState('');
  const [focus,setFocus]=useState<CraftIssue['location']|null>(null);
  const advanceAfterRecommendation=useRef(false);
  const panelRef=useRef<HTMLDivElement>(null);
  const locateIssue=(location:CraftIssue['location'])=>{
    setFocus(location);
    const details=panelRef.current?.querySelector<HTMLDetailsElement>('.craft-technical');if(details)details.open=true;
    requestAnimationFrame(()=>panelRef.current?.querySelector('.craft-locator')?.scrollIntoView({block:'center',behavior:'smooth'}));
  };
  useEffect(()=>{
    let cancelled=false;setResult(null);setError('');setFocus(null);
    if(input)void (async()=>{
      try{
        const incoming=await validateCraft(input),digest=await craftInputDigest(input);
        if(cancelled)return;
        const accepted=acceptCraftResult(digest,incoming);
        if(!accepted){setError('检查结果与当前设计不一致，请重新提交。');advanceAfterRecommendation.current=false;return;}
        setResult(accepted);
        if(advanceAfterRecommendation.current){
          advanceAfterRecommendation.current=false;
          if(accepted.structuralStatus==='passed'&&accepted.status!=='failed'&&onPreview)onPreview(accepted);
        }
      }catch(e){if(!cancelled){setError(e instanceof Error?e.message:String(e));advanceAfterRecommendation.current=false;}}
    })();
    return()=>{cancelled=true;};
  },[input]);

  const weaveId=input?.kind==='fixed-fan'?input.snapshot.weaveId:input?.input.weaveId;
  const carrierName=input?.kind==='fixed-fan'?carrierNames[input.snapshot.carrierId]??'固定扇面':input?'自定义形状':'当前设计';
  const weaveName=weaveId?weaveNames[weaveId]??weaveId:'未选编法';
  const failed=result?.issues.filter(issue=>issue.status==='failed'&&(weaveId!=='CROSS-1X1-V1'||issue.ruleId!=='UNSUPPORTED_WEAVE'))??[];
  const primaryIssue=failed.find(issue=>issue.ruleId!=='UNSUPPORTED_WEAVE')??failed[0];
  const firstFailure=result&&primaryIssue?issuePresentation(primaryIssue,result):null;
  const records=result?.ruleResults.filter(rule=>(rule.status==='passed'||rule.status==='failed')&&(weaveId!=='CROSS-1X1-V1'||rule.ruleId!=='UNSUPPORTED_WEAVE'))??[];
  const deliveryMode=structureDeliveryMode(result);
  const referenceOnly=deliveryMode==='reference';
  const canContinue=!!deliveryMode&&!!onPreview;
  const verdict=error||!input?'unavailable':!result?'checking':deliveryMode?'clear':failed.length||result.status==='failed'?'blocked':'unavailable';
  const boundary=input?.kind==='fixed-fan'?input.snapshot.carrierGeometry?.boundary as {type:string;cx?:number;cy?:number;r?:number;rx?:number;ry?:number;pointsMm?:number[][]}:null;
  const custom=input?.kind==='custom'&&input.result.status==='ok'?input.result.snapshot:null;
  const unlocked=verdict==='clear'&&custom?findCustomUninterlockedStrips(custom):[];
  const needsAdjustment=unlocked.length>0;
  const title=error?'检查未完成':!input?'缺少当前设计':!result?'正在检查当前搭配':verdict==='blocked'?'当前搭配未通过检查':needsAdjustment?'部分竹篾段需要调整':referenceOnly?'平编结构核对通过':verdict==='clear'?'结构检查通过':'结构资料不足';
  const explanation=error?'请返回编辑页重新提交。':!input?'请先确认创意结果并选择编法。':!result?'正在核对竹条、交点和工艺规则。':verdict==='blocked'?'检查发现了明确的结构或编法问题。请按下方原因修改后重新提交。':needsAdjustment?`${unlocked.length} 段竹篾的交点都在同一侧，编织时无法通过上下穿插锁住。制作前请先调整这些位置。`:referenceOnly?'已核对竹篾位置和挑一压一的交点，可以查看五步教程预览。':verdict==='clear'?'当前竹条和交点的结构关系没有发现阻断问题，可以继续查看结构拆解。':'当前结构资料不足，暂时不能给出可靠结论。';
  const fixedStrip=input?.kind==='fixed-fan'?input.snapshot.strips?.find(s=>s.stripId===focus?.stripId):null;
  const customStrip=custom?.strips.list.find(s=>s.id===focus?.stripId);
  const position=focus?.positionMm;
  const fixedSnapshot=input?.kind==='fixed-fan'?input.snapshot:null;
  const stripCount=fixedSnapshot?.strips?.length??custom?.strips.list.length;
  const crossingCount=fixedSnapshot?.stages?.trimmedProduct?.visibleCrossingIds?.length??custom?.interlace.crossings.length;
  return <div className="craft-check" data-testid="craft-check" ref={panelRef}>
    <p className="kicker">06 / 工艺检查</p>
    <section className={`craft-verdict craft-verdict-${needsAdjustment?'adjustment':verdict}`} aria-live="polite">
      <div className="craft-verdict-mark" aria-hidden="true">{needsAdjustment||verdict==='blocked'?'!':verdict==='clear'?'✓':'?'}</div>
      <div className="craft-verdict-copy">
        <p className="craft-eyebrow"><span>{carrierName}</span><span>{weaveName}</span><span>设计版本 {result?.designRevision??(input?.kind==='fixed-fan'?input.current.designRevision:input?.input.designRevision??'—')}</span></p>
        <h1>{title}</h1><p className="craft-lead">{explanation}</p>
        {referenceOnly&&<p>正式工艺验收：待验证</p>}
        {referenceOnly&&result&&onPreview&&<button className="primary" type="button" onClick={()=>onPreview(result)}>查看平编教程预览 →</button>}
      </div>
      {preview&&<div className="craft-preview-card"><span>本次检查的方案</span>{preview}<small>与上一页编辑预览一致</small></div>}
    </section>
    {verdict==='blocked'&&<section className="craft-decision" aria-label="问题与解决方案">
      <span className="craft-section-label">发现的问题</span><h2>{firstFailure?.title??'当前结构需要修改'}</h2>
      <p>{firstFailure?.reason}</p>
      {firstFailure&&<p className="craft-suggestion">建议：{firstFailure.suggestion}</p>}
      {primaryIssue&&(primaryIssue.location.positionMm||primaryIssue.location.stripId)&&<button type="button" className="craft-pending-more" onClick={()=>locateIssue(primaryIssue.location)}>定位首要问题</button>}
      {failed.length>1&&<p className="craft-more-count">另有 {failed.length-1} 项问题，可在下方查看检查记录。</p>}
    </section>}
    {referenceOnly&&onUseSupportedWeave&&<section className="craft-decision" aria-label="其他编法">
      <div className="craft-recommendation" data-testid="craft-recommendation">
        <span>可尝试的结构方案</span><strong>改用十字编</strong>
        <p>保留当前图样，切换后重新计算和检查。结构复核通过后进入拆解预览。</p>

        <button className="primary" type="button" onClick={()=>{advanceAfterRecommendation.current=true;onUseSupportedWeave();}}>切换编法并重新检查 →</button>
      </div>
    </section>}
    {needsAdjustment&&<section className="craft-decision" aria-labelledby="custom-interlace-title">
      <h2 id="custom-interlace-title">定位需调整的竹篾段</h2>
      <p>点编号看位置。可先保留画好的轮廓，试换编法或调整竹篾数量后重新检查。</p>
      <ul className="craft-strip-locations">
        {unlocked.map(strip=><li key={strip.id}><button type="button" aria-label={`定位 ${strip.id}`}
          onClick={()=>locateIssue({path:strip.id,stripId:strip.id})}>{strip.id}</button></li>)}
      </ul>
    </section>}
    {result&&<section className="craft-decision craft-structure-details" aria-labelledby="structure-details-title">
      <h2 id="structure-details-title">结构检查明细</h2>
      <dl className="craft-structure-counts">
        {stripCount!==undefined&&<div><dt>{custom?'竹条段数':'竹篾数量'}</dt><dd>{stripCount} {custom?'段':'根'}</dd></div>}
        {crossingCount!==undefined&&<div><dt>{fixedSnapshot?'成品范围内的交点':'轮廓内交点'}</dt><dd>{crossingCount} 个</dd></div>}
        <div><dt>已判定的检查项</dt><dd>{records.length} 项</dd></div>
      </dl>
      {records.length>0?<ul className="craft-structure-rules">
        {records.map(rule=><li key={rule.ruleId}>
          <div><strong>{ruleTitles[rule.ruleId]??rule.ruleId}</strong><span className={`craft-rule-${rule.status}`}>{rule.ruleId==='UNSUPPORTED_WEAVE'?'未纳入工艺检查':labels[rule.status]}</span></div>
          <p>{rule.reason}</p>
        </li>)}
      </ul>:<p>请补齐当前设计的结构数据后重新检查。</p>}
    </section>}
    {verdict==='clear'&&!referenceOnly&&<section className="craft-decision craft-decision-clear" aria-label="检查结论">
      <span className="craft-section-label">接下来</span><h2>{custom?'查看自定义图文制作指导':'查看当前设计的结构拆解'}</h2>
      <p>{needsAdjustment?'可以先查看其他竹篾段的穿法。涉及需调整位置的步骤会在图上标出。':custom?'按当前轮廓和编法查看备料定位、逐段穿纬、裁切、收边和自查。':'查看当前设计的竹篾编号、交点和可用的结构图解。'}</p>
      {canContinue&&<button className="primary" type="button" onClick={()=>onPreview?.(result!)}>{needsAdjustment?'查看可用的自定义图文制作指导 →':custom?'进入下一步：自定义图文制作指导 →':'进入下一步：结构拆解预览 →'}</button>}
    </section>}
    {verdict==='unavailable'&&!error&&result&&<section className="craft-decision"><h2>还缺少判断依据</h2><p>请返回编辑重新生成结构并提交检查。</p></section>}
    <div className="craft-secondary-actions"><button type="button" onClick={onBack}>← 返回编辑修改</button></div>
    {result&&<details className="craft-technical"><summary>查看已判定的规则（{records?.length??0} 项）</summary>
      <p data-testid="craft-status" data-status={result.status} data-structure={result.structuralStatus} data-revision={result.designRevision}>结构复核：{labels[result.structuralStatus]}</p>
      <div className="craft-technical-grid"><div>
        {failed.map(issue=><article className={`craft-issue ${issue.status}`} key={issue.id}>
          <div><strong>{issue.title}</strong><span>{labels[issue.status]}</span></div><p>{issue.reason}</p><p className="craft-suggestion">建议：{issue.suggestion}</p>
          {(issue.location.positionMm||issue.location.stripId)&&<button type="button" onClick={()=>locateIssue(issue.location)}>查看问题位置</button>}
          <details><summary>规则与依据</summary><p>{issue.ruleId}</p><p>{issue.evidence.reference}</p></details>
        </article>)}
        <details><summary>逐条规则</summary>{records?.map(row=><p key={row.ruleId}><code>{row.ruleId}</code>：{labels[row.status]}。{row.reason}</p>)}</details>
      </div><aside><div className="craft-locator"><h3>问题位置</h3><svg viewBox="0 0 210 297" role="img" aria-label="当前结构问题定位示意">
        {boundary?.type==='circle'&&<circle cx={boundary.cx} cy={boundary.cy} r={boundary.r} fill="none" stroke="#557a62"/>}
        {boundary?.type==='ellipse'&&<ellipse cx={boundary.cx} cy={boundary.cy} rx={boundary.rx} ry={boundary.ry} fill="none" stroke="#557a62"/>}
        {boundary?.type==='polygon'&&<polygon points={boundary.pointsMm?.map(p=>p.join(',')).join(' ')} fill="none" stroke="#557a62"/>}
        {custom&&<polygon points={custom.boundary.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#557a62"/>}
        {fixedStrip?.visibleSegments.map(s=><line key={s.segmentId} x1={s.startMm.x} y1={s.startMm.y} x2={s.endMm.x} y2={s.endMm.y} stroke="#ac4b32" strokeWidth="2"/>)}
        {customStrip&&<line x1={customStrip.startMm.x} y1={customStrip.startMm.y} x2={customStrip.endMm.x} y2={customStrip.endMm.y} stroke="#ac4b32" strokeWidth="2"/>}
        {position&&<circle cx={position.x} cy={position.y} r="4" fill="#ac4b32"/>}
      </svg><p data-testid="craft-location">{focus?`${focus.stripId??focus.crossingId??focus.path}${position?` (${position.x}, ${position.y}) mm`:''}`:'选择一项有位置的问题查看。'}</p></div>
        <details><summary>来源与检查版本</summary><p>{result.engineVersion} / {result.ruleSetVersion}</p><p>输入指纹：{result.inputDigest}</p></details>
      </aside></div>
    </details>}
  </div>;
}
