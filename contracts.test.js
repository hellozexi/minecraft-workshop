const test = require('node:test')
const assert = require('node:assert/strict')
const {verifyLogic} = require('./contracts.js')
const {compile} = require('./geometry.js')

function layout(...ops) {
  return compile({name:'test',ops:['box stone 0 0 0 4 0 4',...ops]})
}

test('checks every physical lever combination, including both on',()=>{
  const blocks = layout('part lever 0 1 2','part lamp 1 1 2','part lever 2 1 2')
  assert.deepEqual(verifyLogic('双拉杆或门',blocks),{name:'或门',passed:4,total:4,errors:[]})
  const wrong = verifyLogic('XOR gate',blocks)
  assert.equal(wrong.passed,3)
  assert.match(wrong.errors[0],/输入 11 .*应为 0.*实际为 1/)
  assert.equal(verifyLogic('与门',blocks).passed,2)
})

test('torch inverter uses the actual signal path',()=>{
  const blocks = layout('part lever 0 1 2','part dust 1 1 2','part stone 2 1 2',
    'part torch 2 2 2','part lamp 3 2 2')
  assert.equal(verifyLogic('NOT gate',blocks).passed,2)
})

test('checks half and full adders with sum before carry, independent of array order',()=>{
  const blocks=layout('part lamp 4 1 2','part lamp 1 1 2','part lever 0 1 2','part lever 2 1 2')
  const half=verifyLogic('异或门做半加法器',blocks)
  assert.equal(half.passed,3)
  assert.match(half.errors[0],/输入 11 .*应为 01.*实际为 10/)
  const missing=verifyLogic('full adder',blocks)
  assert.equal(missing.total,8)
  assert.match(missing.errors[0],/3 个拉杆/)
  const three=layout('part lamp 1 1 2','part lamp 4 1 2','part lever 0 1 2',
    'part lever 2 1 2','part lever 1 1 3')
  assert.deepEqual(verifyLogic('全加器',three).passed,4)
})

test('does not claim CPU support or reinterpret unrelated designs',()=>{
  for(const prompt of ['4-bit CPU','中央处理器','红石计算机']) {
    const result=verifyLogic(prompt,[])
    assert.equal(result.total,0)
    assert.match(result.errors[0],/未验证/)
  }
  for(const prompt of ['门与门框','与非门','或非门','同或门','自动门','or switch','AND gate and OR gate',
    '两位全加器','十进制计算器 8+4','计算器带异或门','4-bit full adder']) {
    assert.equal(verifyLogic(prompt,[]),null,prompt)
  }
})
