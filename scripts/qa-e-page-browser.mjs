import {spawn} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const out=path.resolve('.e-craft-tests/page-qa');mkdirSync(out,{recursive:true});
const profile=mkdtempSync(path.join(tmpdir(),'bamboo-e-qa-'));
const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
  '--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions',
  '--remote-debugging-port=9228',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
let socket;const results=[];const errors=[];
try{
  let response;
  for(let i=0;i<50;i++){try{response=await fetch('http://127.0.0.1:9228/json/version');if(response.ok)break;}catch{}await wait(200);}
  if(!response?.ok)throw new Error('Headless browser unavailable');
  const target=await(await fetch('http://127.0.0.1:9228/json/new?'+encodeURIComponent('http://127.0.0.1:5176/'),{method:'PUT'})).json();
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{socket.onopen=res;socket.onerror=rej;});
  let seq=0;const pending=new Map();
  socket.onmessage=event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p?.reject(new Error(JSON.stringify(m.error)));else p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+': '+(m.params.exceptionDetails.exception?.description??''));};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
  const click=selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw new Error('Missing selector '+${JSON.stringify(selector)});e.click();return true;})()`);
  const text=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent`);
  const check=async(name,fn)=>{const value=await fn();if(!value)throw new Error('QA failed: '+name);results.push({name,pass:true});console.log('PASS '+name);};

  await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:1365,height:1000,deviceScaleFactor:1,mobile:false});
  const byText=async label=>{await evaluate('(()=>{const e=[...document.querySelectorAll("button")].find(x=>x.textContent.includes('+JSON.stringify(label)+'));if(!e)throw Error("missing button");e.click();})()');await wait(100);};
  const until=async expr=>{for(let i=0;i<80;i++){if(await evaluate(expr))return;await wait(100);}throw Error('Timeout '+expr);};
  await until('!!document.querySelector(".logo")');
  async function generate(label){
    await byText('开始设计');
    {
      const selector=label==='绿色三角形'?'.drawing-pad-fan':'.drawing-pad-custom';
      const points=label==='绿色三角形'?[[67,141],[105,74],[144,141],[67,141]]
        :label==='凹形'?[[40,70],[120,70],[120,120],[169,120],[169,225],[40,225],[40,70]]
        :label==='心形'?[[105,112],[93,96],[75,82],[57,81],[38,93],[28,115],[29,136],[45,162],[72,190],[105,226],[138,190],[165,162],[181,136],[182,115],[172,93],[153,81],[135,82],[117,96],[105,112]]
        :[[24,148.5],[66,62],[144,66],[186,148.5],[144,231],[66,235],[24,148.5]];
      const screen=await evaluate('(()=>{const s=document.querySelector('+JSON.stringify(selector)+');s.scrollIntoView({block:"center"});return '+JSON.stringify(points)+'.map(([x,y])=>{const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(s.getScreenCTM());return{x:q.x,y:q.y};});})()');
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...screen[0]});
      for(const p of screen.slice(1))await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,...p});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,...screen.at(-1)});
      await wait(100);
    }
    await byText('生成候选');await until('[...document.querySelectorAll("button")].some(x=>x.textContent.includes("确认当前结果")&&!x.disabled)');
    await byText('确认当前结果');await byText('十字编');await byText('进入编辑预览');
  }
  async function inspect(){await byText('提交工艺检查');await until('!!document.querySelector("[data-testid=craft-status]")');}
  await generate('绿色三角形');await wait(650);
  const editShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(out,'edit-reference.png'),Buffer.from(editShot.data,'base64'));
  await inspect();
  await check('fixed fan enters actual E checks and remains pending',()=>evaluate('document.querySelector("[data-testid=craft-status]").dataset.structure==="passed"&&document.querySelector("[data-testid=craft-status]").dataset.status==="pending"'));
  await check('structure details display actual counts, Chinese rule names and reasons',()=>evaluate('document.querySelector(".craft-structure-counts").textContent.includes("42 根")&&document.querySelector(".craft-structure-counts").textContent.includes("285 个")&&[...document.querySelectorAll(".craft-structure-rules li")].some(item=>item.textContent.includes("编法与交织关系")&&item.textContent.includes("通过")&&item.querySelector("p").textContent.length>0)'));
  await check('visible structure results use labels without middle dot separators',()=>evaluate('!document.body.innerText.includes("·")'));
  await check('round delivery hides pending cards and labels',()=>evaluate('!document.querySelector(".craft-pending-list")&&!document.querySelector("[data-testid=visible-craft-state]")&&!/待验证|待确认/.test(document.querySelector(".craft-check").textContent)'));
  await click('.craft-technical>summary');
  await check('opening rule details keeps the delivery focused on decided checks',()=>evaluate('document.querySelector(".craft-technical").open&&!/待验证|待确认/.test(document.querySelector(".craft-technical").textContent)'));
  await click('.craft-technical>summary');
  await check('clear decision and next step are prominent',()=>evaluate('document.querySelector(".craft-verdict h1").textContent.includes("结构检查通过")&&[...document.querySelectorAll("button")].some(b=>b.textContent.includes("进入下一步：结构拆解预览"))'));
  await check('delivery lists decided rules with a matching count',()=>evaluate('document.querySelector(".craft-technical>summary").textContent.includes("已判定")&&Number(document.querySelector(".craft-technical>summary").textContent.match(/[0-9]+/)[0])===document.querySelectorAll(".craft-technical-grid code").length'));
  await check('formal output entry stays closed',()=>evaluate('![...document.querySelectorAll("button")].some(b=>/导出|查看演示资料|正式材料/.test(b.textContent))'));
  await wait(650);const clearShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(out,'clear-decision.png'),Buffer.from(clearShot.data,'base64'));
  const before=await evaluate('document.querySelector("[data-testid=craft-status]").dataset.revision');await byText('返回编辑');
  await check('leaving check discards previous visible result',()=>evaluate('!document.querySelector("[data-testid=craft-status]")'));
  const rect=await evaluate('(()=>{const r=document.querySelector("input[type=range]").getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()');
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...rect});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...rect});
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});await wait(150);
  await inspect();
  await check('edited parameters trigger a new revision check',async()=>before!==await evaluate('document.querySelector("[data-testid=craft-status]").dataset.revision'));
  await byText('返回编辑');await byText('平编');await inspect();
  await check('plain weave uses the shared successful structure screen without a special warning or weave switch',()=>evaluate(
    'document.querySelector("[data-testid=craft-status]").dataset.status==="failed"&&document.querySelector(".craft-verdict h1").textContent==="结构检查通过"&&!/正式工艺验收|改用十字编|切换编法并重新检查/.test(document.querySelector(".craft-check").innerText)&&!document.querySelector(".craft-structure-details").textContent.includes("未纳入工艺检查")&&Number(document.querySelector(".craft-structure-counts div:last-child dd").textContent.match(/[0-9]+/)[0])===document.querySelectorAll(".craft-structure-rules li").length'));
  await wait(650);const blockedShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(out,'blocked-decision.png'),Buffer.from(blockedShot.data,'base64'));
  await byText('进入下一步：结构拆解预览');await click('.round-cross-tutorial nav button:nth-child(3)');
  await check('fixed plain weave shows alternating crossings in the five-step preview',()=>evaluate(
    'document.querySelector(".tutorial-header h1").textContent==="圆扇平编教程"&&document.querySelector(".tutorial-header p").textContent==="结构检查通过"&&document.querySelectorAll(".tutorial-stages button").length===5&&[...document.querySelectorAll(".design-weaving-crossings li")].slice(0,4).map(li=>li.textContent.endsWith("上方")).join(",")==="true,false,true,false"'));
  await byText('下一根 H002');
  await check('the next plain-weave row reverses the opening crossings',()=>evaluate(
    '[...document.querySelectorAll(".design-weaving-crossings li")].slice(0,4).map(li=>li.textContent.endsWith("上方")).join(",")==="false,true,false,true"'));
  await evaluate('window.scrollTo(0,0)');await wait(550);
  const plainPreview=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  writeFileSync(path.join(out,'round-plain-weave-reference.png'),Buffer.from(plainPreview.data,'base64'));
  await click('.round-cross-tutorial nav button:nth-child(4)');
  await check('plain weave cutting uses the B 3.2 instructions',()=>evaluate(
    'document.querySelector(".course-step-copy").textContent.includes("逐段检查裁后短端")&&document.querySelector(".round-cross-tutorial svg").ariaLabel.includes("裁切线")'));
  await byText('下一步');
  await check('plain weave finishing uses the B 3.2 instructions',()=>evaluate(
    'document.querySelector(".course-step-copy").textContent.includes("有柄先对中试配")&&document.querySelector(".round-cross-tutorial .course-tutorial-actions button:last-child").disabled'));
  await byText('返回编辑');await byText('十字编');await inspect();
  await byText('进入下一步：结构拆解预览');await until('!!document.querySelector(".craft-review")');
  await check('check opens one tutorial at the preparation stage',()=>evaluate(
    'document.querySelector(".tutorial-header h1").textContent.includes("十字编")&&document.querySelector(".tutorial-header p").textContent==="结构检查通过"&&document.querySelectorAll(".tutorial-stages button").length===5&&document.querySelector(".round-cross-tutorial svg").ariaLabel.includes("扇面纸样")&&!/待验证|待确认|交接规范|设计版本/.test(document.querySelector(".craft-review").innerText)'));
  await click('.round-cross-tutorial nav button:nth-child(3)');
  const openingActions=['over,over,under,under','under,over,over,under','under,under,over,over','over,under,under,over'];
  for (const [index, actions] of openingActions.entries()) {
    const id='H00'+(index+1);
    await check(id+' keeps the flat diagram and all crossings synchronized',()=>evaluate(
      `(()=>{const guide=document.querySelector(".design-weaving-guide");const list=[...guide.querySelectorAll(".design-weaving-crossings li")];const under=[...guide.querySelectorAll("svg > line")].slice(1);const marks=[...guide.querySelectorAll("svg g")];return guide.querySelector("select").selectedOptions[0].text=== "${id}"&&guide.querySelector("svg").ariaLabel.includes("${id}")&&list.length===21&&marks.length===21&&list.slice(0,4).map(x=>x.textContent.endsWith("上方")?"over":"under").join(",")==="${actions}"&&marks.every((mark,i)=>under.some(line=>line.getAttribute("x1")===mark.querySelector("line").getAttribute("x1"))===list[i].textContent.endsWith("下方"));})()`));
    await click('.round-cross-tutorial .course-tutorial-actions button:last-child');
  }
  const tutorialDesktop=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  writeFileSync(path.join(out,'round-cross-tutorial-desktop.png'),Buffer.from(tutorialDesktop.data,'base64'));
  await click('.round-cross-tutorial nav button:nth-child(4)');
  for (const figure of ['裁切线', '分段裁切', '包边', '槽口', '成品自查']) {
    await check('finishing step draws '+figure,()=>evaluate(`document.querySelector(".round-cross-tutorial svg").ariaLabel.includes(${JSON.stringify(figure)})`));
    await click('.round-cross-tutorial .course-tutorial-actions button:last-child');
  }
  await check('last tutorial step disables next',()=>evaluate('document.querySelector(".round-cross-tutorial .course-tutorial-actions button:last-child").disabled'));
  await click('.round-cross-tutorial nav button:nth-child(3)');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await check('round tutorial on mobile fits without overflow or placeholder labels',()=>evaluate(
    'document.documentElement.scrollWidth<=window.innerWidth&&!/待验证|待确认|·/.test(document.querySelector(".round-cross-tutorial").innerText)&&document.querySelector(".round-cross-tutorial .course-tutorial-content").getBoundingClientRect().width>260'));
  await evaluate('document.querySelector(".round-cross-tutorial .course-tutorial-content").scrollIntoView({block:"start"})');
  const tutorialMobile=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  writeFileSync(path.join(out,'round-cross-tutorial-mobile.png'),Buffer.from(tutorialMobile.data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:1365,height:1000,deviceScaleFactor:1,mobile:false});
  await byText('返回编辑');await byText('人字编');await inspect();
  await byText('进入下一步：结构拆解预览');
  await click('.round-cross-tutorial nav button:nth-child(3)');
  await check('round herringbone shows the first flat row and alternating groups',()=>evaluate(
    'document.querySelector(".tutorial-header h1").textContent.includes("圆扇人字编")&&document.querySelector(".design-weaving-guide svg").ariaLabel.includes("H001")&&document.querySelector(".tutorial-pass-list li").textContent.includes("V001–V003")&&document.querySelector(".tutorial-row-diagram").scrollWidth<=document.querySelector(".tutorial-row-diagram").clientWidth'));
  await evaluate('window.scrollTo(0,0)');await wait(650);
  const herringDesktop=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  writeFileSync(path.join(out,'round-herring-tutorial-desktop.png'),Buffer.from(herringDesktop.data,'base64'));
  await click('.logo');await byText('自定义形状');await generate('叶片');await inspect();
  await check('custom leaf has independent structural checks and pending craft',()=>evaluate('document.querySelector("[data-testid=craft-status]").dataset.structure==="passed"&&document.querySelector("[data-testid=craft-status]").dataset.status==="pending"'));
  await check('custom check hides pending placeholders',()=>evaluate('!document.querySelector(".craft-pending-list")&&!/待验证|待确认/.test(document.querySelector(".craft-check").textContent)'));
  await check('custom issues retain available location context',()=>evaluate('!!document.querySelector(".craft-locator svg")'));
  const desktop=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(out,'desktop.png'),Buffer.from(desktop.data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(200);
  await check('mobile page has no horizontal overflow',()=>evaluate('document.documentElement.scrollWidth<=window.innerWidth'));
  const mobile=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(out,'mobile.png'),Buffer.from(mobile.data,'base64'));
  await byText('自定义图文制作指导');await until('!!document.querySelector(".custom-weaving-guide svg")');
  await check('custom shape continues to a current-version structural preview',()=>evaluate('document.querySelector(".custom-weaving-guide article").textContent.includes("轮廓包围尺寸")&&!/待验证|待确认/.test(document.querySelector(".craft-review").textContent)&&!!document.querySelector(".custom-weaving-guide svg")'));

  await click('.custom-weaving-guide article summary');
  await check('custom preparation table uses actual strip coordinates',()=>evaluate('document.querySelectorAll(".custom-guide-table tbody tr").length>10&&document.querySelector(".custom-guide-table tbody td").textContent.includes(",")'));
  await click('.custom-weaving-guide nav button:nth-child(2)');
  const selectedRow=()=>evaluate('document.querySelector(".custom-weaving-guide select").selectedOptions[0].textContent');
  const firstRow=await selectedRow();
  await byText('下一段纬篾');
  await check('custom diagrams and instructions follow selected weft',async()=>await selectedRow()!==firstRow&&await evaluate('document.querySelectorAll(".custom-weaving-guide svg circle").length===document.querySelectorAll(".design-weaving-crossings li").length'));
  for(const [index,label] of [[3,'裁切线'],[4,'试摆柄位'],[5,'松柄']]){
    await click('.custom-weaving-guide nav button:nth-child('+index+')');
    await check('custom guide stage '+index,()=>evaluate('document.querySelector(".custom-weaving-guide article").innerText.includes('+JSON.stringify(label)+')&&document.documentElement.scrollWidth<=window.innerWidth'));
  }
  await byText('返回编辑');
  const patterns=[];
  for(const [name,stageLabel] of [['人字编','人字编'],['四角孔编','四角孔编']]){
    await byText(name);await inspect();await byText('自定义图文制作指导');
    await click('.custom-weaving-guide nav button:nth-child(2)');
    await byText('下一段纬篾');
    await check('custom tutorial uses current '+name,()=>evaluate('document.querySelector(".tutorial-header h1").textContent.includes('+JSON.stringify(stageLabel)+')'));
    patterns.push(await evaluate('[...document.querySelectorAll(".custom-weaving-guide svg circle")].map(c=>c.getAttribute("fill")).join(",")'));
    await byText('返回编辑');
  }
  await check('different weave rules produce different diagram crossing orders',()=>Boolean(patterns[0]&&patterns[1]&&patterns[0]!==patterns[1]));
  await byText('提交工艺检查');
  await byText('自定义图文制作指导');
  const firstOutline=await evaluate('document.querySelector(".custom-weaving-guide svg polygon").getAttribute("points")');
  await click('.logo');await byText('自定义形状');await generate('凹形');await inspect();
  await byText('自定义图文制作指导');
  await check('another outline produces a different tutorial diagram',async()=>firstOutline!==await evaluate('document.querySelector(".custom-weaving-guide svg polygon").getAttribute("points")'));

  await send('Emulation.setDeviceMetricsOverride',{width:1365,height:1000,deviceScaleFactor:1,mobile:false});
  await click('.logo');await byText('自定义形状');await generate('心形');await byText('人字编');await inspect();
  await check('custom heart flags incomplete interlacing before the tutorial',()=>evaluate(
    'document.querySelector(".craft-verdict h1").textContent==="部分竹篾段需要调整"&&!!document.querySelector(".craft-strip-locations button")'));
  const stripToLocate=await text('.craft-strip-locations button');
  await click('.craft-strip-locations button');
  await check('the affected strip can be located from the check page',()=>evaluate(
    `document.querySelector(".craft-technical").open&&document.querySelector("[data-testid=craft-location]").textContent===${JSON.stringify(stripToLocate)}&&!!document.querySelector(".craft-locator line")`));
  await byText('查看可用的自定义图文制作指导');await click('.custom-weaving-guide nav button:nth-child(2)');
  const chooseHeartRow=(affected)=>evaluate(`(()=>{
    const select=document.querySelector(".custom-weaving-guide select");
    const destination=[...select.options].filter(option=>option.text.includes("需调整")===${affected}).at(${affected?0:5});
    if(!destination) throw Error("Missing matching heart weft");
    select.value=destination.value;
    select.dispatchEvent(new Event("change",{bubbles:true}));
    return destination.text.split("（")[0];
  })()`);
  const affectedHeartRow=await chooseHeartRow(true);
  await check('affected weft stays selectable and is marked without giving unusable instructions',()=>evaluate(
    `!!document.querySelector('[data-adjustment-strip="${affectedHeartRow}"]')&&document.querySelector(".tutorial-adjustment-note").textContent.includes("这一段")&&!document.querySelector(".tutorial-pass-list")`));
  await chooseHeartRow(false);
  await check('unaffected weft still shows its own crossing instructions in the same heart',()=>evaluate(
    'document.querySelectorAll(".tutorial-pass-list li").length>0&&document.querySelectorAll(".design-weaving-crossings li").length>0&&!!document.querySelector("[data-adjustment-strip]")'));
  await evaluate('window.scrollTo(0,0)');await wait(550);
  const heartTutorial=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  writeFileSync(path.join(out,'heart-partial-weaving.png'),Buffer.from(heartTutorial.data,'base64'));
  await click('.custom-weaving-guide nav button:nth-child(3)');
  await check('cutting step explains how to proceed after an interlacing warning',()=>evaluate(
    'document.querySelector(".tutorial-adjustment-note").textContent.includes("再裁切")'));
  await byText('返回编辑');await byText('平编');await inspect();
  await byText('自定义图文制作指导');await click('.custom-weaving-guide nav button:nth-child(3)');
  await check('custom plain weave includes five steps and keeps the actual segments',()=>evaluate(
    'document.querySelector(".tutorial-header h1").textContent==="自定义形状平编教程"&&document.querySelectorAll(".tutorial-stages button").length===5&&!!document.querySelector(".custom-weaving-guide select")'));
  for(const chapter of [4,5]){
    await click('.custom-weaving-guide nav button:nth-child('+chapter+')');
    await check('custom plain weave step '+chapter+' lists missing data instead of generating geometry',()=>evaluate(
      'document.querySelector(".custom-weaving-guide article").textContent.includes("毛坯边界")&&document.querySelector(".custom-weaving-guide article").textContent.includes("是否装柄")&&!document.querySelector(".custom-weaving-guide svg")'));
  }

  await evaluate('(async()=>{const React=(await import("/node_modules/.vite/deps/react.js")).default;const domModule=await import("/node_modules/.vite/deps/react-dom_client.js");const createRoot=domModule.createRoot??domModule.default?.createRoot;const Panel=(await import("/src/modules/e/CraftCheckPanel.tsx")).default;const fixtures=await import("/tests/e-check/fixtures.ts");document.getElementById("root").style.display="none";let root,container;window.__qaBack=0;window.__qaPreview=0;window.__qaRenderCase=async(id)=>{root?.unmount();container?.remove();container=document.createElement("div");container.className="qa-component-root";document.body.append(container);root=createRoot(container);root.render(React.createElement(Panel,{input:id==="no-input"?null:fixtures.makePageCase(id),onBack:()=>{window.__qaBack++},onPreview:()=>{window.__qaPreview++}}));};return true;})()');
  for(const [id,status,structure] of [['normal','pending','passed'],['color-gap','failed','failed'],['crossing-reference','failed','failed'],['weave-matrix','failed','failed'],['missing-source','pending','pending'],['stale-snapshot','failed','failed'],['custom-context','pending','passed'],['custom-self-intersection','failed','failed']]){
    await evaluate('window.__qaRenderCase('+JSON.stringify(id)+')');
    await until('!!document.querySelector(".qa-component-root [data-testid=craft-status]")');
    await check('fixture UI '+id,()=>evaluate('(()=>{const e=document.querySelector(".qa-component-root [data-testid=craft-status]");return e.dataset.status==='+JSON.stringify(status)+'&&e.dataset.structure==='+JSON.stringify(structure)+';})()'));
    if(status==='failed')await check('failed fixture blocks structure preview '+id,()=>evaluate('![...document.querySelectorAll(".qa-component-root button")].some(b=>b.textContent.includes("进入下一步"))'));
    if(id==='color-gap'){
      await evaluate('document.querySelector(".qa-component-root .craft-decision button").click()');await wait(100);
      await check('failed color segment can be located from the main problem card',()=>evaluate('document.querySelector(".qa-component-root .craft-technical").open&&document.querySelector(".qa-component-root [data-testid=craft-location]").textContent.includes("mm")&&!!document.querySelector(".qa-component-root .craft-locator svg line")'));
    }
    if(id==='color-gap')await check('round delivery keeps repairable failures and omits pending cards',()=>evaluate('!!document.querySelector(".qa-component-root .craft-issue.failed")&&!document.querySelector(".qa-component-root .craft-pending-list")'));
    if(id==='color-gap'||id==='missing-source'){
      await evaluate('window.scrollTo(0,0)');await wait(100);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(path.join(out,id+'.png'),Buffer.from(shot.data,'base64'));
    }
  }
  await evaluate(`(async()=>{
    const React=(await import('/node_modules/.vite/deps/react.js')).default;
    const dom=await import('/node_modules/.vite/deps/react-dom_client.js');
    const Ready=(await import('/src/modules/e/ProductionReadiness.tsx')).default;
    const {calculateStructureV03}=await import('/src/modules/d/v03/calculateStructureV03.ts');
    const round=(await import('/examples/d-v03-integration/round-cross-course/structure-snapshot.json')).default;
    const host=document.createElement('div');host.id='tutorial-matrix';document.body.append(host);
    const root=(dom.createRoot??dom.default.createRoot)(host);
    window.__renderTutorialMatrix=(carrierId,weaveId)=>{
      const snapshot=calculateStructureV03({designId:round.designId,designRevision:1,creativeSource:round.creativeSource,carrierId,weaveId,pattern:round.sourcePattern,baseColor:'#C4A879'});
      root.render(React.createElement(Ready,{result:{designRevision:1,inputDigest:carrierId+weaveId},snapshot}));
    };
  })()`);
  for(const [carrier,shape] of [['ROUND-170','circle'],['OVAL-150X180','ellipse'],['OCTAGON-170','polygon']]){
    for(const [weave,name] of [['CROSS-1X1-V1','平编'],['CROSS-COURSE-2X2-V1','十字编'],['HERRING-3X3-V1','人字编'],['SQUARE-HOLE-1X1-V1','四角孔编']]){
      const tutorial='#tutorial-matrix .round-cross-tutorial';
      await evaluate(`window.__renderTutorialMatrix('FAN-${carrier}-V1','${weave}')`);
      await until(`!!document.querySelector('${tutorial} nav button:nth-child(5)')`);
      await click(tutorial+' nav button:nth-child(4)');
      await check(carrier+' '+name+' shows its cutting template and full lesson',()=>evaluate(
        `!!document.querySelector('${tutorial} svg > ${shape}[stroke-dasharray]')&&document.querySelector('${tutorial} h3').textContent.match(/纸样|定型与裁切/)`));
    }
  }
  await evaluate('document.getElementById("tutorial-matrix").style.display="none"');
  await evaluate('window.__qaRenderCase("no-input")');await until('!!document.querySelector(".qa-component-root h1")');
  await check('empty input explains missing design without fabricating a result',()=>evaluate('document.querySelector(".qa-component-root h1").textContent.includes("缺少当前设计")&&!document.querySelector(".qa-component-root [data-testid=craft-status]")'));
  await evaluate('(()=>{const original=crypto.subtle.digest.bind(crypto.subtle);window.__qaDigestOriginal=original;window.__qaDelay=500;window.__qaStarted=0;crypto.subtle.digest=async(...args)=>{const delay=window.__qaDelay;window.__qaStarted++;const result=await original(...args);if(delay)await new Promise(r=>setTimeout(r,delay));return result;};})()');
  await evaluate('window.__qaRenderCase("color-gap")');await until('window.__qaStarted>0');await evaluate('window.__qaDelay=0;window.__qaRenderCase("normal")');await until('!!document.querySelector(".qa-component-root [data-testid=craft-status]")');await wait(1100);
  await check('late failed result cannot overwrite a newer design in check component',()=>evaluate('document.querySelector(".qa-component-root [data-testid=craft-status]").dataset.status==="pending"&&document.querySelector(".qa-component-root [data-testid=craft-status]").dataset.structure==="passed"'));
  await evaluate('crypto.subtle.digest=window.__qaDigestOriginal');

  await check('no browser runtime exceptions',async()=>errors.length===0);
  writeFileSync(path.join(out,'browser-results.json'),JSON.stringify({results,errors},null,2));
}catch(e){writeFileSync(path.join(out,'browser-results.json'),JSON.stringify({results,errors,failure:String(e)},null,2));console.error(e);process.exitCode=1;}
finally{if(socket?.readyState===1)socket.close();browser.kill();}
