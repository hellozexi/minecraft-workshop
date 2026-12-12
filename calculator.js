const digitMasks=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
const calcPrompt='实现一个紧凑版十进制加法计算器，在两位屏幕上显示结果，例如 8+4 显示 12'

function calculatorRequest(text){
  const brief=text.normalize('NFKC')
  const physical=/纯红石|硬连线|无命令|不(?:使)?用数据包|七段|ROM|离散|完整电路|pure redstone/i.test(brief)
  if(!/计算器|加法器|加法计算|calculator|decimal adder/i.test(brief)) return null
  if(/(?:[2-9]|[0-9]{2,}|[二两三四五六七八九十多])\s*(?:位(?!屏幕|显示|数码管)|[ -]?bit)|cpu|alu|处理器|寄存器|减法/i.test(brief)) return null
  if(/二进制|半加|全加|乘法|减法|除法|四则|多位|乘除|加减|binary|subtract|multiply|divide|[0-9]\s*[-*/×÷]\s*[0-9]/i.test(brief)) return null
  const operands=brief.match(/(\d+)\s*(?:\+|加上?)\s*(\d+)/)
  if(operands && (+operands[1]>9 || +operands[2]>9)) return null
  const values={a:operands?+operands[1]:8,b:operands?+operands[2]:4}
  if(physical) values.physical=true
  return values
}

// Reserve the entire back plane for the datapack's segment drivers.
function calculatorLayout(){
  const layout=typeof module==='undefined'?adderLayout():require('./arithmetic.js').adderLayout()
  const {blocks,high,low}=layout
  for(const block of [...blocks,high,low]) block.z+=4
  const screen=new Map()
  for(const place of [0,1]){
    const left=place===1?2:9
    function segment(label,x,y){
      screen.set(x+left+','+y,{place,segment:label})
    }
    for(let i=1;i<=3;i++){
      segment('a',i,9)
      segment('b',4,5+i)
      segment('c',4,1+i)
      segment('d',i,1)
      segment('e',0,1+i)
      segment('f',0,5+i)
      segment('g',i,5)
    }
  }
  for(let x=0;x<16;x++){
    for(let y=0;y<=10;y++){
      const pixel=screen.get(x+','+y)
      const frame=x===0 || x===15 || y===0 || y===10
      const id=pixel?'lamp':frame?'dark':'black'
      blocks.push({x,y,z:1,id,...pixel})
    }
    for(const z of [0,2,3]) blocks.push({x,y:0,z,id:'dark'})
  }
  return {blocks,high,low}
}

function illuminate(blocks,a,b){
  const evaluate=typeof module==='undefined'?readAdder:require('./arithmetic.js').readAdder
  const output=evaluate(blocks,a,b)
  const digits=[output.sum%10,Math.floor(output.sum/10)]
  blocks.forEach((block,i)=>{
    if(block.segment){
      const digit=digits[block.place]
      block.active=(block.place===0 || digit>0) && digitMasks[digit].includes(block.segment)
    }else{
      block.active=output.strengths.get(i)>0
      if(block.bank) block.selected=block.active
    }
  })
  return output
}

if(typeof module!=='undefined') module.exports={calculatorLayout,calculatorRequest,illuminate,digitMasks}
