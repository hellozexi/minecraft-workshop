const palette = {
  lever:['拉杆','#996635'], button:['石头按钮','#7e91a8'], plate:['石质压力板','#a7aabb'],
  torch:['红石火把','#ce2620'], repeater:['红石中继器','#e2c5b2'], comparator:['红石比较器','#dcb4bd'],
  sticky:['黏性活塞','#96bd57'], lamp:['红石灯','#8c4c25'], dispenser:['发射器','#747e8a'],
  dropper:['投掷器','#8b92a5'], target:['标靶','#f4dda8'], sensor:['幽匿感测体','#166876'],
  rail:['铁轨','#ae865b'], poweredRail:['动力铁轨','#d8a329'], slime:['黏液块','#8dd85d'],
  honey:['蜂蜜块','#f6ac23'], redstoneBlock:['红石块','#da1028'], note:['音符盒','#985330'],
  furnace:['熔炉','#74726e'], barrel:['木桶','#ba793d'], trapdoor:['橡木活板门','#ac7537'],
  door:['橡木门','#cd9653'], bell:['钟','#ffcd46'],
  chest:['箱子','#ce8226'], hopper:['漏斗','#555767'], mud:['泥巴','#493837'],
  observer:['侦测器','#878d96'], piston:['活塞','#c5a268'], dust:['红石粉','#bd1421'],
  clear:['玻璃','#b0e6f4'], cane:['甘蔗','#88c947'],
  gold:['金块','#ffc52e'], copper:['铜块','#cb754d'], quartz:['石英块','#eee9df'],
  brick:['红砖块','#b25d46'], obsidian:['黑曜石','#312343'], snow:['雪块','#f2faff'],
  sand:['沙子','#e5ce94'], iron:['铁块','#c6ccce'], purple:['紫色混凝土','#9144b8'],
  orange:['橙色混凝土','#eb7924'], black:['黑色混凝土','#252631'], gray:['灰色混凝土','#676c72'],
  emerald:['绿宝石块','#13bc75'], bookshelf:['书架','#b6793d'], lantern:['灯笼','#ff961f'],
  grass:['草方块','#83bd46'], dirt:['泥土','#99653e'], stone:['石砖','#97979a'],
  path:['土径','#e6b269'], wood:['云杉原木','#79452b'], plank:['橡木木板','#c88948'],
  cream:['平滑砂岩','#ffe1ad'], red:['红陶瓦','#dc4931'], blue:['蓝陶瓦','#427adc'],
  green:['绿陶瓦','#309273'], dark:['深板岩','#434054'], glass:['淡蓝色玻璃','#88d5eb'],
  light:['荧石','#ffbd42'], leaf:['橡树树叶','#60a337'], bush:['杜鹃花丛','#48974a'],
  flower:['红色混凝土','#fb3751'], yellow:['黄色混凝土','#ffda42'], water:['水','#409eda'],
  white:['白色混凝土','#fffaf2'], pink:['粉色混凝土','#fa92b4']
}
const componentHeight = {
  dust:.035, lever:.4, button:.18, plate:.08, torch:.72, repeater:.23, comparator:.23,
  sensor:.55, rail:.08, poweredRail:.08, trapdoor:.18, bell:.8
}
const textures = new Map()
function texture(id,side,active=false) {
  const key=id+side+(active?'on':'')
  if(textures.has(key)) return textures.get(key)
  const tile=document.createElement('canvas')
  tile.width=tile.height=8
  const ctx=tile.getContext('2d')
  let seed=121
  function noise(){
    seed=seed*16807%2147483647
    return seed/2147483647
  }
  for(let x=0;x<8;x++) for(let y=0;y<8;y++){
    const dirt=id==='grass' && side && y>1+noise()*2
    ctx.fillStyle=palette[dirt?'dirt':id][1]
    ctx.fillRect(x,y,1,1)
    let shade=(noise()-.5)*(['leaf','grass','bush','dirt','light'].includes(id)?.38:.14)
    if(id==='wood') shade+=side?Math.sin(x*4)*.13:.14
    if(id==='plank' && y%4===3) shade-=.22
    if(id==='stone' && (y%4===3 || x===(y<4?2:6))) shade-=.16
    if(id==='glass' && (x+y)%6<2) shade+=.48
    if(y===7 || x===7) shade-=.06
    ctx.fillStyle=shade>0?'rgba(255,255,230,'+shade+')':'rgba(39,16,22,'+(-shade)+')'
    ctx.fillRect(x,y,1,1)
  }
  ctx.fillStyle=['#fff2ba12','#38183046','#5d262510'][side]
  ctx.fillRect(0,0,8,8)
  function rect(color,x,y,w,h){
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  if(id==='observer'&&side===2){
    rect('#343639',1,2,2,2)
    rect('#343639',5,2,2,2)
    rect('#444649',2,6,4,1)
  }
  if(id==='piston'||id==='sticky'){
    if(side===2){
      rect('#805332',0,2,8,1)
      rect('#805332',0,5,8,1)
      if(id==='sticky') rect('#78b746',1,1,6,6)
      for(const x of [0,6]) for(const y of [0,6]) rect('#6a7078',x,y,2,2)
    }else rect('#656065',0,0,side?6:8,side?8:6)
  }
  if(id==='hopper'){
    rect('#292e39',0,3,8,1)
    rect('#292e39',2,5,4,3)
  }
  if(id==='chest'&&side){
    rect('#4a321f',0,2,8,1)
    if(side===2)rect('#e8ebea',3,1,2,3)
  }
  if(id==='cane'&&side){
    for(const x of [1,4,7]) rect('#c7ed69',x,0,1,8)
    rect('#547924',0,5,8,1)
  }
  if(id==='clear'){
    ctx.clearRect(0,0,8,8)
    rect('#abedff22',0,0,8,8)
    rect('#ffffff48',0,0,8,1)
    rect('#ffffff48',0,0,1,8)
  }
  const red=active?'#ff5324':'#871328'
  switch(id){
    case 'lever':
    case 'button':
    case 'plate':
      rect('#4b5361',0,6,8,2)
      rect('#bac1c2',1,1,6,5)
      if(id==='button') rect(active?'#fc4227':'#586476',2,2,4,3)
      if(id==='lever'){
        rect('#43372a',3,3,2,3)
        rect('#956132',active?4:2,1,2,3)
        rect(red,active?5:1,0,2,2)
      }
      break
    case 'torch':
      rect('#713e24',0,0,8,8)
      rect(red,0,0,8,side?3:8)
      rect(active?'#fff6a1':'#eb503c',2,0,4,side?2:6)
      break
    case 'repeater':
    case 'comparator':
      rect('#8e8286',0,6,8,2)
      rect(red,3,1,2,2)
      if(id==='repeater'){
        rect(red,3,3,2,4)
        rect('#532e2e',2,5,4,2)
      }else{
        rect(red,1,5,2,2)
        rect(red,5,5,2,2)
      }
      break
    case 'lamp':
      rect('#502d25',0,0,8,8)
      for(const x of [1,4]) for(const y of [1,4]){
        rect(active?'#ffdc67':'#734635',x,y,3,3)
        rect(active?'#fff6c2':'#452925',x,y,2,2)
      }
      break
    case 'dispenser':
    case 'dropper':
    case 'furnace':
      if(side===2){
        rect('#474b51',1,1,6,6)
        rect('#22242b',2,2,4,id==='dropper'?2:4)
        if(id==='furnace') rect('#918e8c',0,3,8,2)
        if(id==='dropper') rect('#9fa6b0',2,5,4,1)
      }
      break
    case 'target':
      rect('#b93535',1,1,6,6)
      rect('#f9e1b8',2,2,4,4)
      rect('#d23631',3,3,2,2)
      break
    case 'sensor':
      rect('#102e46',1,1,6,6)
      for(const x of [0,6]) rect('#45dccd',x,0,2,4)
      rect('#4ba4b2',3,4,2,2)
      break
    case 'poweredRail':
    case 'rail':
      rect('#5c442f',0,1,8,2)
      rect('#5c442f',0,5,8,2)
      for(const x of [1,6]) rect(id==='rail'?'#e8ece7':'#ffd450',x,0,1,8)
      if(id==='poweredRail') rect(red,3,0,2,8)
      break
    case 'slime':
    case 'honey':
    case 'redstoneBlock':
      rect('#ffffff56',1,1,6,1)
      rect('#ffffff56',1,2,1,3)
      rect('#47223642',1,6,6,1)
      break
    case 'note':
      for(let x=0;x<8;x+=2) for(let y=x%4/2;y<8;y+=2) rect('#563325',x,y,1,1)
      break
    case 'barrel':
      rect('#44403d',0,1,8,1)
      rect('#44403d',0,6,8,1)
      break
    case 'door':
    case 'trapdoor':
      for(const x of [1,5]) for(const y of [1,5]) rect('#70451e',x,y,2,2)
      rect('#e2bc5f',6,4,2,1)
      break
    case 'bell':
      rect('#543e31',0,0,8,2)
      rect('#9a6222',1,6,6,1)
      rect('#ffefad',2,2,1,3)
      break
  }
  if(active){
    rect(id==='dust'?'#ff3920':'#ffbb3545',0,0,8,8)
    rect('#ffed82',0,0,8,1)
    rect('#ff8d25',0,7,8,1)
  }
  textures.set(key,tile)
  return tile
}
function face(ctx,id,side,x,y,u,v,shadow=false,active=false){
  const length=Math.hypot(...u)*Math.hypot(...v)
  if(length<.01) return
  ctx.setTransform(u[0],u[1],v[0],v[1],x,y)
  const bleed=.55/Math.sqrt(length)
  ctx.drawImage(texture(id,side,active),-bleed,-bleed,1+2*bleed,1+2*bleed)
  if(shadow){
    ctx.fillStyle='#24172b35'
    ctx.fillRect(0,0,1,1)
  }
}
function icon(canvas,id){
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=false
  face(ctx,id,0,40,2,[36,18],[-36,18])
  face(ctx,id,2,4,20,[36,18],[0,39])
  face(ctx,id,1,40,38,[36,-18],[0,39])
}
const scene=document.querySelector('#scene')
let yaw=.61, pitch=.46, zoom=1, flat=false, layer=1, blocks=[], width, depth, height
// The upper half occupies a grid cell but costs no extra item.
function occupiedCells(){
  const doors=blocks.filter(b=>b.id==='door')
  return doors.length ? blocks.concat(doors.map(b=>({...b,y:b.y+1}))) : blocks
}
let moduleView=''
let layerGrid
function blockAt(event){
  if(!flat || !layerGrid) return null
  const rect=scene.getBoundingClientRect()
  const {left,top,unit}=layerGrid
  const x=Math.floor(((event.clientX-rect.left)*scene.width/rect.width-left)/unit)
  const z=Math.floor(((event.clientY-rect.top)*scene.height/rect.height-top)/unit)
  return occupiedCells().find(b=>b.x===x && b.z===z && b.y===layer-1 && (!moduleView || b.section===moduleView)) || null
}
const arrowAngles={east:0,south:Math.PI/2,west:Math.PI,north:-Math.PI/2}
// The caller sets a unit-square transform oriented along +X and +Z.
function markDirection(ctx,block){
  if(!block.facing || block.id==='lever' || block.id==='button') return
  ctx.save()
  ctx.translate(.5,.5)
  ctx.scale(.68,.68)
  ctx.fillStyle=block.active?'#fffd82':'white'
  ctx.strokeStyle='#172534'
  ctx.lineWidth=.06
  ctx.lineJoin='round'
  ctx.beginPath()
  if(block.facing==='up'||block.facing==='down'){
    ctx.arc(0,0,.30,0,Math.PI*2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    if(block.facing==='up'){
      ctx.arc(0,0,.08,0,Math.PI*2)
      ctx.fillStyle=ctx.strokeStyle
      ctx.fill()
    }else{
      ctx.moveTo(-.12,-.12)
      ctx.lineTo(.12,.12)
      ctx.moveTo(-.12,.12)
      ctx.lineTo(.12,-.12)
    }
  }else{
    ctx.rotate(arrowAngles[block.facing]||0)
    ctx.moveTo(-.31,-.09)
    ctx.lineTo(.04,-.09)
    ctx.lineTo(.04,-.24)
    ctx.lineTo(.35,0)
    ctx.lineTo(.04,.24)
    ctx.lineTo(.04,.09)
    ctx.lineTo(-.31,.09)
    ctx.closePath()
    ctx.fill()
  }
  ctx.stroke()
  ctx.restore()
}
function drawLayerBlock(ctx,block,x,y,size){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  const id=block.id==='clear'?'glass':block.id
  ctx.drawImage(texture(id,0,block.active),0,0,1,1)
  if(block.active){
    ctx.strokeStyle='#ffef58'
    ctx.lineWidth=.075
    ctx.strokeRect(.04,.04,.92,.92)
  }
  markDirection(ctx,block)
  ctx.restore()
}
function sky(ctx,w,h){
  ctx.fillStyle='#ffffff88'
  for(const [x,y,s] of [[.08,.26,1],[.72,.16,.78],[.94,.37,1.2],[.27,.1,.46]]){
    const unit=Math.min(w,h)*s*.024
    for(const [a,b,c,d] of [[-5,0,10,1],[-3,-1,6,1],[-2,-2,3,1],[5,0,2,.5]]){
      ctx.fillRect(w*x+a*unit,h*y+b*unit,c*unit,d*unit)
    }
  }
  const fade=ctx.createLinearGradient(0,h*.42,0,h)
  fade.addColorStop(0,'#ffffff00')
  fade.addColorStop(1,'#ffffffab')
  ctx.strokeStyle=fade
  ctx.beginPath()
  for(let x=-h*2;x<w+h*2;x+=w/16){
    for(const slope of [-1,1]){
      ctx.moveTo(x,0)
      ctx.lineTo(x+slope*h*1.85,h)
    }
  }
  ctx.stroke()
}
function draw(){
  if(!blocks.length) return
  const cells=moduleView?blocks.filter(b=>b.section===moduleView):occupiedCells()
  const minX=moduleView?Math.min(...cells.map(b=>b.x)):0
  const minZ=moduleView?Math.min(...cells.map(b=>b.z)):0
  const spanX=moduleView?Math.max(...cells.map(b=>b.x))-minX+1:width
  const spanZ=moduleView?Math.max(...cells.map(b=>b.z))-minZ+1:depth
  const ratio=Math.min(devicePixelRatio,2)
  const w=scene.width=scene.clientWidth*ratio,h=scene.height=scene.clientHeight*ratio
  const ctx=scene.getContext('2d')
  ctx.imageSmoothingEnabled=false
  const mobile=scene.clientWidth<=800 && innerWidth<=800
  const top=(mobile?62:80)*ratio,bottom=(mobile?67:125)*ratio
  const centerY=(h+top-bottom)/2
  if(flat){
    ctx.fillStyle='#e6f2f7'
    ctx.fillRect(0,0,w,h)
    const unit=Math.min(w*.86/spanX,(h-top-bottom)/spanZ)*zoom
    layerGrid={left:(w-spanX*unit)/2-minX*unit,top:centerY-spanZ*unit/2-minZ*unit,unit}
    ctx.translate(layerGrid.left,layerGrid.top)
    ctx.strokeStyle='#94adbd88'
    for(let x=minX;x<minX+spanX;x++) for(let z=minZ;z<minZ+spanZ;z++) ctx.strokeRect(x*unit,z*unit,unit,unit)
    for(const b of cells){
      if(b.y===layer-1) drawLayerBlock(ctx,b,b.x*unit,b.z*unit,Math.max(unit*.75,unit-1))
    }
    return
  }
  sky(ctx,w,h)
  const sin=Math.sin(yaw), cos=Math.cos(yaw), rise=Math.sin(pitch), vertical=Math.cos(pitch)
  const sx=Math.sign(sin)||1,sz=Math.sign(cos)||1
  const visible=cells.filter(b=>b.y<layer)
  const occupied=new Set(visible.filter(b=>b.id!=='clear'&&!componentHeight[b.id]).map(b=>b.x+128*b.z+16384*b.y))
  const wiring=new Set(visible.filter(b=>b.id==='dust'||b.id==='lever'||b.id==='repeater'||b.id==='comparator'||b.id==='lamp'||b.id==='button'||b.id==='redstoneBlock'||b.id==='plate'||b.id==='torch').map(b=>b.x+128*b.z+16384*b.y))
  let min=Infinity,max=-Infinity
  for(const b of cells){
    b.u=(b.x-minX-(spanX-1)/2)*cos-(b.z-minZ-(spanZ-1)/2)*sin
    b.v=((b.x-minX-(spanX-1)/2)*sin+(b.z-minZ-(spanZ-1)/2)*cos)*rise-b.y*vertical
    min=Math.min(min,b.v)
    max=Math.max(max,b.v)
  }
  const unit=zoom*Math.min(w*.84/(spanX*Math.abs(cos)+spanZ*Math.abs(sin)),(h-top-bottom)/(max-min+2))
  const origin=centerY-(max+min)*unit/2
  ctx.save()
  ctx.translate(w/2,origin+unit*2)
  ctx.transform(cos,sin*rise,-sin,cos*rise,0,0)
  ctx.scale(unit*spanX*.69,unit*spanZ*.69)
  const shadow=ctx.createRadialGradient(0,0,.1,0,0,1)
  shadow.addColorStop(0,'#25476988')
  shadow.addColorStop(1,'#34598000')
  ctx.fillStyle=shadow
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
  const dx=[unit*cos*sx,unit*sin*rise*sx], dz=[-unit*sin*sz,unit*cos*rise*sz],down=[0,unit*vertical]
  visible.sort((a,b)=>(a.x-b.x)*sx+(a.z-b.z)*sz+a.y-b.y)
  for(const b of visible){
    const k=b.x+128*b.z+16384*b.y
    const x=w/2+b.u*unit-(dx[0]+dz[0])/2
    const fraction=componentHeight[b.id]||1
    const sideHeight=fraction===1?down:[0,down[1]*fraction]
    const y=origin+b.v*unit-(dx[1]+dz[1]+down[1])/2+down[1]*(1-fraction)
    if(b.id==='dust'){
      ctx.setTransform(...dx,...dz,x,y)
      const alongX=wiring.has(k+1)||wiring.has(k-1)
      const alongZ=wiring.has(k+128)||wiring.has(k-128)
      ctx.fillStyle=b.active?'#ff3119':'#a31224'
      ctx.fillRect(.33,.33,.34,.34)
      if(alongX||!alongZ){
        const start=alongZ&&!wiring.has(k-sx)?.5:0
        const end=alongZ&&!wiring.has(k+sx)?.5:1
        ctx.fillRect(start,.37,end-start,.26)
      }
      if(alongZ){
        const start=alongX&&!wiring.has(k-128*sz)?.5:0
        const end=alongX&&!wiring.has(k+128*sz)?.5:1
        ctx.fillRect(.37,start,.26,end-start)
      }
      if(b.active){
        ctx.fillStyle='#fff38a'
        ctx.fillRect(.39,.39,.22,.22)
      }
      continue
    }
    if(fraction<1||!occupied.has(k+16384)){
      face(ctx,b.id,0,x,y,dx,dz,occupied.has(k+16384-sx)||occupied.has(k+16384-128*sz),b.active)
      if(b.facing){
        ctx.translate(.5,.5)
        ctx.scale(sx,sz)
        ctx.translate(-.5,-.5)
        markDirection(ctx,b)
      }
    }
    const frontX=b.facing===(sx===1?'east':'west')
    const frontZ=b.facing?b.facing===(sz===1?'south':'north'):sz===1
    if(!occupied.has(k+sx)) face(ctx,b.id,frontX?2:1,x+dx[0],y+dx[1],dz,sideHeight,occupied.has(k+sx+16384),b.active)
    if(!occupied.has(k+128*sz)) face(ctx,b.id,!b.facing||frontZ?2:1,x+dz[0],y+dz[1],dx,sideHeight,occupied.has(k+128*sz+16384),b.active)
  }
}
