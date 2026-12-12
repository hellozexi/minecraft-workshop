// A single request per popup. Only the displayed brief is sent to local Codex.
const workshopOrigin='https://hellozexi.github.io'
const confirmButton=document.getElementById('confirm')
const statusText=document.getElementById('status')
const controller=new AbortController()
let accepted=false

window.addEventListener('message',event=>{
  if(accepted || event.origin!==workshopOrigin || event.source!==window.opener) return
  const {prompt,redstone}=event.data||{}
  const channel=event.ports[0]
  if(!channel || typeof prompt!=='string' || !prompt.trim() || prompt.length>800) return
  accepted=true
  document.getElementById('brief').textContent=prompt
  channel.onmessage=()=>{controller.abort();window.close()}
  confirmButton.disabled=false
  confirmButton.onclick=async()=>{
    confirmButton.disabled=true
    statusText.textContent='正在生成。完成后会自动返回网站。'
    try{
      const response=await fetch('/api/design',{
        method:'POST',mode:'same-origin',
        headers:{
          'Content-Type':'application/json',
          'X-Workshop-Key':document.querySelector('meta[name=workshop-key]')?.content || ''
        },
        body:JSON.stringify({prompt,redstone:redstone===true}),signal:controller.signal
      })
      channel.postMessage(await response.json())
    }catch{
      channel.postMessage({error:'本机服务连接中断，请检查本机工坊。'})
    }
  }
})
if(window.opener) window.opener.postMessage('workshop-ready',workshopOrigin)
else statusText.textContent='请从方块工坊网站发起生成。'
window.addEventListener('pagehide',()=>controller.abort())
