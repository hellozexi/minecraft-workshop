'use strict'

const geometryMaterials = new Set([
  'air', 'mud', 'clear', 'cane', 'grass', 'dirt', 'stone', 'path', 'wood', 'plank', 'cream', 'red', 'blue',
  'green', 'dark', 'glass', 'light', 'leaf', 'bush', 'flower', 'yellow', 'water',
  'white', 'pink', 'gold', 'copper', 'quartz', 'brick', 'obsidian', 'snow', 'sand',
  'iron', 'purple', 'orange', 'black', 'gray', 'emerald', 'bookshelf', 'lantern'
])
const parts = new Set(('dust lever button plate torch repeater comparator observer piston sticky lamp hopper chest dispenser dropper target sensor rail poweredRail slime honey redstoneBlock note furnace barrel trapdoor door bell').split(' '))
const shapes = new Set(['box', 'shell', 'line', 'disk', 'ring', 'sphere','part'])
function partState(id,values) {
  const state = {}
  const horizontal = ['north','south','east','west']
  const faces = {
    observer:[...horizontal,'up','down'], piston:[...horizontal,'up','down'],
    sticky:[...horizontal,'up','down'], hopper:[...horizontal,'down'],
    dispenser:[...horizontal,'up','down'], dropper:[...horizontal,'up','down'],
    barrel:[...horizontal,'up','down']
  }
  if (faces[id] || ['lever','button','repeater','comparator','rail','poweredRail','chest','furnace','trapdoor','door','bell'].includes(id)) {
    state.facing = values.shift() || (id==='hopper'?'down':'south')
    if (!(faces[id] || horizontal).includes(state.facing)) throw new Error(id+' 朝向错误')
  }
  if (id==='repeater') {
    state.delay=integer(values.shift() || '1')
    if (state.delay<1 || state.delay>4) throw new Error('中继器延迟必须为 1–4')
  }
  if (id==='comparator') {
    state.mode=values.shift() || 'compare'
    if (!['compare','subtract'].includes(state.mode)) throw new Error('比较器模式错误')
  }
  if (values.length) throw new Error(id+' 有多余参数')
  return state
}

function integer(value) {
  if (!/^[+-]?\d+$/.test(value) || Math.abs(Number(value)) > 10000) {
    throw new Error('坐标及参数须为 -10000 到 10000 之间的整数')
  }
  return Number(value)
}

function renderShape(shape, args, put) {
  const [x, y, z, endX, endY, endZ] = args
  if (shape === 'line') {
    const dx = endX - x, dy = endY - y, dz = endZ - z
    const steps = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz))
    for (let i = 0; i <= steps; i++) {
      const t = i / (steps || 1)
      put(Math.round(x + t * dx), Math.round(y + t * dy), Math.round(z + t * dz))
    }
    return
  }

  if (shape === 'box' || shape === 'shell') {
    const left = Math.min(x, endX), right = Math.max(x, endX)
    const bottom = Math.min(y, endY), top = Math.max(y, endY)
    const back = Math.min(z, endZ), front = Math.max(z, endZ)
    for (let a = left; a <= right; a++) {
      for (let b = bottom; b <= top; b++) {
        for (let c = back; c <= front; c++) {
          const edge = a === left || a === right || b === bottom || b === top || c === back || c === front
          if (shape === 'box' || edge) put(a, b, c)
        }
      }
    }
    return
  }

  const radius = args[3]
  const vertical = shape === 'sphere' ? radius : 0
  const outer = (radius + 0.5) ** 2
  const inner = shape === 'ring' ? Math.max(0, radius - 0.5) ** 2 : 0
  for (let a = -radius; a <= radius; a++) {
    for (let b = -vertical; b <= vertical; b++) {
      for (let c = -radius; c <= radius; c++) {
        const distance = a * a + b * b + c * c
        if (distance >= inner && distance < outer) put(x + a, y + b, z + c)
      }
    }
  }
}

// Charge for every candidate cell, even if hollow, erased or overwritten later.
function work(shape, args) {
  if (['ring', 'disk', 'sphere'].includes(shape)) {
    if (args.length !== 4 || args[3] < 0) throw new Error(shape + ' 需要中心坐标和非负半径')
    return (2 * args[3] + 1) ** (shape === 'sphere' ? 3 : 2)
  }
  if (args.length !== 6) throw new Error(shape + ' 需要两个三维坐标')
  const lengths = args.slice(0, 3).map((start, i) => Math.abs(start - args[i + 3]) + 1)
  return shape === 'line' ? Math.max(...lengths) : lengths[0] * lengths[1] * lengths[2]
}

function compile(plan) {
  if (typeof plan?.name !== 'string' || !plan.name.trim() || !Array.isArray(plan.ops)
      || !plan.ops.length || plan.ops.length > 800) {
    throw new Error('蓝图需要名称和 1 到 800 条指令')
  }
  const blocks = new Map()
  let remaining = 2000000
  plan.ops.forEach((op, index) => {
    try {
      if (typeof op !== 'string' || op.length > 200) throw new Error('指令格式或长度错误')
      const tokens = op.trim().split(/\s+/)
      let count = 1, dx = 0, dy = 0, dz = 0
      if (tokens[0] === 'repeat') {
        tokens.shift()
        const repeat = tokens.splice(0, 4).map(integer)
        if (repeat.length !== 4 || repeat[0] < 1 || repeat[0] > 80) {
          throw new Error('repeat 需要 1 到 80 的次数和三轴偏移')
        }
        ;[count, dx, dy, dz] = repeat
      }
      const [shape, id, ...values] = tokens
      if (!shapes.has(shape)) throw new Error('未知形状 ' + shape)
      if (!geometryMaterials.has(id) && !parts.has(id)) throw new Error('未知方块 ' + id)
      const state=partState(id,shape==='part'?values.splice(3):[])
      if (shape==='part' && values.length!==3) throw new Error('part 需要三个坐标')
      if (shape==='part') values.push(...values)
      const primitive=shape==='part'?'box':shape
      const args = values.map(integer)
      remaining -= count * work(primitive, args)
      if (remaining < 0) throw new Error('计算量过大，请缩小建筑或减少重复指令')
      for (let i = 0; i < count; i++) {
        renderShape(primitive, args, (a, b, c) => {
          const x = a + i * dx, y = b + i * dy, z = c + i * dz
          const key = [x, y, z].join(',')
          if (id === 'air') blocks.delete(key)
          else blocks.set(key, { x, y, z, id, ...state })
          if (blocks.size > 120000) throw new Error('中间模型过大')
        })
      }
    } catch (error) {
      throw new Error('第 ' + (index + 1) + ' 条指令出错：' + error.message)
    }
  })
  if (!blocks.size || blocks.size > 45000) throw new Error('建筑须包含 1 到 45000 个方块')
  const result = Array.from(blocks.values())
  for (const axis of ['x', 'y', 'z']) {
    let min = Infinity, max = -Infinity
    for (const block of result) {
      min = Math.min(min, block[axis])
      const upper = axis==='y' && block.id==='door'
      if (upper && blocks.has([block.x, block.y+1, block.z].join(','))) {
        throw new Error('门上方需要留空，冲突坐标 '+[block.x,block.y+1,block.z].join(','))
      }
      max = Math.max(max, block[axis]+(upper?1:0))
    }
    if (max - min + 1 > 80) throw new Error(axis + ' 轴尺寸超过 80 格')
  }
  return result
}

function isRedstoneRequest(text){
  return /计算器|加法器|全加器|半加器|计算机|处理器|\bCPU\b|\bALU\b|calculator|adder|红石|活塞|中继器|比较器|漏斗|侦测器|自动门|自动分类|自动收|自动化|电路|逻辑门|[与或非]门(?!廊|窗|框|口|扇|板|锁)|异或|刷石机|刷铁机|时钟电路|redstone|piston|repeater|comparator|hopper|observer/i.test(text)
}
if (typeof module !== 'undefined') module.exports = { compile, parts, isRedstoneRequest }
