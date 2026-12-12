// A single request per popup. Only the displayed brief is sent to local Codex.
const workshopOrigin='https://hellozexi.github.io'
const confirmButton=document.getElementById('confirm')
const statusText=document.getElementById('status')
const controller=new AbortController()
let accepted=false

window.addEventListener('message',event=>{
  if(accepted || event.origin!==workshopOrigin || event.source!==window.opener) return
  const {prompt,redstone,progress}=event.data||{}
  const channel=event.ports[0]
  if(!channel || typeof prompt!=='string' || !prompt.trim() || prompt.length>800) return
  accepted=true
  document.getElementById('brief').textContent=prompt
  channel.onmessage=()=>{controller.abort();window.close()}
  confirmButton.disabled=false
  confirmButton.onclick=async()=>{
    confirmButton.disabled=true
    confirmButton.hidden=true
    const cancel=document.getElementById('cancel')
    cancel.hidden=false
    cancel.onclick=()=>controller.abort()
    const monitor=monitorDesign(statusText,'正在连接本机服务')
    function report(event){
      monitor.update(event)
      if(progress) channel.postMessage(event)
    }
    report({type:'progress',label:'本机已确认，正在提交',elapsed:0})
    try{
      const result=await localDesign({prompt,redstone:redstone===true},controller.signal,report)
      statusText.textContent=result.error||'蓝图已返回网站'
      channel.postMessage(result)
    }catch{
      const error=controller.signal.aborted?'已取消生成':'本机服务连接中断，请检查本机工坊。'
      statusText.textContent=error
      channel.postMessage({error})
    }finally{
      monitor.stop()
      cancel.hidden=true
    }
  }
})
if(window.opener) window.opener.postMessage('workshop-ready',workshopOrigin)
else statusText.textContent='请从方块工坊网站发起生成。'
window.addEventListener('pagehide',()=>controller.abort())
