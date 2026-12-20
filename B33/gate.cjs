const rules=require('../B32/rules.json'),assert=require('node:assert/strict')
function gate(d={}){
 const out={formal:'pending',formalExport:false,steps:0,missing:[]}
 if(d.weaveId!==rules.weaveId||d.structure!=='passed'||d.sameRevision!==true)return out
 const fixed=rules.scopes.find(s=>s.carrierId&&s.carrierId===d.carrierId)
 if(d.custom===false&&fixed)return {...out,steps:5,note:fixed.note}
 if(d.custom!==true||fixed)return out
 const missing=['coordinateSpace','boundary','rawBlankBoundary','effectivePatternBoundary',...(d.hasHandle===true?['handleConnectionZone']:[])].filter(k=>!d[k]||!Object.keys(d[k]).length)
 if(typeof d.hasHandle!=='boolean')missing.push('hasHandle')
 if(d.geometryChecked!==true)missing.push('geometryChecked')
 return {...out,missing,steps:missing.length?3:5,note:missing.length?'仅通用说明':rules.scopes[d.hasHandle?3:4].note}
}
module.exports=gate
if(require.main===module){
 const base={weaveId:rules.weaveId,structure:'passed',sameRevision:true}
 for(const s of rules.scopes.slice(0,3))assert.equal(gate({...base,custom:false,carrierId:s.carrierId}).steps,5)
 const x={...base,custom:true,coordinateSpace:'mm',boundary:[1],rawBlankBoundary:[1],effectivePatternBoundary:[1],geometryChecked:true}
 for(const [d,n] of [[{},3],[{hasHandle:false},5],[{hasHandle:true},3],[{hasHandle:true,handleConnectionZone:[1]},5],[{sameRevision:false},0],[{hasHandle:false,boundary:[]},3]]){
 const o=gate({...x,...d});assert.equal(o.steps,n);assert.equal(o.formal,'pending');assert.equal(o.formalExport,false)}
}
