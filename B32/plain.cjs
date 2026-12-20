const fs=require('fs'),assert=require('assert/strict')
const version='B-PLAIN-3.2',weaveId='CROSS-1X1-V1'
const scopes=[
['圆扇','FAN-ROUND-170-V1','直径170，毛坯189×189。沿用圆心、中轴和轮廓定位，分段贴合圆弧，复查上下切点。'],
['长圆扇','FAN-OVAL-150X180-V1','150×180，长轴竖直。先核对上下弧顶，再核对两侧直弧过渡，防止两端露篾。'],
['八角扇','FAN-OCTAGON-170-V1','170×170，标出八个顶点，逐边固定，转角预折并加固，接头避开顶点。'],
['自定义有柄',null,'绑定当前轮廓与柄区。仅单一简单闭合轮廓，凹角逐段标出截断点，短段无固定方案暂停裁切。'],
['自定义无柄',null,'绑定当前轮廓，明确无柄。仅单一简单闭合轮廓，凹角及分离弦段逐段检查，周边闭合无缺口。']
].map(([name,carrierId,note])=>({name,carrierId,note,scope:'限条件纳入',production:'pending'}))
const steps=[
['备料与纸样','按毫米原尺寸核对纸样与中轴。备等宽竹篾、尺、胶带、包边条及匹配配件。按实际毛坯逐根量长，另留两端操作量，未核准先排样。','纸样和收边区均有覆盖，余量不明先不下料。'],
['排经与编号','正面朝自己，胶带胶面朝上固定经篾端头。经从左向右、纬从上向下编号，保留 D 的原始 ID。','核对中心线、两端间距与平行度，偏斜则重新贴齐。'],
['逐根穿织','每行从左进。第一行纬篾从第一根经篾上跨过，再从第二根下穿，交替到底。第二行先下后上，逐行反相。每行靠紧上一行。','横竖相邻均反相。错格退到第一处错点重穿。不得用四行循环或显色覆盖改变平编。'],
['定型与裁切','先编完整矩形。对准正式外轮廓标线，逐段检查裁后短端和最后交点，先固定裁线两侧。裁线与预留量经确认才分段剪。','有效图样区不能当裁线。无交点残段或固定失效时停剪、重排或调整轮廓。'],
['收边与自查','布条沿周边试包，接缝选平顺段，按已核准搭接和配件说明固定两面。有柄先对中试配再加固，无柄封合整圈接头。','逐段检查正反面，松脱、翘边、毛刺、开缝或柄松动均需返修再验。']]
function rows(V,H,first='W'){
assert(['W','V'].includes(first))
for(const ids of [V,H])assert(ids.length&&ids.every(x=>typeof x==='string'&&x.trim())&&new Set(ids).size===ids.length)
return H.map((id,i)=>({id,crossings:V.map((v,j)=>({v,top:(i+j)%2?(first==='W'?'V':'W'):first}))}))}
module.exports={rows,steps,scopes}
if(require.main===module){
const write=(n,x)=>fs.writeFileSync(__dirname+'/'+n+'.json',JSON.stringify(x,null,2))
write('rules',{version,weaveId,approved:false,formalExport:false,scopes,steps,physicalRanges:null,phase:['WV','VW'],checks:['相邻反相','材料及节距','毛坯覆盖与余量','裁后短段固定','收边接缝','柄口或无柄收口','成品缺陷','签审与版本覆盖']})
for(const [i,s] of scopes.entries()){
let t=JSON.parse(fs.readFileSync(__dirname+'/../B_v3.0/baseline/data/b_physical_trial_record_template.json','utf8').replaceAll('"TBD"','null'))
Object.assign(t.design,{carrierId:s.carrierId,carrierSpecVersion:s.carrierId?t.design.carrierSpecVersion:null,weaveId,weaveSpecVersion:version,contourRevision:null,hasHandle:i!==4})
write('trial-'+(i+1),{...t,recordId:null,scopeName:s.name,reason:'无样件，未实测、未签审。每个实际组合另存一份。',pitchMm:{warp:null,weft:null},blankMm:null,cutLine:null,allowanceMm:null,shortEndFix:null,noHandleClosure:null,finishedResult:null,stepImages:[],actionReviewer:null,noviceReproduction:null,tutorialVersion:version})}
let demo=rows(['V001','V002','V003'],['H001','H002','H003'])
assert.deepEqual(demo.map(r=>r.crossings.map(x=>x.top).join('')),['WVW','VWV','WVW'])
assert.throws(()=>rows(['a','a'],['b']))
write('demo',demo)
fs.writeFileSync(__dirname+'/README.md',['# B v3.2 平编五步教程与验收回函','供 E 联调，尚未签审。合包从本文件开始。B_v3.0 为旧基线，B31 是十字编及爱心示例。仅在试验入口按 CROSS-1X1-V1 精确匹配本增补，不更改旧版正式白名单。','## 四类载体与五份待填记录',...scopes.map((s,i)=>'**trial-'+(i+1)+'　'+s.name+'** '+(s.carrierId||'当前设计轮廓')+'　限条件纳入教程预览。'+s.note),'尺寸均为 mm。固定扇按有柄示例。自定义须提供坐标系、毛坯、外轮廓、有效区、柄声明及相应连接区。自交、多孔、多组件暂不纳入。所有材料、宽厚、可用长、双向节距、最短操作长、损耗、短端、余量、搭接与柄深范围未审定。不可沿用旧材料定额。','## 共用五步',...steps.map(([n,a,b],i)=>'### '+(i+1)+'　'+n+'\n'+a+'\n\n自查与纠错　'+b),'## E 接入与判定','plain.cjs 导出 rows(V,H,first)，传完整毛坯有序编号，W 纬在上、V 经在上。默认左上 W，反相须与设计确认一致。沿用 D 逐根图组件，按真实交点逐格比对，禁止以生成值覆盖实测输入。demo.json 仅演示。','依据 B_v3.0/baseline/baselines/02_正式载体规范/数据/carriers.json 及同目录上级正式载体规范.md。B31/photos/image8.jpeg、image10.jpeg 至 image14.jpeg 仅供三种固定扇备料及后处理动作参考，不证明平编、尺寸或自定义收口。','按 rules.json 检查顺序逐项输出 ruleId、location、reason、suggestion、evidence、status。结构错格定位 H/V 并提示反相重穿。正式工艺仅对已审适用规则判定，实测超界、确认松脱或缺陷为 failed，满足且证据完整为 passed。规则未审、超覆盖、缺测或未签为 pending。有效失败优先，其次缺证，全项有据通过才通过。当前正式结果全部 pending。','trial-1 至 5 沿用原模板，空值和空数组表示未采集。逐根填编号、备料长、裁后长与废料，逐步记录动作、照片与结果。签审必须覆盖同一设计版本、材料、规则、轮廓和结构键。任一变化撤销旧结果。正式导出另需同版五步图、动作审核、新手独立复现并签审。'].join('\n\n'))
}
