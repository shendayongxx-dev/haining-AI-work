import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=n=>JSON.parse(fs.readFileSync(new URL('data/'+n+'.json',import.meta.url)))
const ops=read('tutorial_operations')
for(const r of read('panda').rows){
const s=[...r.instruction.matchAll(/([挑压])(\d+)/g)].map(([,a,n])=>(a==='压'?'W':'V').repeat(+n)).join('')
assert.equal(s.length,r.count)
assert.equal(r.top,s.length===28?s:null)
assert.equal(ops[r.step-1].crossings.map(c=>c.top).join(''),r.top||'')
}
console.log('row checks OK; production pending')
