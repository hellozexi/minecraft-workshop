// Java Edition 1.21.1, pack format 48. x grows east, z south, y up.
function javaFunction(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) throw new Error('请先生成装置')
  const centered = blocks.some(block => block.section==='rom')
  const limit = centered ? 128 : 80
  const names = {
    grass:'grass_block', dirt:'dirt', stone:'stone_bricks', path:'dirt_path',
    wood:'spruce_log', plank:'oak_planks', cream:'smooth_sandstone',
    red:'red_terracotta', blue:'blue_terracotta', green:'green_terracotta',
    dark:'deepslate', glass:'light_blue_stained_glass', light:'glowstone',
    leaf:'oak_leaves[persistent=true]', bush:'azalea', flower:'red_concrete',
    yellow:'yellow_concrete', water:'water', white:'white_concrete', pink:'pink_concrete',
    gold:'gold_block', copper:'copper_block', quartz:'quartz_block', brick:'bricks',
    obsidian:'obsidian', snow:'snow_block', sand:'sand', iron:'iron_block',
    purple:'purple_concrete', orange:'orange_concrete', black:'black_concrete',
    gray:'gray_concrete', emerald:'emerald_block', bookshelf:'bookshelf', lantern:'lantern',
    clear:'glass', mud:'mud', cane:'sugar_cane', dust:'redstone_wire', lever:'lever',
    button:'stone_button', plate:'stone_pressure_plate', torch:'redstone_torch',
    repeater:'repeater', comparator:'comparator', observer:'observer', piston:'piston',
    sticky:'sticky_piston', lamp:'redstone_lamp', hopper:'hopper', chest:'chest',
    dispenser:'dispenser', dropper:'dropper', target:'target', sensor:'sculk_sensor',
    rail:'rail', poweredRail:'powered_rail', slime:'slime_block', honey:'honey_block',
    redstoneBlock:'redstone_block', note:'note_block', furnace:'furnace', barrel:'barrel',
    trapdoor:'oak_trapdoor', door:'oak_door', bell:'bell'
  }
  const opposite = { north:'south', south:'north', east:'west', west:'east' }
  function state({id, facing, delay, mode, selected}) {
    if (!Object.hasOwn(names, id)) throw new Error('无法导出方块 '+id)
    const name = names[id]
    const horizontal = Object.hasOwn(opposite, facing) ? facing : 'south'
    const direction = facing === 'up' || facing === 'down' ? facing : horizontal
    switch (id) {
      // Java stores the input side of a diode. The editor shows its output arrow.
      case 'repeater':
        if (delay == null) delay = 1
        if (!Number.isInteger(delay) || delay < 1 || delay > 4) throw new Error('中继器延迟应为 1–4 档')
        return name+'[facing='+opposite[horizontal]+',delay='+delay+']'
      case 'comparator':
        return name+'[facing='+opposite[horizontal]+',mode='+(mode==='subtract'?'subtract':'compare')+']'
      case 'lever': case 'button':
        return name+'[face=floor,facing='+horizontal+(selected?',powered=true':'')+']'
      case 'hopper':
        if (facing==='up') throw new Error('漏斗出口无法朝上')
        return name+'[facing='+(facing ? direction : 'down')+']'
      case 'rail': case 'poweredRail':
        return name+'[shape='+(horizontal==='east'||horizontal==='west'?'east_west':'north_south')+']'
      case 'piston': case 'sticky': case 'observer': case 'dropper': case 'dispenser': case 'barrel':
        return name+'[facing='+direction+']'
      case 'chest': case 'furnace': case 'trapdoor': case 'bell':
        return name+'[facing='+horizontal+']'
      default: return name
    }
  }

  let width=0, height=0, depth=0
  const occupied = new Set()
  const placements = []
  function add(x,y,z,block,stage) {
    const key = [x,y,z].join(',')
    if (occupied.has(key)) throw new Error('方块重叠，请检查门上方的空间和坐标 '+key)
    occupied.add(key)
    width = Math.max(width,x+1)
    height = Math.max(height,y+1)
    depth = Math.max(depth,z+1)
    placements.push({x,y,z,block,stage})
  }
  // Redstone blocks can support rails. Place sensors and torches after wiring.
  const stages = new Map([
    ['water',1], ['cane',2], ['dust',2], ['repeater',2], ['comparator',2],
    ['lever',2], ['button',2], ['plate',2], ['rail',2], ['poweredRail',2],
    ['sensor',3], ['observer',3], ['torch',4]
  ])
  for (const block of blocks) {
    const {x,y,z,id,facing} = block
    if (![x,y,z].every(n => Number.isInteger(n) && n>=0 && n<limit)) throw new Error('坐标须在 0–'+(limit-1)+' 格内')
    if (id==='door') {
      if(y===limit-1) throw new Error('门上方超出 '+limit+' 格高度限制')
      const front = Object.hasOwn(opposite,facing) ? facing : 'south'
      add(x,y,z,names.door+'[facing='+front+',half=lower]',0)
      add(x,y+1,z,names.door+'[facing='+front+',half=upper]',0)
    } else {
      add(x,y,z,state(block),stages.get(id) ?? 0)
    }
  }
  function position(x,y,z) {
    if (centered) return '~'+(x-Math.floor(width/2))+' ~'+(y+3)+' ~'+(z-Math.floor(depth/2))
    return '~'+(x-Math.floor(width/2))+' ~'+y+' ~'+(z-depth-1)
  }
  const lines = [
    centered ? '# Java 1.21.1. Stand under the center. Base is 3 blocks above your feet.' :
      '# Minecraft Java 1.21.1. Run as a player. Keep the area north of you clear.',
    '# Size X Y Z: '+[width,height,depth].join(' '),
    '# Empty inventories. Check supports, rail connections and redstone timing in game.'
  ]
  const tooLarge = '蓝图超出单次安全放置规模，请缩小装置'
  if (centered) {
    // Compare each row of the padded cuboid to one verified row of air.
    // This includes diagonals without spending a command per empty block.
    const guard = (condition,message) => {
      lines.push('execute '+condition+' run return run tellraw @s {"text":"'+message+'","color":"yellow"}')
    }
    guard('unless entity @s[type=minecraft:player]', '请由玩家执行放置命令。')
    // The player's feet must leave room for y=3..height+2 and its top buffer.
    for (const [dimension,min,max] of [['overworld',-64,319],['the_nether',0,255],['the_end',0,255]]) {
      const top = max-height-3
      guard('if dimension minecraft:'+dimension+' unless entity @s[y='+min+',dy='+(top-min)+']',
        '放置高度越界，请站在 Y='+min+' 至 '+top+' 的空地。')
    }
    // Sample every 16 blocks and both endpoints, regardless of chunk alignment.
    function samples(size) {
      const points=[]
      for (let n=-1;n<size;n+=16) points.push(n)
      return [...points,size]
    }
    for (const x of samples(width)) {
      for (const z of samples(depth)) {
        guard('unless loaded '+position(x,0,z), '区块未完全加载，请提高模拟距离并等待加载完成。')
      }
    }
    if (lines.length + width + 2 + (height+2)*(depth+2) + placements.length > 30000) throw new Error(tooLarge)
    const obstruction = '电路或周边一格内有障碍，请换一块空地。'
    const reference = position(-1,-1,-1)
    for (let x=-1;x<=width;x++) {
      guard('unless block '+position(x,-1,-1)+' minecraft:air',obstruction)
    }
    for (let y=-1;y<=height;y++) {
      for (let z=-1;z<=depth;z++) {
        if (y===-1 && z===-1) continue
        guard('unless blocks '+position(-1,y,z)+' '+position(width,y,z)+' '+reference+' all',obstruction)
      }
    }
  } else {
    if (width*height*depth + placements.length > 30000) throw new Error(tooLarge)
    for (let y=0;y<height;y++) {
      for (let z=0;z<depth;z++) {
        for (let x=0;x<width;x++) {
          lines.push('execute unless block '+position(x,y,z)+' minecraft:air run return run tellraw @s {"text":"北侧放置区域有障碍，请换一块空地。","color":"yellow"}')
        }
      }
    }
  }
  placements.sort((a,b)=>a.stage-b.stage || a.y-b.y)
  for (const {x,y,z,block} of placements) {
    lines.push('setblock '+position(x,y,z)+' minecraft:'+block+' keep')
  }
  return lines.join('\n')+'\n'
}

// Store uncompressed ZIP entries using ASCII paths.
function exportDatapack(blocks, extraFiles) {
  const encoder = new TextEncoder()
  const files = [
    ['pack.mcmeta', JSON.stringify({pack:{pack_format:48, description:'Voxel Workshop | Java 1.21.1'}})],
    ...(extraFiles || [['data/workshop/function/build.mcfunction', javaFunction(blocks)]])
  ]
  function crc32(data) {
    let crc = 0xffffffff
    for (const byte of data) {
      crc ^= byte
      for (let bit=0; bit<8; bit++) {
        crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
      }
    }
    return ~crc
  }
  // ZIP header fields are little-endian, with either 16 or 32 bits per field.
  const short = n => [n & 255, (n >>> 8) & 255]
  const long = n => [...short(n), ...short(n >>> 16)]
  const chunks = []
  const directory = []
  let offset = 0
  let directorySize = 0
  for (const [name,text] of files) {
    const data = encoder.encode(text)
    const path = encoder.encode(name)
    const common = [
      ...short(20), ...short(0), ...short(0), ...short(0), ...short(33),
      ...long(crc32(data)), ...long(data.length), ...long(data.length),
      ...short(path.length), ...short(0)
    ]
    const header = Uint8Array.of(...long(0x04034b50), ...common, ...path)
    const entry = Uint8Array.of(
      ...long(0x02014b50), ...short(20), ...common,
      ...short(0), ...short(0), ...short(0), ...long(0), ...long(offset), ...path
    )
    chunks.push(header,data)
    directory.push(entry)
    directorySize += entry.length
    offset += header.length + data.length
  }
  const footer = Uint8Array.of(
    ...long(0x06054b50), ...short(0), ...short(0), ...short(files.length),
    ...short(files.length), ...long(directorySize), ...long(offset), ...short(0)
  )
  return new Blob([...chunks,...directory,footer],{type:'application/zip'})
}

if (typeof module !== 'undefined') module.exports = { javaFunction, exportDatapack }
