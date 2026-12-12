// Eight southbound inputs at (5*i,1,0). The tens digit only needs the two
// right-hand bars of a "1". Every output passes through four repeaters.
const screenChannels = ['t','e','f','d','g','a','b','c']

function screenLayout(put) {
  const panel = new Map()
  function bar(segment, x, y, vertical, place=0) {
    for (let offset=-1; offset<=1; offset++) {
      const px=x+(vertical ? 0 : offset)
      const py=y+(vertical ? offset : 0)
      panel.set(px+','+py,{segment,place})
    }
  }

  function wire(x,y,z,facing) {
    put(x,y-1,z,'stone')
    if (facing) put(x,y,z,'repeater',facing,{delay:1})
    else put(x,y,z,'dust')
  }

  // Ascend in separated lanes. The horizontal turns cross at different
  // heights; never put a repeater on an ascending step.
  function rise(x,y) {
    wire(x,1,1,'south')
    for(let z=2;z<=10;z++) wire(x,Math.min(z-1,y),z)
    wire(x,y,11,'south')
  }

  // The last repeater powers the central lamp as a solid block. The two
  // adjacent lamps share that power. Corner cells separate different bars.
  function channel(segment, x, y, vertical) {
    const start=5*screenChannels.indexOf(segment)
    rise(start,y)
    const distance=Math.abs(x-start)
    const step=Math.sign(x-start)
    for(let i=0;i<=distance;i++){
      const facing=i===8 && distance>8 ? (step>0?'east':'west') : null
      wire(start+step*i,y,12,facing)
    }
    for(let z=13;z<=18;z++){
      wire(x,y,z,distance<=8 && z===15 ? 'south' : null)
    }
    wire(x,y,19,'south')
    bar(segment,x,y,vertical)
  }

  channel('a',18,9,false)
  channel('b',20,7,true)
  channel('c',20,3,true)
  channel('d',18,1,false)
  channel('e',16,3,true)
  channel('f',16,7,true)
  channel('g',18,5,false)

  // Fan out tens after crossing the lower-left lane. The upper branch
  // climbs before reaching the lower branch's column.
  rise(0,3)
  wire(0,3,12)
  wire(0,3,13)
  for(let x=0;x<=11;x++) wire(x,3,14,x===5?'east':null)
  for(let z=15;z<=18;z++){
    wire(11,3,z)
    wire(7,z-11,z)
  }
  for(let x=8;x<=11;x++) wire(x,7,18)
  wire(11,3,19,'south')
  wire(11,7,19,'south')
  bar('b',11,7,true,1)
  bar('c',11,3,true,1)

  for(let x=7;x<=22;x++){
    for(let y=0;y<=10;y++){
      const pixel=panel.get(x+','+y)
      const edge=x===7 || x===22 || y===0 || y===10
      if(pixel) put(x,y,20,'lamp',undefined,pixel)
      else put(x,y,20,edge?'dark':'black')
    }
  }
}

if (typeof module!=='undefined') module.exports={screenChannels,screenLayout}
