// Truth tables refer to the actual levers and lamps, in X, Z, Y order.
function verifyLogic(prompt, blocks) {
  const text = prompt.normalize('NFKC')
  if (/中央处理器|红石计算机|\bcpu\b|\bredstone computer\b/i.test(text)) {
    return {
      name:'CPU', passed:0, total:0,
      errors:['CPU 尚未验证。请分别测试算术单元、寄存器、时钟和控制器，再在游戏中执行指令序列。']
    }
  }
  if (/计算器|十进制|\bdecimal\b|\bcalculator\b/i.test(text)) return null
  const adders = [
    [/半加(?:法)?器|\bhalf[ -]?adder\b/i, '半加器', 2],
    [/全加(?:法)?器|\bfull[ -]?adder\b/i, '全加器', 3]
  ]
  const gates = [
    [/异或(?:门|逻辑|电路)?|\bxor\b/i, '异或门', 2, (a,b)=>a^b],
    [/(?<!异|同)或门(?!廊|窗|框|口|扇|板|锁)|\bor[ -]gate\b/i, '或门', 2, (a,b)=>a|b],
    [/与门(?!廊|窗|框|口|扇|板|锁)|\band[ -]gate\b/i, '与门', 2, (a,b)=>a&b],
    [/(?<!与|或)非门|反相器|\bnot[ -]gate\b|\binverter\b/i, '非门', 1, a=>1-a]
  ]
  const matches = adders.filter(([pattern])=>pattern.test(text))
  if (matches.length && /(?:[2-9]|\d{2,}|[二两三四五六七八九十多])\s*(?:位|[ -]?bit)/i.test(text)) return null
  if (!matches.length) matches.push(...gates.filter(([pattern])=>pattern.test(text)))
  if (matches.length!==1) return null
  const [,name,inputCount,gate] = matches[0]
  const outputCount = gate ? 1 : 2
  const report = {name, passed:0, total:2**inputCount, errors:[]}
  function pins(id) {
    const indices = []
    blocks.forEach((block,i)=>{ if (block.id===id) indices.push(i) })
    return indices.sort((i,j)=>blocks[i].x-blocks[j].x || blocks[i].z-blocks[j].z || blocks[i].y-blocks[j].y)
  }
  const inputs = pins('lever')
  const outputs = pins('lamp')
  if (inputs.length!==inputCount || outputs.length!==outputCount) {
    const order = gate ? '' : ' 按 X、Z、Y 升序排列，第一盏显示和，第二盏显示进位。'
    report.errors.push(name+'需要 '+inputCount+' 个拉杆和 '+outputCount+' 盏红石灯，当前有 '+inputs.length+' 个拉杆和 '+outputs.length+' 盏灯。'+order)
    return report
  }
  const simulate = typeof module!=='undefined' ? require('./circuit.js').simulateCircuit : simulateCircuit
  for (let row=0;row<report.total;row++) {
    const bits = row.toString(2).padStart(inputCount,'0').split('').map(Number)
    const enabled = new Set(inputs.filter((_,index)=>bits[index]))
    const active = simulate(blocks,enabled,64)
    const actual = outputs.map(index=>Number(active.has(index))).join('')
    const sum = bits.reduce((a,b)=>a+b)
    const expected = gate ? String(gate(...bits)) : String(sum%2)+Math.floor(sum/2)
    if (actual===expected) report.passed++
    else {
      const order = gate ? '灯' : '和、进位'
      report.errors.push(name+'输入 '+bits.join('')+' 时，'+order+'应为 '+expected+'，第 64 红石刻实际为 '+actual+'。')
    }
  }
  return report
}

if (typeof module!=='undefined') module.exports={verifyLogic}
