const http = require('node:http')
const {randomBytes}=require('node:crypto')
const {readFile, mkdtemp, rm} = require('node:fs/promises')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const {execFile} = require('node:child_process')
const {promisify} = require('node:util')
const {compile,parts,isRedstoneRequest} = require('./geometry.js')
const {halfAdderPlan,xorPlan}=require('./logicparts.js')
const {verifyLogic}=require('./contracts.js')
const {calculatorRequest}=require('./calculator.js')
const {isCaneFarm} = require('./models.js')

const run = promisify(execFile)
const port = 18764
// A loopback-only page can prove its origin even when a webview strips Origin.
const pageKey=randomBytes(32).toString('hex')
const address = '127.0.0.1:'+port
const files = new Set(['index.html','connect.html','connect.js','agent.js','design-rules.js','skills/minecraft-workshop/SKILL.md','skills/minecraft-workshop/references/building.md','skills/minecraft-workshop/references/redstone.md','style.css','app.js','render.js','models.js','cottage.js','geometry.js','export.js','circuit.js','bench.js','calculator.js','arithmetic.js','contracts.js','screenpack.js','physical-screen.js','machine.js','rom.js'])
const types = {md:'text/plain',html:'text/html', css:'text/css', js:'text/javascript'}
const {designRules}=require('./design-rules')

async function workshopSkill(redstone){
  const root=join(__dirname,'skills','minecraft-workshop')
  const chapter=redstone?'redstone.md':'building.md'
  const sections=await Promise.all(['SKILL.md',join('references',chapter)].map(file=>readFile(join(root,file),'utf8')))
  return sections.join('\n')
}

function validatePlan(plan,redstone,attempt,prompt){
  const data=compile(plan)
  if(!redstone){
    const footprint=prompt.match(/(?:总占地|总尺寸|整体尺寸|严格占地)\s*(\d+)\s*[xX×*]\s*(\d+)/)
    if(footprint){
      const sizes=['x','z'].map(axis=>{
        const values=data.map(b=>b[axis])
        return Math.max(...values)-Math.min(...values)+1
      })
      if(sizes[0]!==+footprint[1]||sizes[1]!==+footprint[2]) throw new Error('整体尺寸为 '+sizes.join('×')+'，请满足'+footprint[0])
    }
    return
  }
  const components=data.filter(b=>parts.has(b.id))
  if(data.length>4096 || components.length>512) throw new Error('Make smaller: max 4096 blocks, 512 devices including wire')
  if(!components.some(b=>!['chest','barrel','furnace','slime','honey'].includes(b.id))) throw new Error('Missing functional redstone components')
  const {checkCircuit}=require('./circuit.js')
  const problems=checkCircuit(data).filter(w=>w.startsWith('检查：'))
  const report=verifyLogic(prompt,data)
  if(report?.total && report.errors.length) problems.unshift(...report.errors)
  if(!attempt && problems.length) throw new Error(problems.slice(0,4).join(' '))
  if(attempt && report?.errors.length && ['半加器','异或门'].includes(report.name)){
    const replacement=report.name==='半加器'?halfAdderPlan():xorPlan()
    if(!verifyLogic(prompt,compile(replacement)).errors.length){
      Object.assign(plan,replacement,{fallback:true})
    }
  }
  plan.redstone=true
}

async function design(prompt,signal,redstone) {
  const cwd = await mkdtemp(join(tmpdir(),'voxel-'))
  try {
    const skill=await workshopSkill(redstone)
    let task = skill+'\n'+designRules(redstone,parts)+'\nDesign brief: '+JSON.stringify(prompt)
    for(let attempt=0;attempt<2;attempt++){
      const args = ['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check',
        '--sandbox','read-only','--disable','shell_tool','--disable','unified_exec',
        '--disable','hooks','--disable','apps','-c','web_search="disabled"',
        '-c','model_reasoning_effort="low"','--output-schema',join(__dirname,redstone?'redstone.schema.json':'plan.schema.json'),'-']
      const result = run('codex',args,{cwd,signal,timeout:150000,maxBuffer:4*1024*1024})
      result.child.stdin.on('error',()=>{})
      result.child.stdin.end(task)
      const {stdout} = await result
      try {
        const plan = JSON.parse(stdout)
        validatePlan(plan,redstone,attempt,prompt)
        plan.name = plan.name.slice(0,24)
        return plan
      } catch(error) {
        if(attempt) throw new Error('invalid plan')
        task += '\nRepair your entire previous plan. Error: '+error.message+'\n'+stdout.slice(0,40000)
      }
    }
  } finally {
    await rm(cwd,{recursive:true,force:true})
  }
}

let busy = false
const server = http.createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'")
  function fail(code,error){
    res.writeHead(code,{'Content-Type':'application/json'})
    res.end(JSON.stringify({error}))
  }
  if(![address,'localhost:'+port].includes(req.headers.host)) return fail(403,'请使用本机地址')
  if(req.method==='GET' && req.url==='/api/session'){
    if(req.headers['sec-fetch-site']==='cross-site') return fail(403,'请从本机工坊打开')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Type','application/json')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.end(JSON.stringify({pageKey}))
    return
  }
  const file=['/','/calculator','/computer'].includes(req.url)?'index.html':req.url.slice(1)
  if(req.method==='GET' && files.has(file)){
    try {
      const data=await readFile(join(__dirname,file))
      res.setHeader('Content-Type',types[file.split('.').pop()]+'; charset=utf-8')
      if(file.endsWith('.html')){
        res.setHeader('Cross-Origin-Resource-Policy','same-origin')
        const meta='<meta name="workshop-key" content="'+pageKey+'">'
        res.end(data.toString().replace('</head>',meta+'</head>'))
      }else res.end(data)
    } catch { fail(404,'文件不存在') }
    return
  }
  if(req.method!=='POST'||req.url!=='/api/design') return fail(404,'接口不存在')
  const origin=req.headers.origin
  const sameOrigin=origin==='http://'+req.headers.host
  const privateOrigin=(!origin || origin==='null') && req.headers['x-workshop-key']===pageKey
  if(req.headers['sec-fetch-site']==='cross-site') return fail(403,'请使用本机工坊的确认窗口生成')
  const mediaType=req.headers['content-type']?.split(';')[0].trim().toLowerCase()
  if(mediaType!=='application/json') return fail(415,'请使用 JSON 提交建筑描述')
  let text=''
  let redstone=false
  try {
    req.setEncoding('utf8')
    for await(const chunk of req){
      text+=chunk
      if(text.length>5000) return fail(413,'描述过长')
    }
    const request=JSON.parse(text)
    // Only the loopback page can read the proof. Some webviews rewrite
    // Origin and remove custom headers, so accept the proof in JSON too.
    if(!sameOrigin && !privateOrigin && request?.pageKey!==pageKey){
      return fail(403,'本机连接凭证已更新，请重新打开 http://'+address+'/')
    }
    text=request.prompt.trim()
    redstone=request.redstone===true || isRedstoneRequest(text)
    if(!text || text.length>800) throw new Error()
  } catch { return fail(400,'请输入 1–800 字的建筑描述') }
  const calculator=calculatorRequest(text)
  if(calculator){
    return fail(409,'请打开 http://'+address+'/calculator 加载新版十进制加法器。')
  }
  if(isCaneFarm(text) && !redstone) return fail(409,'请刷新页面，再选择「Java 版 · 自动甘蔗农场」加载含红石元件的蓝图。')
  if(busy) return fail(429,'正在生成另一座建筑，请稍后再试')
  busy=true
  const controller=new AbortController()
  res.on('close',()=>controller.abort())
  try {
    const plan=await design(text,controller.signal,redstone)
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify(plan))
  } catch(error) {
    if(controller.signal.aborted) return
    const invalid=error.message==='invalid plan'
    console.error('Generation failed:',error.code,invalid?'invalid geometry':'CLI failure')
    fail(502,invalid?'蓝图校验失败，请简化尺寸或描述后重试。':'Codex 生成失败，请检查本机 Codex 登录、额度和网络后重试。')
  } finally { busy=false }
})
server.on('error',error=>{
  if(error.code!=='EADDRINUSE') throw error
  console.error('端口 '+port+' 已被占用。如果方块工坊已启动，请直接打开 http://'+address+'/')
  process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>console.log('http://'+address))
