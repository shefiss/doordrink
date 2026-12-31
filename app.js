const $=s=>document.querySelector(s)
const escapeText=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let session=JSON.parse(localStorage.game||'null'), state, busy=false,timer,notice
const room=$('#room')
$('#help').onclick=()=>$('dialog').showModal()
function mode(join){
 $('#new').hidden=join
 $('#existing').hidden=!join
 $('#code').required=join
 if(join)$('#code').focus()
 else $('#code').value=''
}
$('#join').onclick=()=>mode(true)
$('#cancel').onclick=()=>mode(false)
$('#name').value=localStorage.nickname||''
$('#entry').onsubmit=e=>{
 e.preventDefault()
 localStorage.nickname=$('#name').value.trim()
 send($('#new').hidden?'join':'create',{name:localStorage.nickname,code:$('#code').value,special:$('#special').checked})
}
function toast(msg){
 clearTimeout(notice)
 const box=$('aside')
 box.hidden=false
 box.textContent=msg
 notice=setTimeout(()=>box.hidden=true,3200)
}
function reset(){
 session=state=null
 localStorage.removeItem('game')
 room.hidden=true
 $('#home').hidden=false
 mode(false)
}
async function request(data){
 const r=await fetch('/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(9000)})
 const x=await r.json()
 if(x.gone)reset()
 if(x.error)throw new Error(x.error)
 return x
}
async function send(action,more={}){
 if(busy&&action!=='state')return
 clearTimeout(timer)
 const before=session
 if(action!=='state')busy=true
 try{
  if(action!=='state'){
   const result=await request({...session,rev:state?.rev,action,...more})
   if(action==='leave'){reset();return}
   session=result
   localStorage.game=JSON.stringify(session)
  }
  const current=session
  const x=await request({...current,action:'state'})
  if(current!==session||x.rev<=state?.rev)return
  state=x
  render()
 }catch(e){
  if(before===session||!session||action!=='state')toast(e.name==='Error'?e.message:'Spojení vypadlo. Zkouším to znovu…')
  if(state&&action!=='state')render()
 }finally{
  if(action!=='state')busy=false
  clearTimeout(timer)
  if(session)timer=setTimeout(()=>send('state'),document.hidden?6000:1600)
 }
}
function render(){
 $('#home').hidden=true
 room.hidden=false
 const {me,players,turn,phase,card,count,code,special}=state
 const names=players.map(escapeText)
 const roster=names.map((n,i)=>'<div class="row"><span>'+(i+1)+'. '+n+(me===i?' (ty)':'')+(i===0?' ★':'')+'</span>'+(!me&&i?'<button class="mini" data-index="'+i+'">Odebrat</button>':'')+'</div>').join('')+'<button class="mini" data-act="leave">Opustit hru</button>'
 if(phase!=='play'){
  room.innerHTML='<h2>'+(phase==='end'?'Všechny karty splněny!':'Kód hry')+'</h2><div class="big">'+code+'</div><p>'+(special?84:69)+' karet • Hráči ('+players.length+')</p>'+(!me?'<button class="lime" data-act="start">'+(phase==='end'?'Hrát znovu':'Začít hru')+'</button>':'<b>Čekáme, až '+names[0]+' spustí hru.</b>')+roster
  return
 }
 const [text,n]=card, mine=turn===me
 const color=['#d2ff54','#69baff','#ff6356','#181818'][n]
 const glass='<svg viewBox="0 0 32 36" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 3H29L25 33H7Z"/><path fill="currentColor" d="M9 15H23L21 28H11Z"/></svg>'
 room.innerHTML='<div class="row"><b>Kód '+code+'</b><b>Zbývá '+count+' / '+(special?84:69)+'</b></div><h2>'+(mine?'Jsi na tahu':'Na tahu je '+names[turn])+'</h2><article class="'+(text.length>105?'long':'')+'" style="--color:'+color+';--ink:'+(n===3?'white':'#171717')+'"><b>✦　'+(n?'ÚKOL':'SPECIÁL')+'　✦</b><strong>'+escapeText(text)+'</strong><div>'+(n?glass.repeat(n)+'<small>'+n+(n===1?' panák':' panáky')+'</small>':'✦')+'</div></article>'+(mine?'<div class="actions"><button class="red" data-act="back">← Nesplněno</button><button class="lime" data-act="done">Splněno →</button></div>':'<p>Čekáš na tah hráče.</p>')+'<details><summary>Hráči ('+players.length+')</summary>'+roster+'</details>'
 if(mine)swipe($('article'))
}
room.onclick=e=>{
 const {act,index}=e.target.dataset
 if(index&&confirm('Odebrat hráče '+state.players[index]+'?'))send('remove',{index:+index})
 if(act&&(act!=='leave'||confirm('Opravdu odejít ze hry?')))send(act)
}
function swipe(el){
 let start,id,dx
 el.onpointerdown=e=>{
  if(!e.isPrimary||busy)return
  start=e.clientX;id=e.pointerId;dx=0
  el.setPointerCapture(id)
  el.style.transition='none'
 }
 el.onpointermove=e=>{
  if(id!==e.pointerId)return
  dx=e.clientX-start
  el.style.transform='translateX('+dx+'px) rotate('+dx/12+'deg)'
 }
 el.onpointercancel=el.onpointerup=e=>{
  if(id!==e.pointerId)return
  id=null
  el.style.transition=''
  if(e.type==='pointerup'&&Math.abs(dx)>el.offsetWidth*.23){
   el.style.transform='translateX('+Math.sign(dx)*150+'vw)'
   send(dx>0?'done':'back')
  }else el.style.transform=''
 }
}
document.onvisibilitychange=()=>{if(!document.hidden&&session&&!busy)send('state')}
if(session)send('state')
