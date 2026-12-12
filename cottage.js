// The front gable looks toward +Z. Wall coordinates are relative to the foundation.
function cottage(put, w = 13, d = 11, roof = 'red', trees = true) {
  const right = w - 1
  const front = d - 1
  const center = Math.floor(right / 2)
  const ridge = x => 8 + Math.min(x, right - x)
  function block(x, y, z, material) {
    put(x + 5, y, z + 4, material)
  }

  // Clip the corners of the garden and taper the soil beneath the lawn.
  for (let x = -5; x <= right + 5; x++) {
    for (let z = -4; z <= front + 5; z++) {
      const border = Math.min(x + 5, right + 5 - x) + Math.min(z + 4, front + 5 - z)
      if (border < 2) continue
      if (border >= 4) block(x, 0, z, 'dirt')
      block(x, 1, z, 'dirt')
      const pathCenter = center + Math.max(0, z - front - 2)
      const isPath = z > front && Math.abs(x - pathCenter) <= 1
      block(x, 2, z, isPath ? 'path' : 'grass')
    }
  }

  for (let x = 0; x < w; x++) {
    for (let z = 0; z < d; z++) {
      const end = z === front || z === 0
      const side = x === 0 || x === right
      block(x, 2, z, end || side ? 'stone' : 'plank')
      block(x, 8, z, 'plank')
      if (!end && !side) continue
      for (let y = 3; y <= (end ? ridge(x) - 1 : 7); y++) {
        const post = end ? side || Math.abs(x - center) === 2 : z === Math.floor(front / 2)
        const beam = post || y === 7 || (y >= 8 && x === center)
        block(x, y, z, beam ? 'wood' : y === 3 ? 'stone' : 'cream')
      }
    }
  }

  // Recessed entry with a small projecting canopy and two lamps.
  for (let y = 3; y <= 5; y++) {
    block(center, y, front, y === 5 ? 'light' : 'plank')
    for (const offset of [-1, 1]) block(center + offset, y, front, 'wood')
  }
  for (let x = center - 2; x <= center + 2; x++) {
    block(x, 6, front + 1, 'wood')
    block(x, 7, front + 1, roof)
    block(x, 6, front + 2, roof)
  }
  for (const offset of [-2, 2]) block(center + offset, 5, front + 1, 'light')
  for (let x = center - 1; x <= center + 1; x++) block(x, 3, front + 1, 'stone')

  function windowBox(x, z, dx, dz, length) {
    for (let i = 0; i < length; i++) {
      const wallX = x + i * dx
      const wallZ = z + i * dz
      const frame = length >= 3 && i === 1
      block(wallX, 4, wallZ, frame ? 'wood' : 'light')
      block(wallX, 5, wallZ, frame ? 'wood' : 'glass')
      block(wallX + dz, 3, wallZ + dx, 'plank')
      block(wallX + dz, 4, wallZ + dx, i % 2 ? 'bush' : 'flower')
    }
  }
  const pane = Math.min(3, center - 3)
  if (pane > 0) {
    windowBox(1, front, 1, 0, pane)
    windowBox(right - pane, front, 1, 0, pane)
  }
  const sidePane = Math.min(3, Math.floor(front / 2) - 1)
  windowBox(right, 1, 0, 1, sidePane)
  windowBox(right, front - sidePane, 0, 1, sidePane)
  for (let x = center - 1; x <= center + 1; x++) {
    block(x, 8, front + 1, 'wood')
    for (let y = 9; y < Math.min(11, ridge(x)); y++) {
      block(x, y, front, x === center ? 'wood' : 'light')
    }
  }

  // Stepped roof with exposed timber bargeboards underneath both ends.
  for (let x = -1; x <= w; x++) {
    for (let z = -1; z <= d; z++) {
      const y = ridge(x)
      block(x, y, z, roof)
      const fascia = z === -1 || z === d || x === -1 || x === w
      block(x, y - 1, z, fascia ? 'wood' : roof)
    }
  }
  const mid = Math.floor(front / 2)
  if (w >= 11 && d >= 7) {
    for (let z = mid - 2; z <= mid + 2; z++) {
      const height = 12 - Math.abs(z - mid)
      for (let x = right - 2; ridge(x) <= height && x > center; x--) {
        for (let y = ridge(x); y < height; y++) {
          const pane = x === right - 2 && z === mid && y <= 11
          block(x, y, z, pane ? 'light' : 'wood')
        }
        block(x, height, z, roof)
      }
      block(right - 1, height, z, roof)
    }
  }
  const chimneyTop = ridge(center) + 2
  for (let y = ridge(center - 2); y <= chimneyTop; y++) {
    for (let z = 1; z <= 2; z++) {
      block(center - 2, y, z, y === chimneyTop ? 'dark' : 'stone')
      block(center - 1, y, z, y === chimneyTop ? 'dark' : 'stone')
    }
  }

  function tree(x, z, height) {
    for (let y = 3; y <= height; y++) block(x, y, z, 'wood')
    for (let y = -2; y <= 2; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (dx * dx + dz * dz + y * y <= 7) block(x + dx, height + y, z + dz, 'leaf')
        }
      }
    }
  }
  if (trees) {
    tree(-3, front - 1, 9)
    tree(right + 3, 0, 8)
    tree(-2, -2, 7)
  }
  for (const x of [-2, right + 2]) {
    for (let z = mid; z <= front + 2; z++) {
      block(x, 3, z, 'bush')
      if ((z + x) % 3 === 0) block(x, 4, z, 'yellow')
    }
    for (let i = -1; i <= 2; i++) {
      const gardenX = x === -2 ? x + i : x - i
      block(gardenX, 3, front + 2, 'bush')
      if (i % 2) block(gardenX, 4, front + 2, 'flower')
    }
  }
}
