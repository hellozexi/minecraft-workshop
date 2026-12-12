// Local +z runs from the ROM to the screen. The input module is turned
// clockwise so that its low and high outputs drive opposite decoder arms.
function physicalCalculator(){
  const node=typeof module!=='undefined'
  const {adderLayout:input}=node?require('./arithmetic'): {adderLayout}
  const rom=node?require('./rom').placeROM:placeROM
  const masks=node?require('./calculator').digitMasks:digitMasks
  const screen=node?require('./physical-screen'):{screenLayout,screenChannels}
  const blocks=[]
  const occupied=new Set()
  let section='input'
  function put(x,y,z,id,facing,extra={}){
    const key=[x,y,z].join()
    if(occupied.has(key)) throw new Error('重叠 '+key)
    occupied.add(key)
    blocks.push({...extra,x,y,z,id,facing,section})
  }
  const center=-48
  const startX=-11
  const turn={east:'south',west:'north',north:'east',south:'west'}
  for(const b of input().blocks){
    put(startX+1-b.z,b.y,center+b.x-8,b.id,turn[b.facing],b)
  }
  section='decoder'
  const rowZ=n=>center+Math.sign(n-9)*(8+Math.abs(n-9)*4)
  function wire(x,z,id='dust',facing,extra){
    put(startX+x,0,z,'stone')
    put(startX+x,1,z,id,facing,extra)
  }
  function row(n){
    const z=rowZ(n)
    for(let x=5;x<9;x++) wire(x,z)
    wire(9,z,'repeater','east',{address:n})
  }
  // Let T[i] mean strength >= i. Each interval of two dust and two
  // comparators loses exactly one level. Select i when !T[i] OR T[i+1] is low.
  for(const sign of [-1,1]){
    const forward=sign>0?'south':'north'
    const back=sign>0?'north':'south'
    for(let t=sign>0?8:9;t<12;t++) wire(0,center+sign*t,'comparator',forward)
    for(let i=1;i<=9;i++){
      const n=9+i*sign
      const z=rowZ(n)
      wire(0,z)
      if(i!==9){
        wire(0,z+sign)
        wire(0,z+2*sign,'comparator',forward)
        wire(0,z+3*sign,'comparator',forward)
      }
      wire(1,z,'repeater','east')
      wire(2,z,'blue')
      put(startX+2,2,z,'torch')
      put(startX+3,1,z,'stone')
      put(startX+3,2,z,'dust')
      wire(4,z)
      row(n)
      // Branch the non-inverted threshold back to the preceding row.
      wire(2,z-sign,'repeater',back)
      for(let x=2;x<=5;x++) wire(x,z-2*sign)
      const length=i===1?12:4
      for(let k=3;k<length;k++){
        if(k===6) wire(5,z-k*sign,'repeater',back)
        else wire(5,z-k*sign)
      }
    }
  }
  row(9)
  section='rom'
  rom(put,screen.screenChannels,masks,rowZ)
  section='screen'
  screen.screenLayout((x,y,z,...args)=>put(x,y+3,z,...args))
  const minX=Math.min(...blocks.map(b=>b.x))
  const minZ=Math.min(...blocks.map(b=>b.z))
  for(const b of blocks){
    b.x-=minX
    b.z-=minZ
  }
  return blocks
}


// Only the two banks are inputs. Read the visible digits back from the
// lamps reached by the network, independently of the requested sum.
function runMachine(blocks,a,b,tick=64){
  const simulate=typeof module==='undefined'?simulateCircuit:require('./circuit').simulateCircuit
  const masks=typeof module==='undefined'?digitMasks:require('./calculator').digitMasks
  const inputs=new Set()
  blocks.forEach((cell,i)=>{
    if(!cell.bank) return
    cell.selected=cell.digit===(cell.bank==='A'?a:b)
    if(cell.selected) inputs.add(i)
  })
  const strengths=new Map()
  const active=simulate(blocks,inputs,tick,strengths)
  const segments=[new Set(),new Set()]
  const rows=[]
  blocks.forEach((cell,i)=>{
    cell.active=active.has(i)
    cell.strength=strengths.get(i)
    if(cell.active && cell.segment) segments[cell.place].add(cell.segment)
    if(cell.address!==undefined && !cell.active) rows.push(cell.address)
  })
  const digits=segments.map(set=>masks.indexOf([...set].sort().join('')))
  const valid=digits[0]>=0 && (!segments[1].size || digits[1]===1)
  return {rows,reading:valid?(segments[1].size?10:0)+digits[0]:null}
}

if(typeof module!=='undefined') module.exports={physicalCalculator,runMachine}
