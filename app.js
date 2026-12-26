const el=q=>document.querySelector(q)
const query=new URLSearchParams(location.search)
const pane=query.has("pane")
let key,room,me,names,paused=false,last,opened=null
const note=el("#note"),dest=el("#dest"),statusBox=el("#status")
function announce(s){statusBox.textContent=s}
async function api(action, extra={}) {
 const response=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,room,...extra}),signal:AbortSignal.timeout(3500)})
 const body=await response.json()
 if(!response.ok)throw new Error(body.error)
 return body
}
function drawBoard(data) {
 const {trip,receipt,stops}=data
 const signature=JSON.stringify([trip,receipt,stops,trip&&data.tick>=trip.arrival])
 if(last===signature)return
 last=signature
 const idle=!trip&&stops.length>1
 el('#welcome').hidden=stops.length>1||!!trip
 el('#letter').hidden=!idle
 el('#board').hidden=!trip&&!opened
 el('#open').hidden=true
 el('#sync').textContent='●  LINE '+room
 el('#stops').replaceChildren()
 const choice=dest.value
 dest.replaceChildren()
 for(const s of stops){
   const tag=document.createElement('span')
   tag.textContent=names[s]; tag.classList.toggle('me',s===me)
   el('#stops').append(tag)
   if(s!==me)dest.add(new Option(names[s],s))
 }
 if([...dest.options].some(o=>o.value===choice))dest.value=choice
 else if(me===stops[0])dest.selectedIndex=dest.length-1
 if(trip){
   opened=null
   const here=me===trip.dest,arrived=data.tick>=trip.arrival
   el('#ticket').textContent='№ '+String(trip.number).padStart(3,'0')+'   /   '+names[trip.origin]+' → '+names[trip.dest]
   el('#headline').textContent=arrived?(here?'A letter for you':'Waiting for collection'):(here?'A letter is coming':me===trip.origin?'Your note is on board':'Mail train passing through')
   el('#open').hidden=!(here&&arrived)
   el('#open').onclick=()=>read(trip.number)
   announce('')
 }else if(opened){
   el('#ticket').textContent='Post from '+opened.from
   el('#headline').textContent=opened.text
   announce('')
 }else if(receipt){
   announce('№ '+receipt.number+' · '+receipt.status+' at '+names[receipt.dest])
 }
}
let offset=0,state,render,seq=0,shown=0
function frame() {
 if(state)render(me,state.trip,performance.now()+offset,me===(state.receipt?.dest??state.stops[0]))
 requestAnimationFrame(frame)
}
async function refresh(){
 try{
   const turn=++seq, start=performance.now(),res=await api('state'),end=performance.now()
   if(turn<shown)return
   shown=turn
   if(!state || end-start<180)offset=res.tick-(start+end)/2
   state=res;drawBoard(res)
 }catch(e){
   el('#sync').textContent='RECONNECTING'
   last=null
   if(['Station expired','Unknown line'].includes(e.message)){
     paused=true;announce('Station closed. Reload to reconnect.');el('#letter').hidden=true
   }
 }
}
async function poll(){
 await refresh()
 if(!paused)setTimeout(poll,state?.trip?310:670)
}
async function read(number){
 try{
   const from=names[state.trip.origin]
   const res=await api('read',{number})
   opened={text:res.note,from}
   const copy=opened
   setTimeout(()=>{if(copy===opened){opened=null;last=null}},45000)
   last=null
   await refresh()
 }catch(e){announce(e.message)}
}
async function start(){
 if(pane)document.body.classList.add('pane')
 room=query.get("room")||""
 if(location.hash.length===6 && location.hash.match(/^#[A-Z2-9]{5}/))room=location.hash.slice(1)
 render=railway(el('canvas'))
 try{
   const session=await api("join")
   ;({room,key,names,id:me}=session)
 }catch(e){
   el('#sync').textContent="OFF LINE"
   announce(e.message+'. Open the main page to start a new line.')
   const home=document.createElement('a');home.href='/';home.textContent='New line';statusBox.append(' ',home)
   return
 }
 if(pane)window.parent.postMessage({joined:room},location.origin)
 el('#number').textContent='Station 0'+(me+1)
 el('h1').textContent=names[me];document.title=names[me]+' · Short Line'
 el('#code').textContent=room
 el('#address').textContent=location.host
 if(['127.0.0.1','localhost'].includes(location.hostname)){
   el('#welcome p').firstChild.textContent='For this local preview, open another tab. Your line code is '
   el('#address').nextSibling.textContent=''
   el('#address').textContent=''
 }
 el('#add').onclick=()=>window.open('/#'+room,'_blank','noopener')
 el('#try').onclick=()=>location.assign('/?tour')
 el('#letter').onsubmit=async e=>{
   e.preventDefault()
   const text=note.value.trim()
   if(!text)return announce('Write a note before dispatch.')
   try{
     await api("send",{note:text,dest:Number(dest.value)})
     opened=null;note.value='';await refresh()
   }catch(e){announce(e.message)}
 }
 poll();frame()
}
el('#join').onsubmit=e=>{e.preventDefault();location.hash=el('#input').value.trim().toUpperCase();location.reload()}
el('#about').onclick=()=>el('dialog').showModal()
el('#close').onclick=()=>el('dialog').close()
function tour(){
 document.body.classList.add('tour')
 el('main').replaceChildren()
 const exit=document.createElement('a')
 exit.href='/';exit.textContent='Single station ↗'
 el('footer').replaceChildren('Three live stations · One local server',exit)
 function add(code){
   const slot=document.createElement('iframe')
   slot.title='Station '+(el('main').children.length+1)
   slot.src='/?pane'+(code?'&room='+code:'')
   el('main').append(slot)
 }
 addEventListener('message',e=>{
   if(e.origin===location.origin && e.source===el('main').lastChild.contentWindow && e.data?.joined && el('main').children.length<3)add(e.data.joined)
 })
 add()
}
query.has('tour')?tour():start()
