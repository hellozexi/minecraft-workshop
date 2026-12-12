// Java 1.21.1. Read the real subtract comparators, then decode their
// complementary strengths into a decimal lamp display at the build origin.
function screenFiles(blocks, high, low, masks) {
  const build = typeof module==='undefined' ? javaFunction : require('./export.js').javaFunction
  const width = 1 + Math.max(...blocks.map(b=>b.x))
  const depth = 1 + Math.max(...blocks.map(b=>b.z))
  const marker = 'type=minecraft:marker,tag=workshop.decimal'
  const position = ({x,y,z}) => '~'+x+' ~'+y+' ~'+z
  const origin = position({x:-Math.floor(width/2),y:0,z:-depth-1})
  const devices = new Map(blocks.map(b=>[position(b),b]))
  const lamps = blocks.filter(b=>b.id==='lamp' && b.segment)
  const levers = blocks.filter(b=>b.id==='lever' && b.bank)
  const driver = b=>position({...b,z:b.z-1})
  if ([high,low].some(point=>devices.get(position(point))?.id!=='comparator')) {
    throw new Error('屏幕缺少比较器输出')
  }
  for (const bank of ['A','B']) {
    const row=levers.filter(b=>b.bank===bank)
    if (row.length!==10 || !row.every(b=>Number.isInteger(b.digit) && b.digit>=0 && b.digit<=9)
        || new Set(row.map(b=>b.digit)).size!==10) {
      throw new Error('每排需要 0–9 共十个拉杆')
    }
  }
  if (!lamps.length || lamps.some(b=>b.z<1 || devices.has(driver(b)))) {
    throw new Error('请在每个显示灯后方预留一格空位')
  }

  const functions = []
  function add(name,lines) {
    functions.push(['data/workshop/function/'+name+'.mcfunction',lines.join('\n')+'\n'])
  }
  const tags = ['load','tick'].map(name=>[
    'data/minecraft/tags/function/'+name+'.json',
    JSON.stringify({values:['workshop:'+name]})
  ])
  add('build', [
    build(blocks).trimEnd(),
    'execute positioned '+origin+' run kill @e['+marker+',distance=..0.01]',
    'summon minecraft:marker '+origin+' {Tags:["workshop.decimal"]}'
  ])
  add('load', ['a','b','high','low','value','last','on'].map(
    key=>'scoreboard objectives add ws_calc_'+key+' dummy'
  ))
  add('tick', ['execute as @e['+marker+'] at @s run function workshop:read'])
  const read = []
  // Defer refresh if a chunk of the installation has unloaded.
  for (const x of [0,width-1]) {
    for (const z of [0,depth-1]) {
      read.push('execute unless loaded '+position({x,y:0,z})+' run return 0')
    }
  }
  read.push('scoreboard players set @s ws_calc_a 0','scoreboard players set @s ws_calc_b 0')
  for (const b of levers) {
    read.push('execute if block '+position(b)+' minecraft:lever[powered=true] run scoreboard players add @s ws_calc_'+b.bank.toLowerCase()+' 1')
  }
  // -1 represents a blank display. Empty/multiple selections never show 9.
  read.push(
    'scoreboard players set @s ws_calc_value -1',
    'execute if score @s ws_calc_a matches 1 if score @s ws_calc_b matches 1 if block '+position(high)+' minecraft:comparator if block '+position(low)+' minecraft:comparator run function workshop:decode',
    'execute unless score @s ws_calc_last = @s ws_calc_value run function workshop:display'
  )
  add('read',read)
  add('decode',[
    'execute store result score @s ws_calc_high run data get block '+position(high)+' OutputSignal',
    'execute store result score @s ws_calc_low run data get block '+position(low)+' OutputSignal',
    'scoreboard players set @s ws_calc_value 9',
    'scoreboard players operation @s ws_calc_value += @s ws_calc_high',
    'scoreboard players operation @s ws_calc_value -= @s ws_calc_low'
  ])

  const display = []
  for (const place of [0,1]) {
    for (const segment of 'abcdefg') {
      const pixels=lamps.filter(b=>b.place===place && b.segment===segment)
      if (!pixels.length) continue
      display.push('scoreboard players set @s ws_calc_on 0')
      for (let n=0;n<=18;n++) {
        if (place===1 && n<10) continue
        const digit=place===1 ? 1 : n%10
        if (masks[digit].includes(segment)) {
          display.push('execute if score @s ws_calc_value matches '+n+' run scoreboard players set @s ws_calc_on 1')
        }
      }
      for (const pixel of pixels) {
        const guard='execute if block '+position(pixel)+' minecraft:redstone_lamp if score @s ws_calc_on matches '
        const behind=driver(pixel)
        display.push(
          guard+'1 if block '+behind+' minecraft:air run setblock '+behind+' minecraft:redstone_block keep',
          guard+'0 if block '+behind+' minecraft:redstone_block run setblock '+behind+' minecraft:air'
        )
      }
    }
  }
  display.push('scoreboard players operation @s ws_calc_last = @s ws_calc_value')
  add('display',display)
  add('cleanup',['execute as @e['+marker+',sort=nearest,distance=..48,limit=1] at @s run function workshop:detach'])
  add('detach',[
    'scoreboard players set @s ws_calc_value -1',
    'function workshop:display',
    'kill @s'
  ])
  return [...tags,...functions]
}

if (typeof module!=='undefined') module.exports={screenFiles}
