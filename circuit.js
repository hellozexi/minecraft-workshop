// Signal preview only. Coordinates are independent of the camera and layer filter.
const { checkCircuit, simulateCircuit } = (() => {
  const offsets = {
    north:[0,0,-1], south:[0,0,1], west:[-1,0,0], east:[1,0,0],
    down:[0,-1,0], up:[0,1,0]
  }
  const reverse = {north:'south',south:'north',west:'east',east:'west',down:'up',up:'down'}
  const horizontal = ['north','south','west','east']
  const directions = Object.keys(offsets)
  const triggers = new Set(['lever','plate','button','observer','sensor','target','redstoneBlock'])
  const gates = new Set(['torch','repeater','comparator'])
  const loads = new Set(['lamp','piston','sticky','dispenser','dropper','hopper','poweredRail','note','trapdoor','door','bell'])
  const floorParts = new Set(['lever','button','plate','torch','dust','repeater','comparator','rail','poweredRail'])
  const nonSolid = new Set([...floorParts,'air','chest','hopper','water','bush','cane','lantern','sensor','door','trapdoor','bell'])
  const insulators = new Set([...nonSolid,'light','glass','clear','leaf','slime','honey','piston','sticky','observer'])

  function network(blocks) {
    const cells = new Map()
    const sources = [], timers = [], wires = [], sinks = []
    blocks.forEach(({x,y,z,id},i)=>{
      cells.set([x,y,z].join(),i)
      if(triggers.has(id)) sources.push(i)
      if(gates.has(id)) timers.push(i)
      if(id==='dust') wires.push(i)
      if(loads.has(id)) sinks.push(i)
    })
    function neighbor(i,dir,dy=0) {
      const {x,y,z}=blocks[i]
      const [dx,up,dz]=offsets[dir]
      return cells.get([x+dx,y+up+dy,z+dz].join())
    }
    const id = i=>blocks[i]?.id
    const solid = i=>i!==undefined && !insulators.has(id(i))
    const edges = new Map()
    function link(i,j,dir,loss=0) {
      if(j===undefined || i===j) return
      const kind=id(j)
      let side=false
      if(kind==='repeater' || kind==='comparator'){
        const facing=blocks[j].facing || 'south'
        if(dir!==facing){
          if(kind!=='comparator' || !horizontal.includes(dir) || dir===reverse[facing]) return
          side=true
        }
      }else if(kind==='torch'){
        if(dir!=='up') return
      }else if(kind!=='dust' && !loads.has(kind)) return
      edges.get(i).push({j,loss,side})
    }

    // Strongly powered blocks can feed dust. Weakly powered blocks only feed components.
    function power(i,dir,strong) {
      const j=neighbor(i,dir)
      link(i,j,dir)
      if(!solid(j)) return
      for(const out of directions){
        const k=neighbor(j,out)
        if(strong || id(k)!=='dust') link(i,k,out)
      }
    }

    for(const i of [...sources,...timers,...wires]){
      const {id:kind,facing='south'}=blocks[i]
      edges.set(i,[])
      if(kind==='repeater' || kind==='comparator' || kind==='observer'){
        const out=kind==='observer'?reverse[facing]:facing
        if(directions.includes(out)) power(i,out,true)
        continue
      }
      if(kind!=='dust'){
        for(const dir of directions){
          if(kind==='torch' && dir==='down') continue
          const strong=kind==='torch'?dir==='up':dir==='down'
          if(strong) power(i,dir,true)
          else link(i,neighbor(i,dir),dir)
        }
        continue
      }
      const arms=[]
      for(const dir of horizontal){
        const adjacent=neighbor(i,dir)
        let wire=adjacent
        if(solid(adjacent) && !solid(neighbor(i,'up'))) wire=neighbor(i,dir,1)
        else if(adjacent===undefined) wire=neighbor(i,dir,-1)
        if(id(wire)==='dust'){
          link(i,wire,dir,1)
          arms.push(dir)
        }else if(triggers.has(id(adjacent)) || gates.has(id(adjacent))){
          arms.push(dir)
        }
      }
      if(arms.length===1) arms.push(reverse[arms[0]])
      for(const dir of arms.length?arms:horizontal){
        if(id(neighbor(i,dir))!=='dust') power(i,dir,false)
      }
      power(i,'down',false)
    }
    return {sources,timers,sinks,wires,edges,neighbor,id}
  }

  function checkCircuit(blocks) {
    const {sources,timers,sinks,wires,edges,neighbor,id}=network(blocks)
    const warnings=[]
    const ids=new Set(blocks.map(b=>b.id))
    const unsupported=blocks.filter((block,i)=>{
      if(!floorParts.has(block.id)) return false
      const below=neighbor(i,'down')
      return below===undefined || nonSolid.has(id(below))
    })
    if(unsupported.length){
      const {x,y,z}=unsupported[0]
      warnings.push('检查：'+unsupported.length+' 处元件缺少底部支撑，首处坐标 ('+[x,y,z].join(', ')+')')
    }
    const containers=['chest','hopper','furnace','barrel','dispenser','dropper']
    const origins=timers.filter(i=>id(i)==='torch' ||
      (id(i)==='comparator' && containers.includes(id(neighbor(i,reverse[blocks[i].facing || 'south'])))))
    const queue=[...sources,...origins]
    if(!queue.length && (wires.length || timers.length || sinks.some(i=>id(i)!=='hopper'))) warnings.push('检查：缺少可触发的信号源')
    const reachable=new Uint8Array(blocks.length)
    for(const i of queue) reachable[i]=15
    for(let n=0;n<queue.length;n++){
      const i=queue[n]
      for(const {j,loss,side} of edges.get(i)||[]){
        if(side) continue
        const level=gates.has(id(j))?15:reachable[i]-loss
        if(level<=reachable[j]) continue
        reachable[j]=level
        if(edges.has(j)) queue.push(j)
      }
    }
    const missing=[...timers,...wires,...sinks].filter(i=>id(i)!=='hopper' && !reachable[i])
    if(missing.length) warnings.push('检查：'+missing.length+' 处线路或输出未连接到可识别的信号源，请检查朝向、间距和信号衰减')
    if(ids.has('piston')||ids.has('sticky')) warnings.push('活塞仅显示供电，推拉、准连接与方块更新需在游戏内测试')
    if(ids.has('observer')||ids.has('sensor')) warnings.push('侦测信号需手动触发，未模拟环境变化')
    if(containers.some(kind=>ids.has(kind))) warnings.push('未模拟物品流动与容器信号')
    if(ids.has('poweredRail')||ids.has('rail')) warnings.push('未模拟矿车运动和连续铁轨传电')
    return warnings
  }

  function simulateCircuit(blocks,inputs=new Set(),ticks=0,strengths) {
    const {sources,timers,edges,id}=network(blocks)
    const horizon=Math.max(0,Math.min(64,Math.floor(ticks)||0))
    const outputs=new Uint8Array(blocks.length)
    const power=new Uint8Array(blocks.length)
    const sidePower=new Uint8Array(blocks.length)
    const events=Array.from({length:horizon+1},()=>[])
    const pulse={button:10,observer:1,sensor:15,target:10}
    for(const i of timers) if(id(i)==='torch') outputs[i]=15
    // Direct circuits do not need intermediate time steps.
    for(let tick=timers.length?0:horizon;tick<=horizon;tick++){
      for(const [i,strength] of events[tick]) outputs[i]=strength
      power.fill(0)
      sidePower.fill(0)
      const queue=[]
      for(const i of sources){
        if(id(i)==='redstoneBlock' || (inputs.has(i) && tick<(pulse[id(i)]??Infinity))){
          power[i]=15
          queue.push(i)
        }
      }
      for(const i of timers) if(outputs[i]) queue.push(i)
      for(let n=0;n<queue.length;n++){
        const i=queue[n]
        const level=gates.has(id(i))?outputs[i]:power[i]
        for(const {j,loss,side} of edges.get(i)){
          const next=level-loss
          const destination=side?sidePower:power
          if(next<=destination[j]) continue
          destination[j]=next
          if(id(j)==='dust') queue.push(j)
        }
      }
      for(const i of timers){
        const part=blocks[i]
        const delay=part.id==='repeater'?Math.max(1,Math.min(4,Number(part.delay)||1)):1
        let value=power[i]?15:0
        if(part.id==='torch') value=power[i]?0:15
        if(part.id==='comparator'){
          if(part.mode==='subtract') value=Math.max(0,power[i]-sidePower[i])
          else value=power[i]>=sidePower[i]?power[i]:0
        }
        if(tick+delay<=horizon) events[tick+delay].push([i,value])
        power[i]=outputs[i]
      }
    }
    const active=new Set()
    strengths?.clear()
    power.forEach((value,i)=>{
      if(value) active.add(i)
      if(strengths) strengths.set(i,value)
    })
    return active
  }
  return {checkCircuit,simulateCircuit}
})()

if(typeof module!=='undefined') module.exports={checkCircuit,simulateCircuit}
