const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')

function client(statuses){
  const calls=[]
  const meta={content:'expired'}
  const context={
    location:{origin:'http://localhost:18764'},
    document:{querySelector:()=>meta},
    async fetch(path,options){
      calls.push({path,options})
      const status=statuses.shift()
      return {status,ok:status===200,json:async()=>path==='/api/session'?{pageKey:'fresh'}:{status}}
    }
  }
  vm.runInNewContext(readFileSync(require.resolve('./agent.js'),'utf8'),context)
  return {calls,meta,submit:()=>context.requestDesign({prompt:'自动农场'})}
}

test('loopback key is renewed once and the same brief is submitted with a body proof',async()=>{
  const {calls,meta,submit}=client([403,200,200])
  assert.equal((await submit()).status,200)
  assert.deepEqual(calls.map(c=>c.path),['/api/design','/api/session','/api/design'])
  assert.equal(meta.content,'fresh')
  assert.deepEqual(JSON.parse(calls[2].options.body),{prompt:'自动农场',pageKey:'fresh'})
  assert.ok(calls.every(c=>c.options.mode==='same-origin'))
})

test('failed renewal, repeated rejection and generation errors never loop',async()=>{
  for(const statuses of [[403,403],[403,200,403],[429],[502]]){
    const {calls,submit}=client([...statuses])
    assert.equal((await submit()).status,statuses.at(-1))
    assert.equal(calls.length,statuses.length)
  }
})
