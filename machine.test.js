const test=require('node:test')
const assert=require('node:assert/strict')
const {physicalCalculator,runMachine}=require('./machine')
const {checkCircuit}=require('./circuit')
const {javaFunction}=require('./export')
const {digitMasks}=require('./calculator')

test('all 100 physical input combinations select one address and light every intended pixel',()=>{
  const blocks=physicalCalculator()
  assert.deepEqual(checkCircuit(blocks),[])
  for(let a=0;a<10;a++) for(let b=0;b<10;b++){
    const {rows,reading}=runMachine(blocks,a,b)
    assert.deepEqual(rows,[a+b])
    assert.equal(reading,a+b)
    for(const lamp of blocks.filter(p=>p.id==='lamp')){
      const digit=String(a+b).at(-lamp.place-1)
      assert.equal(lamp.active,Boolean(digitMasks[digit]?.includes(lamp.segment)))
    }
  }
})

test('cutting the screen bus changes the reading even though inputs are unchanged',()=>{
  const blocks=physicalCalculator()
  const cut=blocks.filter(b=>b.section!=='rom'||b.z!==92)
  assert.equal(runMachine(blocks,8,4).reading,12)
  assert.equal(runMachine(cut,8,4).reading,null)
})

test('large machine exports placement only, with selected switches and full preflight',()=>{
  const blocks=physicalCalculator()
  runMachine(blocks,8,4)
  const commands=javaFunction(blocks)
  assert.equal(commands.match(/^setblock /gm).length,blocks.length)
  assert.equal(commands.match(/powered=true/g).length,2)
  assert.doesNotMatch(commands,/scoreboard|OutputSignal|command_block|summon /)
  assert.ok(commands.split('\n').length<32768)
})
