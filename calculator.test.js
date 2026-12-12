const test=require('node:test')
const assert=require('node:assert/strict')
const {calculatorLayout,illuminate,calculatorRequest,digitMasks}=require('./calculator')
const {screenFiles}=require('./screenpack')
const {isRedstoneRequest}=require('./geometry')

test('route single-digit decimal addition without silently replacing larger devices or buildings',()=>{
  assert.deepEqual(calculatorRequest('实现一个十进制计算器，支持比如8+4在屏幕显示12'),{a:8,b:4})
  assert.deepEqual(calculatorRequest('计算器 ３＋９'),{a:3,b:9})
  assert.equal(calculatorRequest('纯红石计算器').physical,true)
  for(const text of ['4位加法器','四位加法器','计算器 12+9','CPU 带计算器','二进制加法器','十进制减法计算器','十进制计算器 8×4']){
    assert.equal(calculatorRequest(text),null,text)
  }
  assert.equal(isRedstoneRequest('一座有屋顶与门廊的图书馆'),false)
  assert.equal(isRedstoneRequest('搭建双输入与门'),true)
})
test('all 100 selections illuminate the correct physical segments',()=>{
  const {blocks}=calculatorLayout()
  const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
  assert.equal(new Set(blocks.map(b=>[b.x,b.y,b.z].join())).size,blocks.length)
  for(let a=0;a<10;a++) for(let b=0;b<10;b++){
    illuminate(blocks,a,b)
    for(const place of [0,1]){
      const lit=blocks.filter(p=>p.place===place && p.active)
      const digit=String(a+b).at(-1-place)
      const expected=segments[digit]||''
      assert.equal([...new Set(lit.map(p=>p.segment))].sort().join(''),expected)
      assert.equal(lit.length,3*expected.length)
    }
  }
})
test('package reads two real comparator outputs and selected levers, with protected driver cells',()=>{
  const {blocks,high,low}=calculatorLayout()
  illuminate(blocks,8,4)
  const files=new Map(screenFiles(blocks,high,low,digitMasks))
  const commands=name=>files.get('data/workshop/function/'+name+'.mcfunction')
  assert.equal(commands('build').match(/powered=true/g).length,2)
  assert.equal(commands('decode').match(/OutputSignal/g).length,2)
  const lamp=blocks.find(b=>b.segment)
  assert.throws(()=>screenFiles([...blocks,{...lamp,z:lamp.z-1,id:'stone'}],high,low,digitMasks),/预留/)
})
