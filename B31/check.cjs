const fs=require('fs'),assert=require('assert'),nodes={}
global.document={getElementById:x=>nodes[x]??={}}
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+String.raw`
for(let c of [0,1]){
$('mode').selectedIndex=c;init()
assert.equal(steps.length,12)
steps.forEach(([t,p],i)=>{go(i);assert($('stage').innerHTML.includes(t));if(p)assert(fs.existsSync('photos/image'+p+'.jpeg'))})
let rows=M.map((s,i)=>{
row(i);assert.equal(s.length,21)
assert.equal(plot(i).split(' 46v30').length-1,s.split('V').length-1)
assert.equal([...line(i).matchAll(/([上下])(\d+)(?:–(\d+))?/g)].map(([,t,a,b])=>(t=='上'?'W':'V').repeat((b||a)-a+1)).join(''),s)
return {id:id(i),color:c&&i>=4&&i<=16?'dark':'natural',top:s,text:line(i).replace(/<[^>]+>/g,'')}
})
console.log($('risk').textContent)
fs.writeFileSync(c?'heart.json':'course.json',JSON.stringify({status:'pending',formalExport:false,steps,rows},null,2))
}`)
