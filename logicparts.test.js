const test = require('node:test')
const assert = require('node:assert/strict')
const {compile} = require('./geometry.js')
const {checkCircuit, simulateCircuit} = require('./circuit.js')
const {verifyLogic} = require('./contracts.js')
const {javaFunction} = require('./export.js')
const {halfAdderPlan, xorPlan} = require('./logicparts.js')

for (const [name, plan] of [['半加器', halfAdderPlan()], ['异或门', xorPlan()]]) {
  test(name + ' passes all truth-table rows and settles in five redstone ticks', () => {
    const blocks = compile(plan)
    const inputs = []
    const lamps = []
    blocks.forEach((b, i) => {
      if (b.id === 'lever') inputs.push(i)
      if (b.id === 'lamp') lamps.push(i)
    })
    lamps.sort((i,j) => blocks[i].x - blocks[j].x)
    assert.deepEqual(verifyLogic(name,blocks), {name, passed:4, total:4, errors:[]})
    assert.deepEqual(checkCircuit(blocks).filter(message => message.startsWith('检查：')), [])
    for (const a of [0,1]) {
      for (const b of [0,1]) {
        const selected = new Set(inputs.filter((_,i) => [a,b][i]))
        const active = simulateCircuit(blocks,selected,5)
        assert.equal(active.has(lamps[0]), Boolean(a ^ b))
        if (name === '半加器') assert.equal(active.has(lamps[1]), Boolean(a & b))
      }
    }
  })

  test(name + ' is fully supported and exports Java diode direction and delay', () => {
    const blocks = compile(plan)
    const supports = new Set(blocks.filter(b => b.id==='stone').map(b => [b.x,b.y,b.z].join(',')))
    for (const {x,y,z,id} of blocks) {
      if (id !== 'stone') assert.ok(supports.has([x,y-1,z].join(',')), id)
    }
    const commands = javaFunction(blocks)
    assert.match(commands,/repeater\[facing=north,delay=4\]/)
    assert.match(commands,/comparator\[facing=north,mode=subtract\]/)
    assert.match(commands,/repeater\[facing=east,delay=1\]/)
  })
}
