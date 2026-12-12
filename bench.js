const circuitExamples=[
  ['延迟灯','两个拉杆各通过一个中继器控制一盏红石灯，延迟分别为 2 和 4 红石刻。'],
  ['活塞门','用一个拉杆控制双侧黏性活塞，设计一扇 2×2 石砖活塞门。'],
  ['逻辑门','用两个拉杆、红石火把和红石粉做一个与门，两个拉杆同时打开才点亮红石灯。']
]
const demoPrompt=circuitExamples[0][1]
function showDemo(){
  const plan={
    name:'双路延迟灯',redstone:true,
    guide:'打开两只拉杆，拖动时间轴。在第 2 红石刻，左灯收到信号。第 4 红石刻，右灯也收到信号。两路可以单独控制。',
    ops:['box stone 0 0 0 4 0 3','repeat 2 2 0 0 part lamp 1 1 0',
      'part repeater 1 1 1 north 2','part repeater 3 1 1 north 4',
      'repeat 2 2 0 0 part dust 1 1 2','repeat 2 2 0 0 part lever 1 1 3 north']
  }
  mode(true,true)
  display(demoPrompt,plan.name,compile(plan),plan,false)
  $('message').textContent='演示蓝图 · 打开拉杆，播放信号预览'
}
const signals=new Set()
const controls=new Map()
const directionNames={north:'北',south:'南',west:'西',east:'东',up:'上',down:'下'}
const triggerIds=['lever','plate','button','observer','sensor','target']
let clockTimer
function stopClock(){
  clearInterval(clockTimer)
  clockTimer=null
  $('play').textContent='慢放'
}
function previewSignals(){
  const tick=Number($('tick').value)
  $('time').textContent=tick+' 刻'
  const active=simulateCircuit(blocks,signals,tick)
  blocks.forEach((b,i)=>{b.active=active.has(i)})
  $('result').textContent='通电 '+active.size+' 个元件 · 逐层视图可点选元件'
  draw()
}
function toggleSource(index){
  if(signals.has(index)) signals.delete(index)
  else signals.add(index)
  controls.get(index).setAttribute('aria-pressed',String(signals.has(index)))
  stopClock()
  $('tick').value=0
  previewSignals()
}
function describePart(b){
  const info=[palette[b.id][0],'坐标 ('+[b.x,b.y,b.z].join(', ')+')']
  if(b.facing) info.push('朝'+directionNames[b.facing])
  if(b.delay) info.push('延迟 '+b.delay+' 刻')
  if(b.mode) info.push(b.mode==='subtract'?'减法模式':'比较模式')
  if(b.address!==undefined) info.push('选通线 '+b.address)
  if(b.segment) info.push((b.place?'十位':'个位')+' · '+b.segment+' 段')
  if(b.strength!==undefined) info.push('强度 '+b.strength)
  else if(b.active) info.push('通电')
  return info.join(' · ')
}
function inspectPart(event){
  if($('bench').hidden || !flat) return
  const block=blockAt(event)
  if(!block) return
  if(currentCalculator && block.bank){
    $('bank-'+block.bank.toLowerCase()).children[block.bank==='A'?block.digit:9-block.digit].click()
    return
  }
  const index=blocks.indexOf(block)
  if(controls.has(index)) toggleSource(index)
  $('result').textContent=describePart(block)
}
function setupBench(plan,farm,text){
  currentCalculator=plan?.calculator
  moduleView=''
  $('modules').hidden=!currentCalculator?.physical
  $('calculatorScreen').hidden=true
  $('inputs').classList.remove('digits')
  document.querySelector('.timeline').hidden=Boolean(currentCalculator)
  $('benchTitle').textContent=currentCalculator?'十进制输入':'信号预览'

  stopClock()
  controls.clear()
  signals.clear()
  $('tick').value=0
  $('bench').hidden=!farm&&!plan?.redstone
  if($('bench').hidden) return
  $('inputs').replaceChildren()
  if(currentCalculator) return setupCalculator(currentCalculator)
  blocks.forEach((b,i)=>{
    if(!triggerIds.includes(b.id)) return
    const label=palette[b.id][0]+' '+(controls.size+1)
    addButton('inputs',label,()=>toggleSource(i))
    const button=$('inputs').lastChild
    button.title=describePart(b)
    button.setAttribute('aria-pressed','false')
    controls.set(i,button)
  })
  const warnings=checkCircuit(blocks)
  const report=verifyLogic(text,blocks)
  if(report) warnings.unshift(...report.errors)
  const status=report?.total ? report.passed+'/'+report.total+' 组通过' : report?'未验证':''
  const problems=warnings.filter(s=>s.startsWith('检查：'))
  if(report?.errors.length){
    $('message').textContent=report.total?'草图未通过真值表测试 · '+report.errors[0]:report.errors[0]
  }else if(plan?.fallback){
    $('message').textContent='原方案测试失败，已切换为通过真值表测试的标准模块。'
  }else if(problems.length){
    $('message').textContent='待检查草图 · '+problems[0]
  }else if(plan?.redstone && !report && /计算器|计算机|加法器|处理器|ALU|adder|calculator/i.test(text)){
    $('message').textContent='计算电路草图 · 暂无整机功能验证，请检查输入、输出和时序。'
  }
  $('showChecks').textContent=status || (problems.length?problems.length+' 项待检查':'检查与说明')
  $('showChecks').classList.toggle('warning',problems.length>0 || Boolean(report?.errors.length))
  $('showChecks').onclick=()=>{
    openModal('Java 1.21.1 · 电路检查')
    const paragraphs=[
      report?.total?report.name+' · 输入组合 '+status:'',
      ...warnings,
      plan?.guide,
      '时间轴从初始状态重算。选中输入后点播放，或拖动查看第 0–64 红石刻的近似供电状态。按钮、侦测器等产生脉冲。高亮表示信号到达，实际时序请在游戏中验证。',
      '俯视图上北下南。箭头表示元件朝向，中继器与比较器指向输出，侦测器指向感应面。坐标从零开始，第二项是高度。',
      '下载 ZIP 后放进世界的 datapacks 文件夹。执行 /reload，再在空地执行 /function workshop:build。装置生成在北侧，容器需要自行装填。'
    ]
    $('choices').innerText=paragraphs.filter(Boolean).join('\n\n')
  }
  attachClock(previewSignals)
  previewSignals()
}
function attachClock(refresh){
  $('tick').oninput=()=>{stopClock();refresh()}
  $('play').onclick=()=>{
    if(clockTimer) return stopClock()
    if(+$('tick').value>=64) $('tick').value=0
    $('play').textContent='暂停'
    refresh()
    clockTimer=setInterval(()=>{
      $('tick').stepUp()
      refresh()
      if(+$('tick').value>=64) stopClock()
    },250)
  }
}
function downloadPack(){
  try{
    let files
    if(currentCalculator && !currentCalculator.physical){
      const {high,low}=calculatorLayout()
      files=screenFiles(blocks,high,low,digitMasks)
    }
    const url=URL.createObjectURL(exportDatapack(blocks,files))
    download('-Java-1.21.1.zip',url)
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch(error){
    $('choices').innerText=error.message
  }
}

let currentCalculator
function showCalculator(text=calcPrompt, values=calculatorRequest(text), remember=false){
  mode(true,true)
  if(values.physical){
    const plan={name:'纯红石十进制加法器',redstone:true,calculator:values}
    display(text,plan.name,physicalCalculator(),plan,remember)
    $('message').textContent='纯红石 · 数据包仅用于一次性放置'
    return
  }
  const plan={name:'十进制加法器',redstone:true,calculator:values}
  display(text,plan.name,calculatorLayout().blocks,plan,remember)
  $('message').textContent='本地红石加法模块 · Java 数据包驱动灯屏'
}

function setupCalculator(values){
  const state={...values}
  const digits=$('inputs')
  digits.classList.add('digits')
  $('calculatorScreen').hidden=false
  $('showChecks').textContent='原理与搭建'
  $('showChecks').classList.remove('warning')
  $('showChecks').onclick=()=>{
    openModal('十进制加法 · Java 1.21.1')
    $('choices').innerText=[
      '输入｜蓝色 A 排从左到右为 0–9，橙色 B 排从左到右为 9–0。在游戏内每排只开一个拉杆，先关掉旧值再开新值。多选或空选会清屏。',
      '计算｜红石粉每格衰减 1。东西两端的减法比较器分别测出总和高于和低于 9 的部分，稳定后用 9 加东端读数再减西端读数得到总和。',
      '显示｜数据包读取比较器的 OutputSignal，译码为十位和个位。灯后方需留出一格供数据包放置红石块。仅照图搭建时需要另接显示译码电路。',
      '安装｜导出 ZIP 放入世界 datapacks，执行 /reload 后面朝北在空地执行 /function workshop:build。拆除前在附近执行 /function workshop:cleanup 停止最近一块屏幕的驱动。',
      '测试｜0+0 显示 0，9+0 显示 9，8+4 显示 12，9+9 显示 18。网页展示稳定信号，Java 客户端运行效果待验证。'
    ].join('\n\n')
  }
  if(values.physical) setupMachine(state)
  function calculate(){
    if(values.physical){
      stopClock()
      $('tick').value=64
      showSignals(state)
    }else{
      const output=illuminate(blocks,state.a,state.b)
      $('calculatorScreen').textContent=state.a+' + '+state.b+' = '+output.sum
      $('result').textContent='东端 '+output.high+' · 西端 '+output.low+' · 稳态信号'
    }
    for(const button of digits.querySelectorAll('button')){
      button.setAttribute('aria-pressed',String(state[button.dataset.bank]===Number(button.textContent)))
    }
    draw()
  }
  for(const bank of ['a','b']){
    const row=document.createElement('div')
    row.id='bank-'+bank
    row.textContent=bank.toUpperCase()
    digits.append(row)
    for(let i=0;i<10;i++){
      const digit=bank==='a'?i:9-i
      addButton(row.id,digit,()=>{
        state[bank]=digit
        calculate()
      })
      row.lastChild.dataset.bank=bank
      row.lastChild.setAttribute('aria-label',bank.toUpperCase()+' 选择 '+digit)
    }
  }
  calculate()
}

function showMachine(){
  showCalculator('纯红石十进制计算器，8+4 在七段灯屏显示 12',{a:8,b:4,physical:true})
}

function showSignals(state){
  const tick=Number($('tick').value)
  const {rows,reading}=runMachine(blocks,state.a,state.b,tick)
  $('time').textContent=tick+' 刻'
  $('calculatorScreen').textContent=state.a+' + '+state.b+' = '+(reading??'—')
  const address=rows.length===1?'选中 '+rows[0]+' 号线':'地址切换中'
  const lamps=blocks.filter(b=>b.id==='lamp'&&b.active)
  const segments=[...new Set(lamps.filter(b=>!b.place).map(b=>b.segment))].sort().join('')
  $('result').textContent=address+' · 个位 '+(segments||'—')+' · '+lamps.length+'/27 灯'
}

function setupMachine(state){
  const tabs=$('moduleTabs')
  tabs.replaceChildren()
  const modules=[
    ['','整机','从两组拉杆到七段灯屏。选择模块可单独查看布线，慢放从上电开始。'],
    ['input','加法','蓝排与橙排反向排列。两端比较器分别测量总和低于和高于 9 的差值。'],
    ['decoder','选通','每组两格粉线衰减一级。相邻阈值共同选出 0–18 中的一行，低电平有效。'],
    ['rom','ROM','每一行编码一个结果。红石火把把选中行的段码送上方的八条总线。'],
    ['screen','灯屏','七路驱动个位，另一路驱动十位的两个竖段。侧转模型可看背后走线。']
  ]
  for(const [key,name,guide] of modules){
    addButton('moduleTabs',name,()=>{
      moduleView=key
      for(const button of tabs.children) button.setAttribute('aria-pressed',String(button.textContent===name))
      $('moduleGuide').textContent=guide
      const group=blocks.filter(b=>!key || b.section===key)
      const levels=group.map(b=>b.y+1)
      $('size').textContent=['x','z','y'].map(axis=>{
        const coords=group.map(b=>b[axis])
        return Math.max(...coords)-Math.min(...coords)+1
      }).join(' × ')
      $('level').min=Math.min(...levels)
      $('level').max=Math.max(...levels)
      layer=Number($('level').max)
      restore()
      update()
    })
  }
  tabs.firstChild.click()
  $('showChecks').onclick=()=>{
    openModal('纯红石加法器 · Java 1.21.1')
    $('choices').innerText=[
      '每排仅选择一位。蓝排 A 在东、橙排 B 在西，从北到南分别为 0–9 和 9–0。切换时先关旧拉杆再开新拉杆，等待信号稳定。多选、空选的读数无效。',
      '蓝图通过两路差值、19 行选通、八线 ROM 和实体灯屏完成计算。数码读数来自实际通电灯段。慢放使用简化的红石刻模型，切换过程可能出现短暂的过渡图案。',
      '模块视图仅改变显示范围，坐标、层号和信号传播仍以整机为准。整机尺寸 50 × 113 × 14。逐层图上北下南，比较器箭头指向输出。两个末端比较器使用减法模式。',
      '将 ZIP 放入世界 datapacks，执行 /reload。建议在主世界 52×115 格净空区中央站在约 Y=90，模拟距离至少 6 区块，执行 /function workshop:build。机器在头顶 3 格处居中生成，向南走过 56 格再向北看灯屏。放置后可移除数据包。',
      '网页测试覆盖 100 组输入。实际更新顺序、火把熄灭与区块加载需在游戏内复测。'
    ].join('\n\n')
  }
  document.querySelector('.timeline').hidden=false
  function refresh(){
    showSignals(state)
    draw()
  }
  attachClock(refresh)
}
