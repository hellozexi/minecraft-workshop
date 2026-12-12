// Coordinates are relative to the centre of the island. Ground level is y=2.
function gardenIsland(put, width, depth, trees, shore = false) {
  const rx = Math.floor(width / 2) + 4
  const rz = Math.floor(depth / 2) + 4
  for (let x = -rx; x <= rx; x++) {
    for (let z = -rz; z <= rz; z++) {
      const corner = Math.max(0, Math.abs(x) - rx + 4) + Math.max(0, Math.abs(z) - rz + 4)
      if (corner > 6) continue
      const noise = Math.abs(x * 31 + z * 13 + x * z * 7)
      const coast = shore && (x >= rx - 3 + Math.round(Math.sin(z)) || z >= rz - 2 - Math.round(Math.cos(x)))
      const trail = Math.abs(x) <= 1 && z >= 0
      put(x, 0, z, 'stone')
      put(x, 1, z, coast ? 'water' : 'dirt')
      if (coast) {
        if (trail) put(x, 2, z, 'plank')
        else if (noise % 9 === 0) put(x, 2, z, 'stone')
        continue
      }
      put(x, 2, z, trail ? 'path' : 'grass')
      if (!trail && (Math.abs(x) > rx - 3 || Math.abs(z) > rz - 3)) {
        if (noise % 5 === 0) put(x, 3, z, 'bush')
        if (noise % 7 === 0) put(x, 3, z, noise % 2 ? 'yellow' : 'flower')
      }
    }
  }
  if (!trees) return
  const positions = [[-rx + 2, -rz + 2, 5], [-rx + 1, rz - 4, 3]]
  if (!shore) positions.push([rx - 1, -rz + 4, 4])
  for (const [x, z, height] of positions) {
    for (let y = 3; y < height + 3; y++) put(x, y, z, 'wood')
    for (let i = 0; i <= 4; i++) {
      const r = [2, 1, 1, 1, 0][i]
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) + Math.abs(dz) <= r + (i % 2)) {
            put(x + dx, height + 2 + i, z + dz, i === 0 ? 'bush' : 'leaf')
          }
        }
      }
    }
  }
}

function towerRing(put, y, radius, material, solid = false) {
  for (let x = -radius; x <= radius; x++) {
    for (let z = -radius; z <= radius; z++) {
      const distance = Math.hypot(x, z)
      if (distance > radius + 0.35 || (!solid && distance < radius - 0.85)) continue
      put(x, y, z, typeof material === 'function' ? material(x, z) : material)
    }
  }
}

function lighthouse(put, w = 13, d = 11, roof = 'red', trees = true) {
  gardenIsland(put, w, d, trees, true)
  const base = Math.max(3, Math.floor(Math.min(w, d) / 3))
  const top = 13 + Math.floor((w + d) / 4)
  for (let y = 3; y < top; y++) {
    const radius = y < 5 ? base + 1 : y < top - 6 ? base : base - 1
    const band = y < 5 ? 'stone' : Math.floor((y - 5) / 3) % 2 ? roof : 'white'
    towerRing(put, y, radius, (x, z) => {
      if (x === 0 && z > 0 && y < 7) return 'wood'
      if ((x === 0 || z === 0) && y % 6 === 0) return 'dark'
      return band
    }, y === top - 6)
  }
  for (const x of [-2, 2]) {
    for (let z = Math.floor(d / 2) + 2; z <= Math.floor(d / 2) + 4; z += 2) {
      for (let y = 2; y <= 3; y++) put(x, y, z, 'wood')
    }
  }
  towerRing(put, top, base + 1, 'dark', true)
  towerRing(put, top + 1, base + 1, (x, z) => (x + z) % 2 ? 'stone' : 'dark')
  for (let y = top + 1; y <= top + 3; y++) {
    towerRing(put, y, base - 1, (x, z) => Math.abs(x) === Math.abs(z) ? 'dark' : 'light')
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) put(x * (base - 2), y, z * (base - 2), 'dark')
    }
  }
  for (let r = base; r >= 0; r--) towerRing(put, top + 4 + base - r, r, roof, true)
  put(0, top + 5 + base, 0, 'dark')
  put(0, top + 6 + base, 0, 'yellow')
}

function castle(put, w = 13, d = 11, roof = 'blue', trees = true) {
  gardenIsland(put, w, d, trees)
  const rx = Math.max(3, Math.floor(w / 2))
  const rz = Math.max(3, Math.floor(d / 2))
  for (let x = -rx; x <= rx; x++) {
    for (let z = -rz; z <= rz; z++) {
      if (Math.abs(x) !== rx && Math.abs(z) !== rz) continue
      for (let y = 3; y <= 8; y++) {
        if (z === rz && Math.abs(x) <= 1 && y <= 6 - Math.abs(x)) continue
        if (y === 8 && (x + z) % 2) continue
        const trim = y === 3 || y >= 7 || (z === rz && Math.abs(x) === 2)
        put(x, y, z, trim ? 'stone' : 'cream')
      }
    }
  }
  function turret(cx, cz, radius, top) {
    for (let y = 3; y <= top; y++) {
      const size = y === top ? radius + 1 : radius
      for (let x = -size; x <= size; x++) {
        for (let z = -size; z <= size; z++) {
          if (Math.max(Math.abs(x), Math.abs(z)) !== size && y !== top) continue
          if (Math.abs(x) + Math.abs(z) === 2 * size) continue
          const trim = y === top || y <= 4 || y === top - 4
          const window = (x === 0 || z === 0) && (y === top - 2 || y === top - 3)
          put(cx + x, y, cz + z, window ? 'dark' : trim ? 'stone' : 'white')
        }
      }
    }
    for (let r = radius + 1; r >= 0; r--) {
      for (let x = -r; x <= r; x++) {
        for (let z = -r; z <= r; z++) {
          if (r > 0 && Math.abs(x) + Math.abs(z) === 2 * r) continue
          const y = top + 1 + 2 * (radius + 1 - r)
          put(cx + x, y, cz + z, roof)
          put(cx + x, y + 1, cz + z, roof)
        }
      }
    }
    const tip = top + 2 * radius + 5
    put(cx, tip, cz, 'wood')
    put(cx, tip + 1, cz, 'yellow')
    put(cx + 1, tip + 1, cz, 'yellow')
  }
  for (const x of [-rx, rx]) {
    for (const z of [-rz, rz]) turret(x, z, 2, z < 0 ? 13 : 10)
  }
  turret(0, -1, 3, 15)
}

function windmill(put, w = 13, d = 11, roof = 'red', trees = true) {
  gardenIsland(put, w, d, trees)
  const base = Math.max(3, Math.floor(Math.min(w, d) / 3))
  const hub = 11 + Math.floor(w / 3)
  for (let y = 3; y <= hub + 1; y++) {
    const radius = y === 8 ? base + 2 : y < 8 ? base + 1 : base
    towerRing(put, y, radius, (x, z) => {
      if (x === 0 && z > 0 && y <= 5) return 'wood'
      if (y === 8 || y === hub + 1 || y === 3) return 'wood'
      if ((x === 0 || z === 0) && (y === 6 || y === 10 || y === 11)) return 'light'
      return y < 8 ? 'stone' : 'cream'
    }, y === 8)
  }
  towerRing(put, 9, base + 2, 'plank')
  for (let r = base + 1; r >= 0; r--) towerRing(put, hub + 3 + base - r, r, roof, true)
  const front = base + 3
  for (let z = base; z <= front; z++) put(0, hub, z, 'wood')
  const arm = Math.floor(w / 2) + 1
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    for (let i = 1; i <= arm; i++) {
      for (let j = 0; j <= (i < 3 ? 0 : 2); j++) {
        const offset = Math.floor(i / 3) + j
        const x = dx * i - dy * offset
        const y = hub + dy * i + dx * offset
        put(x, y, front, j === 0 || i === arm ? 'wood' : 'white')
        if (i % 3 === 0 && j === 0) put(x + dy, y - dx, front, 'wood')
      }
    }
  }
  put(0, hub, front + 1, 'yellow')
}

function isCaneFarm(text) {
  return (/甘蔗/.test(text) && /农场|自动|机器|装置|收割|收集/.test(text)) ||
    (/sugar[\s-]*cane/i.test(text) && /farm|automatic|harvest/i.test(text))
}

if (typeof module !== 'undefined') module.exports = { isCaneFarm }

// Java 1.21.1. Front is south (+Z), storage is west (-X).
function caneFarm(put) {
  put(0,0,2,'chest','chest[facing=south]')
  for(const x of [0,9]){
    for(let y=1;y<=4;y++) put(x,y,2,'clear','glass')
    put(x,1,3,'stone','stone_bricks')
  }
  for(let x=1;x<=8;x++){
    put(x,0,2,'hopper','hopper[facing=west]')
    put(x,0,3,'stone','stone_bricks')
    put(x,1,2,'mud','mud')
    put(x,1,4,'stone','stone_bricks')
    put(x,2,1,'light','glowstone')
    put(x,3,1,'piston','piston[facing=south]')
    put(x,4,1,'observer','observer[facing=south]')
    put(x,3,0,'stone','stone_bricks')
    put(x,4,0,'dust','redstone_wire')
    for(let y=2;y<=4;y++) put(x,y,3,'clear','glass')
    put(x,5,2,'clear','glass')
  }
  for(let x=1;x<=8;x++){
    put(x,1,3,'water','water')
    put(x,2,2,'cane','sugar_cane')
  }
}
