const test = require('node:test')
const assert = require('node:assert/strict')
const {adderLayout, readAdder} = require('./arithmetic.js')
const {javaFunction} = require('./export.js')

// Independent steady-state evaluator for this planar circuit. Start at zero,
// turn on just the selected switches and relax every connection in parallel.
function steadyState(blocks, a, b) {
  const row = blocks.filter(block => block.y === 1)
  const key = (x,z) => x + ',' + z
  const selected = {A:a, B:b}
  let power = new Map()
  const get = (x,z) => power.get(key(x,z)) || 0
  for (let step = 0; step < 30; step++) {
    const next = new Map()
    for (const block of row) {
      const {x,z,id} = block
      let value = 0
      if (id === 'lever' && block.digit === selected[block.bank]) value = 15
      if (id === 'comparator') {
        const input = get(x + (block.facing === 'east' ? -1 : 1), z)
        const side = Math.max(get(x,z-1), get(x,z+1))
        value = block.mode === 'subtract' ? Math.max(0, input - side) : (input >= side ? input : 0)
      }
      if (id === 'dust') {
        for (const neighbor of row) {
          if (Math.abs(neighbor.x-x) + Math.abs(neighbor.z-z) !== 1) continue
          if (neighbor.id === 'comparator') {
            const dx = neighbor.facing === 'east' ? 1 : -1
            if (neighbor.x + dx !== x) continue
          }
          const loss = neighbor.id === 'dust' ? 1 : 0
          value = Math.max(value, get(neighbor.x, neighbor.z) - loss)
        }
      }
      next.set(key(x,z), value)
    }
    power = next
  }
  return ({x,z}) => get(x,z)
}

test('all 100 pairs agree with independent analog propagation and produce 19 signatures', () => {
  const {blocks,high,low} = adderLayout()
  const signatures = new Set()
  for (let a = 0; a <= 9; a++) {
    for (let b = 0; b <= 9; b++) {
      const strength = steadyState(blocks,a,b)
      assert.equal(strength(high), Math.max(0,a+b-9))
      assert.equal(strength(low), Math.max(0,9-a-b))
      const actual = readAdder(blocks,a,b)
      assert.equal(actual.high, strength(high))
      assert.equal(actual.low, strength(low))
      assert.equal(actual.sum, a+b)
      signatures.add([actual.high,actual.low].join(','))
    }
  }
  assert.equal(signatures.size,19)
})

test('switches, wiring and output directions survive shifting and Java export', () => {
  const {blocks} = adderLayout()
  const cells = new Set(blocks.map(({x,y,z}) => [x,y,z].join(',')))
  assert.equal(cells.size,blocks.length)
  for (const {x,y,z} of blocks) {
    if (y) assert.ok(cells.has([x,y-1,z].join(',')))
  }
  const shifted = blocks.map(block => ({...block,z:block.z+4}))
  shifted.unshift({id:'lamp',x:0,y:1,z:0})
  assert.equal(readAdder(shifted,8,4).sum,12)
  const commands = javaFunction(shifted)
  for (const direction of ['east','west']) {
    assert.ok(commands.includes('comparator[facing='+direction+',mode=subtract]'))
  }
  assert.throws(() => readAdder(shifted,-1,4))
})
