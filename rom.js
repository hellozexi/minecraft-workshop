// Negative-logic row select, positive-logic segment outputs. A programmed
// crossing inverts its isolated row tap into the overhead segment bus.
function placeROM(put, channels, masks, rowZ = n => -76 + 4 * n) {
  const firstTap = channels.map(() => null)
  for (let value = 0; value <= 18; value++) {
    const z = rowZ(value)
    const segments = masks[value % 10] + (value >= 10 ? 't' : '')
    const end = 5 * channels.findLastIndex(channel => segments.includes(channel))
    for (let x = -1; x <= end; x++) {
      put(x, 0, z, 'stone')
      if (x === 11 || x === 24) put(x, 1, z, 'repeater', 'east')
      else put(x, 1, z, 'dust')
    }
    channels.forEach((channel, column) => {
      if (!segments.includes(channel)) return
      const x = column * 5
      put(x, 0, z + 1, 'stone')
      put(x, 1, z + 1, 'repeater', 'south')
      put(x, 1, z + 2, 'blue')
      put(x, 2, z + 2, 'torch')
      if (firstTap[column] === null) firstTap[column] = z + 2
    })
  }
  // Each torch strongly powers the conductor above it. Repeaters occupy
  // the intervening rows only, so every tap feeds dust at strength 15.
  firstTap.forEach((start, column) => {
    if (start === null) throw new Error('显示段缺少译码信号')
    const x = column * 5
    for (let z = start; z <= 0; z++) {
      put(x, 3, z, 'quartz')
      if (z % 12 === 0) put(x, 4, z, 'repeater', 'south')
      else put(x, 4, z, 'dust')
    }
  })
}

if (typeof module !== 'undefined') module.exports = {placeROM}
