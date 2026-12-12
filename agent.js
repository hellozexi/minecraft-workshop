const workshopPort=18764
const originURL='http://127.0.0.1:'+workshopPort
const localWorkshop=Boolean(document.querySelector('meta[name=workshop-key]')) || [originURL,'http://localhost:'+workshopPort].includes(location.origin)

async function requestDesign(brief,signal){
  if(localWorkshop) return localDesign(brief,signal)
  const popup=window.open(originURL+'/connect.html','_blank','popup,width=480,height=520')
  if(!popup) return {error:'请允许弹出本机 Codex 确认窗口。'}
  return new Promise(resolve=>{
    const {port1,port2}=new MessageChannel()
    let connected=false
    function finish(result){
      clearInterval(watch)
      window.removeEventListener('message',ready)
      signal.removeEventListener('abort',cancel)
      port1.close()
      popup.close()
      resolve(result)
    }
    function cancel(){
      port1.postMessage('cancel')
      finish({error:'已取消生成'})
    }
    function ready(event){
      if(connected || event.origin!==originURL || event.source!==popup || event.data!=='workshop-ready') return
      connected=true
      popup.postMessage(brief,originURL,[port2])
    }
    window.addEventListener('message',ready)
    signal.addEventListener('abort',cancel,{once:true})
    port1.onmessage=event=>finish(event.data)
    const start=Date.now()
    const watch=setInterval(()=>{
      if(popup.closed) finish({error:'本机确认窗口已关闭。'})
      else if(!connected && Date.now()-start>8000){
        finish({error:'未连接到本机 Codex。请先运行 node server.js，或选择本地模板。'})
      }
    },500)
  })
}

async function openExternalAgent(){
  const prompt=$('promptText').value.trim()
  const redstone=redstoneMode || isRedstoneRequest(prompt)
  if(!prompt){
    $('message').textContent='请先输入设计描述'
    $('promptText').focus()
    return
  }
  openModal('使用自己的 Agent')
  const help=document.createElement('p')
  help.textContent='复制指令交给你的 Agent，再将它返回的 JSON 粘贴到下方。'
  const output=document.createElement('textarea')
  output.placeholder='粘贴蓝图 JSON'
  output.setAttribute('aria-label','Agent 返回的蓝图')
  const feedback=document.createElement('p')
  feedback.setAttribute('role','status')
  $('choices').append(help)
  const instructions=document.createElement('textarea')
  instructions.readOnly=true
  instructions.setAttribute('aria-label','设计指令')
  instructions.value='正在读取建造规则…'
  $('choices').append(instructions)
  addButton('choices','复制设计指令',async()=>{
    try{
      await navigator.clipboard.writeText(instructions.value)
      feedback.textContent='已复制'
    }catch{
      instructions.select()
      feedback.textContent='已选中指令，请手动复制'
    }
  })
  const copy=$('choices').lastChild
  copy.disabled=true
  $('choices').append(output,feedback)
  addButton('choices','校验并加载蓝图',()=>{
    try{
      if(output.value.length>200000) throw new Error('蓝图过大')
      const data=JSON.parse(output.value.trim().replace(/^```(?:json)?/i,'').replace(/```$/,''))
      const blocks=compile(data)
      if(redstone && (blocks.length>4096 || blocks.filter(b=>parts.has(b.id)).length>512)){
        throw new Error('红石装置最多 4096 格、512 个元件')
      }
      const plan={name:data.name.slice(0,24),ops:data.ops,redstone,guide:String(data.guide||'').slice(0,4000)}
      mode(true,redstone)
      display(prompt,plan.name,blocks,plan,true)
      $('modal').close()
    }catch(error){
      feedback.textContent='请检查返回的蓝图。'+error.message
    }
  })
  try{
    const chapter=redstone?'redstone':'building'
    const sections=await Promise.all(['SKILL.md','references/'+chapter+'.md'].map(async file=>{
      const response=await fetch('./skills/minecraft-workshop/'+file)
      if(!response.ok) throw new Error()
      return response.text()
    }))
    instructions.value=[...sections,designRules(redstone,parts),
      '只返回 JSON 对象，字段为 name（中文名称）、ops（指令字符串数组）、guide（使用方法和限制）。',
      '设计需求：'+JSON.stringify(prompt)].join('\n')
    copy.disabled=false
  }catch{
    instructions.value='无法读取 Skill，请通过工坊网站打开。'
  }
}

// Use the same loopback transport for direct visits and approved popups.
// Retry only a rejected pre-generation request, never an interrupted job.
async function localDesign(brief,signal){
  const meta=document.querySelector('meta[name=workshop-key]')
  async function submit(pageKey){
    return fetch('/api/design',{
      method:'POST',mode:'same-origin',signal,
      headers:{'Content-Type':'application/json','X-Workshop-Key':pageKey},
      body:JSON.stringify({...brief,pageKey})
    })
  }
  let response=await submit(meta?.content || '')
  if(response.status===403){
    const session=await fetch('/api/session',{mode:'same-origin',cache:'no-store',signal})
    if(session.ok){
      const {pageKey}=await session.json()
      if(meta) meta.content=pageKey
      response=await submit(pageKey)
    }
  }
  return response.json()
}
