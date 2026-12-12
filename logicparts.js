// Both outputs use the same two inputs. The rear bus computes A AND B
// by inverting the merged NOT A and NOT B signals. Its return path masks
// the front OR bus with a subtract-mode comparator, leaving only A XOR B.
function makeHalfAdder(withCarry) {
  const ops = [
    'box stone 2 0 2 11 0 10',
    'repeat 2 4 0 0 part lever 3 1 7 north',
    'line dust 4 1 7 6 1 7',
    // Match the rear path's two repeaters and two torch inversions.
    'part repeater 5 1 8 south 4',
    'part comparator 5 1 9 south subtract',
    'part lamp 5 1 10',

    // Isolate both inputs before their torch inverters.
    'repeat 2 4 0 0 part repeater 3 1 6 north 1',
    'repeat 2 4 0 0 part stone 3 1 5',
    'repeat 2 4 0 0 part torch 3 2 5',
    'box stone 3 1 4 9 1 4',
    'line dust 3 2 4 8 2 4',
    'part stone 9 2 4',
    'part torch 9 3 4',

    // Descend two steps and restore full strength at the comparator side.
    'box stone 10 1 4 10 2 4',
    'part stone 10 1 5',
    'part dust 10 3 4',
    'part dust 10 2 5',
    'line dust 10 1 6 10 1 9',
    'line dust 7 1 9 9 1 9',
    'part repeater 6 1 9 west 1'
  ]
  if (withCarry) ops.push('box stone 9 1 3 9 2 3', 'part lamp 9 3 3')
  return {
    name:withCarry ? '一位半加器' : '双拉杆异或门',
    guide:'左右拉杆输入 A 和 B，等待 5 红石刻。前方灯显示异或，恰好一个拉杆打开时点亮。' +
      (withCarry ? '右后方灯显示进位，仅两个拉杆都打开时点亮。' : ''),
    redstone:true,
    ops
  }
}

function halfAdderPlan() {
  return makeHalfAdder(true)
}

function xorPlan() {
  return makeHalfAdder(false)
}

if (typeof module !== 'undefined') module.exports = {halfAdderPlan, xorPlan}
