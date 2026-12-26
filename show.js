'use strict'
const el=id=>document.getElementById(id)
const letter=el('letter'), go=el('go'), toggle=el('toggle'), middle=el('middle')
const stations=['Juniper','Copper Hill','Snowcap']
const views=Array.from(document.querySelectorAll('canvas'),railway)
let phase, trip, text, origin, request
function label(direction, value, action, words) {
 el('from').textContent=direction
 letter.value=value
 letter.readOnly=phase!=='write'
 letter.setCustomValidity('')
 go.textContent=action
 go.disabled=phase==='travel'
 el('explain').textContent=words
 el('note').textContent=origin?'2 / 2':'1 / 2'
 toggle.hidden=phase!=='write'||origin===0
}
function updateLength(){
 el('length').textContent=middle.hidden?'1 leg · 3.9 s':'2 legs · 7.8 s'
 toggle.textContent=middle.hidden?'Restore Copper Hill':'Remove Copper Hill'
}
function write(from){
 origin=from
 phase='write'
 updateLength()
 label(stations[from]+' → '+stations[2-from], from?'Save me a bowl!':'Noodles are ready!',
  from?'Send reply ←':'Send by rail →',
  !from?'This model runs in your browser. Your message stays on this page.':
  middle.hidden?'Copper Hill is gone. The reply will take half as long.':'Try removing the middle screen before you reply.')
}
function reset(){
 trip=null
 middle.hidden=false
 text=''
 el('bar').style.transform='scaleX(0)'
 write(0)
 animate()
}
toggle.onclick=()=>{
 middle.hidden=!middle.hidden
 updateLength()
 el('explain').textContent=middle.hidden?'Copper Hill is gone. The reply will take half as long.':'All three stations are back. The reply will take 7.8 seconds.'
 el('bar').style.transform='scaleX(0)'
 animate()
}
el('reset').onclick=reset
letter.oninput=()=>letter.setCustomValidity('')
document.querySelector('form').onsubmit=event=>{
 event.preventDefault()
 if(phase==='travel')return
 if(phase==='done')return reset()
 if(phase==='read')return write(2)
 if(phase==='arrived'){
  phase=origin?'done':'read'
  label('At '+stations[trip.dest],text, origin?'Ride again ↺':'Write back ←',
   origin?'Round trip • 7.8 s out, '+(middle.hidden?'3.9':'7.8')+' s back.':'Your letter arrived at Snowcap. Now send a reply.')
  return
 }
 text=letter.value.trim()
 if(!text){letter.setCustomValidity('Write a few words first.');letter.reportValidity();return}
 const route=middle.hidden?[2,0]:origin?[2,1,0]:[0,1,2]
 const step=3900, start=performance.now()+900
 trip={route,origin,dest:2-origin,step,start,arrival:start+step*(route.length-1)}
 phase='travel'
 label('In transit','Sealed envelope','Departing…','Letter sent. Heading to '+stations[trip.dest]+'.')
 el('bar').style.transformOrigin=origin?'right':'left'
 animate()
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function draw(now){
 for(let i=0;i<3;i++)if(i!==1||!middle.hidden)views[i](i,trip,now,i===0)
 if(phase==='travel'){
  const fraction=Math.min(1,Math.max(0,(now-trip.start)/(trip.arrival-trip.start)))
  el('bar').style.transform='scaleX('+fraction+')'
  if(now>=trip.arrival){
   phase='arrived'
   label('At '+stations[trip.dest],'One sealed letter','Open letter','The train has arrived at '+stations[trip.dest]+'. Open your letter.')
   if(document.activeElement===document.body&&!modal.open)go.focus({preventScroll:true})
  }else if(now>=trip.start) go.textContent=((trip.arrival-now)/1000).toFixed(1)+' s left'
 }
 if(phase==='travel'||!reduced.matches)request=requestAnimationFrame(draw)
}
function animate(){
 cancelAnimationFrame(request)
 request=requestAnimationFrame(draw)
}
window.addEventListener('resize',animate)
reset()
const modal=document.querySelector('dialog'), video=document.querySelector('video')
for(const a of document.querySelectorAll('[data-show]'))a.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||!modal.showModal)return
 e.preventDefault()
 el('heading').textContent=a.dataset.show==='film'?'Short Line · 1:34':'Admiral OS · Silent test'
 video.src=el('file').href=a.href
 modal.showModal()
 video.play().catch(()=>{})
}
el('close').onclick=()=>modal.close()
modal.onclose=()=>{video.pause();video.removeAttribute('src');video.load()}
