const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
function shuffle(s){
 s.deck=cards.map((_,i)=>i).filter(i=>s.special||cards[i][1])
 for(let i=s.deck.length-1;i;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[s.deck[i],s.deck[j]]=[s.deck[j],s.deck[i]]
 }
 s.turn=0
 s.phase='play'
}
export default {async fetch(req,{DB}){
 if(new URL(req.url).pathname!='/game') return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8'}})
 if(req.method!=='POST'||!req.headers.get('content-type')?.includes('application/json'))return reply({},400)
 const b=await req.json()
 const name=String(b.name||'').trim().slice(0,20)
 let {code,token,action}=b
 const query=(sql,...args)=>DB.prepare(sql).bind(...args)
 const now=Date.now(), cutoff=now-86400000
 if(action==='create'){
  if(!name)return reply({error:'Zadej jméno.'})
  await query('DELETE FROM games WHERE updated<?',cutoff).run()
  token=crypto.randomUUID()
  const s={phase:'lobby',players:[{name,token}],special:!!b.special,deck:[],turn:0}
  do{
   code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)
  }while(!(await query('INSERT OR IGNORE INTO games VALUES (?,1,?,?)',code,JSON.stringify(s),now).run()).meta.changes)
  return reply({code,token})
 }
 for(let retry=0;retry<5;retry++){
  const row=await query('SELECT * FROM games WHERE code=? AND updated>=?',String(code),cutoff).first()
  if(!row)return reply({error:'Místnost neexistuje nebo vypršela.',gone:true})
  const s=JSON.parse(row.data), p=s.players
  let me=p.findIndex(x=>x.token===token)
  if(action==='join'){
   if(!name||!p.length||s.phase==='end')return reply({error:'Do této hry se nelze připojit.'})
   if(p.some(x=>x.name.toLowerCase()===name.toLowerCase()))return reply({error:'Tohle jméno už někdo má.'})
   token=crypto.randomUUID()
   p.push({name,token})
  }else if(me<0)return reply({gone:true,error:'Už nejsi ve hře.'})
  else if(action==='state')return reply({code,me,rev:row.rev,players:p.map(x=>x.name),special:s.special,phase:s.phase,turn:s.turn,count:s.deck.length,card:cards[s.deck[0]]})
  else if(action==='leave'||(action==='remove'&&me===0&&b.index>0&&p[b.index]&&b.rev===row.rev)){
   const i=action==='leave'?me:b.index
   p.splice(i,1)
   if(i<s.turn)s.turn--
   if(s.turn>=p.length)s.turn=0
  }else if(b.rev!==row.rev)return reply({error:'Hra se změnila. Zkus to znovu.'})
  else if(action==='start'&&me===0&&s.phase!=='play')shuffle(s)
  else if(['done','back'].includes(action)&&me===s.turn&&s.phase==='play'){
   const i=s.deck.shift()
   if(action==='back')s.deck.push(i)
   if(!s.deck.length)s.phase='end'
   s.turn=(s.turn+1)%p.length
  }else return reply({error:'Tento tah není možný.'})
  if((await query('UPDATE games SET data=?,rev=rev+1,updated=? WHERE code=? AND rev=?',JSON.stringify(s),p.length?now:0,code,row.rev).run()).meta.changes)return reply({code,token})
 }
 return reply({error:'Zkus to prosím znovu.'})
}}
