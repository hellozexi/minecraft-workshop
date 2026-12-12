const test = require('node:test')
const assert = require('node:assert/strict')
const {compile} = require('./geometry.js')
const {checkCircuit, simulateCircuit} = require('./circuit.js')
const {javaFunction} = require('./export.js')

function build(...ops) {
  return compile({name:'test', ops})
}

test('doors reserve their upper cell after all edits and stay within the height limit', () => {
  const base=['part stone 0 0 0','part door 0 1 0 east','part stone 0 2 0']
  assert.throws(()=>build(...base), /门上方/)
  assert.throws(()=>build('part stone 0 -1 0','part door 0 78 0 north'), /80 格/)
  const fixed=build(...base,'part air 0 2 0')
  const commands=javaFunction(fixed)
  assert.match(commands,/oak_door\[facing=east,half=upper\]/)
  assert.equal(fixed.filter(b=>b.id==='door').length,1)
})

test('two independent signal paths preserve delays and Java diode orientation', () => {
  const blocks = build(
    'box stone 0 0 0 4 0 3',
    'repeat 2 2 0 0 part lamp 1 1 0',
    'part repeater 1 1 1 north 2',
    'part repeater 3 1 1 north 4',
    'repeat 2 2 0 0 part dust 1 1 2',
    'repeat 2 2 0 0 part lever 1 1 3 north'
  )
  assert.deepEqual(checkCircuit(blocks), [])
  function lit(tick, ...enabled) {
    const inputs = new Set(enabled.map(x => blocks.findIndex(b => b.id==='lever' && b.x===x)))
    const active = simulateCircuit(blocks, inputs, tick)
    return blocks.filter((b,i) => b.id==='lamp' && active.has(i)).map(b => b.x)
  }
  assert.deepEqual(lit(1,1,3), [])
  assert.deepEqual(lit(2,1,3), [1])
  assert.deepEqual(lit(4,1,3), [1,3])
  assert.deepEqual(lit(4,3), [3])
  const commands = javaFunction(blocks)
  for (const delay of [2,4]) {
    assert.ok(commands.includes('minecraft:repeater[facing=south,delay='+delay+']'))
  }
})

test('invalid directions and delays fail compilation, disconnected circuits are flagged', () => {
  assert.throws(() => build('part repeater 0 0 0 north 5'))
  assert.throws(() => build('part comparator 0 0 0 up'))
  const issues = checkCircuit(build('part dust 0 1 0','part lamp 1 1 0'))
  assert.ok(issues.some(issue => issue.includes('支撑')))
  assert.ok(issues.some(issue => issue.includes('信号源')))
})

test('unpowered circuits and old shape plans retain their block data', () => {
  const blocks = build('box stone 0 0 0 1 0 0','part lever 0 1 0 north','part lamp 1 1 0')
  assert.deepEqual(blocks[0], {x:0,y:0,z:0,id:'stone'})
  assert.equal(simulateCircuit(blocks,new Set(),4).size, 0)
  assert.ok(simulateCircuit(blocks,new Set([2]),4).has(3))
})
