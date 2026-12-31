import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFileSync} from 'node:fs'
import worker from './dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_games.sql','utf8'))
const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}}}
import assert from 'node:assert/strict'
async function call(action,player={},args={}){
 const response=await worker.fetch(new Request('http://localhost/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...player,action,...args})}),{DB})
 return response.json()
}
for(const special of [true,false]){
 const a=await call('create',{name:'Alice',special})
 const b=await call('join',{code:a.code,name:'Bob'})
 await call('start',a,{rev:2})
 let s=await call('state',a)
 assert.deepEqual(s, {...await call('state',b),me:0})
 const first=s.card
 assert.equal(s.count,special?84:69)
 assert.ok((await call('done',b,{rev:s.rev})).error)
 await call('back',a,{rev:s.rev})
 assert.ok((await call('done',a,{rev:s.rev})).error)
 let remaining=s.count
 while(remaining){
  s=await call('state',b)
  assert.equal(s.count,remaining)
  if(remaining===1)assert.deepEqual(first,s.card)
  await call('done',s.turn?b:a,{rev:s.rev})
  remaining--
 }
 assert.equal((await call('state',a)).phase,'end')
 console.log('Passed',special)
}
