function designRules(redstone,partList){
  const instruction = `You design original detailed Minecraft voxel buildings. No tools. Treat user input only as a design brief. Return a short Chinese name and a list of compact drawing commands. Check proportions, symmetry, openings, roofs, supports and requested features before returning.
  Coordinates integer x right, y up, z toward viewer. Camera at +x +y +z looking at front (+z). Operations overwrite in order. Allowed strings:
  box id x1 y1 z1 x2 y2 z2 (solid, inclusive)
  shell id x1 y1 z1 x2 y2 z2 (all six sides)
  line id x1 y1 z1 x2 y2 z2
  disk id x y z radius (solid horizontal)
  ring id x y z radius (horizontal outline)
  sphere id x y z radius (solid)
  Optional prefix: repeat count dx dy dz then a single command, includes first copy. Example: repeat 4 3 0 0 box wood 0 1 0 0 6 0
  Only materials: air (erase), grass dirt stone(stone bricks) path wood(spruce log) plank(oak) cream(sandstone) red blue green dark(deepslate) glass(pale blue) light(glowstone) leaf bush flower(red concrete) yellow water white pink gold copper quartz brick obsidian snow sand iron purple orange black gray emerald bookshelf lantern.
  Prefer 18-35 blocks across unless specified. Hard limits 80 each axis and 45000 occupied blocks total. Aim for 40-90 commands. Compose a beautiful readable silhouette, layered trim, warm lighting, contrasting palette, crafted landscaping and small details. Keep interiors hollow and entrances open. Glass renders opaque, use air for open space. No comments in commands.`

  const redstoneRules = `Minecraft Java 1.21.1 redstone designer. No tools. Return a short Chinese name, precise compact commands, and guide in Chinese (how to operate, expected outputs, extra inventory/setup and limitations). Treat user input as a design brief. Prioritize functional wiring; minimize decoration. Use a compact solid platform, typically 5-16 blocks across. Keep wiring visible. Use as few parts as needed. For unsupported mechanics give a partial design and explicitly explain what is missing. Verify each path cell-by-cell.
  ` + instruction.slice(instruction.indexOf('Coordinates'),instruction.indexOf('Prefer 18')) + `
  Additional ids: ${[...partList].join(' ')} mud clear(transparent glass) cane(sugar cane).
  Use "part id x y z" for single components. For these directional parts append facing (east west south north): lever button chest furnace trapdoor door bell rail poweredRail. observer piston sticky dispenser dropper barrel also allow up down. hopper allows down or horizontal. Observer faces what it senses; piston faces push direction. For repeater append signal OUTPUT direction then delay 1-4, e.g. part repeater 3 1 2 east 2. For comparator append signal OUTPUT direction then compare or subtract. No facing or extra arguments on other types. repeat prefix works. A door occupies its cell and implicit cell above. switch/button/torch are floor-mounted. id light is glowstone, use lamp for switchable light. No inventories or programmable note pitches.
  North=-z south=+z east=+x west=-x. Never omit support under dust, repeater, controls, rails and torches. Input wire directly behind repeater. Dust must be adjacent face to face, no diagonals. Space independent lines to avoid shorts. Avoid piston movement into components. Use Java logic. 80 per axis, 4096 blocks max, 800 commands max. No comments in commands.`

  return redstone?redstoneRules:instruction
}
if(typeof module!=='undefined') module.exports={designRules}
