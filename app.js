const $=id=>document.getElementById(id)
const icons={
  box:'M12 2 2 7.5v10L12 23l10-5.5v-10Z M2 7.5 12 13l10-5.5 M12 13v10 M7 5l10 5.5',
  layers:'M2 7l10-5 10 5-10 5Z M2 12l10 5 10-5 M2 17l10 5 10-5',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',plus:'M5 12h14 M12 5v14',minus:'M5 12h14',
  full:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
  reset:'M3 11a9 9 0 1 1 2 7 M3 4v7h7', history:'M3 11a9 9 0 1 1 2 7 M3 4v7h6 M12 7v5l3 2',
  download:'M12 2v13 M7 10l5 5 5-5 M3 15v6h18v-6',
  stars:'M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4Z M19 2v6 M16 5h6',
  wand:'M3 18 15 6l3 3L6 21Z M12 9l3 3 M6 2v5 M3.5 4.5h5 M20 13v5 M17.5 15.5h5 M20 2v2 M19 3h2',
  mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0Z M12 6v4',
  zoom:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6 M6 10h8 M10 6v8',
  copy:'M9 9h12v13H9Z M5 15H3V2h12v3',close:'M5 5l14 14 M19 5 5 19'
}
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>')
})
icon($('logo'),'grass')
const designs=[
  ['海边灯塔',/灯塔|lighthouse/i,lighthouse,'海边灯塔，红白条纹，周围有树木'],
  ['童话城堡',/城堡|堡垒|castle/i,castle,'一座蓝色尖顶的童话城堡，17×15'],
  ['田园风车',/风车|windmill/i,windmill,'田园风车，绿色屋顶，周围有树木'],
  ['森林小屋',/小屋|房|屋|别墅|小木|house|cottage|cabin/i,cottage,$('promptText').value]
]
let recent=[], counts=[], project
try{recent=JSON.parse(localStorage.getItem('builds')||'[]')}catch{}
function addButton(parent,label,action){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=label
  button.onclick=action
  $(parent).append(button)
}
const farmPrompt='Java 版 8 株全自动甘蔗农场，侦测器收割，漏斗收集'
function showFarm(remember){
  const data=[]
  caneFarm((x,y,z,id,state)=>{
    const facing=state.match(/facing=([a-z]+)/)?.[1]
    data.push({x,y,z,id,facing})
  })
  mode(false)
  display(farmPrompt,'自动甘蔗农场',data,null,remember)
  $('message').textContent='固定蓝图 · 8 株联动收割，向西汇入箱子'
}
$('farm').onclick=()=>showFarm(true)
function generate(text,remember=true){
  if(isCaneFarm(text)) return showFarm(remember)
  const design=designs.find(item=>item[1].test(text))
  if(!design){
    $('message').textContent='请描述小屋、灯塔、城堡或风车，可指定尺寸、屋顶颜色和是否种树。'
    return
  }
  const dimensions=text.match(/(\d+)\s*[xX×*乘]\s*(\d+)/)
  const clamp=n=>Math.max(9,Math.min(25,Number(n)))
  const w=dimensions?clamp(dimensions[1]):13,d=dimensions?clamp(dimensions[2]):11
  const colors={红:'red',蓝:'blue',绿:'green',粉:'pink',白:'white',黑:'dark',黄:'yellow'}
  const roof=colors[text.match(/[红蓝绿粉白黑黄]/)?.[0]]
  const map=new Map()
  function put(x,y,z,id){
    map.set([x,y,z].join(),{x,y,z,id})
  }
  design[2](put,w,d,roof,!/(无|没有|不要|去掉|不种|不带|不需要|移除)[^，。]{0,3}树|no trees/i.test(text))
  display(text,design[0],[...map.values()],null,remember)
  if(remember) $('message').textContent='已生成'+project+' · 模板尺寸 '+w+' × '+d+'（范围 9–25）'
}
function display(text,name,data,plan,remember){
  blocks=data
  function extent(key){
    const low=Math.min(...blocks.map(b=>b[key]))
    blocks.forEach(b=>b[key]-=low)
    const cells=key==='y' ? occupiedCells() : blocks
    return Math.max(...cells.map(b=>b[key]))+1
  }
  width=extent('x')
  depth=extent('z')
  height=extent('y')
  project=name
  $('guide').hidden=Boolean(plan)||text!==farmPrompt
  $('title').textContent=project
  $('promptText').value=text
  $('size').textContent=[width,depth,height].join(' × ')
  $('level').min=1
  $('level').max=height
  layer=height
  flat=false
  setupBench(plan, !$('guide').hidden,text)
  restore()
  update()
  if(remember){
    const entry=plan?{text,plan}:text
    recent=[entry,...recent.filter(v=>plan||v!==text)].slice(0,20)
    try{localStorage.setItem('builds',JSON.stringify(recent))}
    catch{ $('message').textContent='浏览器存储已满，当前作品仅在本页保留' }
  }
}

const examples=[
  ['樱花拱桥','建一座横跨蓝色河流的日式朱红色拱桥，两端有石灯笼，河岸长着粉色樱花树。桥面有阶梯和栏杆。'],
  ['空中花园','悬浮在云端的花园岛，有石英拱廊、空中瀑布、金色穹顶和绿树'],
  ['沙漠神殿','沙漠里的阶梯神殿，砂岩外墙、青铜屋顶、对称石柱和发光的入口']
]
let useAgent=true, redstoneMode=false
let running
function mode(agent,redstone=false){
  redstoneMode=redstone
  $('redstone').classList.toggle('active',redstone)
  $('action').textContent=redstone?'生成红石装置':'生成建筑'
  $('samples').hidden=agent&&!redstone
  $('promptText').placeholder=redstone?'描述输入、输出和时序，例如两只拉杆同时打开才亮灯':'例如，建一座跨河的朱红拱桥，两岸有樱花树和石灯笼…'

  useAgent=agent
  $('agent').classList.toggle('active',agent&&!redstone)
  $('local').classList.toggle('active',!agent)
  $('usage').hidden=!agent
  $('agentHelp').hidden=localWorkshop || !agent
  $('externalAgent').hidden=!agent
  if(!localWorkshop) $('usage').textContent='自由生成需连接本机 Codex，预设可直接使用'
  $('message').textContent=''
  $('ideas').replaceChildren()
  if(agent){
    for(const [label,prompt] of redstone?circuitExamples:examples){
      addButton('ideas',label,()=>{ $('promptText').value=prompt })
    }
  }else{
    for(const item of designs) addButton('ideas',item[0],()=>generate(item[3]))
  }
}
$('agent').onclick=()=>mode(true)
$('redstone').onclick=()=>{
  if(!redstoneMode && !isRedstoneRequest($('promptText').value)) $('promptText').value=''
  mode(true,true)
}
$('demo').onclick=showDemo
$('calculator').onclick=()=>showCalculator()
$('machine').onclick=()=>showMachine()
$('local').onclick=()=>mode(false)
function pending(active){
  for(const el of document.querySelectorAll('#form button:not(#submit), textarea, #historyBtn')) el.disabled=active
  $('action').textContent=active?'取消生成':redstoneMode?'生成红石装置':'生成建筑'
}
async function submitDesign(event){
  event.preventDefault()
  if(running) return running.abort()
  const text=$('promptText').value.trim()
  if(!text){
    $('message').textContent='请先输入建筑描述或选择示例'
    return
  }
  const calculator=calculatorRequest(text)
  if(calculator){
    if(redstoneMode && !/紧凑|数据包驱动/.test(text)) calculator.physical=true
    return showCalculator(text,calculator,true)
  }
  if(!redstoneMode && isCaneFarm(text)){
    if(!useAgent || text===farmPrompt || /^(全?自动)?甘蔗(农场|机|收割机)$/.test(text)) return showFarm(true)
    mode(true,true)
  }
  if(useAgent && !redstoneMode && isRedstoneRequest(text)) mode(true,true)
  if(!localWorkshop && redstoneMode && text===demoPrompt) return showDemo()
  if(!useAgent) return generate(text)
  running=new AbortController()
  pending(true)
  const start=Date.now()
  $('message').textContent=localWorkshop?'正在连接 Codex…':'请在本机弹窗中确认生成'
  const timer=setInterval(()=>{
    $('message').textContent=(localWorkshop?'正在设计并校验蓝图 · ':'等待本机 Codex 返回蓝图 · ')+Math.floor((Date.now()-start)/1000)+' 秒'
  },1000)
  try{
    const plan=await requestDesign({prompt:text,redstone:redstoneMode},running.signal)
    if(plan.error){
      if(!localWorkshop) $('agentHelp').open=true
      $('message').textContent=plan.error
      return
    }
    if(plan.calculator) return showCalculator(text,plan.calculator,true)
    const data=compile(plan)
    $('message').textContent='已生成 · '+plan.name
    display(text,plan.name,data,plan,true)
  }catch(error){
    $('message').textContent=error.name==='AbortError'?'已取消生成':'无法加载蓝图，请通过本机 node server.js 服务打开网站。'
  }finally{
    clearInterval(timer)
    running=null
    pending(false)
  }
}
function update(){
  $('overall').classList.toggle('active',!flat)
  $('slice').classList.toggle('active',flat)
  $('amount').textContent=layer+' / '+$('level').max
  $('level').value=layer
  $('prev').disabled=layer===Number($('level').min)
  $('next').disabled=layer===Number($('level').max)
  document.querySelector('.hint span').hidden=flat
  document.querySelector('.hint span').style.display=flat?'none':'flex'
  const tally={}
  let total=0
  for(const {id,y,section} of blocks){
    if(moduleView && section!==moduleView) continue
    if(flat?y===layer-1:y<layer){
      tally[id]=(tally[id]||0)+1
      total++
    }
  }
  $('total').textContent=total.toLocaleString()
  $('total').parentElement.firstChild.nodeValue=flat?'本层方块':moduleView?'模块方块':layer===height?'方块总数':'已显示方块'
  counts=Object.entries(tally).sort((a,b)=>b[1]-a[1])
  $('rows').replaceChildren()
  for(const [id,count] of counts){
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML='<canvas width="80" height="80"></canvas>'+palette[id][0]+'<span>'+count+'</span>'
    icon(row.firstChild,id)
    $('rows').append(row)
  }
  draw()
}
function restore(){
  yaw=$('guide').hidden ? .61 : -.68
  pitch=$('guide').hidden ? .46 : .29
  if(!$('bench').hidden && $('guide').hidden) pitch=.85
  if(currentCalculator?.physical){
    yaw=moduleView==='screen'?.23:1.01
    pitch=moduleView==='screen'?.28:.72
  }else if(currentCalculator){
    yaw=.24
    pitch=.38
  }
  zoom=1
}
$('form').onsubmit=submitDesign
$('overall').onclick=()=>{flat=false;zoom=1;update()}
$('slice').onclick=()=>{flat=true;zoom=1;update()}
$('level').oninput=e=>{layer=Number(e.target.value);update()}
$('prev').onclick=()=>{layer--;update()}
$('next').onclick=()=>{layer++;update()}
$('reset').onclick=()=>{restore();draw()}
$('full').onclick=()=>$('stage').classList.toggle('expanded')
document.onkeydown=e=>{if(e.key==='Escape') $('stage').classList.remove('expanded')}
function scale(factor){
  zoom=Math.min(3,Math.max(.42,zoom*factor))
  draw()
}
$('plus').onclick=()=>scale(1.2)
$('minus').onclick=()=>scale(1/1.2)
scene.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0015))}
let drag
scene.onpointerdown=e=>{
  scene.setPointerCapture(e.pointerId)
  drag=e
}
scene.onpointermove=e=>{
  if(!drag||flat)return
  yaw-=(e.clientX-drag.clientX)*.009
  pitch=Math.max(.05,Math.min(1.54,pitch+(e.clientY-drag.clientY)*.008))
  drag=e
  draw()
}
scene.onlostpointercapture=()=>{drag=null}
new ResizeObserver(draw).observe(scene)
function openModal(title){
  $('modalTitle').textContent=title
  $('choices').replaceChildren()
  $('modal').showModal()
}
$('closeBtn').onclick=()=>$('modal').close()
$('historyBtn').onclick=()=>{
  openModal('历史记录')
  if(!recent.length) $('choices').textContent='生成后的建筑会保存在此浏览器中。'
  for(const entry of recent){
    const previous=entry.plan && !entry.plan.calculator && calculatorRequest(entry.text)
    if(previous) addButton('choices','升级为可计算的灯屏 · '+entry.text,()=>{
      $('modal').close()
      showCalculator(entry.text,previous)
    })
    const legacyFarm=entry.plan && !entry.plan.redstone && isCaneFarm(entry.text)
    if(legacyFarm){
      addButton('choices',entry.text+' · 打开 Java 红石蓝图',()=>{
        $('modal').close()
        showFarm(false)
      })
    }
    const label=legacyFarm?'旧外观草图 · '+entry.plan.name:entry.plan?entry.plan.name+' · '+entry.text:entry
    addButton('choices',label,()=>{
      $('modal').close()
      mode(Boolean(entry.plan),Boolean(entry.plan?.redstone))
      if(entry.plan?.calculator) return showCalculator(entry.text,entry.plan.calculator)
      if(entry.plan){
        $('promptText').value=entry.text
        try {
          display(entry.text,entry.plan.name,compile(entry.plan),entry.plan,false)
        } catch(error) {
          $('message').textContent='历史蓝图校验失败，保留了原描述，可重新生成。'+error.message
        }
      } else generate(entry,false)
      if(legacyFarm) $('message').textContent='旧草图缺少红石元件。点击生成建筑可加载 8 株农场蓝图。'
    })
  }
}
function materials(){
  return counts.map(([id,n])=>palette[id][0]+','+n).join('\n')
}
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(materials())
    $('message').textContent='已复制当前视图的材料清单'
  }catch{
    openModal('材料清单')
    $('choices').innerText=materials()
  }
}
function download(name,url){
  const link=document.createElement('a')
  link.href=url
  link.download=project+name
  link.click()
  $('modal').close()
}
function sheet(){
  const canvas=document.createElement('canvas')
  const columns=Math.ceil(Math.sqrt(height*depth/width))
  const unit=Math.min(18,Math.floor(8000/Math.max(columns*width,Math.ceil(height/columns)*depth)))
  const col=width*unit+38, row=depth*unit+58
  const ids=[...new Set(blocks.map(b=>b.id))]
  const margin=Math.max(250,Math.ceil(ids.length/6)*32+60)
  canvas.width=Math.max(1050,col*columns)
  canvas.height=row*Math.ceil(height/columns)+margin
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.font='16px sans-serif'
  ids.forEach((id,i)=>{
    const x=20+i%6*canvas.width/6,y=24+Math.floor(i/6)*32
    ctx.fillStyle=palette[id][1]
    ctx.fillRect(x,y-14,18,18)
    ctx.fillStyle='black'
    ctx.fillText(palette[id][0]+' × '+blocks.filter(b=>b.id===id).length,x+24,y)
  })
  if(!$('bench').hidden && $('guide').hidden){
    ctx.fillStyle='black'
    ctx.fillText('Java 1.21.1 · 上北下南，左西右东 · 箭头表示朝向，中继器与比较器指示输出，侦测器指示感应面',20,margin-56)
  }
  if(currentCalculator?.physical){
    ctx.fillText('纯红石整机，蓝排从北向南 0–9，橙排 9–0，每排仅开一个拉杆。第 2 层朝南与朝北的两个最外端输出比较器调为减法。',20,margin-32)
  }
  if(!$('guide').hidden){
    ctx.fillStyle='black'
    ctx.fillText('Java 1.21.1   上北下南 · 漏斗向左连接箱子 · 活塞推面和侦测器正面朝下方（南）· 红石粉铺在北侧石砖上',20,145)
    ctx.fillText('先围水槽再加水，泥巴上种甘蔗。封顶前手动叠至三格高，检查收割与入箱。',20,178)
  }
  const cells=occupiedCells()
  for(let i=0;i<height;i++){
    const x=20+i%columns*col,y=margin+Math.floor(i/columns)*row
    ctx.fillStyle='black'
    ctx.fillText(project+' · 第 '+(i+1)+' 层',x,y-12)
    ctx.strokeStyle='#ced5da'
    for(let a=0;a<width;a++) for(let b=0;b<depth;b++)ctx.strokeRect(x+a*unit,y+b*unit,unit,unit)
    for(const block of cells){
      if(block.y!==i)continue
      if(!$('bench').hidden){
        drawLayerBlock(ctx,{...block,active:false},x+block.x*unit,y+block.z*unit,unit-1)
        continue
      }
      ctx.fillStyle=palette[block.id][1]
      ctx.fillRect(x+block.x*unit,y+block.z*unit,unit-1,unit-1)
    }
  }
  download('-逐层蓝图.png',canvas.toDataURL())
}
$('save').onclick=()=>{
  openModal('导出蓝图')
  if(!$('bench').hidden){
    addButton('choices','Java 1.21.1 数据包 · ZIP',downloadPack)
    const usage=document.createElement('p')
    usage.textContent=currentCalculator?.physical?'在主世界预留 52 × 115 格空地与 16 格净高，站在中央。将 ZIP 放入 datapacks 后执行 /reload 和 /function workshop:build。机器在头顶 3 格处生成。':(currentCalculator?'每排仅开一个拉杆。拆除前执行 /function workshop:cleanup。':'')+'放入存档的 datapacks 文件夹。执行 /reload，然后在空地执行 /function workshop:build，装置将放在北侧。'
    $('choices').append(usage)
  }
  addButton('choices','全部楼层与材料 · PNG',sheet)
  addButton('choices','当前视图 · PNG',()=>download('.png',scene.toDataURL()))
  addButton('choices','当前视图材料清单 · CSV',()=>download('.csv','data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF材料,数量\n'+materials())))
}
$('externalAgent').onclick=openExternalAgent
generate(designs[3][3],false)
mode(localWorkshop)
if(useAgent) $('promptText').value=''
if(location.hash==='#java-farm') showFarm(false)
if(location.hash==='#redstone') showDemo()
if(location.pathname==='/computer'||location.hash==='#computer') showMachine()
if(location.pathname==='/calculator'||location.hash==='#calculator') showCalculator()
scene.onclick=inspectPart
window.addEventListener('hashchange',()=>{
  if(location.hash==='#computer'&&!running) showMachine()
  if(location.hash==='#calculator'&&!running) showCalculator()
  if(location.hash==='#redstone'&&!running) showDemo()
  if(location.hash==='#java-farm'&&!running) showFarm(false)
})
