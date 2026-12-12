// A one-hot row of switches drives a wire from the selected digit's position.
// The two rows run in opposite numerical order. Each end therefore measures
// one sign of A + B - 9, even though a comparator clips negatives to zero.
function adderLayout() {
  const blocks = []
  for (let x = 0; x < 16; x++) {
    for (let z = 0; z < 5; z++) {
      let id = 'stone'
      if (x >= 3 && x <= 12) {
        if (z === 0) id = 'blue'
        if (z === 4) id = 'orange'
      }
      blocks.push({id, x, y:0, z})
    }
  }

  for (let digit = 0; digit < 10; digit++) {
    blocks.push({id:'lever', x:3+digit, y:1, z:0, facing:'south', bank:'A', digit})
    blocks.push({id:'lever', x:12-digit, y:1, z:4, facing:'north', bank:'B', digit})
    blocks.push({id:'dust', x:3+digit, y:1, z:1})
    blocks.push({id:'dust', x:3+digit, y:1, z:3})
  }

  // B turns a corner to reach the side port. Match the attenuation to A:
  // the wire directly in front of a buffer receives its full output.
  function output(x, step, facing) {
    blocks.push({id:'dust', x:x+2*step, y:1, z:1})
    blocks.push({id:'comparator', x:x+step, y:1, z:1, facing, mode:'compare'})
    for (const offset of [1, 2]) {
      const column = x + offset * step
      blocks.push({id:'comparator', x:column, y:1, z:3, facing, mode:'compare'})
    }
    blocks.push({id:'dust', x, y:1, z:3})
    blocks.push({id:'dust', x, y:1, z:2})
    const position = {x, y:1, z:1}
    blocks.push({id:'comparator', ...position, facing, mode:'subtract'})
    return position
  }
  const low = output(0, 1, 'west')
  const high = output(15, -1, 'east')
  return {blocks, high, low}
}

function readAdder(blocks, a, b) {
  const selected = {A:a, B:b}
  const inputs = new Set()
  const outputs = {}
  blocks.forEach((block, index) => {
    if (block.id === 'lever' && block.bank && block.digit === selected[block.bank]) {
      inputs.add(index)
    }
    if (block.id === 'comparator' && block.mode === 'subtract') {
      if (block.facing === 'east') outputs.high = index
      if (block.facing === 'west') outputs.low = index
    }
  })
  if (inputs.size !== 2 || outputs.high === undefined || outputs.low === undefined) {
    throw new Error('十进制加法器需要两组 0–9 输入和两个减法比较器')
  }

  const run = typeof module === 'undefined' ? simulateCircuit : require('./circuit.js').simulateCircuit
  const strengths = new Map()
  // Allow the two buffers and the subtract stage to settle before decoding.
  run(blocks, inputs, 3, strengths)
  const high = strengths.get(outputs.high) || 0
  const low = strengths.get(outputs.low) || 0
  return {high, low, sum:9 + high - low, strengths}
}

if (typeof module !== 'undefined') module.exports = {adderLayout, readAdder}
